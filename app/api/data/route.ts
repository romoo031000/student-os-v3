import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@netlify/blobs';

export const dynamic = 'force-dynamic';

const STORE_NAME = 'student-os-app-data';
const BLOB_KEY = 'app-state';

function authorized(req: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  return !passcode || req.headers.get('x-passcode') === passcode;
}
function store() {
  if (process.env.NETLIFY_BLOBS_CONTEXT) return getStore({ name: STORE_NAME, consistency: 'strong' });
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN || process.env.NETLIFY_AUTH_TOKEN;
  if (siteID && token) return getStore({ name: STORE_NAME, siteID, token, consistency: 'strong' });
  return getStore({ name: STORE_NAME, consistency: 'strong' });
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await store().get(BLOB_KEY, { type: 'json' });
    return NextResponse.json({ enabled: true, data: data || null }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('GET /api/data error:', error);
    return NextResponse.json({ enabled: false, error: 'Gagal memuat data Student OS dari Netlify Blobs.' }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await req.json();
    await store().setJSON(BLOB_KEY, data);
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    console.error('PUT /api/data error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan data Student OS ke Netlify Blobs.' }, { status: 503 });
  }
}