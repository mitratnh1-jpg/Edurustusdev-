# Iklan: AdSense dan penyedia lain

Semua default **MATI**. Tidak ada iklan, skrip pihak ketiga, atau spanduk persetujuan sampai langkah di bawah dijalankan.

## Urutan aktivasi
1. `npm run d1:migrate` (migrasi `0009_iklan.sql`).
2. **Verifikasi situs**: CMS → Website → isi *ID penerbit AdSense*. Ini memasang `<meta name="google-adsense-account">` di semua halaman dan baris Google di `/ads.txt`. Iklan belum tayang. Lalu daftarkan situs di AdSense.
3. Pastikan ada konten nyata yang cukup (lihat "Syarat konten"). Situs sengaja tanpa konten contoh; AdSense sering menolak situs yang tipis.
4. Setelah disetujui: CMS → **Slot iklan** → buat slot (jalur, penempatan, aktif).
5. CMS → Website → *Iklan: saklar utama* = `aktif`.
6. Mulai dengan `CSP_REPORT_ONLY=1`, buka halaman artikel, periksa konsol untuk pelanggaran CSP, lalu kembalikan ke `0`.

## Tiga jalur
| Jalur | Isi | Skrip pihak ketiga |
|---|---|---|
| `adsense` | ID unit iklan + format | ya (Google), setelah persetujuan |
| `sponsor` | gambar dari Pustaka Media + tautan https, `rel="sponsored"` | tidak |
| `script` | jaringan lain: URL skrip + variabel global JSON opsional | ya, hanya host yang didaftarkan di Website |

Penempatan: `konten-awal`, `konten-tengah`, `konten-akhir`, `samping` (halaman aplikasi), `daftar` (/articles/, /guides/). Satu slot aktif per penempatan (urutan terkecil), maksimum 3 slot per halaman.

## Aturan yang ditegakkan kode
- Hanya artikel/panduan ≥ 300 kata, halaman aplikasi tersedia ≥ 250 kata, daftar ≥ 9 item. Tidak pernah di alat guru, pencarian, kontak, privasi, about, 404, admin, atau cetakan.
- Label "Iklan"/"Bersponsor", ruang disediakan (cegah CLS), slot kosong disembunyikan, dimuat malas.
- Skrip iklan baru dimuat setelah persetujuan (mode `sendiri`); Global Privacy Control dianggap penolakan. Mode `google`: AdSense langsung dimuat dan persetujuan dikelola Google (AdSense → Privasi & pesan); jaringan lain tetap menunggu persetujuan.
- CSP: hanya halaman yang memuat slot berskrip memakai CSP nonce + `strict-dynamic` (pola yang didukung Google; Google tidak menerbitkan daftar domain). Halaman lain tetap CSP ketat. `style-src 'unsafe-inline'` dan `'unsafe-eval'` hanya pada halaman iklan.
- Kebijakan Privasi otomatis memuat bagian iklan dan daftar jaringan yang dipakai. Ada halaman `/terms/` dan `/editorial/`.
- `/ads.txt` dibuat dari Pengaturan. AdSense memeriksa domain utama; bila melaporkan ads.txt tidak ditemukan, sediakan juga di `rutusdev.com/ads.txt`.

## Perlu ditinjau manusia
- Teks `/terms/`, `/editorial/`, dan bagian iklan di `/privacy/`.
- Untuk pengunjung EEA/Inggris/Swiss, Google mewajibkan CMP tersertifikasi. Spanduk bawaan **bukan** CMP TCF. Jika trafik Eropa signifikan, aktifkan Privasi & pesan di AdSense dan pakai mode `google`.
- Jalur `script` tidak diuji terhadap jaringan sungguhan; uji tiap jaringan di staging. Cache HTML publik ±5 menit, jadi perubahan slot tampil dalam beberapa menit.

## ads.txt di domain utama
Berkas `deploy/ads.txt.root-rutusdev.com` adalah isi untuk `https://rutusdev.com/ads.txt` (opsi A: salin isi `https://edu.rutusdev.com/ads.txt`; opsi B: baris `subdomain=edu.rutusdev.com`). Unggah di hosting domain utama; Worker ini hanya melayani `edu.rutusdev.com`.

## Mode persetujuan `otomatis`
Pengunjung EEA/Inggris/Swiss (dari negara yang dilihat Cloudflare lewat `/api/public/region`, tanpa disimpan) memakai pesan privasi Google; pengunjung lain memakai spanduk situs. Aktifkan **Privasi & pesan** di AdSense dan publikasikan pesan GDPR agar jalur EEA bekerja. Spanduk situs bukan CMP TCF.

## Pemeriksaan sebelum mendaftar (Desember 2026)
- Kebijakan Privasi kini punya bagian `#cookie` (penyimpanan lokal, cookie keamanan Cloudflare `__cf_bm`/`cf_clearance`, cookie Masuk dengan Google `g_state`). Baris jaringan iklan di "Pihak ketiga" dan bagian `#iklan` hanya tampil bila iklan aktif, agar privasi tidak mengklaim iklan yang belum tayang.
- Pengaturan di dasbor Cloudflare yang perlu ditinjau manusia:
  - **Browser Cache TTL** menimpa `Cache-Control` HTML menjadi `max-age=14400` (4 jam) pada respons dari cache. Ubah ke *Respect Existing Headers* agar artikel baru dan saklar iklan cepat terlihat pengunjung lama.
  - **JavaScript Detections / Bot Fight Mode** menyisipkan skrip inline yang diblok CSP sehingga setiap halaman mencatat galat konsol. Matikan bila tidak dibutuhkan, atau terima galat itu.
  - **AI Crawl Control** memblok agen AI (ChatGPT-User, Claude-User, Perplexity-User, Google-Agent). Ini mengurangi peluang situs dikutip mesin jawaban AI; buka blok agen pengguna bila ingin terlihat di sana. Googlebot dan Mediapartners-Google tidak terblok.
- Konten: AdSense menilai situs dari isinya. Per 21 Desember 2026 baru ada 5 artikel dan 1 panduan; halaman Tentang (sekitar 190 kata) dan Kontak masih tipis. Tambah artikel orisinal lebih dulu sebelum mendaftar.
- `/ads.txt` masih 404 sampai ID penerbit diisi; itu normal.
