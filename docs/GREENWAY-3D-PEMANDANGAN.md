# Greenway 3D: jalan, pemandangan, dan cahaya bernuansa Indonesia

Catatan teknis untuk perombakan tampilan lintasan `nusantara-greenway-3d`. Semua bentuk dibuat secara prosedural di GDScript. Tidak ada aset model atau tekstur baru.

## Berkas

| Berkas | Isi |
| --- | --- |
| `scripts/track/rakit.gd` (`Rakit`) | Fungsi statis untuk merakit geometri ke satu `SurfaceTool`: `segi3`, `segi3_halus`, `segi4`, `kotak`, `limas`, `putar` (benda putar dari profil), `tabung` (pipa melengkung), `gumpal` (bola tak rata untuk tajuk pohon), `daun` (helai daun melengkung), `bahan_warna`, `pasang`. `segi3` mengatur sendiri urutan titik dari arah normal yang diminta, jadi pemanggil tidak perlu memikirkan arah putaran segitiga. |
| `scripts/track/bahan_alam.gd` (`BahanAlam`) | Semua shader buatan sendiri, disimpan di cache: `aspal`, `dinding`, `rumput`, `tanah_warna`, `vegetasi`, `daun_tropis(helai, celah, robek)`, `bendera`, `bendera_logo(tekstur)`, `sungai`, `langit`. |
| `scripts/track/jembatan.gd` (`Jembatan`) | Jembatan pelengkung baja merah, sungai, dan danau kecil. |
| `scripts/track/vegetasi.gd` (`Vegetasi`) | Pohon kelapa, pisang, pohon rindang (termasuk trembesi bertajuk lebar), dan rumpun bambu. Semuanya `MultiMesh` dan masuk grup `kurangi_hemat`. |
| `scripts/track/track_builder.gd` | Aspal, kerb, dinding pembatas, lereng timbunan jalan, tanah. |
| `scripts/track/environment_builder.gd` | Sawah terasering, gunung, gunung api berasap, air terjun, desa, candi, gerbang start, penjor, bendera, tiang listrik. |
| `scripts/core/main.gd` `_siapkan_lingkungan` | Langit, kabut, tonemap, matahari dengan bayangan. |
| `tests/tangkap_pemandangan.gd` | Mengambil 10 foto (`pm_start`, `pm_jalan`, `pm_desa`, `pm_sawah`, `pm_candi`, `pm_udara`, `pm_bendera`, `pm_jembatan_dekat`, `pm_jembatan_udara`, `pm_sungai`) ke scratchpad. |

## Jalan

- Pita aspal kini selebar `LEBAR + 1.2` dan memakai UV: `UV.x` 0 sampai 1 melintang jalan, `UV.y` jarak tempuh dalam meter (`TrackBuilder.jarak`).
- Shader `aspal` menggambar langsung di permukaan: butiran aspal berlapis (derau diputar agar tidak tampak kotak-kotak), jalur ban yang lebih gelap, tambalan, retakan, garis tepi putih, garis tengah putus-putus 6 m, dan kerb merah-putih tiap 1,6 m. Garis putih terpisah yang lama dihapus.
- Fungsi `hash` memakai rumus tanpa `sin` supaya tetap stabil pada koordinat dunia yang besar di WebGL.
- Dinding pembatas memakai shader `dinding`: noda kotor di bagian bawah, sambungan beton tiap 4 m, dan lis abu-abu di atas.
- `_buat_lereng` membuat timbunan rumput dari tepi jalan turun ke tanah. Lebarnya `lebar_lereng(i) = min(1.1 × tinggi + 2, 15)`, jadi tidak menyentuh ruas jalan lain (jarak terdekat antar-ruas 31 m).
- `jarak_bebas(x, z)` memberi jarak sebuah titik ke tepi lereng terdekat. Dipakai untuk menanam pohon supaya tidak tertanam di jalan atau timbunan.
- Aspal, tanah, lereng, dan sawah tidak memancarkan bayangan. Ini mencegah bercak bayangan pada permukaan dua sisi dan menghemat proses bayangan.

## Ciri khas Indonesia

