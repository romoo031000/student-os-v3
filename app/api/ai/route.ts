import OpenAI from 'openai';
import { NextResponse } from 'next/server';
export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'AI belum dikonfigurasi. Tambahkan OPENAI_API_KEY di environment.' }, { status: 503 });
    const { messages, mode = 'study' } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      messages: [
        { role: 'system', content: `Kamu adalah Student OS AI, asisten akademik berbahasa Indonesia. Bantu mahasiswa memahami materi, merangkum, menyusun rencana belajar, membuat kuis latihan, dan mengelola tugas. Berikan penjelasan terstruktur, jujur bila tidak tahu, dan jangan mengerjakan kecurangan akademik. Mode saat ini: ${mode}.` },
        ...messages.slice(-12)
      ], temperature: 0.6
    });
    return NextResponse.json({ reply: response.choices[0]?.message?.content || 'Maaf, belum ada jawaban.' });
  } catch (e) { return NextResponse.json({ error: 'Gagal menghubungi AI. Periksa konfigurasi API dan koneksi.' }, { status: 500 }); }
}
