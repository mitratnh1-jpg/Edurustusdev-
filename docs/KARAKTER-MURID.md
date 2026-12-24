# Sistem karakter murid Rutusdev Edu

Rancangan karakter murid SD, SMP, dan SMA. Bentuknya asli, dibuat lewat kode Blender di `tools/blender/murid/`, tanpa aset pihak lain. Keenam murid sudah menggantikan karakter lama di Ekspedisi Nusantara, baik di kart maupun saat berjalan kaki.

![Lembar desain karakter](img/karakter-murid.jpg)

## Susunan pilihan

Satu murid disusun berurutan: jenjang, jenis kelamin, rambut atau kerudung, lalu pakaian dan perlengkapan.

| Kode | Nama | Jenjang | Rambut | Bawahan |
| --- | --- | --- | --- | --- |
| `rutu` | RUTU | SD | jabrik | celana pendek merah |
| `tari` | TARI | SD | kuncir dua | rok panjang merah |
| `bayu` | BAYU | SMP | belah samping | celana pendek biru tua |
| `kira` | KIRA | SMP | ekor kuda | rok panjang biru tua |
| `arka` | ARKA | SMA | tekstur atas | celana panjang abu-abu |
| `laras` | LARAS | SMA | panjang, bando | rok panjang abu-abu |
| `dina` | DINA | SMP | bob | rok panjang biru tua (hanya lawan balapan) |

Akhiran `_k` berarti berkerudung dan berlengan panjang (`tari_k`, `kira_k`, `laras_k`). Akhiran `_b` berarti rambut bob. Keduanya pilihan tampilan untuk murid yang sama, bukan karakter baru.

- Rok lipit sampai mata kaki untuk semua jenjang.
- Kerudung putih menutup rambut dan leher, dengan lis warna seragam dan bros bunga. Wajah tidak tertutup.
- SD berkepala besar dan berbadan pendek, SMP lebih seimbang, SMA berkaki lebih panjang (`JENJANG` di `murid.py`).
- Ekspresi: santai, senang, terkejut, fokus, sedih, semangat, dan kedip.

## Rangka

Semua tampilan memakai rangka yang sama: 44 tulang dengan nama dan urutan sama.

| Bagian | Tulang |
| --- | --- |
| Badan | `Root`, `Hips`, `Spine`, `Chest`, `Neck`, `Head` |
| Lengan | `Left/RightUpperArm`, `LowerArm`, `Hand`, `Fingers`, `Thumb` |
| Kaki | `Left/RightUpperLeg`, `LowerLeg`, `Foot` |
| Rambut dan kerudung | `RambutLeft`, `RambutRight`, `RambutBelakang`, `KerudungDepan`, `KerudungBelakang` |
| Rok | `Rok0A` sampai `Rok7B`, delapan sisi dengan dua ruas |
| Tas | `Tas` |

`Left` berada di sumbu +X. Karakter menghadap +Z di Godot. Fungsi `rok()` di `rangka.py` menghitung tulang rok dari sudut paha dan lutut, sehingga rok mengikuti kaki saat berjalan, berlari, melompat, dan duduk.

## Menjalankan

Dari `tools/blender/murid/` (keluaran masuk ke `out/`, tidak ikut repo):

| Perintah | Hasil |
| --- | --- |
| `MURID=tari_k TAHAP=3 xvfb-run -a blender -b -P buat.py` | satu karakter dari beberapa sudut |
| `MURID=kira POSE=berlari,duduk xvfb-run -a blender -b -P uji_pose.py` | uji gerak |
| `MURID=rutu,tari xvfb-run -a blender -b -P lembar.py` | gambar untuk lembar desain |
| `python3 lembar_html.py` | `out/lembar.html`, lalu difoto dengan Playwright |
| `xvfb-run -a blender -b -P ekspor.py` | GLB ringan di `out/glb/` |
| `xvfb-run -a blender -b -P potret_game.py` | potret 512 px di `out/potret/`, lalu dikecilkan ke 256 px di `assets/characters/` |

