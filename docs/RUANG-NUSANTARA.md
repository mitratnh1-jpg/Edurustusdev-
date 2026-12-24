# Main Bersama Ekspedisi Nusantara dan pilihan misi

Satu-satunya game yang bisa dimainkan bersama adalah Ekspedisi Nusantara. Game lain dimainkan sendiri lewat tautan. Ruang Kelas lama (polling lewat D1) dan turnamen kart sudah dihapus.

## Alur guru dan murid

1. Guru membuat soal di Editor (Kart Racing, Quiz Racing, atau editor soal Ekspedisi Nusantara). Di ruang, soal itu selalu dimainkan di dunia Nusantara 3D.
2. Tab **Main Bersama**: pilih soal, lama ruang (20 sampai 90 menit), centang kelas Hadir, pilih misi, lalu **Buka ruang dan tampilkan kode**.
3. Murid membuka `/ikut` dan memasukkan kode yang diawali huruf N, atau memindai QR. Murid memilih kelas dan nama dari daftar Hadir. Tanpa kelas yang dicentang, murid mengetik nama.
4. Guru menekan **Mulai**. Tiap murid bermain di HP sendiri dan melihat peringkatnya setelah menjawab. Teman tidak tampil sebagai karakter di layar.
5. Guru bisa jeda, lanjutkan, kunci ruang, mengeluarkan murid, dan mengakhiri. Papan menampilkan siapa yang masuk, soal ke berapa, berapa yang tepat, siapa yang lama diam, dan siapa yang terputus.
6. Hasil tersimpan 180 hari: Excel, laporan per soal, dan panel **Masukkan nilai ke Hadir**. Nilai baru masuk Hadir setelah guru menyetujui.

**Tidak ada absen di sini.** Absen hanya dibuat di aplikasi Hadir. Ruang, tautan tugas, dan slide hanya meminjam daftar nama lalu mengirim nilai. Murid yang tidak ikut nilainya tetap kosong, bukan nol.

## Pilihan misi

Id misi: `balap`, `candi`, `sungai`, `laut` (kapal), `pulau`, `gua`, `perut`, `jantung`. Guru memilih satu, beberapa, atau cerita lengkap di Main Bersama, tautan tugas, dan tautan murid biasa (`#ekspedisi`).

- Game mulai langsung di misi pertama yang dipilih dan melompat ke misi berikutnya. Urutannya mengikuti cerita.
- Simpanan misi terpisah dari simpanan cerita pribadi murid, jadi cerita murid tidak tertimpa.
- Soal yang belum keluar di misi ditanyakan di akhir, sehingga nilai dihitung dari semua soal.
- Kode: `misi_guru.gd`, `layar_misi.gd` (Godot), `misiNusantara.ts` dan `PilihMisi.tsx` (halaman guru), `rapikanMisi` di `worker/daftar.ts` (pemeriksaan server). Pilihan misi tidak menambah beban server.

## XP, peringkat, dan nilai

- XP per soal: 100, 75, atau 50 untuk jawaban tepat pada percobaan pertama, kedua, atau berikutnya. Remedial tetap ada dan tidak ada murid yang tersingkir.
- Peringkat: jumlah misi selesai, lalu XP, lalu waktu tercepat, lalu jumlah tepat langsung, lalu urutan masuk.
- Nilai 0 sampai 100 memakai `xpKeNilai` di `nilaiHadir.ts`. Bawaannya XP dibagi XP maksimal. Dua puluh soal berarti 2.000 XP = 100, 1.800 = 90, 1.000 = 50. Guru bisa mengatur nilai terendah, target XP untuk 100, dan kolom tujuan (Formatif, STS, SAS).
- Tautan tugas tetap memakai aturan lama: hanya jawaban pertama yang dinilai.
- Bonus XP penjelajahan tidak dipakai di ruang karena server tidak bisa memeriksanya.

## Arsitektur

- Satu Durable Object `EkspedisiRoom` per ruang (`worker/ekspedisi.ts`, binding `EKSPEDISI_ROOM`, tag migrasi `v3-ekspedisi-room`). Terpisah dari `LiveRoom` milik slide.
- Yang lewat jaringan hanya kejadian penting: masuk, jawaban, misi selesai, dan perintah guru. Posisi kart dan karakter tidak dikirim.
- Kunci jawaban dan pembahasan ada di server sampai jawaban diperiksa. HP murid tidak pernah mengirim skor.
- Setiap murid disimpan sebagai satu baris di Durable Object, jadi HP yang tersambung lagi mendapat keadaan terakhirnya.
- D1 hanya ditulis saat membuat, memulai, dan mengakhiri ruang. Hasil satu sesi adalah satu baris `edu_game_room_hasil`. Bila D1 gagal, hasil dicoba lagi lewat alarm.
- Daftar nama hanya bisa dibaca selama ruang aktif, dan hanya berisi nama, kelas, dan nomor absen.

