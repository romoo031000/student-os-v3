import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX = 5 * 1000 * 1000 * 1000; // 5 GB, batas sekali unggah ke B2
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
  return { Bucket, s3: new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED' }) };
}

export async function GET(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const { s3, Bucket } = b2();
    const key = new URL(req.url).searchParams.get('key');
    if (key) {
      const head = await s3.send(new HeadObjectCommand({ Bucket, Key: PREFIX + key }));
      const url = await getSignedUrl(s3, new GetObjectCommand({
        Bucket,
        Key: PREFIX + key,
        ResponseContentDisposition: `attachment; filename*=UTF-8''${head.Metadata?.name || 'file'}`,
      }), { expiresIn: 300 });
      return Response.redirect(url, 302);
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

// Membuat URL sementara; browser lalu mengunggah file langsung ke B2
export async function POST(req: Request) {
  if (!allowed(req)) return unauthorized();
  try {
    const body = await req.json();
    if (!body.name) return Response.json({ error: 'Nama file kosong' }, { status: 400 });
    if (Number(body.size) > MAX) return Response.json({ error: 'File lebih dari 5 GB' }, { status: 413 });
    const { s3, Bucket } = b2();
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const type = body.type || 'application/octet-stream';
    const enc = (v: unknown) => encodeURIComponent(String(v || ''));
    const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({
      Bucket,
      Key: PREFIX + key,
      ContentType: type,
      Metadata: { name: enc(body.name), at: new Date().toISOString(), cat: enc(body.cat), ch: enc(body.ch), stage: enc(body.stage) },
    }), { expiresIn: 6 * 3600 });
    return Response.json({ ok: true, key, uploadUrl, headers: { 'Content-Type': type } });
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