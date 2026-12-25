# Editor konten admin, video, dan gaya tulis

## Editor teks manual
`web/src/admin/MdEditor.tsx` menggantikan kolom Markdown biasa. Toolbar: tebal, miring, H2, H3, daftar, kutipan, kode, tabel, garis, tautan, gambar, video, kerangka, dan pemeriksa gaya. Mode Tulis, Pratinjau, dan Berdampingan (layar lebar). Ctrl+B, Ctrl+I, Ctrl+K berlaku di kolom tulis. Ini editor Markdown dengan toolbar, bukan contenteditable.

## Draf dan penyuntingan bersamaan
- Tulisan yang belum disimpan dicatat di peramban admin (30 hari). Saat konten dibuka lagi, admin memilih **Pulihkan** atau **Buang**; draf tidak dipasang sendiri.
- Pindah menu atau menutup halaman bertanya dulu bila ada perubahan.
- Bila admin lain sudah menyimpan konten yang sama, penyimpanan ditahan. Pilihannya **Muat versi terbaru** atau **Timpa dengan tulisan saya**.
- Uji: `npm run test:admin:e2e`.

## Jenis konten
Saat membuat artikel atau panduan baru, pilihan Jenis konten (Artikel atau Tutorial/Panduan) tampil di atas formulir. Berpindah jenis memindahkan judul, isi, sampul, SEO, kategori, dan aplikasi terkait sebagai draf di entitas lain. Tidak ada kolom baru di D1. Kerangka tulisan ada di `web/src/admin/kerangka.ts`.

## Gambar dan video
- Gambar: dipilih dari Pustaka Media (harus public), teks alternatif wajib. Sintaks `![alt](media/... "keterangan")`.
- Video: `@[video](tautan "keterangan")`. Hanya YouTube dan Vimeo yang dikenali (`parseVideo` di `shared/md.ts`, ID divalidasi ketat). Tampil lewat `youtube-nocookie.com` atau `player.vimeo.com`.
- CSP: halaman publik memakai `frame-src 'none'`. Halaman yang memuat video diberi header internal `X-Rd-Video` oleh `worker/public.ts`; `worker/security.ts` lalu mengizinkan kedua host itu saja dan menghapus header sebelum respons keluar. Pratinjau admin tidak memuat iframe.

## Gaya tulis
`shared/gayaTulis.ts` berisi daftar frasa klise (`KLISE`), pemeriksa `periksaKlise`, dan blok aturan `ATURAN_GAYA` yang masuk ke prompt Prompt Studio. Pemeriksa dipakai di editor (tombol Gaya), Prompt Studio, dan laporan impor AI. Tambah pola baru lewat fungsi `k(...)`. Uji: `npm run test:gaya`.

## Learning Media Studio
Memakai `buildMateriHtml` dengan tipe `UnitMateri` dan `IdentitasMateri` (tanpa data RPP atau ATP). `SlideEditor` menerima `mandiri` dan `labelReset` agar teks khusus RPP tidak muncul. Editor dimuat malas dengan skeleton.

## Halaman baca artikel dan panduan

Markup di `worker/public.ts` (detail artikel dan panduan) dengan bantuan `worker/bacaan.ts`; gaya di `web/public/edu.css` (kelas `.baca-*`, `.kutip`, `.bagikan`, `.kb`).

- **Kepala:** sampul di kiri, judul, ringkasan bergaya kutipan, tanggal, dan tombol bagikan di kanan. Sampul tidak dipotong. Sampul mendatar mendapat kolom lebih lebar; di ponsel diletakkan di atas judul. Tanpa sampul, kutipan melebar. Kotak kutipan mengambil kolom Ringkasan, jadi isi Ringkasan dengan satu atau dua kalimat yang kuat.
- **Isi:** lebar baris maksimal 680 px, huruf sekitar 18 px. Gambar di dalam isi dibatasi 75% tinggi layar.
- **Daftar isi** muncul bila ada minimal tiga subjudul: di samping pada layar lebar, sebelum isi pada tablet dan ponsel. Bila penulis memulai subjudul dari `##` atau `###`, tingkatnya dinaikkan saat ditampilkan supaya urutan judul benar untuk pembaca layar.
- **Terbaru dan terkait:** terkait berisi maksimal tiga tulisan sekategori; terbaru maksimal tiga dan tidak mengulang yang terkait. Bagian yang kosong tidak tampil. Beban: satu pembacaan database tambahan (maksimal 6 baris) setiap halaman disusun ulang.
- **Bagikan:** Salin tautan, WhatsApp, Facebook, Telegram, dan X berupa tautan biasa tanpa skrip pihak ketiga. `web/public/js/bagikan.js` menampilkan tombol Salin dan, di layar sentuh yang mendukung, tombol Bagikan yang membuka menu perangkat.

Uji: `npm run test:bacaan:e2e`.
