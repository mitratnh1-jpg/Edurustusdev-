# SADIRA MANDIRI — panduan teknis versi 2.0.0

SADIRA MANDIRI adalah paket instalasi mandiri. Guru memasangnya di akun Google miliknya dengan Google Sheets dan Google Apps Script. Rutusdev Edu menyediakan template dan dokumentasi, tetapi tidak menjadi operator database instalasi tersebut. Data MANDIRI tidak pernah dikirim ke Supabase SADIRA PRO.

## Isi paket

| File di Apps Script | Sumber | Fungsi |
| --- | --- | --- |
| `Code.gs` | [Code.gs](Code.gs) | Validasi, otorisasi guru, sesi, penerbitan nomor dengan LockService, API status |
| `Index` (HTML) | [Index.html](Index.html) | Halaman orang tua dan panel guru yang responsif |
| `Qr` (HTML) | [Qr.html](Qr.html) | Pembuat QR lokal (MIT, Kazuhiko Arase) untuk QR sesi di panel guru |

## Struktur spreadsheet

| Sheet | Kolom |
| --- | --- |
| CONFIG | `key`, `value` dengan kunci `school_name`, `teacher_email`, `timezone`, `app_settings`, `retention_days` |
| CLASSES | `class_id`, `class_name`, `academic_year`, `active` |
| SESSIONS | `session_id`, `class_id`, `date`, `status`, `event_code_hash`, `expires_at`, `last_queue_number`, `max_tickets`, `created_at`, `closed_at` |
| TICKETS | `ticket_id`, `session_id`, `queue_number`, `ticket_token_hash`, `parent_label`, `status`, `created_at`, `updated_at`, `device_hash` |
| EVENTS | `event_id`, `ticket_id`, `event_type`, `timestamp`, `actor`, `session_id` |

`app_settings` berisi JSON, contoh: `{"session_hours":8,"max_tickets":300,"one_ticket_per_device":true}`.

- `session_hours`: masa berlaku QR/sesi bawaan (1–24 jam).
- `max_tickets`: kuota tiket bawaan per sesi (1–2000).
- `one_ticket_per_device`: `true` menolak tiket kedua dari perangkat yang sama selama tiket pertama masih aktif dalam sesi tersebut. Ubah ke `false` bila sekolah mengizinkan satu orang tua mengambil beberapa tiket (misalnya kakak-adik sekelas).

## Instalasi

1. Buat Google Spreadsheet baru dengan akun Google guru/sekolah yang berwenang. Bagikan hanya kepada pihak yang memang perlu mengelola data.
2. Buka **Ekstensi → Apps Script**. Ganti isi `Code.gs`, lalu tambahkan file HTML `Index` dan `Qr` sesuai tabel di atas.
3. Simpan proyek, kembali ke Spreadsheet, lalu muat ulang. Menu **SADIRA** muncul di bilah menu.
4. Jalankan **SADIRA → 1. Inisialisasi / perbarui sheet** dan setujui izin. Fungsi ini sama dengan `initializeApp` pada spesifikasi: membuat sheet, header, dan konfigurasi awal tanpa menghapus data.
5. Isi sheet CONFIG: `school_name`, `teacher_email` (catatan kontak pengelola, bukan alat login), `timezone` (misalnya `Asia/Jakarta`, `Asia/Makassar`, `Asia/Jayapura`), dan `retention_days`.
6. Jalankan **SADIRA → 2. Atur PIN guru**. PIN 8–64 karakter disimpan sebagai hash bersalt di Script Properties, bukan di sheet.
7. Jalankan **SADIRA → 3. Tambah kelas** untuk setiap kelas. Kelas juga dapat dinonaktifkan dengan mengubah kolom `active` menjadi `TIDAK`.
8. Pilih **Deploy → New deployment → Web app**. Atur **Execute as: Me**. Pilih **Who has access** sesuai kebijakan akun sekolah; orang tua tanpa akun Google memerlukan akses *Anyone*. Salin URL berakhiran `/exec`.
9. Buka URL, tekan **Panel guru**, masuk dengan PIN, dan pastikan daftar **Konfigurasi belum lengkap** tidak muncul.
10. Buat sesi uji, tampilkan QR, lalu uji pendaftaran, pemanggilan, penutupan sesi, dan akses dari ponsel orang tua.

## Alur penggunaan

| Tahap | Perilaku |
| --- | --- |
| Persiapan | Guru membuat sesi untuk kelas dan tanggal hari itu dengan masa berlaku dan kuota. |
| QR | Panel guru menampilkan QR yang mengarah ke sesi aktif dengan kode sesi acak 12 karakter. Sheet hanya menyimpan hash kode. |
| Pendaftaran | Orang tua memindai QR, mengisi label opsional (misalnya inisial), menyetujui pemberitahuan privasi, lalu meminta tiket. |
| Penerbitan tiket | Server memvalidasi sesi dan kode, mencegah duplikasi sesuai `one_ticket_per_device`, lalu menaikkan `last_queue_number` di dalam LockService. |
| Pemanggilan | Guru menekan **Panggil berikutnya** atau memanggil tiket tertentu. Hanya satu tiket boleh berstatus dipanggil/dilayani dalam satu sesi. |
| Pembaruan | Orang tua membuka tiket dari tautan pribadi atau daftar tiket di perangkatnya, lalu menekan **Perbarui status**. |
| Penutupan | Guru menutup sesi. Pendaftaran ditolak dan kode QR dihapus. Tiket yang ada tetap dapat dilayani. |

