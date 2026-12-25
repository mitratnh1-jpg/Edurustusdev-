# Editor slide Lesson Planner: sampul, ikon judul, dan pustaka ikon

## Model data

- `Slide.ikonJudul` (`web/src/perangkat-ajar/materi/utils/materiHtml.ts`): `undefined` berarti ikon otomatis berdasarkan urutan (`IKON_JUDUL_OTOMATIS`), string kosong berarti tanpa ikon, selain itu emoji atau nama ikon pustaka.
- `DeckOpsi.tanpaIkonOtomatis`: mematikan ikon otomatis untuk seluruh deck. Ikon pilihan per slide tetap tampil.
- `DeckOpsi.sampulUnit[kunciUnit]` bertipe `SampulOpsi`: judul, subjudul, ikon, serta penyembunyian logo, label, dan nama sekolah. Tersimpan bersama kunci `deck` di localStorage, dan berlaku per unit.
- Sampul kosong berarti perilaku lama: judul unit, logo sekolah atau topi wisuda, label, dan nama sekolah.
- Ikon sampul tak dikenal diperlakukan sebagai otomatis.

## Render HTML

- `buildMateriHtml` membaca `opsi.sampulUnit[unit.key]` untuk sampul. Judul sampul memakai `h1.big`.
- Judul slide memakai `htmlIkonJudul`. Ikon SVG pustaka memuat `CSS_IKON` otomatis lewat `adaIkonSvgDeck`.
- Semua teks di-escape. Isi SVG hanya berasal dari pustaka tetap di `ikonIlustrasi.ts`.

## Pustaka ikon

- `ikonIlustrasi.ts`: SVG bertema (memakai variabel warna deck) dan kamus nama ke emoji.
- `ikonKatalog.ts`: katalog untuk pemilih ikon, dengan jenjang (SD, SMP, SMA, SMK) dan kategori. Tambah entri emoji di `EMOJI_DATA` dengan format `emoji|nama|kategori|huruf jenjang|kata kunci` (D=SD, P=SMP, A=SMA, K=SMK). Tambah SVG baru di `ikonIlustrasi.ts` lalu daftarkan metadatanya di `SVG_META`.
- Pemilih ikon (`PemilihIkon.tsx`) dimuat malas lewat `PilihIkonField.tsx` dengan skeleton saat chunk dimuat.

## Editor

- Kartu slide dan kartu Sampul tertutup secara bawaan. Satu kartu terbuka pada satu waktu, dikendalikan state `terbuka` di `SlideEditor.tsx`.
- Ilustrasi ikon bergerak: tiap elemen disimpan sebagai `ikon: teks`. Tanpa awalan ikon, ikon dicari otomatis dari teks. Maksimal 5 ikon tampil.
- Editor ilustrasi (`EditorIlustrasiKaya.tsx`): setiap baris `[Ilustrasi] ikon:label > ikon:label | gerak: … | ukuran: … | teks: … | alt: …` di isi slide punya kartu terstruktur di bawah kotak isi. Kartunya tertutup secara bawaan dan otomatis terbuka saat guru menekan "+ Ilustrasi". Ikon dipilih dari pustaka (`PemilihIkonMuat`), teks bisa diubah, urutan bisa digeser, susunannya bisa alur berpanah atau kumpulan, gerak dan ukurannya bisa diatur, ada keterangan dan teks alternatif, dan ilustrasinya bisa dihapus. Data tetap disimpan sebagai baris teks yang sama, sehingga format lama, Excel, dan impor AI tetap cocok. Fungsi murninya `uraiBarisIlustrasi` / `susunBarisIlustrasi` di `slideKaya.ts`. `susunBarisIlustrasi` membuang karakter pemisah (`|`, `>`, `,`, `:` pada nama ikon) dari isian guru. Baris format visual cepat (`scene:`/`subjek:`/`elemen:`) tidak diambil, karena baris itu menjadi visual terstruktur di "Isi slide murid". Editor ini dipakai Lesson Planner dan Learning Media Studio.
- `FloatingSheet` memakai tumpukan agar tombol Escape hanya menutup lembar paling atas.

## Pengujian

`npm run test:lesson` memuat uji sampul, ikon judul, dan katalog di `tests/lesson-planner.mjs`.

## Learning Media Studio (aplikasi mandiri)

Pembuat slide materi yang sama dengan Lesson Planner, berdiri sendiri di `/tools/learning-media-studio/` (kode: `web/src/learning-media-studio/`). Tidak ada kode slide yang disalin: aplikasi ini memakai `SlideEditor`, `buildMateriHtml`, dan parser yang sama. Layar awal menawarkan tiga jalur: prompt AI, tulis dan edit langsung, atau contoh. Data tersimpan di `localStorage` dengan kunci `edu.lms.v1` (terpisah dari Lesson Planner). Tombol "Salin kode Apps Script" memakai `buildMateriAppsScript`, sehingga halaman media dapat dipasang sebagai Aplikasi Web dan nilai murid masuk ke Spreadsheet. Uji: `node tests/learning-media-studio.mjs`. Migrasi D1 `0017` mengaktifkan kartu aplikasi.

## Soal Menjodohkan tarik-tempel (khusus tautan murid PRO)

- Soal **Menjodohkan** di semua slide tampil sebagai kartu jawaban yang ditarik ke kotak di samping soal. Di HP bisa juga ketuk jawaban, lalu ketuk kotaknya.
- Format soal tidak berubah: `Instruksi | True = Benar | False = Salah`.
- Dropdown asli tetap ada di DOM (disembunyikan) sebagai sumber nilai, jadi `periksa()`, penilaian percobaan pertama, dan pengiriman ke guru tidak berubah. Menarik kartu hanya mengisi nilai dropdown itu.
- Satu kotak memuat satu kartu; menaruh kartu ke kotak terisi mengembalikan kartu lama ke baki. Tombol **Periksa** menandai kotak benar (hijau) dan salah (merah); bila belum semua kartu ditempatkan muncul pesan, bukan penilaian.
- Input: Pointer Events (mouse, sentuh, pena), cadangan ketuk kartu lalu ketuk kotak, dan Enter/Spasi pada kartu. Geser slide dinonaktifkan hanya saat jari mulai dari kartu.

## Interaksi Kelas

Baris `[Jajak]`, `[Terbuka]`, dan `[Curah]` menjadi slide Jajak Pendapat, Jawaban Terbuka, dan Curah Pendapat. Panelnya ada di tombol **Bagikan** (PRO, `BagikanSlidePanel.tsx`): pilih **Interaksi Kelas** atau **Slide biasa**, dengan opsi **Tanpa interaksi**. Rincian format, arsitektur, uji, dan laporan biaya ada di `docs/INTERAKSI-KELAS.md`.

## Gaya dan pemeriksa

- Gaya tampilan slide: `docs/GAYA-SLIDE.md`.
- Aturan pemeriksa otomatis, prompt, dan pemecahan slide padat: `docs/PEMERIKSA-SLIDE.md`.
