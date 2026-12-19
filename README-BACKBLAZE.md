# Student OS — Backblaze B2

## Penyimpanan file
File dokumen/foto/video menggunakan Backblaze B2 melalui S3-compatible API.
Data aplikasi lain (jadwal, tugas, catatan, keuangan, Knowledge Graph) tetap menggunakan integrasi Netlify Blobs yang sudah ada.

## Environment variables di Netlify
Atur di Site configuration → Environment variables:
- `B2_ENDPOINT`: endpoint S3 untuk region bucket, contoh `https://s3.us-west-004.backblazeb2.com`
- `B2_REGION`: region bucket, contoh `us-west-004`
- `B2_BUCKET_NAME`: nama bucket, contoh `student-os-files`
- `B2_APPLICATION_KEY_ID`: key ID dari Backblaze
- `B2_APPLICATION_KEY`: application key rahasia dari Backblaze
- `APP_PASSCODE`: kode akses workspace Student OS yang sudah digunakan aplikasi

Jangan gunakan awalan `NEXT_PUBLIC_` untuk kredensial B2.

## CORS bucket
Di Backblaze B2 bucket settings → CORS rules, izinkan origin domain Netlify kamu dan localhost untuk development. Allowed operations: `s3_put`, `s3_get`, `s3_head`. Allowed headers: `Content-Type`, `*`. Expose headers: `ETag`. Untuk production, batasi origin ke domain Student OS kamu.

## Batas ukuran
UI Student OS membatasi satu file hingga 1 GB. Upload dilakukan langsung dari browser ke B2 menggunakan URL sementara yang dibuat server, sehingga isi file tidak melewati Netlify Function.

## Menjalankan lokal
`npm install` lalu `npm run dev`. Tambahkan variabel B2 ke `.env.local` bila ingin menguji upload ke bucket B2. Tanpa konfigurasi B2, API file akan menampilkan pesan konfigurasi belum lengkap.
