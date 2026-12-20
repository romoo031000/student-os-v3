import { NextRequest, NextResponse } from 'next/server';
import { readJson, writeJson, backendName, errMsg } from '../../lib/jsonStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NAME = 'app-state';

function authorized(req: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  return !passcode || req.headers.get('x-passcode') === passcode;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await readJson(NAME);
    return NextResponse.json({ enabled: true, backend: backendName(), data: data || null }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('GET /api/data error:', error);
    return NextResponse.json({ enabled: false, error: `Gagal memuat data dari ${backendName()}.`, detail: errMsg(error) }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await req.json();
    await writeJson(NAME, data);
    return NextResponse.json({ ok: true, backend: backendName() }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('PUT /api/data error:', error);
    return NextResponse.json({ error: `Gagal menyimpan data ke ${backendName()}.`, detail: errMsg(error) }, { status: 503 });
  }
}
