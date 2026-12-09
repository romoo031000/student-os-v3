import { getStore } from '@netlify/blobs';

export const dynamic = 'force-dynamic';

// Satu "workspace" milik satu orang. Lindungi dengan APP_PASSCODE di environment variables Netlify.
const allowed = (req: Request) => {
  const code = process.env.APP_PASSCODE;
  return Boolean(code) && req.headers.get('x-passcode') === code;
};

export async function GET(req: Request) {
  if (!process.env.APP_PASSCODE) return Response.json({ error: 'missing_app_passcode' }, { status: 503 });
  if (!allowed(req)) return Response.json({ error: 'unauthorized' }, { status: 401 });
  try {
    const data = await getStore('student-os').get('workspace', { type: 'json' });
    return Response.json({ enabled: true, data: data ?? null });
  } catch {
    // Berjalan di luar Netlify (mis. npm run dev): penyimpanan cloud tidak aktif.
    return Response.json({ enabled: false });
  }
}

export async function PUT(req: Request) {
  if (!process.env.APP_PASSCODE) return Response.json({ error: 'missing_app_passcode' }, { status: 503 });
  if (!allowed(req)) return Response.json({ error: 'unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    if (JSON.stringify(body).length > 4_000_000) return Response.json({ error: 'too large' }, { status: 413 });
    await getStore('student-os').setJSON('workspace', body);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ enabled: false }, { status: 503 });
  }
}
