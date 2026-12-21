import { getStore } from '@netlify/blobs';

// Penyimpanan JSON server-side (jadwal, deadline, catatan) di Netlify Blobs.
// File dokumen disimpan terpisah di Backblaze B2 (lihat api/files/route.ts).

function blobs(name: string) {
  if (process.env.NETLIFY_BLOBS_CONTEXT) return getStore({ name, consistency: 'strong' });
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN || process.env.NETLIFY_AUTH_TOKEN;
  if (siteID && token) return getStore({ name, siteID, token, consistency: 'strong' });
  return getStore({ name, consistency: 'strong' });
}

export function backendName() {
  return 'Netlify Blobs';
}

export async function readJson<T = unknown>(name: string): Promise<T | null> {
  return (await blobs(`student-os-${name}`).get('data', { type: 'json' })) as T | null;
}

export async function writeJson(name: string, data: unknown): Promise<void> {
  await blobs(`student-os-${name}`).setJSON('data', data);
}

export function errMsg(e: unknown) {
  return e instanceof Error ? `${e.name}: ${e.message}` : String(e);
}