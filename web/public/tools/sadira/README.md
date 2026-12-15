# SADIRA — Sistem Antrean Digital Pengambilan Rapor

SADIRA berjalan sebagai Google Apps Script + Google Sheets milik guru atau sekolah. Rutusdev Edu menyediakan katalog, panduan, konfigurasi launcher lokal, dan cara berbagi URL/QR; data antrean tidak disimpan pada server Rutusdev Edu.

## Konsep multi-instance

Setiap guru atau sekolah membuat deployment dan Spreadsheet sendiri. Misalnya Guru A memakai Apps Script dan Sheet A, sementara Guru B memakai Apps Script dan Sheet B. Keduanya membuka Rutusdev Edu → Tools → SADIRA, lalu menyimpan URL masing-masing dengan nama konfigurasi yang mudah dikenali.

Rutusdev Edu hanya menyimpan nama konfigurasi dan URL deployment di `localStorage` browser pada perangkat yang dipakai. Daftar tersebut tidak terikat akun Rutusdev Edu, tidak tersinkron antargawai, dan tidak mengandung PIN guru. Orang tua membuka URL Web App dari sekolah melalui QR atau tautan; mereka tidak perlu memakai akun Rutusdev Edu.

## Isi proyek

- `Code.gs` — backend, setup sheet, otentikasi guru, antrean, dan status.
- `Index.html` — antarmuka wali murid dan wali kelas.
- `/tools/sadira/` di Rutusdev Edu — launcher multi-instance, panduan, serta QR dan berbagi tautan yang diproses di browser.

## Persiapan setiap deployment

