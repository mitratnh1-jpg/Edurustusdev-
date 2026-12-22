# Pengingat mengajar di aplikasi Android "Hadir Guru"

Tujuan akhir: guru menerima notifikasi lokal sebelum jam mengajar, tanpa server, tanpa push, dan tetap jalan saat luring.

Status: **Tahap 1 (uji jalur web ke aplikasi)**. Belum ada pengingat, penyimpanan, izin baru, atau notifikasi. Tahap 2 menunggu konfirmasi hasil uji di HP.

## Jalur data

1. Halaman **Jadwal mengajar** di Hadir membuat tautan `intent://reminder?d=<data>#Intent;scheme=hadirguru;package=com.rutusdev.edu.hadir;end` (`web/src/lib/pengingat.ts`).
2. Chrome mengubahnya menjadi `hadirguru://reminder?d=<data>` dan membuka `ReminderActivity`.
3. `ReminderData` memeriksa lalu menghitung baris. Layar menampilkan jumlahnya saja.

`<data>` adalah JSON UTF-8 dalam base64url tanpa tanda `=`:

```json
{"v":1,"j":[[1,"07:00","X A","Fisika","R.1"]]}
```

Urutan kolom: hari (1 = Senin), jam mulai, kelas, mapel, ruang. Id, catatan, jam selesai, dan nama murid tidak dikirim. Paling banyak 100 baris (`MAKS_JADWAL`).

Tautan memakai `target="_top"` karena Hadir berjalan di dalam iframe `/akun/`. Tanpa itu, iframe yang mencoba membuka skema `intent:` dan bisa ditolak CSP.

## Kapan tombol uji tampil

`isApp()` dan user agent Android. Di `edu.rutusdev.com` dan desktop tombol tidak tampil.

Di Tahap 1 deteksi TWA **sengaja belum dijadikan syarat**, hanya ditampilkan sebagai "Dibuka dari aplikasi Hadir Guru: ya/tidak terdeteksi". Bila dijadikan syarat sekarang dan deteksinya gagal di HP, tombolnya hilang dan penyebabnya sulit diketahui. Di Tahap 2 deteksi ini menjadi syarat.

Deteksi: `dibukaDariTwa()` di `web/src/lib/appMode.ts` membaca `document.referrer` `android-app://com.rutusdev.edu.hadir` saat `/akun/` dibuka, lalu menyimpannya di `sessionStorage` (`edu.twa`) agar terbaca juga di iframe Hadir.

## Data dari luar tidak dipercaya

Situs atau aplikasi lain bisa memanggil skema ini. `ReminderData` menolak skema atau host lain, data lebih dari 120.000 karakter, base64 atau JSON rusak, versi selain 1, lebih dari 100 baris, dan baris yang tidak berisi 5 kolom. Tahap 2 menambah pemeriksaan isi tiap kolom dan layar konfirmasi.

## Menguji di HP

Syarat: perubahan web sudah di-deploy, karena aplikasi memuat `https://app.edu.rutusdev.com`.

1. GitHub → **Actions** → **Android AAB** → jalankan terbaru di branch ini → **Artifacts** → unduh `hadir-guru-apk-uji`, lalu ekstrak `app-debug.apk`.
2. Di HP, hapus aplikasi Hadir Guru yang sudah terpasang. Tanda tangan APK uji berbeda, dan berubah setiap kali dibuat.
3. Kirim APK ke HP, buka, dan izinkan pemasangan dari sumber tersebut.
4. Buka **Hadir Guru** dari ikonnya, masuk, lalu buka **Hadir → menu → Jadwal mengajar**. Akun perlu punya minimal satu kelas, satu murid, dan satu jadwal.
5. Catat tulisan "Dibuka dari aplikasi Hadir Guru".
6. Tekan **Uji kirim jadwal ke aplikasi**.

Berhasil bila muncul jendela "Uji pengingat mengajar" dengan "Diterima N baris jadwal." dan N sama dengan angka di halaman. Setelah **Tutup**, halaman jadwal tampil lagi.

APK uji menampilkan bilah alamat di atas karena sidik jarinya tidak ada di `assetlinks.json`. Itu wajar dan tidak menggagalkan uji.

| Yang terlihat | Kemungkinan sebab |
|---|---|
| Tombol tidak ada | Web belum di-deploy, atau halaman masih memakai salinan lama. Tutup aplikasi dari daftar aplikasi terakhir, lalu buka lagi. |
| Tombol ditekan tetapi tidak terjadi apa-apa | Chrome menahan tautan `intent:`. Catat versi Chrome dan Android. |
| Play Store terbuka | APK yang terpasang adalah versi lama tanpa `ReminderActivity`. |
| "Data jadwal tidak bisa dibaca." | Data rusak di jalan. Catat jumlah barisnya. |
| "tidak terdeteksi" | Rujukan TWA tidak sampai. Tahap 2 perlu cara deteksi lain. |

## Catatan Bubblewrap

`bubblewrap update` membuat ulang isi `android/` dan dapat menimpa perubahan manual: `ReminderActivity` di `AndroidManifest.xml`, blok tanda tangan di `app/build.gradle`, dan berkas di `res/`. Setelah menjalankannya, periksa `git diff android/` dan jalankan `npm run test:android`.

## Uji otomatis

- `npm run test:jadwal`: bentuk tautan, isi data, UTF-8, batas 100 baris.
- `npm run test:android`: `ReminderActivity` terdaftar dan belum ada izin baru.
- `node tests/e2e-jadwal.mjs`: tombol tampil hanya di mode aplikasi Android, termasuk di dalam iframe `/akun/` pada lebar 320 px.
- Workflow **Android AAB** membuat AAB dan APK uji.
