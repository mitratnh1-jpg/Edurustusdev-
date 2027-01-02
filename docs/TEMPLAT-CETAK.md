# Templat cetak RPP dan ATP

Lesson Planner, langkah 4 "Preview & Cetak", punya enam tampilan cetak untuk RPP, ATP, dan Lampiran.

| Templat | Ciri |
|---|---|
| Standar (bawaan) | Tampilan lama dengan kotak judul kuning, tidak berubah |
| Dinas | Hitam putih gaya surat resmi, aman untuk difotokopi |
| Bingkai | Bingkai ganda di setiap halaman, judul di tengah |
| Pita | Blok judul biru dengan strip kuning dan pita di setiap bagian, untuk printer warna |
| Ringkas | Garis tipis tanpa blok warna, hemat tinta |
| Nusantara | Hiasan kawung dan warna sogan khas batik |

## Cara kerja

- Isi dokumen sama untuk semua templat. Yang berbeda hanya gaya.
- `rpp/utils/templatCetak.ts` memuat daftar templat dan menyimpan pilihan di perangkat, kunci `rpp-generator:v1:templat-cetak`. Nilai yang tidak dikenal kembali ke Standar.
- `PrintableDocument` memberi atribut `data-templat` pada kertas. Untuk Standar atribut itu tidak dipasang, jadi gaya lama tidak tersentuh.
- Semua gaya ada di `styles/templat-cetak.css`, selalu diawali `.rt-paper[data-templat='…']`.
- Bingkai diulang di tiap halaman dengan elemen `position: fixed` saat mencetak.
- Pilihan disimpan di perangkat. Di ruang kerja PRO, kunci berawalan `rpp-generator:` ikut tersimpan bila guru menyimpan dokumen ke Cloud, jadi templat dan warna kembali saat dokumen dibuka lagi. Tidak ada permintaan tambahan ke server.

## Warna templat (khusus PRO)

Di ruang kerja PRO, di bawah pilihan templat ada "Warna templat": Bawaan, Biru, Toska, Hijau, Jingga, Merah, Merah muda, Ungu, Cokelat, dan Abu-abu. Semua warna bisa dipasang di keenam templat, dan gambar kecil templat ikut berganti warna. Bawaan memakai warna asli tiap templat.

- Daftar warna ada di `WARNA_CETAK` (`rpp/utils/templatCetak.ts`). Tiap warna punya lima nilai: `tegas` untuk judul dan garis, `utama` untuk blok berisi tulisan putih, `muda` untuk baris judul tabel, `lembut` untuk kolom label, `aksen` untuk strip Pita.
- `PrintableDocument` menerima `warna`, memasang atribut `data-warna`, dan mengisi variabel `--w-*` pada kertas. Gaya di `templat-cetak.css` memetakan variabel itu ke tiap templat. Garis tabel Standar dan Dinas tetap hitam; Ringkas tetap tanpa blok warna.
- Motif kawung dibuat ulang oleh `kawung()` karena gambar latar tidak bisa membaca variabel CSS.
- Pilihan tersimpan di `rpp-generator:v1:warna-cetak`. Nilai yang tidak dikenal kembali ke Bawaan. Free tidak menampilkan pilihan ini dan mengabaikan simpanannya (`modePro()` di `CetakStep.tsx`).
- Menambah warna: tambah satu baris di `WARNA_CETAK`. Tulisan putih di atas `utama` dan `tegas`, serta `tegas` di atas `muda`, harus berkontras minimal 4,5:1; uji memeriksanya di layar dan di mode cetak.
- Menghitung halaman di uji: kembalikan media dengan `emulateMedia({ media: null })`. Nilai `'screen'` membuat PDF memakai gaya layar.

## Nama dokumen

Di langkah 4, di bawah pilihan dokumen, guru memilih nama yang dicetak: RPP (bawaan), Perencanaan Pembelajaran, Modul Ajar, RPM, atau Tulis sendiri (paling banyak 60 huruf). Alasannya: Permendikdasmen Nomor 1 Tahun 2026 tentang Standar Proses memakai istilah dokumen perencanaan pembelajaran, sedangkan sekolah memakai nama yang berbeda-beda.

- Yang berganti hanya judul dokumen, judul lembar pengesahan, dan judul lampiran. Isi, menu, dan kolom Excel tetap memakai RPP. Pilihan tidak tampil bila hanya ATP yang dicetak.
- Daftar nama dan penyimpanannya ada di `rpp/utils/namaDokumen.ts`, kunci `rpp-generator:v1:nama-dokumen`. Nilai yang tidak dikenal kembali ke RPP. Tersedia di Free dan PRO.
- Menambah nama: tambah satu baris di `NAMA_DOKUMEN`.
- Mengembalikan: hapus `PilihNamaDokumen` dan `nama` di `CetakStep.tsx`; judul kembali RPP.

## Menambah templat

1. Tambah nama dan keterangan di `TEMPLAT_CETAK`.
2. Tambah gambar kecil di `workflow/PilihTemplatCetak.tsx`.
3. Tulis gaya di `templat-cetak.css`. Untuk warna latar baris judul tabel di mode cetak, pakai `!important` karena aturan cetak lama memutihkannya.
4. Jalankan `npm run test:templat:e2e`. Uji itu memeriksa isi, jumlah halaman, kontras, dan lebar 320 px.

## Mengembalikan

Hapus impor `templat-cetak.css` di `main.tsx` dan bagian "Templat" di `CetakStep.tsx`. Untuk warnanya saja, hapus `warna` dan `onWarna` di `CetakStep.tsx`. Data guru tidak terpengaruh.

## Mencetak di Android

Jendela cetak Android menentukan sendiri kertas dan orientasinya. Bila halaman ikut menetapkan ukuran lain, Chrome mengecilkan dokumen agar muat dan sisa kertas menjadi kosong. Karena itu:

- `cetakAndroid()` di `web/src/lib/appMode.ts` mengenali aplikasi Hadir, peramban Android, dan tablet Android dalam mode situs desktop. Di sana ukuran `@page` menjadi `auto` dan pilihan "Ukuran kertas" diganti keterangan.
- `data-paper` bernilai `android`. Penyesuaian huruf untuk potret memakai `@media print and (orientation: portrait)` di akhir `app.css`; bila aturan `a4-portrait` diubah, samakan juga di sana.
- Pilihan kertas yang tersimpan untuk komputer tidak ditimpa.
- Di aplikasi Hadir, tombol cetak berada tepat di atas dokumen. Di web tetap di bilah bawah.
- Aturan bilah atas ruang kerja PRO di `web/public/edu-head.css` dibatasi `@media screen`, supaya tidak mengalahkan aturan sembunyi saat cetak.
- Uji: `tests/e2e-cetak-ruang.mjs`.
