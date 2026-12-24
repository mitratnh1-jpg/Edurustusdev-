# Greenway 3D: tampilan halus dan gerak natural

Permintaan pemilik (22 Des 2026): tampilan halus, UI tidak kaku dan kotak, objek lebih realistis, gerakan natural, tidak ada ban melayang, kaki tidak tenggelam, dan lompatan halus. Dokumen ini mencatat aturan yang dipakai supaya perubahan berikutnya tidak merusaknya lagi. Angka beban gambar ada di [GREENWAY-3D-PERFORMA.md](GREENWAY-3D-PERFORMA.md).

## Tema UI

`scripts/ui/tema.gd` (`Tema`) memasang satu tema untuk semua layar lewat `Tema.pasang()` di `main._ready()`: kartu kertas tua (lihat bawah), papan ukur membulat berwarna malam transparan, tombol membulat dengan bibir bawah yang turun saat ditekan, bayangan lembut, dan cincin emas untuk fokus. Panel dan tombol baru cukup memakai `Tema.gaya()` atau `Tema.kaca()`; jangan membuat `StyleBoxFlat` bersudut tajam sendiri.

- `Tema.sesuaikan_layar()` memperbesar UI 1,18 kali di layar yang pendek (HP) dan menjauhkan tombol dari poni layar.
- Panel akhir babak memakai dua tombol bersebelahan supaya tidak terpotong di HP mendatar.
- Kotak tujuan di kiri atas pecah menjadi dua baris bila teksnya panjang, supaya tidak menyentuh tombol Keluar di tengah atas. Tanda XP dan spanduk ikut bergeser ke bawah.
- Tombol sentuh disembunyikan selama intro balapan. Di menu, tombol Keluar pindah ke pojok kiri supaya tidak menutupi judul.
- Saat balapan selesai, tombol sentuh, spidometer, dan tombol pengaturan disembunyikan supaya tidak menutupi panel hasil. "Main lagi" membuat HUD baru, jadi semuanya muncul lagi.

### Kartu kertas tua

Permintaan pemilik (24 Des 2026): kartu tampak seperti kertas vintage zaman abad pertengahan. Berlaku untuk kartu jalur, kartu penjelajah, panel soal, peta, pengaturan, jeda, hasil, balai kampung, papan misi kapal, dan pengumuman.

- `Tema.kertas()` memberi kertas bertepi sobek dan gosong dengan bingkai garis ganda. Untuk kotak pendek pakai `Tema.kertas(isi_x, isi_y, true)`. `PanelContainer`, `PanelKertas`, dan `TombolKartu` sudah memakainya.
- Gambarnya dibuat `tools/buat_kertas.py` (`python3 tools/buat_kertas.py`), 126 KB dan 37 KB, bagian tengahnya bisa diulang tanpa sambungan.
- Huruf Almendra karya Ana Sanfelippo dari paket `@fontsource/almendra` 5.3.1, lisensi SIL OFL 1.1 di `assets/huruf/OFL-Almendra.txt`.
- Judul memakai `Tema.judul_kuno()` (huruf Almendra). Isi, soal, dan pilihan jawaban tetap memakai huruf biasa supaya mudah dibaca dan lambang pelajaran tetap tampil.
- Warna tulisan di atas kertas: `TINTA`, `TINTA_MUDA`, `TINTA_JUDUL`, `TINTA_HIJAU`. Warna lain diubah dulu dengan `Tema.tinta_dari(warna)`. `KERTAS_GELAP` adalah bagian kertas paling gelap di luar tepi, dipakai untuk menghitung kontras.
- Papan ukur saat melaju (peringkat, spidometer, peta kecil, tujuan, garis lomba) sengaja tetap gelap transparan supaya jalan di belakangnya terlihat.
- `tests/smoke_kartu.gd` memeriksa kontras paling sedikit 4,5:1 dan tulisan tidak melewati bingkai.

## Ban menapak

- `KartController` menembakkan sinar ke jalan di bawah tiap roda (hanya kart pemain dan kart dalam 40 m dari kamera). Selisihnya masuk ke pegas roda, paling banyak 11 cm.
- Badan kart (`Sasis`) mengayun terpisah dari roda: miring di tikungan, mengangguk saat gas atau rem, dan memantul saat mendarat.
- Arah kart yang digambar (`arah_tampil()`) ikut diinterpolasi seperti posisinya.

Kart sempat tampak melayang walau bannya menyentuh jalan. Bayangannya lebar, merata, dan bergeser 0,3 m, jadi tidak ada bagian gelap di bawah ban. Sekarang `Rakit.bahan_bayangan_kart()` menggambar bayangan seukuran kart dengan bagian gelap tepat di bawah keempat ban (`TAPAK_KART`), tetap satu gambar per kart. Bila letak ban di model kart berubah, sesuaikan `TAPAK_KART`.

## Kaki menapak dan lompatan

