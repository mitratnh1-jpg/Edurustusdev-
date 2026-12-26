# Pengingat mengajar di aplikasi Android "Hadir Guru"

Guru menerima notifikasi lokal sebelum jam mengajar, tanpa server dan tanpa push. Setelah terpasang, pengingat tetap jalan saat luring dan saat aplikasi ditutup.

Status: **Tahap 2 selesai di kode** (versi aplikasi 1.1.0, `versionCode` 2). Hasil uji ada di bagian "Yang sudah dan belum diuji".

## Alur untuk guru

1. Buka aplikasi Hadir Guru → **Hadir → menu → Jadwal mengajar** → **Pasang pengingat mengajar**.
2. Aplikasi menampilkan daftar jadwal, pilihan 5, 10, atau 15 menit (bawaan 10), dan peringatan bila pengingat lama akan diganti. Belum ada yang disimpan sebelum **Pasang** ditekan.
3. Android 13 ke atas meminta izin notifikasi. Android 12 ke atas menampilkan tombol **Izinkan alarm tepat waktu** bila izinnya belum ada.
4. Jadwal berubah? Tekan **Pasang pengingat mengajar** lagi. Pengingat lama diganti, tidak digandakan.
5. **Matikan pengingat** menghapus semua alarm dan jadwal dari HP. Jadwal di Hadir tetap ada.

## Jalur data

1. `web/src/lib/pengingat.ts` membuat tautan `intent://reminder?d=<data>#Intent;scheme=hadirguru;package=com.rutusdev.edu.hadir;end`. Untuk mematikan: `intent://reminder?a=mati#Intent;…`.
2. Chrome mengubahnya menjadi `hadirguru://reminder?…` dan membuka `ReminderActivity`.
3. `ReminderData` memeriksa isi, `ReminderActivity` meminta persetujuan, `ReminderScheduler` menyimpan dan memasang alarm, `ReminderReceiver` menampilkan notifikasi.

`<data>` adalah JSON UTF-8 dalam base64url tanpa tanda `=`:

```json
{"v":1,"j":[[1,"07:00","X A","Fisika","R.1"]]}
```

Urutan kolom: hari (1 = Senin), jam mulai, kelas, mapel, ruang. Id, catatan, jam selesai, dan nama murid tidak dikirim. Paling banyak 100 baris (`MAKS_JADWAL`). Kelas kosong dikirim sebagai "Tanpa nama kelas" karena aplikasi menolak kelas kosong.

Tautan memakai `target="_top"` karena Hadir berjalan di dalam iframe `/akun/`. Tanpa itu, iframe yang mencoba membuka skema `intent:` dan bisa ditolak CSP.

## Kapan tombol tampil

`bisaPengingat()`: `isApp()`, user agent Android, dan halaman dibuka dari TWA. `dibukaDariTwa()` di `web/src/lib/appMode.ts` membaca `document.referrer` yang berawalan `android-app://com.rutusdev.edu.hadir`, lalu menyimpannya di `sessionStorage` (`edu.twa`) agar terbaca juga di iframe Hadir. Di peramban biasa, desktop, dan iPhone tombol tidak tampil.

## Data dari luar tidak dipercaya

Situs atau aplikasi lain bisa memanggil skema ini. Karena itu:

- `ReminderData` menolak skema atau host lain, data lebih dari 120.000 karakter, base64 atau JSON rusak, versi selain 1, lebih dari 100 baris, baris yang tidak berisi 5 kolom, hari di luar 1 sampai 7, jam tidak sah, dan teks yang terlalu panjang. Karakter kendali diganti spasi. Satu baris salah berarti semuanya ditolak.
- Tidak ada yang disimpan atau dihapus sebelum guru menekan tombol di layar aplikasi.
- `ReminderReceiver` tidak diekspor. Semua `PendingIntent` memakai `FLAG_IMMUTABLE`.

## Alarm

- Satu alarm per baris jadwal untuk waktu terdekat. Saat berbunyi, alarm minggu berikutnya dipasang.
- Dengan izin alarm tepat: `setExactAndAllowWhileIdle`. Tanpa izin: `setAndAllowWhileIdle`, yang bisa telat saat HP lama tidak dipakai. Layar aplikasi menjelaskan hal ini.
- Alarm disusun ulang setelah HP dinyalakan ulang, aplikasi diperbarui, jam atau zona waktu berubah, izin alarm tepat berubah, dan setiap aplikasi dibuka.
- Bila saat disusun ulang waktu pengingat sudah lewat tetapi jam mengajar belum mulai, notifikasinya langsung ditampilkan. Waktu bunyi terakhir tiap baris dicatat agar pengingat yang sama tidak muncul dua kali.
- Alarm yang telat lebih dari 15 menit setelah jam mengajar mulai tidak ditampilkan.
- Android menghapus alarm bila aplikasi dihentikan paksa. Pengingat kembali setelah aplikasi dibuka dari awal: tutup dulu Hadir Guru dari daftar aplikasi terakhir, lalu ketuk ikonnya. Bila jendela lamanya masih ada, Android hanya memunculkan jendela Chrome itu dan kode pengingat tidak berjalan. Beberapa merek HP juga menghentikan aplikasi latar untuk menghemat baterai; bila pengingat tidak muncul, keluarkan Hadir Guru dari penghematan baterai.

