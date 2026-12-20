// Penyimpanan dokumen lokal (IndexedDB) — dipakai otomatis saat Netlify Blobs tidak tersedia (mis. localhost).
export type DocMeta = { key: string; name: string; size: number; type?: string; at: string; cat?: string; ch?: string; stage?: string; local?: boolean };

const DB = 'student-os-docs', STORE = 'files';
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'key' });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const run = async <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open();
  return new Promise<T>((res, rej) => {
    const tx = db.transaction(STORE, mode);
    const q = fn(tx.objectStore(STORE));
    let result: T;
    q.onsuccess = () => { result = q.result; };
    q.onerror = () => rej(q.error || new Error('Operasi IndexedDB gagal.'));
    tx.oncomplete = () => { db.close(); res(result!); };
    tx.onerror = () => { db.close(); rej(tx.error || new Error('Transaksi IndexedDB gagal.')); };
    tx.onabort = () => { db.close(); rej(tx.error || new Error('Transaksi IndexedDB dibatalkan.')); };
  });
};

export const localList = async (): Promise<DocMeta[]> => {
  const all = await run<any[]>('readonly', s => s.getAll());
  return all.map(({ blob, ...m }) => ({ ...m, local: true })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
};
export const localPut = async (f: File, cat?: string, meta?: { ch?: string; stage?: string }) => {
  const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await run('readwrite', s => s.put({ key, name: f.name, size: f.size, type: f.type, at: new Date().toISOString(), cat, ch: meta?.ch, stage: meta?.stage, blob: f }));
  return key;
};
export const localGet = async (key: string): Promise<Blob | null> => (await run<any>('readonly', s => s.get(key)))?.blob ?? null;
export const localDelete = (key: string) => run('readwrite', s => s.delete(key));