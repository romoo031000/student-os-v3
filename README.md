# Student OS

Student OS adalah aplikasi produktivitas akademik berbasis Next.js. Penyimpanan cloud menggunakan **Netlify Blobs saja** tanpa database eksternal.

## Fitur
- Dashboard, jadwal kuliah, kalender akademik, tugas & deadline.
- Catatan digital, dokumen, kegiatan, dan keuangan.
- Upload, unduh, dan hapus dokumen melalui Netlify Blobs (maksimum 5 MB per file).
- Sinkronisasi otomatis data workspace ke Netlify Blobs.
- Backup dan restore data dalam format JSON.
- AI Assistant melalui API server-side (opsional, membutuhkan OpenAI API key).

## Deploy ke Netlify

1. Unggah project ini ke repository GitHub, lalu hubungkan repository tersebut ke Netlify.
2. Netlify akan menggunakan `netlify.toml` dan plugin Next.js untuk membangun aplikasi.
3. Buka **Site configuration → Environment variables**.
4. Tambahkan variabel wajib:
   - `APP_PASSCODE` = kode rahasia yang hanya kamu ketahui. Jangan gunakan contoh di bawah secara langsung.
5. (Opsional) Tambahkan:
   - `OPENAI_API_KEY` = API key OpenAI untuk fitur AI.
   - `OPENAI_MODEL` = `gpt-4.1-mini` atau model yang tersedia pada akun API.
6. Deploy atau trigger **Deploy site** ulang setelah menambahkan environment variables.
7. Buka website. Masukkan `APP_PASSCODE` saat diminta.

**Penting:** tanpa `APP_PASSCODE`, API penyimpanan menolak akses. Ini mencegah workspace terbuka tanpa perlindungan.

## Apa yang disimpan?

- Data tugas, jadwal, catatan, kegiatan, dan keuangan disimpan sebagai satu workspace di Netlify Blobs.
- Dokumen yang diunggah disimpan sebagai blob terpisah di Netlify Blobs.
- Data tetap tersimpan ketika halaman di-refresh atau deploy aplikasi diperbarui. Menghapus site atau store Netlify secara manual dapat menghapus data.
- Aplikasi ini menggunakan satu workspace bersama untuk siapa pun yang memiliki kode akses. Ini bukan sistem akun multi-pengguna.
- Jika beberapa perangkat mengedit data bersamaan, perubahan terakhir yang tersimpan dapat menimpa perubahan sebelumnya. Gunakan fitur Backup secara berkala.

## Menjalankan di komputer lokal

```bash
npm install
cp .env.example .env.local
# Isi APP_PASSCODE di .env.local
npm run dev
```

Saat berjalan di luar Netlify, Netlify Blobs tidak tersedia otomatis sehingga penyimpanan cloud dan upload dokumen tidak aktif. Untuk menguji penyimpanan permanen, deploy ke Netlify.

## AI Assistant (opsional)

Tambahkan `OPENAI_API_KEY` dan `OPENAI_MODEL` di environment variables Netlify. Simpan API key hanya di server; jangan membuat variabel `NEXT_PUBLIC_*` untuk secret.

## Catatan

- Netlify Blobs adalah penyimpanan objek/key-value, bukan database relasional.
- Batas upload yang diterapkan aplikasi adalah 5 MB per file.
- Simpan backup JSON secara berkala sebagai salinan tambahan.


## Tampilan tambahan dari referensi UI

Versi ini menambahkan empat halaman pada sidebar Student OS:
- **Dokumen**: manajemen dokumen, portofolio proyek, kapasitas penyimpanan, dan daftar file tersimpan.
- **Skripsi & Tugas Akhir**: progres bab, sesi bimbingan, referensi, dan checklist milestone.
- **Peta Konsep & Knowledge Graph**: kanvas hubungan konsep yang dapat dipilih, panel rekomendasi, dan pembuatan node.
- **Jadwal Mingguan & Beban**: kalender mingguan, distribusi beban, dan rekomendasi slot belajar.

Jalankan seperti biasa:
```bash
npm install
npm run dev
```
