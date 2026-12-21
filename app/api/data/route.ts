import { readJson, writeJson, errMsg } from '../../lib/jsonStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Jika versi asli file ini memakai nama lain, ganti agar data lama terbaca.
const NAME = 'app-data';

const allowed = (req: Request) => {
  const code = process.env.APP_PASSCODE;
  return !code || req.headers.get('x-passcode') === code;
};
const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });

export async function GET(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    return Response.json({ enabled: true, data: await readJson(NAME) });
  } catch (e) {
    console.error('GET /api/data:', errMsg(e));
    return Response.json({ enabled: false });
  }
}

export async function PUT(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    await writeJson(NAME, await req.json());
    return Response.json({ ok: true });
  } catch (e) {
    console.error('PUT /api/data:', errMsg(e));
    return Response.json({ error: errMsg(e) }, { status: 500 });
  }
}