# Editor konten admin, video, dan gaya tulis

## Editor teks manual
`web/src/admin/MdEditor.tsx` menggantikan kolom Markdown biasa. Toolbar: tebal, miring, H2, H3, daftar, kutipan, kode, tabel, garis, tautan, gambar, video, kerangka, dan pemeriksa gaya. Mode Tulis, Pratinjau, dan Berdampingan (layar lebar). Ctrl+B, Ctrl+I, Ctrl+K berlaku di kolom tulis. Ini editor Markdown dengan toolbar, bukan contenteditable.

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