Status tiket: `waiting`, `called`, `serving`, `completed`, `skipped`, `cancelled`. Status sesi: `draft`, `open`, `paused`, `closed`, `expired`. Nomor dimulai ulang per sesi, unik dalam sesi, dan nomor tiket yang dibatalkan tidak dipakai ulang.

## Fungsi server

| Fungsi spesifikasi | Fungsi di Code.gs | Akses |
| --- | --- | --- |
| initializeApp | `initializeApp` (hanya pemilik) dan menu Inisialisasi | Pemilik |
| createSession | `createSession(token, input)` | Guru (PIN) |
| getPublicSession | `getPublicSession(sessionId, code)` | Publik dengan kode sesi |
| createTicket | `createTicket(input)` | Publik dengan kode sesi |
| getTicketStatus | `getTicketStatus(token)` | Pemegang token tiket |
| callNextTicket | `callNextTicket(token, sessionId)` | Guru |
| updateTicketStatus | `updateTicketStatus(token, ticketId, status)` | Guru |
| closeSession | `closeSession(token, sessionId)` | Guru |

Fungsi tambahan: `teacherLogin`, `teacherLogout`, `getTeacherData`, `getSessionDetail`, `setSessionStatus` (jeda/buka lagi). Fungsi berakhiran `_` tidak dapat dipanggil dari browser melalui `google.script.run`.

## Keamanan

- Alamat email yang dikirim browser tidak dipakai sebagai bukti identitas. Panel guru memakai PIN yang hash-nya disimpan dengan salt acak di Script Properties.
- Sesi login guru disimpan di CacheService selama maksimal 6 jam dengan kunci hash token. Mengganti PIN membatalkan semua sesi login.
- Login dikunci 10 menit setelah 10 kegagalan. Karena Apps Script tidak menerima alamat IP, penguncian ini berlaku untuk seluruh deployment; pakai PIN kuat dan jangan bagikan URL panel ke publik bila tidak perlu.
- Token tiket 64 karakter acak; sheet hanya menyimpan hash SHA-256. Kode sesi juga disimpan sebagai hash di sheet; kode mentah hanya ada di Script Properties milik pemilik untuk menampilkan ulang QR dan dihapus saat sesi ditutup atau kedaluwarsa.
- Percobaan kode sesi yang salah dibatasi 30 per 10 menit per sesi; token tiket yang salah dibatasi 60 per 10 menit. Penerbitan tiket dibatasi 60 per menit per sesi.
- Semua input divalidasi di server. Teks yang ditulis ke sheet dinetralkan dari formula injection. Pesan kesalahan tidak menampilkan detail internal.
- Spreadsheet jangan dibuat publik. Data sensitif tidak dikirim melalui URL; tautan tiket hanya berisi token acak.

## Retensi dan cadangan

- **SADIRA → Hapus data melewati masa retensi** menghapus sesi berstatus ditutup/kedaluwarsa yang dibuat lebih lama dari `retention_days`, beserta tiket dan event-nya.
- Cadangkan dengan **File → Buat salinan** atau **File → Download → Microsoft Excel** sebelum menghapus data. Pemulihan dilakukan dengan menyalin baris kembali ke sheet yang sama atau memakai salinan spreadsheet sebagai database baru (jalankan Inisialisasi pada salinan, lalu deploy ulang).
- Pemilik deployment bertanggung jawab atas kuota, akses, cadangan, dan retensi.

## Batasan operasional

Apps Script dan Google Sheets memiliki kuota, batas eksekusi, dan batas konkurensi yang dapat berubah. LockService menjaga nomor tetap unik, tetapi permintaan bersamaan diproses bergiliran sehingga dapat melambat saat ramai. Jalur ini cocok untuk skala kecil hingga menengah. Tidak ada polling otomatis; orang tua dan guru menekan tombol pembaruan saat diperlukan.

## Memperbarui template tanpa menghapus data

1. Cadangkan spreadsheet.
2. Ganti isi `Code.gs`, `Index`, dan `Qr` dengan versi terbaru.
3. Jalankan **SADIRA → Inisialisasi** untuk menambah kolom/konfigurasi baru tanpa menghapus data.
4. **Deploy → Manage deployments → Edit → Version: New version → Deploy** agar URL `/exec` tetap sama.

## Migrasi dari versi 1

Versi 1 memakai sheet `Pengaturan`, `Kelas`, `Guru`, dan `Antrean`. Versi 2 memakai sheet baru sehingga data lama tidak tersentuh. Setelah memasang versi 2: jalankan Inisialisasi, atur PIN, tambah kelas, lalu ekspor sheet lama sebagai arsip. Sheet lama boleh dihapus setelah tidak diperlukan sesuai kebijakan retensi sekolah. Akun guru per email pada versi 1 digantikan satu PIN pengelola per deployment; sekolah dengan banyak wali kelas dapat memasang satu deployment per guru atau memakai SADIRA PRO.

## Uji sebelum dipakai

- Dua ponsel mendaftar hampir bersamaan tidak mendapat nomor sama.
- Sesi yang dijeda, ditutup, atau kedaluwarsa menolak tiket baru.
- Token tiket salah ditolak tanpa menampilkan data tiket lain.
- QR, tombol, dan status terbaca di ponsel lebar 320 px.
- Cadangan spreadsheet dapat dibuka dan dipulihkan.