## Di dalam game

![Murid di game](img/karakter-murid-game.jpg)

Setelah GLB dibuat ulang, jalankan dari `nusantara-greenway-3d/`:

`godot --headless --path . -s tools/bangun_murid.gd -- <folder out/glb>`

Hasilnya `assets/models/rapat/murid_<kode>.scn`, satu berkas per tampilan (440 sampai 510 KB):

Lalu jalankan dua alat ini berurutan. Alat kedua perlu layar karena menyalin titik dari `Badan` yang baru:

`godot --headless --path . -s tools/rapikan_kain.gd`

`xvfb-run -a godot --path . --rendering-driver opengl3 -s tools/bangun_warga.gd`

| Bagian | Isi |
| --- | --- |
| `Badan` | tubuh, seragam, rambut atau kerudung, dan tas dalam satu mesh dan satu bahan (`rutu.tres`) |
| `Bayang` | mesh kasar 5.400 sampai 6.500 segitiga, hanya untuk bayangan. Tanpa ini tiap karakter digambar penuh lagi untuk bayangan |
| `Kepala/Wajah_*` | tujuh wajah, hanya satu yang tampil |

| Skrip | Tugas |
| --- | --- |
| `tubuh_murid.gd` (`TubuhMurid`) | memutar tulang: kaki, lengan, genggaman, rok, ayunan rambut, kerudung, dan tas |
| `wajah_murid.gd` (`WajahMurid`) | memilih wajah, berkedip, melirik, menoleh |
| `karakter_jalan.gd` | gerak jalan, lari, lompat, dayung, melambai, tersandung |
| `kart_model.gd` | mendudukkan murid di kart; tangannya mengikuti putaran setir. Tas disembunyikan supaya tidak menembus kursi |
| `daftar_karakter.gd` | nama, kart, data balap, dan pasangan berkerudung |

- **Kerudung adalah pilihan tampilan.** Sakelar "Kerudung murid perempuan" ada di layar pemilihan dan di Bengkel kampung. Nama, kart, dan kemampuan tidak berubah. Pilihan tersimpan sebagai kode `tari_k`, `kira_k`, atau `laras_k`, jadi simpanan lama tetap terbaca.
- **Arah permukaan.** `ekspor.py` menyeragamkan arah semua permukaan sebelum diringankan. Tanpa langkah itu rambut, rok, dan mulut terlihat berlubang.
- **Rok punya lapisan dalam** di bagian bawah supaya tidak tembus pandang saat kaki terangkat.

## Kain menutup badan

`tools/rapikan_kain.gd` mengolah semua `murid_*.scn`:

- Dari tiap titik kulit ditarik sembilan garis ke luar. Bila sedikitnya tujuh mengenai kain dan tidak ada kulit terlihat dalam 3 cm, kulit itu dibuang. Pada celana panjang, semua kulit kaki lebih dari 6 cm di atas ujung celana dibuang.
- Di balik rok dipasang kaus kaki putih sampai paha, sehingga tidak ada lubang atau kulit saat rok terangkat.
- Kulit kepala yang tertutup rambut atau kerudung diberi warna penutupnya, dimundurkan 4 mm, dan dipisahkan dari wajah. Dengan begitu tidak ada kulit yang tembus pada model jarak jauh, dan warnanya tidak merembes ke dahi atau dagu.
- Tingkat model jarak jauh di bawah 2.400 segitiga dibuang, karena dagu dan leher ikut hilang di sana.
- Letak ujung rok disimpan di meta `tepi_rok`. `TubuhMurid._dorong_rok()` memakainya untuk mendorong rok keluar dari kaki saat berjalan, dan `_tutup_pangkuan()` untuk menutup pangkuan saat duduk di kart dan perahu.
- Meta `rapi` menandai berkas yang sudah diolah, jadi alat aman dijalankan dua kali.

