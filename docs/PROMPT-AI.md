# Prompt "Dibantu AI"

Slide (Learning Media Studio dan Lesson Planner), Quiz Studio, dan Worksheet Studio memakai satu pembaca konteks: `web/public/tools/jalur-prompt.js`. Aplikasi tidak memanggil layanan AI. Guru menyalin prompt ke asisten AI pilihannya, lalu menempel jawabannya.

## Alur

1. Guru menulis cerita bebas, misalnya "Praktik ganti kampas rem, berkelompok, 90 menit".
2. `baca()` membaca cerita dan identitas menjadi jalur: bahasa, jenjang, model belajar, permintaan, larangan, waktu, jumlah, dan tautan.
3. `ringkas()` menampilkan "Yang akan disusun: ..." agar guru bisa mengoreksi sebelum menyalin.
4. `arah()` menulis instruksi untuk AI, disesuaikan dengan editor.
5. `keluaran()` menulis aturan satu blok kode tanpa komentar.
6. `bersih()` mengambil isi blok kode saat jawaban AI ditempel di kuis dan LKPD. Slide sudah punya `buangObrolanAI`.

## Aturan pembacaan

- Kata yang didahului "tanpa", "jangan", "bukan", atau "tidak" dianggap larangan.
- Mapel dari kolom identitas menang atas isi cerita. "Penjajahan Inggris" dan "dalam bahasa Indonesia" tidak dianggap mapel bahasa.
- Model yang disebut lebih dulu dalam daftar `MODEL` menjadi model utama, dua berikutnya pendukung.
- Tanpa model: mapel bahasa memakai pajanan, latihan, produksi; mapel lain memakai Pembelajaran Mendalam. Kerja kelompok di mapel bahasa hanya menjadi pendukung.
- Listening aktif otomatis untuk mapel bahasa. Dialog aktif otomatis untuk bahasa asing.

## Kemampuan tiap editor

| Permintaan | Slide | Kuis | LKPD |
|---|---|---|---|
| Listening | `[Dengar]`, `[Dialog]`, `[Soal] ... \| Audio:` dengan suara peramban | Baris `AUDIO: teks \| Bahasa: en-GB` di bawah pertanyaan | Blok `@dengar` (`teks:` dan `bahasa:`); `@media` bila guru memberi tautan |
| Ilustrasi | `[Ilustrasi]` dengan gerak | Gambar diunggah guru | `@draw`, `@photo`, `@image` bila ada tautan |
| Interaksi | `[Jajak]`, `[Terbuka]`, `[Curah]` | Bentuk Tes yang dicentang | Semua jenis blok |

## Menambah model atau elemen

Tambah baris di `MODEL` (nama, pola, enam tahap) atau ubah peta `SLIDE` dan `LKPD`. Elemen baru harus dikenal pembacanya; `npm run test:prompt` memeriksa hal itu untuk semua gabungan. Bila berkas ini berubah, naikkan versi cache di `worksheet-studio/sw.js`.

## Uji

`npm run test:prompt` memeriksa pembacaan konteks, contoh di setiap prompt terhadap pembaca aslinya, pembersihan jawaban, dan layar 320 px serta 1280 px (perlu `npx vite build web` lebih dulu). Uji ini tidak memanggil layanan AI.
