# Student OS Multi-AI – TypeScript Fix v2

Perbaikan:
- `invoke()` menerima array hasil `normalizeMessage()`, sesuai data yang dibangun di `POST()` dan sesuai parameter seluruh adapter provider.
- Tidak mengubah payload provider, urutan fallback, atau konfigurasi reasoning.

File pengganti:
- `app/page.tsx`
- `app/api/ai/route.ts`

Ganti file di lokasi yang sama pada repository Student OS, lalu commit/push ke GitHub untuk deploy ulang Netlify.
