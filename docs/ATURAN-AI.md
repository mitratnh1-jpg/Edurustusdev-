# Aturan untuk AI yang mengedit repo ini

Baca seluruh file ini sebelum mengubah apa pun. Aturan berlaku untuk setiap editan, kecuali pemilik repo meminta lain secara eksplisit dalam permintaannya.

## Tampilan dan pengalaman pengguna

1. UI/UX responsif, rapi, sederhana, dan mudah dipakai di semua perangkat (ponsel, tablet, desktop).
2. Tidak ada teks yang keluar dari kartu atau garis pembatas. Gunakan `min-w-0`, `break-words`, `flex-wrap`, atau `truncate` yang disengaja.
3. Tidak ada kartu atau tombol yang tersembunyi atau terpotong di layar sempit. Uji lebar 320 px.
4. Warna harus kontras agar teks mudah dibaca (rasio minimal 4,5:1 untuk teks biasa).
5. Hanya pakai warna yang sesuai tema situs. Warna di luar tema hanya jika diminta.
6. Animasi CSS mengikuti tema utama, kecuali diminta lain.
7. **DILARANG membuat atau memakai logo sparkles** di mana pun: ikon, emoji, SVG, gambar, teks tombol, dan keluaran AI. Termasuk ikon `Sparkles`, `Sparkle`, `WandSparkles`, `Wand2`, `auto_awesome`, emoji bintang berkilau, dan tongkat sihir. Fitur AI dan tombol otomatis memakai ikon yang menjelaskan fungsinya, misalnya `ClipboardPaste` untuk salin-tempel prompt, `RefreshCw` untuk susun ulang, dan `Layers` untuk slide. Pengecualian hanya bintang nilai lima sudut (`Star`) sebagai skor di game. Pakai ikon lain hanya bila dibutuhkan konteks. Pemeriksaan: `npm run check:ikon`, ikut berjalan di `npm run typecheck` dan `npm run deploy`.
8. Layout rapi: jarak atas-bawah antar huruf, kartu, dan bagian tidak boleh terlalu rapat.
9. Dilarang membuat dua tombol dengan fungsi sama dalam satu halaman.
10. Wajib lazy loading dengan skeleton agar pemuatan halaman efisien: komponen berat dimuat dengan `React.lazy` dan `Suspense` yang fallback-nya skeleton (lihat `web/src/perangkat-ajar/Skeleton.tsx` dan `web/src/admin/Skel.tsx`).
11. Panel editor yang panjang harus tertutup secara bawaan dan terbuka hanya saat pengguna menekan tombolnya.
12. Semua modal atau halaman mengambang punya tombol keluar (X) berwarna merah. Pakai `FloatingSheet`. Lapisan yang menutup layar wajib memuat `role="dialog"`, `aria-modal="true"`, dan nama; fokus papan ketik lalu diatur otomatis (`docs/DIALOG-FOKUS.md`). Semua tombol Keluar (log out) dan tombol yang berisiko menghilangkan atau menimpa data (hapus, reset, kosongkan, ubah data, ganti semua, isi ulang dari sumber, pulihkan kuota) juga merah: `rt-btn-danger` (React), `eh-btn eh-danger` (header), `btn danger` (admin dan SADIRA), `btn-danger` (Kit/Quiz, otomatis dari label lewat `Kit.RISKY`), `we-danger` (Worksheet), `qs-danger`, `al-danger`.

## Server, data, dan keamanan

