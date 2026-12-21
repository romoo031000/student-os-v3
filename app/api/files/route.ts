import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX = 5 * 1024 * 1024;
const PREFIX = 'student-os/files/';

const allowed = (req: Request) => {
  const code = process.env.APP_PASSCODE;
  return !code || req.headers.get('x-passcode') === code;
};
const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });
const dec = (v?: string | null) => { try { return decodeURIComponent(v || ''); } catch { return ''; } };
const fail = (where: string, e: unknown) => {
  const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  console.error(where, msg);
  return Response.json({ enabled: false, error: msg }, { status: 503 });
};

function b2() {
  const { B2_ENDPOINT: endpoint, B2_REGION: region, B2_BUCKET_NAME: Bucket, B2_APPLICATION_KEY_ID: accessKeyId, B2_APPLICATION_KEY: secretAccessKey } = process.env;
  if (!endpoint || !region || !Bucket || !accessKeyId || !secretAccessKey) throw new Error('Variabel B2_* belum lengkap');
  return { Bucket, s3: new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true }) };
}

export async function GET(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const { s3, Bucket } = b2();
    const key = new URL(req.url).searchParams.get('key');
    if (key) {
      const out = await s3.send(new GetObjectCommand({ Bucket, Key: PREFIX + key }));
      const data = await out.Body!.transformToByteArray();
      return new Response(Buffer.from(data), {
        headers: {
          'Content-Type': out.ContentType || 'application/octet-stream',
          'Content-Disposition': `attachment; filename*=UTF-8''${out.Metadata?.name || 'file'}`,
        },
      });
    }
    // Maksimal 1000 file per daftar
    const list = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: PREFIX }));
    const files = await Promise.all((list.Contents || []).map(async o => {
      const h = await s3.send(new HeadObjectCommand({ Bucket, Key: o.Key! }));
      const m = h.Metadata || {};
      return { key: o.Key!.slice(PREFIX.length), name: dec(m.name), size: o.Size || 0, type: h.ContentType || '', at: m.at || '', cat: dec(m.cat), ch: dec(m.ch), stage: dec(m.stage) };
    }));
    files.sort((a, b) => b.at.localeCompare(a.at));
    return Response.json({ enabled: true, files });
  } catch (e) {
    return fail('GET /api/files:', e);
  }
}

export async function POST(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const buf = Buffer.from(await req.arrayBuffer());
    if (buf.byteLength > MAX) return Response.json({ error: 'too large' }, { status: 413 });
    const { s3, Bucket } = b2();
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const h = (n: string) => req.headers.get(n) || '';
    await s3.send(new PutObjectCommand({
      Bucket,
      Key: PREFIX + key,
      Body: buf,
      ContentType: h('content-type') || 'application/octet-stream',
      // nilai header dari browser sudah URL-encoded, jadi aman untuk metadata
      Metadata: { name: h('x-filename') || 'file', at: new Date().toISOString(), cat: h('x-category'), ch: h('x-chapter'), stage: h('x-stage') },
    }));
    return Response.json({ ok: true, key });
  } catch (e) {
    return fail('POST /api/files:', e);
  }
}

export async function DELETE(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const key = new URL(req.url).searchParams.get('key');
    if (!key) return Response.json({ error: 'missing key' }, { status: 400 });
    const { s3, Bucket } = b2();
    await s3.send(new DeleteObjectCommand({ Bucket, Key: PREFIX + key }));
    return Response.json({ ok: true });
  } catch (e) {
    return fail('DELETE /api/files:', e);
  }
}