1. Buat Google Spreadsheet baru menggunakan akun Google sekolah/guru yang berwenang. Buat satu file per deployment agar data sekolah tidak bercampur.
2. Buka **Ekstensi → Apps Script** dari Spreadsheet tersebut.
3. Ganti isi `Code.gs` dengan berkas `Code.gs` pada halaman SADIRA.
4. Tambahkan file HTML bernama **Index** (tanpa ekstensi di dialog Apps Script), lalu tempel isi `Index.html`.
5. Atur zona waktu proyek: **Project Settings → Time zone → Asia/Jakarta**. Simpan proyek.
6. Dari editor Apps Script, jalankan fungsi `setupSADIRA_()` satu kali dan setujui izin Google. Empat sheet dibuat: Pengaturan, Kelas, Guru, dan Antrean.
7. Isi sheet `Pengaturan`: `NAMA_SEKOLAH`, `KODE_KEGIATAN`, `TANGGAL_KEGIATAN`, `PENDAFTARAN_AKTIF` (`YA` atau `TIDAK`), dan `BATAS_ANTREAN_HARIAN`. Batas awal adalah 500 tiket per hari untuk seluruh kelas pada deployment tersebut; sesuaikan berdasarkan kapasitas acara sebelum pendaftaran dibuka. Nilai yang diterima adalah bilangan bulat 1–100000; nilai kosong/tidak valid kembali ke 500. Gunakan kode kegiatan unik minimal 6 karakter dan bagikan hanya kepada wali murid di lokasi.
8. Untuk deployment lama, jalankan kembali `setupSADIRA_()` dari editor setelah mengganti `Code.gs`; pengaturan yang sudah ada dipertahankan dan batas harian ditambahkan jika belum ada.
9. Tambahkan kelas dan guru. Fungsi administrasi `tambahKelas_`, `tambahGuru_`, `ubahKodeKegiatan_`, dan `setPendaftaranAktif_` dijalankan dari editor Apps Script oleh pengelola.
10. Bila memakai fungsi pembungkus data awal, beri nama yang berakhiran `_`, misalnya `isiDataAwal_()`, jalankan sekali dari editor, lalu hapus fungsi pembungkus beserta PIN dari kode setelah selesai.
11. Deploy melalui **Deploy → New deployment → Web app**. Pilih **Execute as: Me**. Atur **Who has access** sesuai kebijakan akun sekolah. Akses publik mungkin dibutuhkan agar wali murid dapat membuka formulir tanpa login; jangan gunakan jika dilarang kebijakan sekolah.
12. Salin URL deployment Google Apps Script yang berakhiran `/exec`.
13. Buka [halaman SADIRA di Rutusdev Edu](https://edu.rutusdev.com/tools/sadira/), pilih **Konfigurasi baru**, beri nama, tempel URL `/exec`, lalu simpan. Ulangi untuk setiap deployment guru/sekolah yang ingin dikelola di browser tersebut.

## Contoh pengisian kelas dan guru

Jalankan fungsi pembungkus sementara dari editor Apps Script, bukan dari halaman publik:

```javascript
function isiDataAwal_() {
  tambahKelas_("X-AKL", "X AKL");
  tambahKelas_("X-TO", "X TO");
  tambahKelas_("X-TJKT", "X TJKT");

  tambahGuru_("guru.akl@sekolah.sch.id", "PIN-UNIK-AKL-2026", "X-AKL");
  tambahGuru_("guru.to@sekolah.sch.id", "PIN-UNIK-TO-2026", "X-TO");
  tambahGuru_("guru.tjkt@sekolah.sch.id", "PIN-UNIK-TJKT-2026", "X-TJKT");
}
```

Ganti contoh dengan data sebenarnya. PIN minimal 8 karakter; gunakan PIN unik yang tidak dipakai pada akun lain. Jalankan fungsi satu kali, lalu hapus wrapper dan PIN yang tertulis di dalamnya. PIN guru disimpan sebagai hash bersalt, bukan teks asli.

Fungsi administrasi sengaja berakhiran `_`. Apps Script tidak mengekspos fungsi tersebut sebagai fungsi yang dapat dipanggil browser melalui `google.script.run`. Jangan menghapus akhiran ini dan jangan membuat fungsi admin baru yang bisa dipanggil publik.

## Penggunaan saat acara

1. Pasang kode QR atau tautan Web App sekolah di area pendaftaran. Launcher Rutusdev Edu membuat kode QR lokal dari URL yang dipilih; URL tidak dikirim ke layanan QR pihak ketiga.
2. Petugas memberikan kode kegiatan kepada wali murid yang sudah hadir.
3. Wali murid memilih kelas, mengisi nama wali dan nama siswa, lalu menyimpan tautan tiket pribadinya.
4. Guru membuka deployment yang sesuai, masuk menggunakan email dan PIN, lalu mengelola antrean kelas yang ditugaskan.
5. Tombol **Muat Ulang** pada dashboard guru dan **Perbarui Status** pada tiket menjalankan pembacaan saat diminta. Versi ini tidak melakukan polling otomatis.
6. Tutup pendaftaran setelah kegiatan selesai. Tetapkan kebijakan retensi, ekspor bila diperlukan, dan hapus data sesuai kebijakan sekolah.

## Pemisahan data dan batasan penyimpanan

- Setiap Apps Script memakai Spreadsheet yang dipilih pengelola deployment tersebut. Konfigurasi satu guru tidak mengubah deployment lain.
- URL deployment hanya disimpan di browser pada perangkat lokal. Berpindah perangkat, browser, atau menghapus data situs berarti URL harus dimasukkan kembali.
- Setiap orang yang memakai browser/perangkat yang sama dapat melihat nama dan URL konfigurasi yang tersimpan. Hapus konfigurasi dari browser bersama setelah selesai.
- Rutusdev Edu tidak menyimpan antrean, nama wali, nama siswa, akun guru, atau PIN. Orang tua/guru menggunakan URL Google Apps Script yang dipilih.
- Kode QR mengandung URL Web App. Bagikan hanya kepada kelompok yang dituju, sesuai kebijakan sekolah.
- Spreadsheet harus tetap privat. Jangan mengirim data sensitif yang tidak diperlukan seperti NIK, alamat rumah, atau nomor telepon.

## Keamanan

- Web App yang dijalankan sebagai pemilik harus ditinjau dan diawasi oleh pengelola data sekolah. Hak akses publik dapat membuat fungsi pendaftaran dan pembacaan data publik dapat diakses siapa pun yang mengetahui URL; terapkan hanya bila diizinkan.
- Akses dashboard guru memeriksa sesi pada setiap operasi, memeriksa status akun dan kelas, membatasi guru pada kelas yang ditetapkan, serta menyimpan sesi di CacheService hingga sekitar 6 jam.
- Login memiliki pembatasan sementara best-effort: lima kegagalan untuk alamat email yang sama dalam jendela lima menit. CacheService bukan rate limiter berbasis IP dan perilakunya mengikuti kuota Google; pengelola tetap harus memakai PIN kuat serta memantau akses.
- Tiket menggunakan token acak panjang. Tautan tiket bersifat pribadi; siapa pun yang memiliki tautan dapat melihat ringkasan tiket tersebut.
- Batas `BATAS_ANTREAN_HARIAN` ditegakkan di server Apps Script dan memakai CacheService untuk menolak pendaftaran lanjutan setelah batas tercapai. Kode kegiatan tetap bukan bukti lokasi yang kuat; siapa pun yang mengetahuinya masih dapat mengirim data palsu hingga batas tercapai. Bagikan hanya di lokasi, pantau pendaftaran, dan tutup setelah acara.
- Teks masukan yang ditulis ke Sheet dinetralkan bila diawali karakter formula agar nama/kode tidak dieksekusi sebagai rumus. Jangan membuat Spreadsheet menjadi publik atau membagikan akses edit kepada wali murid.

## Beban dan kuota

Batas awal 500 tiket per hari per deployment dapat disesuaikan di sheet Pengaturan untuk kapasitas acara. Batas ini menghindari penambahan tanpa batas pada satu hari, tetapi tidak menggantikan verifikasi manusia atau pembatasan per IP. Permintaan dibaca/diproses oleh Apps Script dan Google Sheets milik pemilik deployment. Penggunaan tombol manual mengurangi permintaan latar dibanding polling otomatis, tetapi pembacaan dashboard/tiket dan setiap tindakan antrean tetap memakai kuota Apps Script/Sheets. Implementasi awal membaca baris antrean untuk membuat ringkasan; pantau ukuran Sheet dan kuota, terutama untuk acara besar. Tidak ada polling, cron, atau endpoint tambahan pada server Rutusdev Edu.

## Uji sebelum memakai data nyata

- Coba pendaftaran dari dua ponsel hampir bersamaan dan pastikan nomor tidak ganda.
- Pastikan wali kelas A tidak dapat mengelola antrean kelas B.
- Pastikan tiket hanya dapat dibuka dengan token yang benar.
- Uji panggil berikutnya, panggil ulang, lewati, tandai selesai, dan pendaftaran ditutup.
- Uji URL/QR dari ponsel yang tidak login ke akun pemilik deployment jika akses publik memang dipakai.
- Uji lebar layar ponsel dan koneksi lambat. Siapkan prosedur antrean manual sebagai cadangan.
- Untuk perubahan kode setelah deployment: **Deploy → Manage deployments → Edit → New version → Deploy**, lalu pastikan URL `/exec` yang tersimpan masih sesuai.
