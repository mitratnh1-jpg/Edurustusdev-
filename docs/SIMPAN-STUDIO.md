# Menjaga pekerjaan guru di studio

Data studio Free tersimpan di peramban guru. Aturan di bawah ini mencegah pekerjaan hilang tanpa sepengetahuan guru.

## Dua tab

`web/public/dua-tab.js` memasang `window.EDU_TAB` (Quiz, Worksheet, Assessment, dan Learning Media Studio). Tab yang menyimpan memberi kabar lewat `BroadcastChannel('edu-berkas')`. Tab lain yang membuka berkas sama menahan penyimpanan dan menampilkan pilihan **Muat ulang** atau **Pakai versi tab ini**.

- Membuka tab kedua saja tidak mengubah apa pun. Penyimpanan hanya dikabarkan bila isinya berbeda.
- Setiap jalur simpan wajib memeriksa `EDU_TAB.ditahan(kunci)` dulu, termasuk simpan saat halaman ditutup.
- React memakai pembungkus `web/src/lib/duaTab.ts`.

## Lesson Planner

`web/src/perangkat-ajar/workflow/suntingan.ts` menggabungkan tiga versi dokumen: hasil susunan lama, suntingan guru, dan hasil susunan baru. Bagian yang disunting guru dipertahankan, bagian lain mengikuti tabel atau identitas baru.

- Baris dan modul boleh punya `kunci` tetap. Data lama tanpa `kunci` memakai kunci dari judul, jadi slide dan tautan lama tetap terhubung.
- Unggah berkas, hapus tabel, dan muat contoh bertanya dulu bila sudah ada rencana. Sesudahnya tersedia **Urungkan** selama 15 detik.
- Berkas tanpa kolom rencana (misalnya daftar murid) ditolak dan rencana lama tidak berubah.

## Assessment Studio

Soal dan baris Data Master berpasangan lewat nomor. Menghapus satu nomor menghapus pasangannya, lalu keduanya dinomori ulang. Soal tanpa pasangan tampil kosong di kartu soal, tidak meminjam baris pertama. Kisi-kisi ringkas memuat semua indikator dalam kelompoknya beserta nomor soalnya.

## Cadangan

- Quiz Studio memulihkan berkas **Cadangkan semua**. Worksheet Studio memulihkan lembar dan rekap.
- Isi yang sama dilewati. Isi berbeda ditanyakan: OK mengganti, Batal menyimpan salinan.
- Berkas rusak dijawab dengan kalimat biasa (`web/src/lib/berkas.ts`), tanpa pesan galat mentah.

## Game Studio

Isi editor dicatat selama guru mengetik, jadi **Pratinjau** tidak mengosongkannya. Meninggalkan editor (Batal, Kembali, pindah tab, tombol kembali peramban, tutup halaman) bertanya dulu bila ada perubahan. Draf ini belum disimpan permanen; guru tetap harus menekan Simpan Game. Panel pembuka permainan punya tombol **Keluar dari permainan**.

## Naskah terpisah per akun

Berlaku di `/akun/`, pintu semua studio PRO (`web/src/akun/naskah.ts`).

- Naskah studio di perangkat punya pemilik (`edu.naskah.pemilik`). Naskah lama yang belum bertanda menjadi milik akun pertama yang masuk.
- Saat akun lain masuk di peramban yang sama, naskah, tautan murid, dan bank soal pemilik sebelumnya dipindahkan ke lemari `edu-naskah-akun` (IndexedDB). Isinya kembali saat pemiliknya masuk lagi.
- Pemindahan yang terputus dilanjutkan pada pembukaan berikutnya. Isi lemari baru dihapus sesudah naskah terpasang kembali.
- Bila peramban menolak pemindahan, studio tidak dibuka dan guru diberi tombol **Coba lagi**.
- **Keluar** menawarkan dua pilihan bila ada naskah: simpan di perangkat ini, atau hapus (untuk komputer bersama). Data Hadir dan cadangan cloud tidak ikut terhapus.
- Bila akun keluar tanpa menghapus, naskahnya masih bisa dibuka lewat versi Free di peramban itu sampai akun lain masuk.
- Kunci simpan baru di studio harus ditambahkan ke `AWALAN` atau `BASIS` di `naskah.ts`.

## Uji

`npm run test:suntingan` (penggabungan RPP) dan `npm run test:simpan:e2e` (peramban). Naskah per akun: `node tests/e2e-naskah-akun.mjs` (bagian dari `npm run test:akun:e2e`).