Dihitung dari gambar: 8 tampilan, 384 pose jalan dan lari, 8 arah. Pada model lama kulit terlihat di area celana panjang ARKA di 40 pose, sekarang 0. Saat berlari dan dilihat dari depan, rok panjang terangkat dan kaus kaki putihnya terlihat.

## Berdiri di tangga

`KarakterJalan._atur_sikap()` bekerja saat murid berhenti. Bila tinggi pijakan kedua telapak berbeda lebih dari 5 cm, dicari pergeseran terdekat (5 sampai 17 cm, 12 arah) yang membuat keduanya sama tinggi. Yang bergeser hanya tampilan, bukan badan tabrakannya, dan arah yang mendekati dinding dilewati. Pencarian berjalan paling sering empat kali per detik, dan hanya bila murid berpindah atau berputar.

## Beban

Diukur di komputer uji dengan GPU perangkat lunak, 915 x 412, dua kali tiap versi. Angka waktu hanya untuk membandingkan, bukan perkiraan FPS di HP.

| Babak | Karakter lama | Karakter baru |
| --- | --- | --- |
| Balapan, 4 kart | 373 draw call, 318 ribu segitiga, 74 sampai 78 ms | 360 draw call, 330 ribu segitiga, 67 sampai 69 ms |
| Jalan kaki | 234 draw call, 246 ribu segitiga, 61 sampai 64 ms | 225 draw call, 248 ribu segitiga, 59 sampai 61 ms |

Satu karakter tampil dengan 15.300 sampai 16.500 segitiga termasuk wajah.

## Yang diuji

- `tests/smoke_karakter.gd`: model, potret, dan data tiap tampilan; kerudung bisa dipakai dan dilepas; lengan membuka saat melompat.
- `tests/smoke_karakter.gd` juga memastikan tidak ada kulit kaki di balik celana panjang dan rok, dan paling banyak 5 segitiga kulit kepala di balik rambut atau kerudung.
- `tests/smoke_tangga.gd`: sepuluh tampilan, enam arah, tiga ukuran tangga; tidak ada lutut yang menekuk saat berhenti.
- `tests/smoke_menapak.gd`: telapak kaki menempel tanah dan anak tangga.
- `tests/smoke_kontrol.gd`: sakelar kerudung hanya mengganti potret murid perempuan.
- Pose berdiri, lari, lompat, duduk mendayung, melambai, menoleh, dan menyetir diperiksa lewat gambar.

Belum diukur di HP atau tablet sungguhan.

## Warga dan awak kapal

![Warga dan awak kapal](img/warga-kampung.jpg)

Warga memakai tubuh murid dengan warna baju, topi, dan kain sendiri, jadi wajahnya halus, bisa berkedip, melirik, melambai, bersorak, berbicara, dan berjalan.

- Susunan tiap orang ada di `ORANG` di `scripts/petualangan/warga.gd`: `tubuh` (kode murid), warna, `topi`, `kumis`, `sarung`, `besar`.
- `tools/bangun_warga.gd` menghitung warna dan bentuknya sekali, lalu menyimpannya di `assets/models/warga/` (sekitar 1 MB untuk 12 orang). Di HP tinggal dimuat, tidak dihitung. Jalankan ulang setelah `ORANG` atau model murid berubah. Alat ini butuh layar:

```
xvfb-run -a godot --rendering-driver opengl3 --path . -s tools/bangun_warga.gd
```

- Tas disembunyikan. Rambut di bawah topi diratakan supaya tidak tembus.
- Gerak dihitung tiap gambar hanya dalam 9 m. Lebih jauh atau di belakang kamera, geraknya dihitung lebih jarang (`_selang()`).
- `tests/smoke_suasana.gd` memeriksa bahwa berkas tiap orang cocok dengan model tubuhnya.
