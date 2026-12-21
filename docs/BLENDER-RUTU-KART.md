# Model 3D RUTU Kart (Blender)

![Model RUTU Kart 3D](img/rutu-kart-3d.jpg)

Model kart RUTU dan pengemudi anak (gaya chibi) dibuat di Blender 4.0 dari empat tangkapan layar referensi (belakang, belakang 3/4, depan 3/4). Model ini perkiraan dari gambar, bukan hasil pindai, jadi bentuk detail bisa berbeda dari desain asli.

## Berkas

| Berkas | Isi |
|---|---|
| `nusantara-greenway-3d/assets/models/rutu_kart.glb` | Versi game, sekitar 25 ribu segitiga, 7 objek |
| `tools/blender/rutu/*.py` | Skrip pembuatan model per tahap |
| `tools/blender/rutu/out/` | Hasil render dan `.blend` (tidak masuk git) |
| `tools/blender/rutu/ref/` | Gambar referensi `rear2.png`, `rearL.png`, `front.png` (tidak masuk git) |

## Struktur objek di GLB versi game

Akar `RutuKart` (titik asal di tanah, tengah kart). Arah depan kart adalah sumbu −Y di Blender, menjadi +Z di glTF/Godot.

| Objek | Titik pivot | Kegunaan |
|---|---|---|
| `SM_Kart_Body` | tengah tanah | Bodi, sayap, knalpot, lampu, pelat |
| `SM_Wheel_FL`, `SM_Wheel_FR`, `SM_Wheel_RL`, `SM_Wheel_RR` | as roda | Diputar untuk animasi roda dan belok |
| `SM_Steering` | tengah setir | Diputar saat belok |
| `DR_Driver` | pinggul | Pengemudi (bisa dimiringkan saat belok) |

Ukuran: lebar 1,82, panjang 2,37, tinggi 1,86 (satuan meter Blender). Material berupa warna PBR tanpa tekstur; lampu belakang dan nyala knalpot memakai emisi.

## Tahapan (urutan menjalankan)

Jalankan dari folder `tools/blender/rutu/` dengan `xvfb-run -a blender -b -P <skrip>` (EEVEE butuh layar virtual saat tanpa GUI). Tiap tahap membuka `.blend` tahap sebelumnya, lalu merender tampilan yang sama dengan referensi untuk dibandingkan.

1. `pass1.py` blok dasar dan pencocokan kamera.
2. `pass2.py` bentuk utama: bodi meruncing, kokpit, sidepod, bumper melengkung, ban, sayap, volume dasar pengemudi.
3. `pass3.py` detail permukaan keras dengan bevel dan boolean: knalpot berlubang (pipa + Solidify), pelat "R", diffuser, per suspensi, penyangga sayap melengkung, setir, jok.
4. `pass4.py` pengemudi organik: volume dasar, lalu voxel remesh, lalu detail (wajah, mata anime, rambut dari helai kurva meruncing, jaket, kerah, sarung tangan).
5. `pass5.py` material dan pencahayaan studio (Filmic, bloom).
6. `pass6.py` ekspor GLB versi hero (penuh) dan versi game (decimate, gabung objek, atur pivot).

Pembantu: `cmp.py <tahap> ref:render ...` membuat gambar banding berdampingan, `bg.py` menempelkan latar studio ke render transparan, `qa.py -- <nama_glb>` mengimpor ulang GLB lalu mencetak objek dan ukuran, `stats.py` menghitung segitiga, `final.py` render akhir dan putaran 360°.

Ekspor glTF butuh `numpy` di Python Blender (`apt-get install python3-numpy` untuk Blender dari apt).

## Perbedaan yang masih ada dari referensi

- Bodi lebih kotak-membulat; referensi punya lekuk bodi yang lebih ramping dan saluran udara.
- Ban polos tanpa tekstur alur dan goresan putih.
- Rambut belum sehalus referensi; mata menghadap depan (di referensi melirik).
- Sarung tangan tanpa jari, knalpot tanpa warna panas pada pipa.

## Status di game

GLB belum dipasang ke `kart_rig.gd`; game masih memakai rig berbasis gambar 2D. Pemasangan perlu menyesuaikan skala (`SKALA` di rig) dan memutar objek roda serta setir dari skrip.
