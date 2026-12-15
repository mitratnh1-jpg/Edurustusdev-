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
- `FloatingSheet` memakai tumpukan agar tombol Escape hanya menutup lembar paling atas.

## Pengujian

`npm run test:lesson` memuat uji sampul, ikon judul, dan katalog di `tests/lesson-planner.mjs`.
