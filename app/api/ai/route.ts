import mammoth from 'mammoth';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_FILES = 3;
const MAX_TOTAL_B64 = 5_600_000;
const MAX_TEXT = 60_000;
const SYSTEM_PROMPT = `Kamu adalah Student OS AI, asisten akademik berbahasa Indonesia. Bantu mahasiswa memahami materi, merangkum, menyusun rencana belajar, membuat kuis latihan, dan mengelola tugas. Bila ada lampiran, baca isinya dan jawab berdasarkan lampiran; jika tidak terbaca, katakan terus terang. Berikan penjelasan terstruktur, jujur bila tidak tahu, dan jangan mengerjakan kecurangan akademik. Gunakan penalaran mendalam, tetapi tampilkan kesimpulan dan penjelasan yang relevan, bukan catatan penalaran internal.`;

function authorized(req: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  return !passcode || req.headers.get('x-passcode') === passcode;
}
type Att = { name?: string; kind?: string; mime?: string; data?: string; text?: string };
type Msg = { role?: string; content?: unknown; attachments?: Att[] };
type Part = { type: 'text'; text: string } | { type: 'image'; mime: string; data: string } | { type: 'pdf'; name: string; data: string };

const safeName = (n: unknown) => String(n || 'file').replace(/[^\w.\- ()]/g, '_').slice(0, 120);

