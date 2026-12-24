# Asisten Rutusdev Edu (chatbot)

Kartu tanya-jawab mengambang dengan logo bot bergaya Rutusdev Edu (kepala lengkung biru seperti logo, mata putih, kotak kuning, antena). Jawaban memakai Workers AI bawaan Cloudflare.

## Letak tombol

| Halaman | Tombol | Kartu muncul |
| --- | --- | --- |
| Halaman publik (`worker/layout.ts`), layar ≤900 px | `button.pill-bot` di pill navbar, menggantikan **Tentang** (Tentang tetap ada di footer besar dan header desktop). Di layar ≤400 px hanya ikon, labelnya tetap terbaca pembaca layar. | di atas pill |
| Halaman publik, layar >900 px | `button.hd-bot` di header, sebelum tombol "Masuk". Pill tersembunyi, jadi hanya satu tombol tampil. | kanan atas, di bawah header |
| Halaman tanpa pill: ketujuh aplikasi (`/tools/*`) dan `/akun/` | `button.bot-fab` mengambang di pojok kanan bawah (`web/public/bot-fab.js`) | di atas tombol mengambang |

- `bot-fab.js` disisipkan oleh `edu-ruang.js` hanya di tingkat atas. Tidak tampil di dalam iframe ruang kerja, di tautan murid (`#…` atau `?…` selain `?mandiri`), dan di `/akun/#app/<slug>` (aplikasi layar penuh).
- Tombol mengambang menepi saat halaman digulir ke bawah dan kembali saat digulir ke atas, supaya tidak menutupi isi. Di layar sampai 480 px ukurannya 48 px. Tombol tetap tampak selama sedang difokus papan ketik atau jendelanya terbuka.
- `/akun/` memuatnya lewat `<script src="/bot-fab.js">` di `web/akun/index.html`.
- Bila ada bilah `fixed`/`sticky` di bawah layar (misalnya bilah langkah ATP–RPP–Materi–Cetak di Lesson Planner), tombol mengambang dinaikkan 12 px di atasnya.
  - Deteksi memakai `elementsFromPoint` di dua titik dekat pojok kanan bawah.
  - Lapisan setinggi layar (modal) dilewati.
  - Dihitung ulang saat gulir (dibatasi `requestAnimationFrame`), saat ukuran layar berubah, dan setelah klik.
  - Saat bilah berhenti di akhir konten, tombol kembali ke pojok.
- `z-index` tombol mengambang 60: di atas bilah aplikasi (40), di bawah modal aplikasi (70). Kartu asisten 80.

## Pemuatan hemat

- Halaman hanya memuat tombol. `bot.css` dan `bot.js` (sekitar 10 KB) diambil saat tombol pertama kali ditekan (`edu.js` atau `bot-fab.js`). `bot-fab.js` memuat `bot.css` lebih awal karena gaya tombol mengambang ada di sana.
- Kartu: judul, tombol X merah, percakapan (`aria-live`), chip topik, kolom tanya, dan tombol hijau **Tanya admin di WhatsApp**.
  - Tautan WA memakai nomor WhatsApp dari Pengaturan situs (`contact_whatsapp`). Bila kosong, atau di halaman tools, dipakai nomor donasi `6283180270019`.
  - Pesannya sudah terisi dengan pertanyaan terakhir.
- Esc atau X menutup kartu, dan fokus kembali ke tombol. Percakapan disimpan di `sessionStorage edu.bot` (12 pesan terakhir) dan hilang saat tab ditutup.
- Jawaban ditampilkan sebagai teks (`textContent`). Hanya jalur internal yang dikenal (`/akun/`, `/apps/`, `/learn/`, `/articles/`, `/donasi/`, `/tools/<app>/`) yang dijadikan tautan, jadi tidak ada sisipan HTML.

## Chip tanpa AI

Empat chip dijawab di peramban tanpa memanggil AI:

- **Apa beda paket Free dan PRO?**
- **Bagaimana cara membayar?**
- **Aplikasi apa saja yang tersedia?**
- **Berapa harga paket PRO?** Ini membaca `GET /api/edu/plans`, yang sudah di-cache di edge, jadi harga selalu sesuai panel admin.

## Endpoint `POST /api/public/bot` (`worker/bot.ts`)

Isi permintaan: `{ q, h }`.
- `q`: 2–400 karakter.
- `h`: riwayat, paling banyak 4 giliran, masing-masing 600 karakter.

Urutan pemeriksaan:
1. Origin harus situs sendiri, JSON, ukuran ≤4 KB.
2. Tanpa binding `AI` → 503 `off`.
3. `RATE_LIMITER_BOT`: 6 pertanyaan/menit per IP → 429.
4. **Cache jawaban** (`caches.default`, 24 jam). Hanya untuk pertanyaan tanpa riwayat.
   - Kunci: SHA-256 dari pertanyaan yang dinormalkan, ditambah versi katalog harga.
   - Pertanyaan umum yang sama dari banyak guru hanya memanggil AI sekali sehari.
   - Ganti harga → versi katalog naik → jawaban lama tidak dipakai.
5. **Batas harian**: satu upsert `edu_kv` `bot:YYYY-MM-DD` (RETURNING), hanya saat cache meleset.
   - Default 400 jawaban AI/hari, bisa diubah dengan variabel `BOT_DAILY`.
   - Bila habis → 429 `quota` dan guru diarahkan ke WhatsApp.
   - Baris penghitung lebih dari 35 hari dihapus oleh cron harian (`eduCleanup`).
6. Workers AI:
   - Model `@cf/meta/llama-3.1-8b-instruct-fast`, bisa diganti lewat variabel `BOT_MODEL`.
   - `max_tokens` 320, `temperature` 0,3.
   - Prompt sistem ringkas berisi fakta situs dan harga dari katalog cache (`plans()` di `worker/edu.ts`), tanpa nama vendor database.
   - Markdown dibuang, jawaban dipotong 1.400 karakter.

## Perkiraan kuota

- Satu jawaban ≈ 700 token masuk + ≤320 token keluar, sekitar 10–15 neuron untuk model 8B fast.
- Kuota gratis Workers AI 10.000 neuron/hari, cukup untuk sekitar 600–900 jawaban.
- Batas 400/hari menjaga pemakaian tetap di dalam kuota gratis. Jawaban dari cache dan chip tidak menghitung neuron.
- Cek pemakaian di dashboard Cloudflare → AI → Workers AI.

## Konfigurasi

- `wrangler.jsonc`:
  - `"ai": { "binding": "AI" }`;
  - rate limiter `RATE_LIMITER_BOT` (namespace 2007, 6/60 detik).
- Opsional (Variables, bukan Secret): `BOT_DAILY`, `BOT_MODEL`.
- Tidak ada API key. Workers AI memakai akun Cloudflare yang sama.
- Uji: `tests/edu.mjs` (bagian bot) dan `tests/smoke.mjs` (tombol di pill dan header).
