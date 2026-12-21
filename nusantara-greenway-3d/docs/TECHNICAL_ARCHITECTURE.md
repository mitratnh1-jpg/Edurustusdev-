# Arsitektur teknis

Empat bagian dipisah: kendaraan, lintasan, sistem balapan, dan antarmuka.

| Berkas | Tugas |
| --- | --- |
| `scripts/core/main.gd` | Menyusun lingkungan, lintasan, kart, kamera, dan HUD |
| `scripts/core/drive_input.gd` | Input keyboard, mode Manual, Auto Gas, Cruise, dan slot untuk kontrol sentuh |
| `scripts/core/kart_stats.gd` | Membaca parameter kart dari JSON |
| `scripts/vehicle/kart_controller.gd` | `CharacterBody3D` arcade: kecepatan, kemudi, grip, drift, boost, pemulihan |
| `scripts/vehicle/kart_sprite.gd` | Visual kart berupa sprite karakter 8 arah (billboard), bayangan, partikel |
| `scripts/ai/rival_controller.gd` | AI rival: ikuti jalur, kecepatan menurut kelengkungan |
| `scripts/race/race_manager.gd` | Hitung mundur, putaran, posisi, finis, hasil |
| `scripts/ui/menu_karakter.gd` | Menu pilih pembalap |
| `scripts/vehicle/kart_visual.gd` | Model placeholder, roda, kemiringan bodi. Dipisah dari fisika |
| `scripts/vehicle/kart_camera.gd` | Kamera pengikut |
| `scripts/track/track_builder.gd` | Kurva tertutup, jalan, dinding, garis start, tanah, pohon, tabrakan trimesh |
| `scripts/ui/touch_controls.gd` | Stik melayang, tombol gas/rem/drift, pilihan mode, sensitivitas, multi-touch |
| `scripts/ui/race_hud.gd` | Kecepatan, putaran, posisi, waktu, peringkat, peta mini, emosi, hasil, FPS |
| `tests/smoke_drive.gd` | Uji otomatis headless: bot mengemudi 90 detik |
| `tests/smoke_sentuh.gd` | Uji otomatis kontrol sentuh: stik, multi-touch, tombol, tata letak |
| `tests/tangkap_layar.gd` | Menyimpan tangkapan layar untuk pemeriksaan visual |

Prinsip: fisika kendaraan tidak bergantung pada sistem kuis; `KartVisual` tidak memengaruhi gerak; lintasan dibangun dari kode sehingga tidak butuh aset biner pada tahap ini. Fisika berjalan 60 Hz dengan physics interpolation aktif. Renderer Mobile.

## Menjalankan
```
godot --path nusantara-greenway-3d
godot --headless --path nusantara-greenway-3d --fixed-fps 60 -s res://tests/smoke_drive.gd
```
`tests/smoke_drive.gd` menjalankan satu balapan penuh (menu dilewati): hitung mundur, tiga putaran, rival, finis. Ia mencetak satu baris `HASIL` berisi kecepatan maksimum, jumlah putaran, apakah kart jatuh, serta apakah drift dan boost terpicu. Pesan `mesh_get_surface_count` pada mode headless berasal dari renderer dummy dan bisa diabaikan.

## Lingkungan (environment_builder.gd)

`scripts/track/environment_builder.gd` membangun pemandangan prosedural bergaya Nusantara, terinspirasi dari gambar referensi (tanpa menyalin aset apa pun): sawah terasering (7 undak dengan tepi bergelombang, warna lewat vertex color), tebing batu kerucut bertutup lumut, air terjun (shader gulir + kolam), desa dengan 10 rumah beratap pelana di atas platform setinggi lintasan, dan tiang listrik via MultiMesh. `di_zona_teras(x, z)` dipakai `track_builder.gd` agar pohon tidak tumbuh di area terasering.

Pratinjau: `tests/tangkap_lingkungan.gd` (jalankan dengan xvfb, menghasilkan dua tangkapan layar).

## Versi web (HTML5)

Game ini bisa dimainkan di browser pada `/game/greenway-3d/`. Ekspor memakai Godot 4.3 tanpa utas (tidak butuh header COOP/COEP) dan renderer Compatibility untuk web (`renderer/rendering_method.web`). Jalankan `GODOT=/path/godot ./ekspor-web.sh` dari folder ini; hasilnya disalin ke `web/public/game/greenway-3d/`.

- `index.wasm` mentah 35 MB melebihi batas 25 MiB berkas statis Cloudflare, jadi disimpan sebagai `index.wasm.gz` (sekitar 8 MB). `web-shell/mulai.js` mengunduh berkas gz itu dan mendekompresnya di browser dengan `DecompressionStream`, lalu menyerahkannya ke mesin Godot.
- `web-shell/` adalah halaman pembungkus buatan sendiri (tanpa skrip inline) agar patuh CSP. `web/public/_headers` punya aturan khusus untuk path ini: CSP diganti agar mengizinkan `wasm-unsafe-eval`.
- Template ekspor yang dipakai: `web_nothreads_release.zip` dari Godot 4.3-stable.

## Suara

Semua suara dibuat sendiri dengan sintesis (`tools/buat_suara.py`, hasilnya di `assets/audio/*.wav`, total sekitar 180 KB), tanpa aset pihak lain. `scripts/core/audio_manager.gd` memutar: mesin (loop, nada naik mengikuti kecepatan), desis drift (loop, volume mengikuti status drift), hitung mundur dan "mulai", boost, benturan (terdeteksi dari penurunan kecepatan mendadak), penanda putaran, dan finis. Tombol "Suara" di bilah atas menyalakan atau mematikan bus utama dan tersimpan di `user://pengaturan.cfg`. Uji: `tests/smoke_suara.gd`.

## Model 3D kart (KartRig) - prototipe RUTU

Visual kart adalah rig 3D dari paket "RutusDev Nusantara 3D Character & Kart Rig 01" (`scripts/vehicle/kart_rig.gd`, menggantikan sprite 2D lama `kart_sprite.gd` yang tidak lagi dipakai). Bodi kart, empat roda terpisah, steering roda depan, kemiringan bodi, lampu, dan api knalpot berasal dari rig itu. Gambar RUTU asli dari Anda (`assets/rutu/`) dipasang di atasnya: wajah pengemudi (8 ekspresi: santai, fokus, tegang, semangat, gembira, terkejut, kedip, kecewa), kepala tampak belakang (dipotong dari gambar tampak belakang), setir, cakram roda emas, dan lampu belakang yang menyala lebih terang saat rem. Ekspresi dipilih dari keadaan balap (boost: gembira, drift: semangat, rem: tegang, tabrakan: terkejut).

Ini prototipe RUTU: semua pembalap memakai pengemudi RUTU. KIRA, ARKA, dan DINA hanya berbeda warna bodi kart (`PALET`); model dan wajah khusus mereka menunggu aset. Lampu sorot dan lampu titik dari paket asli tidak dipakai (terlalu berat untuk HP); lampu memakai emisi saja. Potret 2D tetap dipakai di HUD. Uji tampilan: `tests/tangkap_rig.gd`.

## Dinding pembatas

Bentuk tabrakan kart berupa bola berjari-jari 1,2 m (sesuai lebar model), jadi badan kart berhenti di tepi dinding, tidak masuk ke dalamnya. Saat menabrak dinding dengan kecepatan masuk di atas 1,5 m/s, kart dipantulkan: arah hadap diputar 65% ke arah pantulan, kecepatan dikurangi, kart didorong menjauh dari dinding, dan pengemudi berekspresi terkejut. Uji otomatis: `tests/smoke_pantul.gd`.