| Unsur | Letak | Catatan bentuk |
| --- | --- | --- |
| Candi bentar + spanduk "NUSANTARA GREENWAY" | Garis start | Dua menara bata merah bertingkat dengan sisi dalam rata, ciri gapura Bali. Menggantikan tiang dan palang hijau lama. |
| Penjor | 8 pasang di lurusan start | Bambu melengkung ke arah jalan, janur menggantung, sampian di ujung, sanggah kecil di kaki. |
| Bendera merah putih | Tiap 36 titik lintasan, berselang kiri-kanan | Shader `bendera` mengibarkan kain. Fasenya diambil dari posisi tiang supaya tidak seragam. |
| Bendera Rutusdev | 2,8 m di depan setiap bendera merah putih | Kain biru tua bergambar logo Rutusdev Edu dan pita kuning (`assets/bendera/bendera_rutusdev.png`, dibuat dari `web/public/logo-rutusdev-edu-dark.png`). Shader `bendera_logo` berkibar dengan fase sedikit berbeda dan membalik UV di sisi belakang, jadi logo tidak terbaca terbalik. Tiangnya 90% tinggi tiang merah putih, karena bendera negara tidak boleh lebih rendah. Impor tekstur tanpa kompresi VRAM, dengan mipmap. Berkas `.import`-nya sengaja ikut di-commit (`git add -f`), walaupun `*.import` diabaikan, supaya pengaturan ini tidak hilang. |
| Rumah joglo | Desa | Atap dua susun: penanggap landai dan brunjung curam. |
| Rumah limasan | Desa | Dinding plester berwarna, jendela berbingkai, atap perisai. |
| Masjid tajug tumpang tiga | Desa | Atap limas bersusun tiga dengan mustaka emas, gaya masjid Jawa lama. |
| Rumah gadang | Desa | Rumah panggung dengan atap gonjong melengkung. Satu atap memanjang dan dua atap melintang, total enam ujung runcing. |
| Warung kopi dan warung makan | Ujung desa, dekat jalan | Atap terpal, etalase jajanan, renteng jajanan bergantung, papan nama. |
| Candi bertingkat dengan stupa | Bukit di sisi utara (sudut 1,75 rad, radius 300 m) | Berdiri di atas batur batu 56 × 56 m yang tertanam ke dalam bukit, dengan tangga di keempat sisi, jadi tidak tampak melayang. Di atasnya enam teras persegi, tiga teras bundar dengan stupa terawang kecil, dan stupa induk. |
| Sawah terasering | Sisi selatan | Bergantian antara padi hijau, padi muda, dan petak tergenang (alfa warna titik < 1 berarti air, yang lebih licin dan memantulkan langit). Ada gubuk dan orang-orangan sawah bercaping. |
| Gunung api berasap | Di belakang sawah | Kerucut cekung dengan kawah dan puncak gundul. Asapnya `CPUParticles3D` (26 partikel) yang hanyut kena angin. |
| Pegunungan dan perbukitan | Sekeliling | Gunung berpuncak membulat dan berlereng tak rata, ditambah cincin bukit di cakrawala. |
| Kelapa, pisang, bambu, trembesi | Dekat jalan dan desa, tersebar di padang | Daun kelapa menyirip dan daun pisang sobek dibuat oleh shader `daun_tropis` dengan `discard`, tanpa tekstur. Daun ikut bergoyang. |
| Tiang listrik | Tiap 28 titik | Ditambah palang dan isolator. |

## Jembatan pelengkung merah

Terinspirasi dari jembatan pelengkung baja merah di jalan tol Jawa (foto rujukan dari pengguna). Bentuknya dibuat sendiri secara prosedural.

