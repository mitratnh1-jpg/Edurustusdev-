# Greenway 3D: Bab 6, Gua Terlarang

Bab ini dimulai dari tombol **Masuki gua** di rekap Bab 5. Pemain menyelesaikan lima misi lalu keluar di tepi Dunia di Perut Bumi.

## Alur

| Misi | Yang dilakukan | Kalau gagal |
|---|---|---|
| 1. Masuki Lorong Gelap | Nyalakan 3 obor dengan tombol aksi. Panah menunjuk obor berikutnya. Tiap obor memberi satu fakta tentang gua | tidak bisa gagal |
| 2. Hindari Bebatuan Runtuh | Menyingkir dari lingkaran merah di lantai. Batu jatuh 1,25 detik setelah lingkaran muncul | terpental, posisi tidak diulang |
| 3. Seberangi Jurang | Papan jembatan runtuh 1,1 detik setelah diinjak dan kembali 6 detik kemudian. Lalu tiga batu bergerak | kembali ke tepi atau ke tiang batu, dengan petunjuk |
| 4. Pecahkan Sandi Kuno | Injak Gunung, Air, Daun, Rumah sesuai cerita daur air, lalu jawab satu pertanyaan | urutan diulang, petunjuk kedua lebih jelas |
| 5. Selamatkan Diri dari Banjir | Lari ke atas. Air menjaga jarak paling jauh 3,8 m di bawah pemain | misi diulang, air 15% lebih pelan |

Ada tiga kotak pertanyaan di jalan dan satu pertanyaan di pintu sandi. Tidak ada pertanyaan saat batu jatuh di dekat pemain atau saat banjir. Soal memberi 100, 75, atau 50 XP dan tamat bab 150 XP. Misi di dalam bab hanya dicatat sebagai kemajuan, tanpa XP.

Adegan gempa, dinding jebol, dan akhir memakai `Adegan`, jadi bisa dilewati setelah pernah ditonton.

## Berkas

- `scripts/petualangan/bab_bawah.gd` (`BabBawah`): aturan bersama semua bab bawah tanah: misi, titik ulang, pertanyaan, simpanan, dan penutup bab.
- `scripts/track/ruang_gua.gd` (`RuangGua`): benda bersama semua ruang bawah tanah, misalnya pintu, tiang batu, dan gugus kristal.
- `scripts/petualangan/bab_gua.gd` (`BabGua`): aturan misi, titik ulang, pertanyaan, adegan. Angka penyetelan ada di konstanta paling atas.
- `scripts/track/gua_terlarang.gd` (`GuaTerlarang`): isi gua. Letak benda ditulis sebagai jarak di sepanjang lorong pada kamus `s`.
- `scripts/track/lorong_gua.gd` (`LorongGua`): pembuat lorong umum. Urutannya: `rancang`, `gali`, kristal dan lampu, `bangun_dinding`, benda, lalu `pasang_pendar`.
- `scripts/track/bahan_gua.gd` (`BahanGua`): bahan batu, kristal, air, api, dan udara gua.
- `main.gd`: `_mulai_bawah`, `_bawah_tanah`, `_kembali_ke_pulau`.

## Simpanan

Format simpanan tidak berubah. Misi yang selesai dicatat lewat `xp_sumber` dengan kunci `gua.misi1` sampai `gua.misi5`. Kalau sudah ada misi yang selesai, **Lanjutkan** membuka gua di misi berikutnya. Kalau belum ada, atau bab sudah tamat, pemain mulai di depan gua di pulau, supaya rahasia pulau yang tersisa tetap bisa dicari.

## Yang perlu diingat

- Gua ada 600 m di **atas** dunia (`GuaTerlarang.PUSAT`). Dunia luar punya bidang tanah tak hingga, jadi apa pun yang ditaruh di bawahnya terdorong naik ke permukaan.
- Gua baru dibangun saat dimasuki, di balik layar hitam. Selama di gua, dunia luar, kart, dan matahari disembunyikan, dan udara diganti. `_bawah_tanah(false)` mengembalikan semuanya, termasuk saat pemain keluar ke menu.
- Cahaya kristal dihitung sekali ke warna titik, bukan lampu sungguhan. Lampu sungguhan hanya obor dan lentera pemain.
- Bahan batu memakai `textureLod`. Dengan `texture`, garis putus-putus muncul di batas dua arah proyeksi.
- Dinding ada di lapisan fisika 10. Kamera baru membacanya lewat `KameraJalan.masker` selama di gua. Pemain ditahan oleh `LorongGua.batasi`.
- Jarak antarbatu di jurang 1,9 sampai 2 m. Lompatan sambil lari mencapai sekitar 4 m. Kalau `KarakterJalan.LOMPAT` atau `LARI` diubah, periksa lagi jarak ini.

## Uji

`tests/smoke_gua.gd` memainkan seluruh bab: masuk dari pulau, jatuh ke jurang, urutan sandi yang salah, tersusul air, tamat, kembali ke pulau, melanjutkan simpanan dari misi 3, dan keluar ke menu.

Bab ini belum dicoba di HP, tablet, atau gamepad sungguhan.
