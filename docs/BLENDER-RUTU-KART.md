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

## Karakter lain: pink, merah, biru

| Pink (KIRA) | Merah (ARKA) | Biru (RUTU di game) |
|---|---|---|
| ![pink](img/rutu-pink-3d.jpg) | ![merah](img/rutu-merah-3d.jpg) | ![biru](img/rutu-biru-3d.jpg) |

Tiga karakter berbagi satu desain kart (hidung runcing berlampu, lencana R di hidung dan sidepod, splitter, sayap dengan endplate kotak, knalpot kembar di tengah). Warna, gaya rambut, ekspresi dasar dan seragam diatur di `karakter.py` (`KAR` dan `WARNA`); pilih karakter dengan variabel lingkungan `RUTU_KARAKTER=pink|merah|biru`.

Tahapan di `tools/blender/rutu/` (jalankan per karakter, misalnya `RUTU_KARAKTER=pink xvfb-run -a blender -b -P k2_bentuk.py`):

1. `k1_blok.py` blok dasar dan kamera empat sudut (depan, 3/4 depan, samping, belakang).
2. `k2_bentuk.py` bentuk utama kart (permukaan keras: kotak membulat, bevel) dan volume dasar pengemudi.
3. `k3_detail.py` detail dengan boolean dan bevel: lampu depan tertanam, lencana R, lampu belakang, knalpot berlubang, pelek, jok, setir.
4. `k4_pengemudi.py` pengemudi organik: volume kepala, remesh voxel, lalu detail wajah (mata anime dengan ray cast), rambut dari helai kurva meruncing (ekor kuda, jambul, berantakan), seragam sekolah dan dasi.
5. `k5_material.py` material dari palet karakter, stiker garis (`overlay` dengan pusat kotak batas), lampu studio.
6. `k6_ekspor.py` GLB hero dan GLB game (decimate, gabung, pivot). `RUTU_TANPA_HERO=1` melewati versi hero.
7. `k7_render.py` render akhir empat sudut dan putaran 36 bingkai.

`kcmp.py` membuat gambar banding 2×2 referensi dan model setiap tahap (`out/<tahap>_<karakter>_cmp.png`).

GLB game (`nusantara-greenway-3d/assets/models/rutu_pink.glb`, `rutu_merah.glb`, `rutu_biru.glb`, sekitar 43–45 ribu segitiga) berisi `SM_Kart_Body`, empat `SM_Wheel_*`, `SM_Steering`, `DR_Driver` (badan, pivot pinggul) dan `DR_HeadPivot` (kepala dan rambut, pivot leher) dengan anak `DR_Eye_L`, `DR_Eye_R`, `DR_Brow_L`, `DR_Brow_R`, `DR_Mouth` yang terpisah supaya ekspresi bisa digerakkan di game.

Perbedaan yang masih ada: ekor kuda pink lebih tinggi dan tegak dari gambar; rambut belakang biru sedikit bergelombang; bodi kart lebih kotak dari ilustrasi; cipratan cat di referensi disederhanakan menjadi garis; pada kart biru garis merah tengah melintasi lencana R; huruf R samping sedikit tertutup pita sidepod.

## Status di game

**Kart** pink, merah, biru, dan hijau di halaman ini masih dipakai. **Pengemudi dan karakter berdiri** sudah diganti murid baru di [KARAKTER-MURID.md](KARAKTER-MURID.md); `tools/rapatkan_model.gd` melewati `DR_Driver`, kecuali untuk siluet bayangan kart. Tiga model berdiri lama disimpan di `tools/warga_asal/` sebagai bahan `tools/bangun_warga.gd` dan tidak ikut diekspor.

Model pink, merah dan biru dipakai `KartRig` di Nusantara Greenway 3D (lihat `docs/GREENWAY-3D-TABRAKAN-SUARA-EKSPRESI.md`). Model ungu `rutu_kart.glb` belum dipakai di game.

## Versi berdiri untuk petualangan jalan kaki

![RUTU berdiri](img/rutu-berdiri-3d.jpg)

`RUTU_KARAKTER=<biru|pink|merah> xvfb-run -a blender -b -P k8_berdiri.py` (jalankan dari `tools/blender/rutu/`) membuka `k5_<warna>.blend`, lalu:
- menghapus kart serta lengan dan kaki posisi duduk
- membuat ulang badan (kemeja tanpa lengan menjulur), celana, lengan lurus (lengan kemeja, kulit, tangan), dan kaki (celana, betis, kaus kaki, sepatu, sol)
- menggeser dasi, kerah, dan lencana 8 cm ke depan supaya badan berada di bawah kepala

Kepala, rambut, dan bagian wajah sama persis dengan versi kart.

| Objek | Pivot | Kegunaan |
|---|---|---|
| `DR_Body` | pinggul | Badan, celana, dasi, kerah, lencana. Induk semua bagian lain |
| `DR_HeadPivot` | leher | Kepala dan rambut. Anak: `DR_Eye_L/R`, `DR_Brow_L/R`, `DR_Mouth` |
| `DR_Arm_L`, `DR_Arm_R` | bahu | Lengan dan lencana lengan |
| `DR_Leg_L`, `DR_Leg_R` | pinggul | Kaki dan sepatu |

Batas lengan kemeja ada di `BATAS_LENGAN`. Wajah lengan di bawah batas itu memakai bahan kulit, karena remesh pernah membuat seluruh lengan ikut putih seperti kemeja.

Ekspornya `rutu_<warna>_berdiri.glb`, sekitar 17–18 ribu segitiga dan 430–470 KB. Tinggi 2,3 m di Blender, dipakai dengan skala 0,9 di Godot.

## Pasangan karakter: TARI, BAYU, LARAS

Tiap jenjang punya dua karakter. Yang baru memakai palet dan badan pasangannya, hanya kepala, rambut, alis, dan bulu mata yang dibuat sendiri di `k4_pengemudi.py`.

| Kode | Nama | Jenjang | Dasar | Rambut |
|---|---|---|---|---|
| `biru_p` | TARI | SD | `biru` (RUTU) | dua kuncir, ikat kuning |
| `pink_l` | BAYU | SMP | `pink` (KIRA) | belah samping |
| `merah_p` | LARAS | SMA/SMK | `merah` (ARKA) | panjang, bando merah |

Pakai kode itu di `RUTU_KARAKTER`. `RUTU_LIHAT=face,f34` membatasi sudut yang dirender. `pemilih.py keluaran.png <tahap> <sudut,...> <karakter ...>` menyusun hasil render beberapa karakter berdampingan.

Bagian ini catatan versi lama. Kepala, badan, dan potret di game sekarang berasal dari `tools/blender/murid/`.
