import { NextRequest, NextResponse } from 'next/server';
import {
  S3Client,
  ListObjectsV2Command,
  ListObjectVersionsCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE = 1024 * 1024 * 1024; // batas aplikasi: 1 GB per file

function authorized(req: NextRequest) {
  const passcode = process.env.APP_PASSCODE;
  return !passcode || req.headers.get('x-passcode') === passcode;
}
function client() {
  const endpoint = process.env.B2_ENDPOINT;
  const region = process.env.B2_REGION;
  const bucket = process.env.B2_BUCKET_NAME;
  const accessKeyId = process.env.B2_APPLICATION_KEY_ID;
  const secretAccessKey = process.env.B2_APPLICATION_KEY;
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('Konfigurasi Backblaze B2 belum lengkap.');
  }
  return {
    bucket,
    s3: new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    }),
  };
}
function encodeMeta(meta: Record<string, unknown>) {
  return Buffer.from(JSON.stringify(meta)).toString('base64url');
}
function decodeMeta(key: string) {
  try {
    const encoded = key.split('/').at(-1) || '';
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}
function errorResponse(error: unknown) {
  console.error('Backblaze B2 API error:', error);
  const message = error instanceof Error ? error.message : 'Terjadi kesalahan penyimpanan.';
  return NextResponse.json({ error: message }, { status: 503 });
}

// GET tanpa key: daftar file. GET dengan key: arahkan ke URL unduhan sementara.
export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { s3, bucket } = client();
    const key = req.nextUrl.searchParams.get('key');
    if (key) {
      const meta = decodeMeta(key);
      const url = await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(String(meta.name || 'file'))}`,
        }),
        { expiresIn: 300 }
      );
      return NextResponse.redirect(url, 302);
    }

    const files: Array<Record<string, unknown>> = [];
    let ContinuationToken: string | undefined;
    do {
      const page = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: 'student-os/files/', ContinuationToken }));
      for (const item of page.Contents || []) {
        if (!item.Key) continue;
        const meta = decodeMeta(item.Key);
        files.push({
          key: item.Key,
          name: meta.name || item.Key.split('/').at(-1),
          size: Number(item.Size || 0),
          type: meta.type || '',
          at: meta.at || item.LastModified?.toISOString() || '',
          cat: meta.cat || '',
          ch: meta.ch || '',
          stage: meta.stage || '',
        });
      }
      ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (ContinuationToken);

    files.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return NextResponse.json({ enabled: true, files }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    return errorResponse(error);
  }
}

// POST: minta URL upload sementara. File diunggah langsung dari browser ke B2,
// sehingga ukuran file tidak melewati batas request Netlify Functions.
export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const name = String(body.name || 'file');
    const size = Number(body.size || 0);
    const type = String(body.type || 'application/octet-stream');
    if (!Number.isFinite(size) || size <= 0 || size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Ukuran file maksimal 1 GB.' }, { status: 413 });
    }
    const { s3, bucket } = client();
    const meta = {
      name,
      size,
      type,
      at: new Date().toISOString(),
      cat: String(body.cat || ''),
      ch: String(body.ch || ''),
      stage: String(body.stage || ''),
    };
    const key = `student-os/files/${Date.now()}-${crypto.randomUUID()}/${encodeMeta(meta)}`;
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: type }),
      { expiresIn: 900 }
    );
    return NextResponse.json({ ok: true, key, uploadUrl, headers: { 'Content-Type': type } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const key = req.nextUrl.searchParams.get('key');
    if (!key || !key.startsWith('student-os/files/')) {
      return NextResponse.json({ error: 'Key file tidak valid.' }, { status: 400 });
    }
    const { s3, bucket } = client();

    // Backblaze B2 buckets are versioned. DeleteObject without VersionId
    // only creates a hide/delete marker, leaving older versions in storage.
    // Permanently remove every version and delete marker for this exact key.
    let KeyMarker: string | undefined;
    let VersionIdMarker: string | undefined;
    const versionsToDelete: string[] = [];

    // Collect every version first; deleting while paging can shift page cursors.
    do {
      const page = await s3.send(new ListObjectVersionsCommand({
        Bucket: bucket,
        Prefix: key,
        KeyMarker,
        VersionIdMarker,
      }));

      for (const item of page.Versions || []) {
        if (item.Key === key && item.VersionId) versionsToDelete.push(item.VersionId);
      }
      for (const item of page.DeleteMarkers || []) {
        if (item.Key === key && item.VersionId) versionsToDelete.push(item.VersionId);
      }

      KeyMarker = page.IsTruncated ? page.NextKeyMarker : undefined;
      VersionIdMarker = page.IsTruncated ? page.NextVersionIdMarker : undefined;
    } while (KeyMarker || VersionIdMarker);

    // Hapus semua versi sekaligus dalam satu permintaan (jauh lebih cepat daripada satu per satu).
    // Jika B2 menolak penghapusan massal, jalan cadangan: hapus paralel per versi.
    if (versionsToDelete.length > 0) {
      try {
        const res = await s3.send(new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: versionsToDelete.map((VersionId) => ({ Key: key, VersionId })), Quiet: true },
        }));
        if (res.Errors?.length) throw new Error(res.Errors[0].Message || 'Sebagian versi gagal dihapus.');
      } catch {
        await Promise.all(versionsToDelete.map((VersionId) =>
          s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key, VersionId }))
        ));
      }
    }
    const deletedVersions = versionsToDelete.length;

    // If the object is not version-listed (for example, a bucket/API edge case),
    // issue a normal delete so the visible object is at least hidden.
    if (deletedVersions === 0) {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }

    return NextResponse.json(
      { ok: true, key, deletedVersions },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    return errorResponse(error);
  }
}