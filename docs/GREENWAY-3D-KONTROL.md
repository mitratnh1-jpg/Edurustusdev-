# Greenway 3D: kontrol, lewati adegan, dan pilihan karakter

Papan ketik, gamepad, dan sentuhan memakai aksi yang sama. Kode permainan hanya membaca nama aksi, tidak pernah membaca tombol langsung.

## Peta tombol

Semua pasangan ada di satu tabel: `PetaTombol.KONTEKS` di `scripts/core/peta_tombol.gd`.

| Aksi | Papan ketik | Gamepad | Sentuh |
|---|---|---|---|
| Belok kart | A/D atau ←/→ | stik kiri, D-pad | stik di layar |
| Gas, rem kart | W/S atau ↑/↓ | RT/A, LT/B | GAS, REM |
| Selip | Spasi | X atau RB | SELIP |
| Kembali ke lintasan (hanya saat balapan) | R | Y | Pengaturan → Kembali ke lintasan |
| Jeda | P lalu Jeda | Start lalu Jeda | Pengaturan → Jeda |
| Jalan | WASD atau panah | stik kiri, D-pad | stik di layar |
| Lompat | Spasi | A | LOMPAT |
| Tombol aksi (Periksa, Naik Perahu) | F atau Enter | X | tombol jingga |
| Kamera | Q/E, PageUp/PageDown | stik kanan, LB/RB | geser sisi kanan layar |
| Gas, rem perahu dan kapal | W/S | RT/LT, stik kiri | GAS, REM (di kapal: LAJU, REM) |
| Buka peta | M | Y | ketuk peta kecil |
| Lewati adegan | Enter | B | tombol Lewati |
| Pengaturan | P | Start | ikon pengaturan |
| Pilih, kembali di menu dan soal | Enter, Escape/Hapus | A, B | ketuk |

- Zona mati stik 0,2. Belokan kart memakai lengkung 1,4 (`DriveInput.KURVA_STIK`), jadi gerakan kecil stik lebih halus.
- Tombol berlaku untuk semua gamepad (`device = -1`).
- Lencana kecil di tombol layar menyebut tombol gamepad atau papan ketik sesuai alat yang terakhir dipakai. Gamepad Sony memakai nama Silang, Bulat, Kotak, Segitiga.
- Kembali ke lintasan menaruh kart di tengah jalan pada titik kemajuan terakhir dan menghadap arah balap. Dulu kart dilempar ke garis start dengan arah lama. Jedanya 1 detik.
- Tombol Kembali ke lintasan hanya tampil saat balapan kart. Saat berjalan kaki tombol itu dulu hanya memindahkan kart yang sedang diparkir, jadi tampak tidak berfungsi.
- Bila gas atau rem ditekan 3 detik tetapi kart tidak bergerak, tombol "Kembali ke lintasan" muncul di atas spidometer selama 8 detik (`TouchControls.tombol_macet`).
- Cara mengemudi dan cara berjalan ditampilkan sekali saja, dicatat sebagai `kendali.kart` dan `kendali.jalan` di simpanan. Isinya mengikuti alat yang dipakai: sentuh, gamepad, atau papan ketik (`PengawasInput.cara_kart()` dan `cara_jalan()`). Hitung mundur pertama menunggu paling lama 7 detik atau sampai gas ditekan.
- **Jeda** (`scripts/ui/jeda.gd`) menghentikan permainan dan menampilkan "Permainan dijeda" dengan satu tombol **Lanjutkan**. Setelah dilanjutkan, tombol yang sama tidak terbaca dua kali (`PengawasInput.LANGKAH_BEKU`).
- Balap perahu memakai pedal **GAS** dan **REM** di layar, sama seperti kart. Perahu tidak melaju sendiri; stik hanya untuk berbelok.
- Menambah aksi: tambahkan satu baris di `KONTEKS`. `tests/smoke_kontrol.gd` menolak aksi tanpa papan ketik atau gamepad, dan tombol yang bentrok dalam satu konteks. `perahu` aktif bersama `jalan`, jadi keduanya diperiksa bersama.

## Fokus panel

`PengawasInput` memegang tumpukan panel. Panel yang butuh pilihan memanggil `daftar(panel, fokus_awal, batal, wajib)`.

- Selama ada panel di tumpukan, kart, karakter, dan perahu tidak membaca kontrol.
- Fokus hanya terlihat saat memakai papan ketik atau gamepad. Sentuhan menghilangkannya.
- Tombol pilih diabaikan 0,35 detik setelah panel terbuka. Tanpa jeda ini, A atau Enter yang masih tertahan langsung menjawab soal.
- Panel `wajib` ikut menahan kontrol begitu terlihat. Panel pengaturan tidak wajib: kalau dibuka dengan sentuhan, permainan tetap bisa dikendalikan.
- B atau Escape menutup panel hanya kalau `batal` diisi. Panel soal tidak mengisinya.

