import { getStore } from '@netlify/blobs';

export const dynamic = 'force-dynamic';

const MAX = 5 * 1024 * 1024; // batas 5 MB per file (batas request Netlify Functions ~6 MB)

const allowed = (req: Request) => {
  const code = process.env.APP_PASSCODE;
  return !code || req.headers.get('x-passcode') === code;
};
const store = () => getStore('student-os-files');
const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });
const dec = (v: string | null) => { try { return decodeURIComponent(v || ''); } catch { return ''; } };

// GET            -> daftar file
// GET ?key=...   -> unduh file
export async function GET(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const s = store();
    const key = new URL(req.url).searchParams.get('key');
    if (key) {
      const res = await s.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!res) return Response.json({ error: 'not found' }, { status: 404 });
      const m: any = res.metadata || {};
      return new Response(res.data, {
        headers: {
          'Content-Type': m.type || 'application/octet-stream',
          'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(m.name || 'file')}`,
        },
      });
    }
    const { blobs } = await s.list();
    const files = (
      await Promise.all(
        blobs.map(async b => {
          const meta: any = (await s.getMetadata(b.key))?.metadata || {};
          return { key: b.key, name: meta.name || b.key, size: Number(meta.size) || 0, type: meta.type || '', at: meta.at || '', cat: meta.cat || '', ch: meta.ch || '', stage: meta.stage || '' };
        })
      )
    ).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return Response.json({ enabled: true, files });
  } catch {
    return Response.json({ enabled: false });
  }
}

// POST: body = isi file mentah; nama file di header x-filename, folder di x-category,
// bab skripsi di x-chapter, tahap dokumen di x-stage (semua URL-encoded)
export async function POST(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const buf = await req.arrayBuffer();
    if (buf.byteLength > MAX) return Response.json({ error: 'too large' }, { status: 413 });
    const name = dec(req.headers.get('x-filename')) || 'file';
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await store().set(key, buf, {
      metadata: {
        name,
        size: buf.byteLength,
        type: req.headers.get('content-type') || 'application/octet-stream',
        at: new Date().toISOString(),
        cat: dec(req.headers.get('x-category')),
        ch: dec(req.headers.get('x-chapter')),
        stage: dec(req.headers.get('x-stage')),
      },
    });
    return Response.json({ ok: true, key });
  } catch {
    return Response.json({ enabled: false }, { status: 503 });
  }
}

export async function DELETE(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const key = new URL(req.url).searchParams.get('key');
    if (!key) return Response.json({ error: 'missing key' }, { status: 400 });
    await store().delete(key);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ enabled: false }, { status: 503 });
  }
}