# Templat cetak RPP dan ATP

Lesson Planner, langkah 4 "Preview & Cetak", punya enam tampilan cetak untuk RPP, ATP, dan Lampiran.

| Templat | Ciri |
|---|---|
| Standar (bawaan) | Tampilan lama dengan kotak judul kuning, tidak berubah |
| Dinas | Hitam putih gaya surat resmi, aman untuk difotokopi |
| Bingkai | Bingkai ganda di setiap halaman, judul di tengah |
| Pita | Judul biru dan pita di setiap bagian, untuk printer warna |
| Ringkas | Garis tipis tanpa blok warna, hemat tinta |
| Nusantara | Hiasan kawung dan warna sogan khas batik |

## Cara kerja

- Isi dokumen sama untuk semua templat. Yang berbeda hanya gaya.
- `rpp/utils/templatCetak.ts` memuat daftar templat dan menyimpan pilihan di perangkat, kunci `rpp-generator:v1:templat-cetak`. Nilai yang tidak dikenal kembali ke Standar.
- `PrintableDocument` memberi atribut `data-templat` pada kertas. Untuk Standar atribut itu tidak dipasang, jadi gaya lama tidak tersentuh.
- Semua gaya ada di `styles/templat-cetak.css`, selalu diawali `.rt-paper[data-templat='…']`.
- Bingkai diulang di tiap halaman dengan elemen `position: fixed` saat mencetak.
- Pilihan tidak dikirim ke server.

## Menambah templat

1. Tambah nama dan keterangan di `TEMPLAT_CETAK`.
2. Tambah gambar kecil di `workflow/PilihTemplatCetak.tsx`.
3. Tulis gaya di `templat-cetak.css`. Untuk warna latar baris judul tabel di mode cetak, pakai `!important` karena aturan cetak lama memutihkannya.
4. Jalankan `npm run test:templat:e2e`. Uji itu memeriksa isi, jumlah halaman, kontras, dan lebar 320 px.

## Mengembalikan

Hapus impor `templat-cetak.css` di `main.tsx` dan bagian "Templat" di `CetakStep.tsx`. Data guru tidak terpengaruh.

## Mencetak di Android

Jendela cetak Android menentukan sendiri kertas dan orientasinya. Bila halaman ikut menetapkan ukuran lain, Chrome mengecilkan dokumen agar muat dan sisa kertas menjadi kosong. Karena itu:

- `cetakAndroid()` di `web/src/lib/appMode.ts` mengenali aplikasi Hadir, peramban Android, dan tablet Android dalam mode situs desktop. Di sana ukuran `@page` menjadi `auto` dan pilihan "Ukuran kertas" diganti keterangan.
- `data-paper` bernilai `android`. Penyesuaian huruf untuk potret memakai `@media print and (orientation: portrait)` di akhir `app.css`; bila aturan `a4-portrait` diubah, samakan juga di sana.
- Pilihan kertas yang tersimpan untuk komputer tidak ditimpa.
- Di aplikasi Hadir, tombol cetak berada tepat di atas dokumen. Di web tetap di bilah bawah.
- Aturan bilah atas ruang kerja PRO di `web/public/edu-head.css` dibatasi `@media screen`, supaya tidak mengalahkan aturan sembunyi saat cetak.
- Uji: `tests/e2e-cetak-ruang.mjs`.
