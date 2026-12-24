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

## Uji

`npm run test:suntingan` (penggabungan RPP) dan `npm run test:simpan:e2e` (peramban).
