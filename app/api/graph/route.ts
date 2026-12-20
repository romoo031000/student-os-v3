import { NextRequest, NextResponse } from 'next/server';
import { readJson, writeJson, errMsg } from '../../lib/jsonStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type GraphPersistencePayload = {
  customNodes: { label: string; course: string }[];
  manualEdges: [string, string][];
};

const NAME = 'graph-state';

function isAuthorized(req: NextRequest): boolean {
  const requiredPasscode = process.env.APP_PASSCODE;
  if (!requiredPasscode) return true;
  const provided = req.headers.get('x-passcode') || '';
  return provided === requiredPasscode;
}
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const saved = await readJson<GraphPersistencePayload>(NAME);
    return NextResponse.json({
      enabled: true,
      customNodes: Array.isArray(saved?.customNodes) ? saved.customNodes : [],
      manualEdges: Array.isArray(saved?.manualEdges) ? saved.manualEdges : [],
    });
  } catch (err) {
    console.error('GET /api/graph error:', err);
    return NextResponse.json({ error: 'Gagal memuat Knowledge Graph.', detail: errMsg(err) }, { status: 500 });
  }
}
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json() as Partial<GraphPersistencePayload>;
    const payload: GraphPersistencePayload = {
      customNodes: Array.isArray(body.customNodes) ? body.customNodes : [],
      manualEdges: Array.isArray(body.manualEdges) ? body.manualEdges : [],
    };
    await writeJson(NAME, payload);
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    console.error('POST /api/graph error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan Knowledge Graph.', detail: errMsg(err) }, { status: 500 });
  }
}