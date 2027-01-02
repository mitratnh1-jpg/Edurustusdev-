# RPP dan Standar Proses

Dasar: Permendikdasmen Nomor 1 Tahun 2026 tentang Standar Proses. Peraturan ini tidak mewajibkan satu format RPP. Dokumen paling sedikit memuat tujuan, langkah, dan asesmen (Pasal 5). Bagian tambahan di bawah adalah cara aplikasi membantu guru memenuhinya.

| Pasal | Di RPP | Kolom Excel | Field |
|---|---|---|---|
| 3 | f. Saling Memuliakan | Saling Memuliakan | `salingMemuliakan` |
| 8 | 4d. Keselarasan Tujuan, Teknik, dan Instrumen | Keselarasan Asesmen | `keselarasanAsesmen` |
| 9 | g. Suasana Belajar, h. Peran Guru | Suasana Belajar, Peran Guru | `suasanaBelajar`, `peranGuru` |
| 10 | Kegiatan Inti a, b, c; Jurnal Refleksi Murid | Sintaks Inti 1, 2, 3 | `kegiatanInti.merefleksi` untuk tahap ketiga |
| 12 | Kemitraan (Rekan Guru), Pemanfaatan Teknologi | Kemitraan & Orang Tua, Pemanfaatan Nondigital | `rekanGuru`, `pemanfaatanNondigital` |
| 13 | i. Kaitan dengan PKL (SMK, mapel kejuruan) | Kaitan PKL (SMK) | `kaitanPkl` |
| 15, 17, 18, 19 | Dokumen terpisah "Penilaian Proses" | tidak ada | tidak ada |

## Cara kerja

- `rpp/utils/standarProses.ts` menyusun teks saat mencetak. Kolom kosong diisi otomatis, dan teks otomatis tidak disimpan. Kolom berlabel yang hanya terisi sebagian dilengkapi per label.
- Semua field baru opsional. RPP tersimpan dan Excel lama tetap terbaca. Kolom lama "Sintaks Inti 2 (Mengaplikasi & Merefleksi)" masuk ke Mengaplikasi, lalu Merefleksi disusun otomatis.
- RPP lama hasil tombol "Terapkan Opsi Ini" menyimpan Mengaplikasi di bagian Memahami. `tigaPengalaman` membaginya lewat penanda `[Mengaplikasi` dan `[Merefleksi`.
- Keselarasan Asesmen ditulis satu TP per baris: `TP 1 | teknik | instrumen`.
- Di `excelParser.ts`, kolom baru dicocokkan sebelum kolom umum, karena "Pemanfaatan Nondigital" juga memuat kata "digital".
- Kolom baru harus ditambah di urutan yang sama pada `RPP_TEMPLATE_HEADERS`, `RPP_TEMPLATE_WIDTHS`, `PETUNJUK_KOLOM`, `CONTOH_BARIS`, `bangunBarisData`, dan prompt di `ExcelGuideAndAiPromptModal.tsx`.
- Lembar Penilaian Proses ada di `rpp/components/PenilaianProses.tsx`: empat lembar untuk satu semester, tidak ikut di RPP.

## Beban dan pembatalan

Semua berjalan di peramban, tanpa tambahan beban server atau migrasi. Pembatalan: kembalikan commit. Field baru yang sudah tersimpan akan diabaikan oleh versi lama.

## Uji

`node tests/standar-proses.mjs` dan `node tests/e2e-templat-cetak.mjs`.