### Pesan

| Arah | Pesan | Isi |
| --- | --- | --- |
| Murid | `h` | salam: id perangkat, kelas, nama |
| Murid | `j` | jawaban: soal, pilihan, percobaan ke berapa |
| Murid | `m`, `s` | satu misi selesai, semua misi selesai |
| Server ke murid | `sl`, `n`, `pp`, `st`, `end` | keadaan awal, hasil jawaban dan peringkat, peringkat, jeda atau lanjut, papan akhir |
| Guru | `h`, `jeda`, `lanjut`, `ku`, `kick` | salam dengan kunci, perintah |
| Server ke guru | `sg`, `u`, `k`, `end` | keadaan ruang, satu baris murid, murid dilepas, selesai |

### API

- Guru: `GET|POST /api/game/rooms`, `POST /api/game/rooms/:id/start|finish|kunci`, `GET /api/game/rooms/:id/report`.
- Murid: `GET /api/ekspedisi/:kode/daftar` dan WebSocket `/api/ekspedisi/:kode`.

### Pengaman

Kode 6 karakter disimpan sebagai hash. Papan guru memakai kunci acak 32 karakter yang juga disimpan sebagai hash. Kode salah dicatat dan diblokir (`noteMiss`). Ada batas sambungan per jaringan, maksimal 400 karakter per pesan, dan maksimal 25 pesan per 10 detik per murid. Sambungan tanpa salam diputus setelah 5 detik. Nama yang sedang dipakai HP lain ditolak. Misi yang dilaporkan terlalu cepat diabaikan.

## Beban server

Diukur di komputer lokal dengan Durable Object asli (`npm run test:ruang`), 20 soal dan 8 misi per murid:

| Murid | Pesan masuk | Pesan keluar | Tulisan di ruang | Permintaan dihitung | Tengah ms | p95 ms | Ringkasan KB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 126 | 257 | 128 | 15 | 15 | 16 | 1,8 |
| 15 | 376 | 767 | 378 | 37 | 15 | 16 | 5 |
| 30 | 751 | 1.532 | 753 | 71 | 15 | 30 | 10 |
| 40 | 1.002 | 2.043 | 1.003 | 95 | 16 | 31 | 13,3 |

- Kolom "Permintaan dihitung" memakai aturan Cloudflare: 20 pesan masuk dihitung satu permintaan, pesan keluar gratis.
- Sistem lama diperkirakan memakai sekitar 3.600 permintaan untuk kelas 40 murid (catatan lama di `OPERASIONAL.md`).
- Waktu balasan di atas adalah jaringan lokal, bukan internet sekolah.
- Tidak ada polling dan tidak ada heartbeat ke server. `ping` dijawab otomatis tanpa membangunkan ruang, dan ruang tidur bila tidak ada pesan.

### Batas agar tagihan terkendali

- 40 murid per ruang, satu ruang aktif per guru, 90 menit, dan jatah sesi bulanan per paket.
- Batas seluruh situs: 20 ruang per hari (`SESI_HARIAN`). Hitungan terburuk, bila ruang tidak pernah tidur selama 90 menit: 675 GB-detik per ruang. Dikali 20 ruang dan 30 hari hasilnya 405.000 GB-detik, kira-kira sama dengan jatah bulanan paket Workers berbayar (400.000).
- Admin, bagian **Biaya operasional**, **Ruang Nusantara**: matikan fitur, ubah batas harian (0 sampai 1.000), dan lihat pemakaian hari ini. Perubahan terbaca paling lama 30 detik kemudian.

## Uji

- `npm run test:ruang`: aturan ruang dan simulasi 5, 15, 30, 40 murid.
- `npm run test:ruang:e2e`: peramban sungguhan dari halaman guru sampai laporan. Jawaban murid dikirim lewat jembatan halaman, bukan dengan memainkan 3D.
- `npm run test:game`: izin, jatah, batas harian, sakelar admin, dan laporan.
- `bash tests/jalankan.sh misi tugas simpanan` di `nusantara-greenway-3d`: mode misi di dalam game.
- **Belum diuji:** HP murid sungguhan, satu kelas sungguhan, dan jaringan sekolah.