- **Letak.** Ruas `TrackBuilder.jembatan_awal` = `int(jumlah × 0,2)` sampai `jembatan_akhir` = awal + 34 (sekitar 68 m). Ruas ini dipilih karena paling lurus (belokan ≤ 5°) dan paling tinggi dari tanah (sekitar 10 m). `di_jembatan(i, sela)` dipakai untuk melewati tiang listrik dan bendera di ruas itu.
- **Fisika tidak berubah.** Kart tetap melaju di pita aspal yang sama. Dinding pembatas di ruas jembatan berwarna beton dan tetap punya tabrakan. Lereng timbunan tidak dibuat di ruas jembatan, jadi sungai terlihat di bawahnya.
- **Dek.** Sisi beton, sabuk gelagar baja terang, gelagar melintang di bawah tiap 4 m, lantai tepi, kepala jembatan di kedua ujung, dan pilar kaki pelengkung.
- **Pelengkung.** Dua pelengkung (`TINGGI_PELENGKUNG` 22 m, profil `sin^0,75`) yang condong dari jarak 10 m di kaki ke 6,2 m di puncak. Lima balok lintang dan bresing silang menghubungkan keduanya di bagian atas. Bahan merah sedikit metalik.
- **Kabel penggantung.** Kabel putih dari pelengkung ke tepi dek setiap 2 titik lintasan, kira-kira 60 kabel.
- **Papan nama.** "JEMBATAN NUSANTARA" berdiri di depan jembatan.
- **Sungai.** Air cokelat selebar 20 m dengan tepian tanah 29 m. Shader `sungai` membuat riak bergerak dengan normal dari derau dan sedikit fresnel. Hulu sungai ada di gunung sumber (`JARI_SUMBER` 85 m, tinggi 85 m) sekitar 300 m dari jembatan. `_gunung(..., lembah)` memotong lembah berbentuk V ke arah sungai: kolom titik gunung disejajarkan dengan arah lembah, derau dimatikan di dasar lembah, dan tinggi dasar mengikuti `EnvironmentBuilder.tinggi_dasar_lembah`, jadi aliran bisa diletakkan tepat di dasarnya. Dari kepala lembah ada air terjun kecil (shader `air_terjun`) di dinding curam, lalu alur air selebar 3 sampai 5 m turun ke kaki gunung. Dari situ sungai berliuk dan melebar halus dari 5 m ke 20 m di jembatan. Gunung lain yang akan menimpa sungai atau gunung sumber tidak dibuat (`_menimpa_sungai`). Di dalam lingkaran, sungai berakhir di danau kecil yang dicari otomatis: jauh dari jalan (`jarak_bebas` > 30 m) dan dari desa. Pohon tidak ditanam di sungai maupun danau (`Jembatan.hindari`).
- **Gerbang kuis 1** dipindah dari 0,24 ke 0,28 panjang lintasan karena posisi lamanya jatuh di jembatan.

## Cahaya dan langit

- Shader langit `langit`: gradasi zenit ke cakrawala, piringan dan halo matahari, serta awan kumulus dari fbm empat oktaf. Shader ini tidak memakai `TIME`, jadi peta radiance hanya dihitung sekali.
- Tonemap Filmic (exposure 1,08), saturasi 1,12, kontras 1,05.
- Kabut 0,00042 berwarna biru keabu-abuan. Nilai yang lebih tinggi membuat gunung tampak pucat.
- Matahari hangat (`1.0, 0.95, 0.86`) dengan bayangan dua split sejauh 80 m.
- Warna titik memakai `vertex_color_is_srgb`, dan shader mengubahnya dengan `linier()`. Tanpa ini, warna tampak pudar dan pastel.

## Mode Grafik Hemat

`TouchControls.terapkan_grafik` sekarang:

- mematikan bayangan matahari (grup `matahari`);
- menampilkan 55% pohon saja (`Vegetasi.terapkan_hemat` mengatur `visible_instance_count`);
- tetap menurunkan skala render 3D ke 0,7.

## Anggaran

Sekitar 280 pohon (84 kelapa, 54 pisang, 120 pohon rindang, 22 rumpun bambu) dalam 10 `MultiMesh`. Desa, candi, gunung, dan sawah masing-masing satu mesh gabungan berbahan warna titik. Total panggilan gambar untuk pemandangan sekitar 30. Di desktop, jalan selesai dibangun dalam sekitar 40 ms dan seluruh pemandangan dalam sekitar 120 ms.

## Cara memeriksa

```
xvfb-run -a $GODOT --path . --rendering-driver opengl3 --resolution 1280x720 -s tests/tangkap_pemandangan.gd
xvfb-run -a $GODOT --path . --rendering-driver opengl3 --resolution 1280x720 -s tests/tangkap_layar.gd
```