Jadwal dan pilihan menit disimpan di `SharedPreferences` `pengingat` dan dikecualikan dari cadangan Google (`res/xml/backup_rules.xml`, `res/xml/data_extraction_rules.xml`).

## Izin

| Izin | Untuk |
|---|---|
| `POST_NOTIFICATIONS` | Menampilkan notifikasi di Android 13 ke atas. |
| `SCHEDULE_EXACT_ALARM` | Alarm tepat waktu, hanya bila guru mengizinkan di Pengaturan. |
| `RECEIVE_BOOT_COMPLETED` | Memasang ulang alarm setelah HP dinyalakan. |

`USE_EXACT_ALARM` tidak dipakai. `enableNotifications` di `twa-manifest.json` tetap `false`; itu untuk notifikasi web, bukan fitur ini. Sejak versi 1.2.0 layanan `DelegationService` menyala untuk Play Billing, tetapi menolak semua notifikasi web (lihat `docs/play-store.md`).

## Yang sudah dan belum diuji

Otomatis:

- `npm run test:jadwal`: bentuk tautan, isi data, UTF-8, batas 100 baris.
- `npm run test:android`: daftar izin, receiver tidak diekspor, `FLAG_IMMUTABLE`, tanpa jaringan, cadangan, kesamaan versi.
- `node tests/e2e-jadwal.mjs`: kapan tombol tampil dan disembunyikan, lebar 320 px.
- `tests/android-emulator.mjs` di workflow **Android AAB**, emulator Android 7, 14, dan 16: data rusak ditolak, konfirmasi, izin diberikan dan ditolak, pasang dua kali, notifikasi saat aplikasi tertutup, ketuk notifikasi, pembaruan aplikasi, pindah zona waktu, restart, pengingat yang menyusul, dan mematikan pengingat. Di Android 14 dan 16 jalur TWA dari Chrome ikut diuji.

Bagian izin ditolak menunggu proses aplikasi benar-benar tertutup setelah datanya dihapus, lalu membuka layar pengingat paling banyak tiga kali. Tiap percobaan dicatat di log beserta layar yang sedang aktif, dan pemeriksaan galat aplikasi tetap berjalan, jadi kegagalan aplikasi yang sebenarnya tetap terlihat.

Belum diuji: HP sungguhan. Emulator tidak meniru penghematan baterai merek seperti Xiaomi, Oppo, Vivo, dan Samsung.

## Menguji di HP

Syarat: perubahan web sudah di-deploy, karena aplikasi memuat `https://app.edu.rutusdev.com`.

1. GitHub → **Actions** → **Android AAB** → jalankan terbaru → **Artifacts** → unduh `hadir-guru-apk-uji`, lalu ekstrak `app-debug.apk`.
2. Hapus aplikasi Hadir Guru yang terpasang di HP. Tanda tangan APK uji berbeda, dan berubah setiap kali dibuat.
3. Pasang APK, buka **Hadir Guru**, masuk, lalu buka **Hadir → menu → Jadwal mengajar**.
4. Tambah satu jadwal untuk hari ini, sekitar 15 menit dari sekarang.
5. Tekan **Pasang pengingat mengajar**, pilih 5 menit, izinkan notifikasi dan alarm tepat waktu.
6. Tutup aplikasi dari daftar aplikasi terakhir dan kunci HP. Notifikasi harus muncul 5 menit sebelum jam mengajar.
7. Ulangi dengan HP dinyalakan ulang setelah pengingat terpasang.

APK uji menampilkan bilah alamat di atas karena sidik jarinya tidak ada di `assetlinks.json`. Itu wajar.

| Yang terlihat | Kemungkinan sebab |
|---|---|
| Tombol tidak ada | Web belum di-deploy, salinan lama masih dipakai, atau peramban bawaan HP bukan Chrome. Tutup aplikasi, lalu buka lagi. |
| Tombol ditekan tetapi tidak terjadi apa-apa | Chrome menahan tautan `intent:`. Catat versi Chrome dan Android. |
| Play Store terbuka | Aplikasi yang terpasang adalah versi lama. |
| Notifikasi telat atau tidak muncul | Izin alarm tepat belum diberikan, atau penghematan baterai menghentikan aplikasi. |

## Catatan Bubblewrap

`bubblewrap update` membuat ulang isi `android/` dan dapat menimpa perubahan manual: berkas `Reminder*.java`, `LauncherActivity.java`, izin serta komponen pengingat di `AndroidManifest.xml`, `res/`, dan blok tanda tangan di `app/build.gradle`. Setelah menjalankannya, periksa `git diff android/`, kembalikan yang hilang, lalu jalankan `npm run test:android`.