- Model berdiri punya lutut dan siku. Kaki kiri dan kanan dihitung sendiri-sendiri: tinggi tanah diukur di bawah tumit dan ujung kaki, lalu pinggul dan lutut ditekuk supaya telapak tepat di permukaan.
- Tangga digambar sebagai anak tangga, tetapi tabrakannya bidang miring. Supaya kaki pas di anak tangga, badan tabrakan tangga ditandai dengan `KarakterJalan.tandai_tangga(...)`. Tangga baru wajib ditandai juga.
- Lompatan: tekan sedikit sebelum mendarat (0,14 detik) atau sedikit sesudah meninggalkan tepi (0,12 detik) tetap dihitung. Gravitasi sedikit lebih ringan di puncak dan lebih berat saat turun. Badan memendek sebentar saat mendarat lalu tegak lagi.
- Di kapal, karakter digambar lewat `kapal.ikut_goyang(t)`, jadi kakinya ikut dek yang bergoyang.
- Di awal jalan ke candi, kamera sedikit lebih tinggi (`KameraJalan.intip_pagar`) supaya karakter tidak tertutup pagar lintasan, lalu turun halus setelah berjalan 8 m.
- Permukaan yang diinjak harus sama dengan yang terlihat. `PulauMisteri.tinggi(x, z)` mengembalikan tinggi segitiga medan yang benar-benar digambar, dan permukaan jalan setapak menjadi badan tabrakannya sendiri.

Hasil ukur `tests/smoke_menapak.gd`: ban paling jauh 1,2 cm dari jalan (p99 0,6 cm); kaki tumpu 0,3 cm dari tanah (p95); lompatan setinggi 1,49 m tanpa sentakan. Tes ini harus dijalankan dengan `--fixed-fps 60`; tanpa itu dua ceknya gagal karena waktu per bingkai tidak tetap.

## Bahan

Semua bahan dibuat di `scripts/track/bahan_alam.gd`. Alfa warna titik dipakai sebagai pemilih corak:

| Bahan | Alfa | Hasil |
|---|---|---|
| `kayu()` | 1,0 / sekitar 0,5 / ≤ 0,3 / ≤ 0,05 | serat / papan / halus / menyala |
| `batu()` | ≤ 0,38 / ≤ 0,62 / lebih | bata / balok batu / batu polos |
| `atap()` | ≥ 0,9 / 0,6–0,89 / 0,3–0,59 / lebih kecil | genteng / sirap / ijuk atau rumbia / polos |
| `rumput()` | di bawah 1 | bercampur tanah |

- `atap()` butuh UV: `x` = meter sepanjang lereng, `y` = meter sepanjang tepi atap.
- `lumpur(ukuran)` untuk rawa pulau, `aksara()` untuk tulisan bercahaya di batu (dengan garis pahat gelap supaya terbaca), `kristal()`, `sinar()`, dan `lingkaran()` untuk tanda tujuan.
- Corak daun dan rumput diambil dari `assets/bahan/daun.res` dan `rumput.res`, dibuat oleh `tools/buat_helai.gd`.
- `assets/bahan/rutu.gdshader` dipakai semua karakter dan kart. Renderer web memakai warna titik apa adanya sehingga kulit tampak pucat; shader ini mengoreksinya khusus untuk warna kulit.

## Bentuk

- `Rakit.kotak()` otomatis membulatkan sudut kotak yang sisi tertipisnya 7 cm atau lebih. Warna dengan alfa di bawah 1 menghasilkan kotak biasa, jadi alfa 0,99 dipakai bila sudutnya harus tajam.
- `Rakit.pita_air(jalur, lebar, samping)` membuat pita air mengikuti jalur. Dipakai untuk air terjun dan sungai berbatu di `GunungTerjun` dan pulau.
- `Rakit.suar_tuju()` membuat cincin dan sinar tanda tujuan yang tepinya memudar.
- Percikan dan asap memakai `EfekBenturan.butiran()` (titik lembut yang selalu menghadap kamera), bukan kotak.

## Kesalahan yang pernah terjadi

- **Dua permukaan di bidang yang sama** berkedip saat kamera bergerak. Yang terbesar adalah lantai dasar candi (4.356 m²). Beri selisih beberapa sentimeter, atau buang permukaan yang tertutup.
- **`Basis.scaled()` menskalakan menurut sumbu dunia**, bukan sumbu benda. Untuk basis yang sudah diputar dengan skala tidak sama, kalikan kolomnya langsung, misalnya `Basis(kanan, Vector3.UP, keluar * 0.25)`. Kesalahan ini membuat bola gelap gua menutupi separuh pintunya.
- **Lembaran setipis kertas** membuat bayangan bergerigi di dinding di bawahnya. Tutup dinding lintasan tidak lagi membuat bayangan.
- **Garis tengah sungai** (`AlurSungai.pusat()` dan `lebar_di()`) dulu berpindah ke titik tetangga yang salah, jadi posisi melompat sampai 12,4 m. Akibatnya rintangan dan tanaman tepi sungai bisa berada di tempat yang keliru. Sekarang jaraknya paling banyak 1 m untuk tiap 1 m sungai.

## Tepi sungai dan air

- Tanggul sungai satu mesh halus (`TanggulSungai`). `TepianSungai.tinggi_tepi(luar, masuk)` memberi tinggi tanah di tepi, dan tanaman ditanam menurut angka itu.
- Jalan ke dermaga hulu naik melewati tanggul dan punya badan tabrakan sendiri.
- Balap perahu: lajur 1 dan 3 mulai 4,2 m di belakang lajur 0 dan 2, dan perahu saling menjaga 3,9 m ke samping, supaya cadiknya tidak saling menembus.

## Yang belum diuji

Semua gambar dan pengukuran dibuat di komputer dengan renderer yang sama seperti web. Tampilan di HP dan tablet sungguhan belum diperiksa.
