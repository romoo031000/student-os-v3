# Student OS

Student OS adalah starter aplikasi produktivitas akademik full-stack dengan Next.js, Netlify Blobs, dan OpenAI. UI responsif mengikuti referensi screenshot Jadwal Kuliah & Tugas dengan tema Dark Premium.

## Fitur yang sudah disiapkan
- Dashboard ringkasan, jadwal hari ini, tugas prioritas, statistik visual.
- Navigasi halaman: Dashboard, Jadwal Kuliah, Kalender Akademik, Tugas & Deadline, Catatan Digital, Dokumen, Ujian, Focus Mode, AI Assistant, Statistik, Notifikasi, Pengaturan.
- Tambah tugas/jadwal/catatan melalui modal; checklist dan hapus tugas.
- Kalender bulanan dan penanda deadline.
- Catatan yang dapat diedit.
- Upload dokumen ke Netlify Blobs (maks. 5 MB per file).
- Pomodoro timer 25/5/15 menit.
- AI chat melalui server API route (API key tidak diekspos ke browser).
- Backup dan restore JSON untuk jadwal, tugas, dan catatan.
- Mode lokal saat dijalankan di komputer; penyimpanan cloud aktif otomatis di Netlify.

## Menjalankan secara lokal
1. Install Node.js 20 atau lebih baru.
2. Ekstrak project, lalu jalankan:
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```
3. Buka http://localhost:3000.
4. Di komputer lokal, data hanya tersimpan di browser. Penyimpanan cloud aktif setelah di-deploy ke Netlify.

## Penyimpanan di Netlify
Data (jadwal, tugas, catatan, keuangan) dan dokumen disimpan di Netlify Blobs, tanpa database eksternal. Di Netlify > Site configuration > Environment variables, tambahkan `APP_PASSCODE` (kode rahasia pilihanmu). Saat pertama membuka aplikasi, kamu akan diminta memasukkan kode itu.

## Mengaktifkan AI Assistant
Tambahkan ke `.env.local`:
```env
OPENAI_API_KEY=YOUR_SECRET_KEY
OPENAI_MODEL=gpt-4.1-mini
```
Restart server. Jangan pernah menaruh secret key di variabel `NEXT_PUBLIC_*` atau mengirimkannya ke browser.

## Catatan implementasi penting
- Starter ini menyediakan fondasi UI dan backend, bukan layanan hosting yang sudah dipublikasikan.
- Statistik sesi fokus perlu disimpan ke tabel `study_sessions` agar grafik menampilkan data aktual. Grafik saat ini diberi label ilustrasi.
- Tambahkan policy Storage sesuai SQL; jangan membuat bucket dokumen menjadi public.
- Lakukan pengujian build dan security review sebelum deployment produksi.

## Deploy

## Penyimpanan permanen di Netlify

Data (tugas, jadwal, catatan, keuangan) disimpan ke **Netlify Blobs** lewat `app/api/data/route.ts`.

1. Di Netlify: Site configuration → Environment variables → tambahkan `APP_PASSCODE` (kode rahasia pilihanmu).
2. Deploy ulang. Saat pertama dibuka, aplikasi meminta kode akses, lalu menyimpan otomatis (lihat label "☁ Tersimpan" di pojok kiri bawah).

Catatan: ini satu workspace untuk satu orang. Jika dua perangkat mengedit bersamaan, perubahan terakhir yang menang.
Saat `npm run dev` di komputer, cloud tidak aktif dan data memakai localStorage.