async function normalizeMessage(m: Msg) {
  let text = String(m.content ?? '').slice(0, 20_000);
  const parts: Part[] = [];
  const atts = Array.isArray(m.attachments) ? m.attachments.slice(0, MAX_FILES) : [];
  for (const a of atts) {
    const name = safeName(a.name);
    if (a.kind === 'text' && typeof a.text === 'string') {
      text += `\n\n[Lampiran: ${name}]\n"""\n${a.text.slice(0, MAX_TEXT)}\n"""`;
    } else if (a.kind === 'docx' && typeof a.data === 'string') {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(a.data, 'base64') });
      text += `\n\n[Lampiran: ${name}]\n"""\n${value.slice(0, MAX_TEXT)}\n"""`;
    } else if (a.kind === 'image' && typeof a.data === 'string' && /^image\/(png|jpe?g|webp|gif)$/.test(a.mime || '')) {
      parts.push({ type: 'image', mime: a.mime!, data: a.data });
      text += `\n\n[Lampiran gambar: ${name}]`;
    } else if (a.kind === 'pdf' && typeof a.data === 'string') {
      parts.push({ type: 'pdf', name: /\.pdf$/i.test(name) ? name : name + '.pdf', data: a.data });
      text += `\n\n[Lampiran PDF: ${name}]`;
    }
  }
  return { role: m.role === 'assistant' ? 'assistant' as const : 'user' as const, text, parts };
}
function providerOrder() {
  const configured = (process.env.AI_PROVIDER_ORDER || 'openai,claude,gemini,groq,openrouter')
    .split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  return configured.filter((p, i) => ['openai', 'claude', 'gemini', 'groq', 'openrouter'].includes(p) && configured.indexOf(p) === i);
}
function available(p: string) {
  const vars: Record<string, string> = {
    openai: 'OPENAI_API_KEY', claude: 'ANTHROPIC_API_KEY', gemini: 'GEMINI_API_KEY',
    groq: 'GROQ_API_KEY', openrouter: 'OPENROUTER_API_KEY',
  };
  return !!process.env[vars[p]]?.trim();
}
function modelFor(p: string) {
  const vars: Record<string, string> = {
    openai: process.env.OPENAI_MODEL || 'gpt-5-mini',
    claude: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5',
    gemini: process.env.GEMINI_MODEL || 'gemini-2.5-pro',
    groq: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    openrouter: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b',
  };
  return vars[p].trim();
}
function b64Size(messages: Msg[]) {
  return messages.reduce((n, m) => n + (Array.isArray(m.attachments) ? m.attachments.reduce((k, a) => k + (a?.data?.length || 0), 0) : 0), 0);
}
async function parseResponse(r: Response) {
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err: any = new Error(data?.error?.message || data?.message || `Provider HTTP ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}
async function callOpenAI(messages: Awaited<ReturnType<typeof normalizeMessage>>[], model: string) {
  const input = messages.map(m => {
    const content: any[] = [{ type: 'input_text', text: m.text }];
    for (const p of m.parts) {
      if (p.type === 'image') content.push({ type: 'input_image', image_url: `data:${p.mime};base64,${p.data}` });
      if (p.type === 'pdf') content.push({ type: 'input_file', filename: p.name, file_data: `data:application/pdf;base64,${p.data}` });
    }
    return { role: m.role, content };
  });
  const r = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, instructions: SYSTEM_PROMPT, reasoning: { effort: 'high' }, input }),
  });
  const d = await parseResponse(r);
  const answer = d.output_text || (d.output || []).flatMap((o: any) => o.content || []).filter((c: any) => c.type === 'output_text').map((c: any) => c.text).join('\n');
  if (!answer) throw new Error('OpenAI tidak mengembalikan teks jawaban.');
  return answer;
}
async function callClaude(messages: Awaited<ReturnType<typeof normalizeMessage>>[], model: string) {
  // Rebuild chronological history, preserving user attachments.
  const chronological = messages.map(m => {
    if (m.role === 'assistant') return { role: 'assistant', content: m.text };
    const blocks: any[] = [{ type: 'text', text: m.text }];
    for (const p of m.parts) {
      if (p.type === 'image') blocks.push({ type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } });
      if (p.type === 'pdf') blocks.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: p.data } });
    }
    return { role: 'user', content: blocks };
  });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY!.trim(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: 12000, system: SYSTEM_PROMPT, thinking: { type: 'enabled', budget_tokens: 10000 }, messages: chronological }),
  });
  const d = await parseResponse(r);
  return (d.content || []).filter((x: any) => x.type === 'text').map((x: any) => x.text).join('\n') || 'Claude tidak mengembalikan teks jawaban.';
}
async function callGemini(messages: Awaited<ReturnType<typeof normalizeMessage>>[], model: string) {
  const contents = messages.map(m => {
    const parts: any[] = [{ text: m.text }];
    for (const p of m.parts) {
      if (p.type === 'image' || p.type === 'pdf') parts.push({ inline_data: { mime_type: p.type === 'pdf' ? 'application/pdf' : p.mime, data: p.data } });
    }
    return { role: m.role === 'assistant' ? 'model' : 'user', parts };
  });
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY!.trim())}`;
  const r = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents, generationConfig: { thinkingConfig: { thinkingBudget: 10000 } } }),
  });
  const d = await parseResponse(r);
  return (d.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || '').join('\n') || 'Gemini tidak mengembalikan teks jawaban.';
}
async function callCompatible(provider: 'groq' | 'openrouter', messages: Awaited<ReturnType<typeof normalizeMessage>>[], model: string) {
  const key = provider === 'groq' ? process.env.GROQ_API_KEY!.trim() : process.env.OPENROUTER_API_KEY!.trim();
  const base = provider === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
  const converted = messages.map(m => {
    const content: any[] = [{ type: 'text', text: m.text }];
    for (const p of m.parts) {
      if (p.type === 'image') content.push({ type: 'image_url', image_url: { url: `data:${p.mime};base64,${p.data}` } });
      if (p.type === 'pdf') content.push({ type: 'text', text: `[PDF ${p.name} dilampirkan, tetapi provider ini tidak mendukung PDF pada adapter ini. Gunakan OpenAI, Claude, atau Gemini untuk membaca PDF.]` });
    }
    return { role: m.role, content: content.length === 1 ? m.text : content };
  });
  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  if (provider === 'openrouter') { headers['HTTP-Referer'] = process.env.APP_URL || 'https://student-os-v3.netlify.app'; headers['X-Title'] = 'Student OS'; }
  const r = await fetch(base, {
    method: 'POST', headers,
    body: JSON.stringify({ model, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...converted], reasoning_effort: 'high' }),
  });
  const d = await parseResponse(r);
  return d.choices?.[0]?.message?.content || 'Provider tidak mengembalikan teks jawaban.';
}
async function invoke(p: string, messages: Awaited<ReturnType<typeof normalizeMessage>>[], model: string) {
  if (p === 'openai') return callOpenAI(messages, model);
  if (p === 'claude') return callClaude(messages, model);
  if (p === 'gemini') return callGemini(messages, model);
  return callCompatible(p as 'groq' | 'openrouter', messages, model);
}
function shouldFallback(status: number) { return status === 401 || status === 403 || status === 404 || status === 408 || status === 429 || status >= 500; }

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const raw = body?.messages;
    if (!Array.isArray(raw) || !raw.length) return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
    const recent: Msg[] = raw.slice(-12);
    if (b64Size(recent) > MAX_TOTAL_B64) return NextResponse.json({ error: 'Lampiran terlalu besar (maksimal ±4 MB per pesan).' }, { status: 413 });
    const messages = [];
    for (const m of recent) messages.push(await normalizeMessage(m));
    // Greeting assistant awal hanya untuk UI; jangan kirim sebagai pesan pertama ke provider yang mensyaratkan user-first.
    while (messages.length && messages[0].role === 'assistant') messages.shift();
    const requested = String(body?.provider || 'auto').toLowerCase();
    const order = requested === 'auto' ? providerOrder() : [requested];
    const candidates = order.filter(p => ['openai', 'claude', 'gemini', 'groq', 'openrouter'].includes(p) && available(p));
    if (!candidates.length) return NextResponse.json({ error: 'Belum ada API provider yang aktif. Tambahkan minimal satu API key di Netlify Environment Variables.' }, { status: 503 });
    const attempts: string[] = [];
    for (const provider of candidates) {
      const model = modelFor(provider);
      try {
        const reply = await invoke(provider, messages, model);
        return NextResponse.json({ reply, provider, model, mode: 'reasoning', fallback: attempts.length > 0, attempts });
      } catch (e: any) {
        const status = Number(e?.status) || 500;
        attempts.push(`${provider}: ${e?.message || 'request gagal'}`);
        console.error(`Student OS AI provider ${provider} failed`, e);
        if (!shouldFallback(status) || provider === candidates[candidates.length - 1]) {
          return NextResponse.json({ error: `Semua percobaan AI gagal. ${attempts.join(' | ')}` , attempts }, { status: status >= 400 && status < 600 ? status : 502 });
        }
      }
    }
    return NextResponse.json({ error: 'Tidak ada provider AI yang berhasil.' }, { status: 502 });
  } catch (e: any) {
    console.error('POST /api/ai error:', e);
    return NextResponse.json({ error: e?.message || 'Gagal memproses permintaan AI.' }, { status: 500 });
  }
}
