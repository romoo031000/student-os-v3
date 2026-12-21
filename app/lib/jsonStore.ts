import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

// Semua penyimpanan server-side (JSON + dokumen) memakai satu backend: Backblaze B2.
// JSON disimpan di student-os/json/<nama>.json ; dokumen di student-os/files/ (api/files/route.ts).

const PREFIX = 'student-os/json/';

export function b2() {
  const { B2_ENDPOINT: endpoint, B2_REGION: region, B2_BUCKET_NAME: Bucket, B2_APPLICATION_KEY_ID: accessKeyId, B2_APPLICATION_KEY: secretAccessKey } = process.env;
  if (!endpoint || !region || !Bucket || !accessKeyId || !secretAccessKey) throw new Error('Variabel B2_* belum lengkap');
  return {
    Bucket,
    s3: new S3Client({
      endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true,
      maxAttempts: 2,
      // gagal cepat (bukan menggantung sampai function timeout)
      requestHandler: { connectionTimeout: 4000, requestTimeout: 8000 },
    }),
  };
}

export function backendName() {
  return 'Backblaze B2';
}

export async function readJson<T = unknown>(name: string): Promise<T | null> {
  const { s3, Bucket } = b2();
  try {
    const out = await s3.send(new GetObjectCommand({ Bucket, Key: `${PREFIX}${name}.json` }));
    const text = await out.Body!.transformToString();
    return text ? (JSON.parse(text) as T) : null;
  } catch (e) {
    const err = e as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (err.name === 'NoSuchKey' || err.$metadata?.httpStatusCode === 404) return null; // belum pernah disimpan
    throw e;
  }
}

export async function writeJson(name: string, data: unknown): Promise<void> {
  const { s3, Bucket } = b2();
  await s3.send(new PutObjectCommand({
    Bucket, Key: `${PREFIX}${name}.json`, Body: JSON.stringify(data), ContentType: 'application/json',
  }));
}

export function errMsg(e: unknown) {
  return e instanceof Error ? `${e.name}: ${e.message}` : String(e);
}
