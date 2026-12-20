import { getStore } from '@netlify/blobs';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

// Penyimpanan JSON server-side.
// Prioritas: Backblaze B2 (jika B2_* lengkap) -> Netlify Blobs (cadangan).
// Dengan begitu catatan, jadwal, dan deadline ikut tersimpan di Backblaze
// tanpa bergantung pada konfigurasi Netlify Blobs.

type B2 = { s3: S3Client; bucket: string };

function b2(): B2 | null {
  const endpoint = process.env.B2_ENDPOINT;
  const region = process.env.B2_REGION;
  const bucket = process.env.B2_BUCKET_NAME;
  const accessKeyId = process.env.B2_APPLICATION_KEY_ID;
  const secretAccessKey = process.env.B2_APPLICATION_KEY;
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    bucket,
    s3: new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true }),
  };
}

function blobs(name: string) {
  if (process.env.NETLIFY_BLOBS_CONTEXT) return getStore({ name, consistency: 'strong' });
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN || process.env.NETLIFY_AUTH_TOKEN;
  if (siteID && token) return getStore({ name, siteID, token, consistency: 'strong' });
  return getStore({ name, consistency: 'strong' });
}

export function backendName() {
  return b2() ? 'Backblaze B2' : 'Netlify Blobs';
}

export async function readJson<T = unknown>(name: string): Promise<T | null> {
  const client = b2();
  if (client) {
    try {
      const out = await client.s3.send(new GetObjectCommand({ Bucket: client.bucket, Key: `student-os/state/${name}.json` }));
      const text = await out.Body!.transformToString();
      return text ? (JSON.parse(text) as T) : null;
    } catch (e: any) {
      if (e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404) return null;
      throw e;
    }
  }
  return (await blobs(`student-os-${name}`).get('data', { type: 'json' })) as T | null;
}

export async function writeJson(name: string, data: unknown): Promise<void> {
  const client = b2();
  if (client) {
    await client.s3.send(new PutObjectCommand({
      Bucket: client.bucket,
      Key: `student-os/state/${name}.json`,
      Body: JSON.stringify(data),
      ContentType: 'application/json',
    }));
    return;
  }
  await blobs(`student-os-${name}`).setJSON('data', data);
}

export function errMsg(e: unknown) {
  return e instanceof Error ? `${e.name}: ${e.message}` : String(e);
}