13. Implementasi harus aman: validasi dan escape semua input, jangan menyisipkan HTML mentah dari pengguna atau AI, jangan menaruh rahasia di kode, patuhi CSP dan pemeriksaan di `worker/security.ts`.
14. Jangan membebani server. Hal yang menambah beban (query tanpa indeks, polling, cron, pemrosesan berat di Worker, unggahan besar) wajib dikonfirmasi ke pemilik repo sebelum dibuat. Utamakan pemrosesan di sisi peramban dan cache.
15. Bila perlu migrasi D1: buat `migrations/NNNN_nama.sql` dan sertakan juga `docs/migrasi/NNNN_nama.md` berisi SQL yang sama dalam blok kode beserta langkah menempelkannya manual di console D1 dan cara mengembalikannya.
16. Semua implementasi wajib ramah SEO: `title` dan `meta description` unik, hierarki heading benar (satu `h1`), `alt` pada gambar informatif, `lang="id"`, tautan yang bisa dirayapi, dan sitemap diperbarui bila ada halaman publik baru.

## Kode

17. Jangan menulis komentar di dalam kode. Bila penjelasan diperlukan, tulis di file `.md` di folder `docs/` agar mudah dibaca AI berikutnya.
18. Jangan menambah dependensi baru tanpa alasan kuat dan konfirmasi.
19. Sebelum menyerahkan hasil, jalankan `npm run typecheck`, `npm run test:lesson` (bila menyentuh Lesson Planner), dan `npx vite build web`.

## Format penyerahan

20. Hasil berupa file Zip patch berisi hanya file yang berubah atau baru, dengan struktur folder dari akar repo (bukan terbungkus folder induk).
21. Sertakan perintah Codespace berurutan: unzip, hapus zip, add, commit, push. Contoh:

```
unzip -o NAMA-PATCH.zip && rm NAMA-PATCH.zip && git add -A && git commit -m "pesan commit" && git push
```

22. Jangan menyertakan `npm install` kecuali diminta.
23. Tulis ringkasan perubahan, ada tidaknya migrasi D1, dan dampak beban server di `PETUNJUK-PATCH.md` dalam zip.

## Perlindungan kompatibilitas dan beban kerja

24. Pertahankan arsitektur, framework, dependensi, dan database yang ada. Ubah hanya jika ada alasan teknis yang jelas; jangan menghapus fitur berjalan untuk menyederhanakan kode.
25. Buat perubahan sekecil dan seterukur mungkin. Jaga kompatibilitas data lama, siapkan cara pemulihan/rollback untuk perubahan database, dan jangan mengubah format data tanpa kebutuhan.
26. Jangan menambah library jika kemampuan yang sama sudah tersedia di repo. Jangan memindahkan pemrosesan ke server jika dapat dilakukan dengan aman di browser.
27. Operasi yang berpotensi mahal—termasuk pemrosesan AI, query besar, backup tambahan, polling, dan pekerjaan berkala—harus dijelaskan dampak serta bebannya dan dikonfirmasi kepada pemilik repo sebelum dibuat.
28. Jangan pernah memasukkan API key, token rahasia, password, atau kredensial ke source code, dokumentasi publik, maupun konfigurasi browser yang dapat dibagikan.
29. Setiap perubahan API harus mempertahankan atau memperkuat validasi input, otorisasi, rate limit, dan penanganan error. Jangan mengendurkan kontrol keamanan demi kemudahan.

## Bahasa dan format tampilan

30. Semua teks yang tampil ke guru, murid, atau wali memakai istilah **murid**, bukan "siswa" atau "peserta didik". Nama kolom data lama (misalnya `konteksDekatSiswa`, nilai kategori `Tabungan Siswa`) dan kata kunci pencocokan impor/AI tetap dipertahankan agar data lama tidak rusak; ubah hanya label tampilannya.
31. Semua tanggal yang tampil memakai format Indonesia: tanggal, bulan, tahun (mis. `17 Desember 2026`, `17 Des 2026`, atau `17-12-2026` di tabel dan cetak). Pakai helper `web/src/lib/tanggal.ts` (`tglPanjang`, `tglPendek`, `tglAngka`) atau `toLocaleDateString('id-ID', ...)`. Tanggal tersimpan tetap `YYYY-MM-DD`; tanggal "hari ini" untuk isian memakai `hariIniIso()` (zona perangkat), bukan `toISOString()` yang berzona UTC.
