# Gaya tampilan slide

Pilihan **Gaya** di editor slide berisi 17 gaya: 5 gaya lama dan 12 gaya tambahan. Berlaku di Learning Media Studio dan Lesson Planner, termasuk hasil ekspor, tautan murid, layar kelas, dan ponsel murid pada sesi langsung.

| Kode | Nama | Ciri |
|---|---|---|
| `neobrutalis` | Neobrutalis | Garis tebal, bayangan keras, warna berani |
| `papan-tulis` | Papan tulis | Papan hijau berbingkai kayu, judul kapur |
| `buku-catatan` | Buku catatan | Kertas bergaris, garis tepi merah, stabilo |
| `komik` | Komik | Titik raster, panel tebal, judul miring |
| `retro` | Retro 70-an | Krem, pita oranye dan toska |
| `majalah` | Majalah | Serif besar, garis halus |
| `neon` | Neon malam | Latar gelap, garis menyala |
| `pastel` | Pastel lembut | Gradasi muda, sudut bulat |
| `cetak-biru` | Cetak biru | Kertas teknik biru |
| `alam` | Alam | Hijau daun, bentuk organik |
| `batik` | Batik Nusantara | Motif kawung, sogan, emas |
| `piksel` | Piksel | Nuansa gim klasik |

## Berkas

- `web/src/perangkat-ajar/materi/utils/gayaDeck.ts`: `GAYA_TAMBAHAN` (nama, warna bawaan, huruf, CSS) dan `CSS_GAYA_DASAR` (aturan bersama untuk semua gaya tambahan).
- `materiHtml.ts`: `GayaDeck`, `WARNA_BAWAAN`, `KELAS_GAYA`, dan `FONT_GAYA` mengambil isinya dari daftar itu. Hanya CSS gaya yang dipilih yang masuk ke berkas slide, jadi ukuran slide lain tidak bertambah.
- `SlideEditor.tsx`: daftar pilihan dibuat dari `GAYA_TAMBAHAN`.

## Menambah gaya

1. Tambah kode di `GayaTambahan` dan satu entri di `GAYA_TAMBAHAN`.
2. Isi token pada `#ax.<kelas>`: `--k` warna garis dan teks kartu (harus gelap), `--lt` teks di atas latar slide, `--bg` latar, `--p --y --t --v --o --g` warna kartu (harus terang), `--ac`/`--at` tombol, `--lw --rd --sh` garis, sudut, bayangan, `--hf`/`--hw` huruf judul, `--nb`/`--nt` bilah navigasi, `--pg` bilah kemajuan.
3. Latar gelap: isi `--lt` dengan warna terang. Kartu tetap terang sehingga soal, tabel, dan ikon tidak perlu aturan khusus.
4. Hiasan di dasar slide memakai `var(--nv)` (tinggi bilah navigasi), karena ponsel murid tidak menampilkan bilah itu.
5. Jalankan `npm run test:gaya-slide`.

Huruf diambil dari Google Fonts seperti gaya lama. Tanpa internet, slide memakai huruf bawaan perangkat. Halaman murid sesi langsung memuat slide di `/tools/pratinjau/`, yang CSP-nya sudah mengizinkan huruf dari `https:`.

Warna latar dan huruf manual tetap menang atas gaya. Peringatan kontras di editor memakai warna bawaan gaya yang dipilih.

## Uji

`npm run test:gaya-slide`: 17 gaya pada lebar 320 dan 1280 px. Yang diperiksa: kontras setiap teks minimal 4,5:1 (3:1 untuk teks besar), tidak meluber, tanpa galat, hanya CSS gaya terpilih yang dimuat, dan daftar pilihan di editor. Kontras dihitung terhadap warna dasar latar, bukan motifnya. Uji satu gaya: `node tests/gaya-slide.mjs --gaya=neon`. Sesi langsung dengan gaya tertentu: `GAYA=neon npm run test:kendali`.
