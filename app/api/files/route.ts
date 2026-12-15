import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@netlify/blobs';

export type GraphPersistencePayload = {
  customNodes: { label: string; course: string }[];
  manualEdges: [string, string][];
};

const STORE_NAME = 'student-os-knowledge-graph';
const BLOB_KEY = 'graph-state';

function isAuthorized(req: NextRequest): boolean {
  const requiredPasscode = process.env.APP_PASSCODE;
  if (!requiredPasscode) return true;
  const provided = req.headers.get('x-passcode') || '';
  return provided === requiredPasscode;
}

function getGraphStore() {
  if (process.env.NETLIFY_BLOBS_CONTEXT) {
    return getStore(STORE_NAME);
  }
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN || process.env.NETLIFY_AUTH_TOKEN;
  if (siteID && token) {
    return getStore({ name: STORE_NAME, siteID, token });
  }
  return getStore(STORE_NAME);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const store = getGraphStore();
    const saved = (await store.get(BLOB_KEY, { type: 'json' })) as GraphPersistencePayload | null;
    return NextResponse.json({
      enabled: true,
      customNodes: Array.isArray(saved?.customNodes) ? saved.customNodes : [],
      manualEdges: Array.isArray(saved?.manualEdges) ? saved.manualEdges : [],
    });
  } catch (err) {
    console.error('GET /api/graph error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat data Knowledge Graph dari Netlify Blobs.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<GraphPersistencePayload>;
    const payload: GraphPersistencePayload = {
      customNodes: Array.isArray(body.customNodes) ? body.customNodes : [],
      manualEdges: Array.isArray(body.manualEdges) ? body.manualEdges : [],
    };
    const store = getGraphStore();
    await store.setJSON(BLOB_KEY, payload);
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    console.error('POST /api/graph error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan data Knowledge Graph ke Netlify Blobs.' },
      { status: 500 }
    );
  }
}