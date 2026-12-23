# Kart arcade

![Empat kart](img/kart-arcade.jpg)

Bodi kart dibuat ulang di Blender supaya tidak lagi terlihat seperti susunan balok. Karakter, warna, logo R, empat roda, spoiler, ukuran, dan titik putar tidak berubah. Semua dibuat sendiri dengan skrip, tanpa aset pihak lain.

| Bagian | Bentuk baru |
| --- | --- |
| Moncong | melandai, meruncing tumpul, bahu datar untuk lampu; garis warna mengikuti lekuk bodi |
| Sisi | kantong samping melengkung, ujung meruncing, lubang udara di depan, pita warna di bawah |
| Roda | bahu ban membulat, dua alur, pelek lima jari-jari, pusat pelek masuk ke dalam |
| Spoiler | sayap tipis melengkung dengan ujung membulat dan tiang ramping |
| Kokpit | jok bucket dengan tepian berwarna, setir rata bawah, batang setir masuk ke dasbor |
| Bumper dan lampu | bumper melengkung depan dan belakang; lampu punya rumah dan lensa yang menyala |
| Logo R | diproyeksikan mengikuti permukaan bodi, bukan papan yang ditempel |

Setir lama miring ke arah yang salah (menghadap ke depan). Sekarang menghadap pengemudi.

## Membuat ulang

1. Dari `tools/blender/kart/`: `blender -b -P ekspor.py`. Hasilnya `out/rutu_{biru,merah,pink,hijau}.glb` (tidak masuk git).
2. Dari `nusantara-greenway-3d/`: `godot --headless --path . -s tools/rapatkan_model.gd -- <folder out>`. Hasilnya `assets/models/rapat/rutu_*.scn` yang dipakai game.

| Berkas | Isi |
| --- | --- |
| `alat.py` | warna tiap kart (`WARNA`), bahan, dan alat bentuk |
| `bodi.py` | bodi, kantong samping, bumper, lampu, logo R |
| `roda.py` | ban, pelek, poros |
| `rinci.py` | spoiler, jok, dasbor, knalpot, setir |
| `buat.py` | merakit satu kart; `KART=pink LABEL=uji xvfb-run -a blender -b -P buat.py` membuat gambar contoh |

Nama objek tidak boleh diubah: `SM_Kart_Body`, `SM_Steering`, dan `SM_Wheel_FL/FR/RL/RR`. `DR_Siluet` hanya dipakai untuk bayangan pengemudi.

## Gerak

Semua gerak ada di `scripts/vehicle/kart_model.gd` dan `kart_rig.gd`: roda berputar sesuai laju, roda depan dan setir ikut belok, tiap roda punya pegas sendiri, bodi miring saat menikung, dan badan pengemudi ikut condong. Tangan menempel di lingkar setir; putaran tangan (`PUTAR_TANGAN`) lebih kecil dari putaran setir supaya lengan tidak tertarik lepas. Lutut diatur per jenjang (`TEKUK_LUTUT`) supaya sepatu tidak menembus lantai kart.

Tas punggung sekarang punya tulang sendiri, jadi benar-benar tersembunyi saat duduk. Sebelumnya hanya tas selempang yang hilang.

## Beban

| | Kart lama | Kart baru |
| --- | --- | --- |
| Segitiga satu kart, tanpa pengemudi | 27.900 | 14.700 |
| Ukuran berkas satu kart | 577 KB | 318 KB |
| Balapan 4 kart, segitiga tengah | 163 ribu | 157 sampai 158 ribu |
| Balapan 4 kart, draw call tengah | 235 sampai 237 | 235 sampai 237 |
| Balapan 4 kart, waktu per bingkai | 52 sampai 53 ms | 49 sampai 52 ms |

Waktu diukur di komputer uji dengan GPU perangkat lunak pada 915 x 412, dua kali tiap versi. Angka itu hanya untuk membandingkan, bukan FPS di HP. Penghematan segitiga di layar kecil karena kart yang jauh memang sudah memakai versi ringan. FPS di HP atau tablet Android sungguhan belum diukur.
