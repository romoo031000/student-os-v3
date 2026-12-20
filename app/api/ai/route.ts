import OpenAI from 'openai';
import mammoth from 'mammoth';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_FILES = 3;
const MAX_TOTAL_B64 = 5_600_000; // ±4 MB file asli; batas request Netlify Functions ±6 MB
const MAX_TEXT = 60_000;

// Sama seperti API lain: bila APP_PASSCODE diisi, hanya pemilik kode yang boleh memakai AI
// (mencegah orang lain menghabiskan kuota OpenAI-mu).
function authorized(req: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  return !passcode || req.headers.get('x-passcode') === passcode;
}

type Att = { name?: string; kind?: string; mime?: string; data?: string; text?: string };
type Msg = { role?: string; content?: unknown; attachments?: Att[] };

const safeName = (n: unknown) => String(n || 'file').replace(/[^\w.\- ()]/g, '_').slice(0, 120);

// Ubah satu pesan (teks + lampiran) menjadi konten yang dimengerti OpenAI.
async function toContent(m: Msg): Promise<string | any[]> {
  let text = String(m.content ?? '').slice(0, 20_000);
  const atts = Array.isArray(m.attachments) ? m.attachments.slice(0, MAX_FILES) : [];
  if (!atts.length) return text;
  const parts: any[] = [];
  for (const a of atts) {
    const name = safeName(a.name);
    if (a.kind === 'text' && typeof a.text === 'string') {
      text += `\n\n[Lampiran: ${name}]\n"""\n${a.text.slice(0, MAX_TEXT)}\n"""`;
    } else if (a.kind === 'docx' && typeof a.data === 'string') {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(a.data, 'base64') });
      text += `\n\n[Lampiran: ${name}]\n"""\n${value.slice(0, MAX_TEXT)}\n"""`;
    } else if (a.kind === 'image' && typeof a.data === 'string' && /^image\/(png|jpe?g|webp|gif)$/.test(a.mime || '')) {
      parts.push({ type: 'image_url', image_url: { url: `data:${a.mime};base64,${a.data}` } });
      text += `\n\n[Lampiran gambar: ${name}]`;
    } else if (a.kind === 'pdf' && typeof a.data === 'string') {
      parts.push({ type: 'file', file: { filename: /\.pdf$/i.test(name) ? name : name + '.pdf', file_data: `data:application/pdf;base64,${a.data}` } });
      text += `\n\n[Lampiran PDF: ${name}]`;
    }
  }
  return parts.length ? [{ type: 'text', text }, ...parts] : text;
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'AI belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' }, { status: 503 });
    const { messages, mode = 'study' } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });

    const recent: Msg[] = messages.slice(-12);
    const totalB64 = recent.reduce((n, m) => n + (Array.isArray(m.attachments) ? m.attachments.reduce((k, a) => k + (a?.data?.length || 0), 0) : 0), 0);
    if (totalB64 > MAX_TOTAL_B64) return NextResponse.json({ error: 'Lampiran terlalu besar (maksimal ±4 MB per pesan).' }, { status: 413 });

    // Hanya peran user/assistant yang diterima dari klien; peran system dibuat server.
    const history = [];
    for (const m of recent) {
      const role = m.role === 'assistant' ? 'assistant' : 'user';
      history.push({ role, content: role === 'assistant' ? String(m.content ?? '').slice(0, 20_000) : await toContent(m) });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
    const response = await client.chat.completions.create({
      model: (process.env.OPENAI_MODEL || 'gpt-4.1-mini').trim(),
      messages: [
        { role: 'system', content: `Kamu adalah Student OS AI, asisten akademik berbahasa Indonesia. Bantu mahasiswa memahami materi, merangkum, menyusun rencana belajar, membuat kuis latihan, dan mengelola tugas. Bila ada lampiran (dokumen, gambar, kode), baca isinya dan jawab berdasarkan lampiran itu; jika lampiran tidak terbaca, katakan terus terang. Berikan penjelasan terstruktur, jujur bila tidak tahu, dan jangan mengerjakan kecurangan akademik. Mode saat ini: ${mode}.` },
        ...(history as any[]),
      ], temperature: 0.6
    });
    return NextResponse.json({ reply: response.choices[0]?.message?.content || 'Maaf, belum ada jawaban.' });
  } catch (e: any) {
    console.error('POST /api/ai error:', e);
    const status = Number(e?.status) || 500;
    const hint = status === 401 ? 'API key OpenAI tidak valid.'
      : status === 429 ? 'Kuota/saldo OpenAI habis atau terlalu banyak permintaan.'
      : status === 404 ? 'Model tidak ditemukan. Periksa OPENAI_MODEL.'
      : status === 400 ? 'Permintaan ditolak (mungkin file tidak didukung model ini).'
      : 'Gagal menghubungi AI.';
    return NextResponse.json({ error: `${hint} (${e?.message || 'kesalahan tidak diketahui'})` }, { status: status >= 400 && status < 600 ? status : 500 });
  }
}