## Lewati adegan

Semua adegan kamera memakai `Adegan` (`scripts/ui/adegan.gd`). Tombol **Lewati** muncul di tengah bawah hanya kalau adegan itu sudah pernah ditonton. Kode adegan disimpan dalam larik `adegan` di simpanan perjalanan. Simpanan lama tanpa larik itu tetap terbaca.

Melewati adegan tidak melompati isinya: kamera langsung ke posisi akhir, soal tetap terbuka, dan kontrol kembali. Adegan baru wajib memakai `await adegan.tunggu(...)` atau `await adegan.tuntas(tween)`, bukan timer sendiri.

## Pilihan karakter

![Enam penjelajah](img/pilih-penjelajah.jpg)

`DaftarKarakter` (`scripts/core/daftar_karakter.gd`) memuat jenjang, nama, model, data kart, dan nada suara. Dua karakter dalam satu jenjang memakai data kart yang sama, jadi tidak ada yang lebih unggul. Tiga lawan selalu berwarna kart lain.

Model murid dan sakelar "Kerudung murid perempuan" dijelaskan di `docs/KARAKTER-MURID.md`. Semua potret dirender dari model 3D.

## Gerak baru

![Salam, tunjuk, lompat](img/gerak-penjelajah.jpg)

`KarakterJalan.lakukan(nama, ke)`:

| Nama | Dipakai saat |
|---|---|
| `salam` | pertama kali menyapa tiap awak kapal |
| `tunjuk` | menemukan titik di candi dan pulau |
| `tersandung` | terkena rintangan di jalan candi atau pulau |

Gerak berhenti begitu murid berjalan lagi, jadi tidak menahan kontrol.

Kesalahan yang pernah terjadi: lengan membuka ke dalam badan, juga saat melompat, karena urutan lengan di model tertukar dengan arah putarnya. `tests/smoke_karakter.gd` sekarang memeriksa arah itu untuk semua karakter.

## Pelatuk di browser

Godot 4.3 versi web mengirim LT dan RT sebagai sumbu 6 dan 7, tetapi peta gamepad bawaannya mengharapkan tombol 6 dan 7. Akibatnya kedua pelatuk tidak pernah sampai ke game, di semua browser. `PetaTombol.PETA_WEB` mengganti peta itu saat berjalan di web. Uji di desktop tidak bisa menemukan masalah ini, jadi perubahan kontrol gamepad harus dicoba juga di versi web.

Cara mencobanya tanpa gamepad: di Playwright, ganti `navigator.getGamepads` dengan gamepad tiruan (`mapping: "standard"`, 17 tombol, 4 sumbu) sebelum halaman dimuat, lalu kirim peristiwa `gamepadconnected`.

## Yang belum diuji

Gamepad diuji dengan masukan tiruan di Godot dan di Chromium, bukan gamepad sungguhan. Peramban baru mengenali gamepad setelah satu tombolnya ditekan. Tombol Mulai di halaman (untuk layar penuh dan suara) tetap perlu diketuk, diklik, atau Enter.

## Stik yang macet dan karakter yang tersangkut (23 Des 2026)

- **Stik dilepas** setiap kali permainan dijeda, panel hasil terbuka, atau aplikasi ditinggal (`lepas_sentuhan()`). Dulu jari yang diangkat saat layar soal terbuka tidak tercatat, sehingga stik tetap mengarah ke satu sisi.
- **Kapal dekat pulau**: kapten mengambil alih kemudi sebelum ruang geser menyempit, dan murid diberi tahu. Dulu kapal ditarik ke tengah melawan stik.
- **Menanjak** secepat di tanah rata sampai kemiringan sekitar 40 derajat (`_bantu_tanjakan()`). Dulu naik tangga terasa berat.
- **Bibir lantai** setinggi paling banyak 32 cm dinaiki sendiri (`_naik_bibir()`).
- **Tiang dan benda sempit**: bila murid berjalan lurus ke tiang, karakter mengelak ke sisi yang kosong (`_hindari_tiang()`). Tembok lebar tetap menahan.

Jangan menyalakan `floor_constant_speed` pada karakter. Setelan itu membuat bibir dermaga di Bab 7 menahan karakter sepenuhnya.

Uji: `smoke_joystick` dan `smoke_tanjakan`.
