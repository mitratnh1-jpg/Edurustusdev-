# Nusantara Greenway 3D: rancangan prototype

Proyek Godot 4.3 yang berdiri sendiri di folder `nusantara-greenway-3d/`. Game 2D (Kart Racing dan Quiz Racing di `web/`) tidak diubah.

## Target Stage 01 (3D Foundation)
- Satu kart 3D chibi placeholder dengan empat roda terpisah, roda depan berbelok, bodi miring mengikuti belokan dan permukaan.
- Satu lintasan Greenway Jungle dibuat prosedural dari kurva tertutup: tanjakan, turunan, tikungan lebar dan sempit, dinding pembatas merah putih, garis start, pohon.
- Kamera third-person di belakang dan sedikit di atas kart, mengikuti dengan interpolasi, tertinggal saat belok, FOV melebar saat cepat dan boost.
- Kontrol sentuh (Stage 03): stik analog melayang di setengah layar kiri (kurva respons berpangkat 1,4 dan zona mati kecil, jadi sentuhan sedikit membelok sedikit, lepas jari kembali lurus), tombol GAS, REM, DRIFT di kanan, tombol mode (Manual, Auto Gas, Cruise) dan sensitivitas 0,5 sampai 1,5 di kanan atas. Pengaturan tersimpan di `user://pengaturan.cfg`. Multi-touch: kemudi, drift, dan gas/rem bisa bersamaan. Tata letak mengikuti ukuran layar (skala 0,6 sampai 1,6) dan sudah dicek pada 800x360. Tombol GAS hanya aktif pada mode Manual.
- Kontrol keyboard untuk uji: panah atau WASD, Spasi drift, 1 Manual, 2 Auto Gas (bawaan), 3 Cruise, R reset.

## Yang sudah termasuk dari Stage 02
Akselerasi bertahap, kemudi bergantung kecepatan, grip normal dan grip drift, boost setelah drift, Auto Gas dan Cruise, pemulihan jatuh. Tabrakan dinding mengurangi kecepatan tanpa membalik kart.

## Stage 04: balapan penuh
Menu pilih pembalap (RUTU, KIRA, ARKA), hitung mundur 3-2-1-GO, tiga putaran, tiga rival AI (dua karakter lain ditambah DINA) yang mengikuti jalur lintasan dan memperlambat diri di tikungan, posisi balapan dari kemajuan di lintasan (putaran dan titik terdekat, bukan jarak lurus ke garis finish), daftar peringkat berpotret, peta mini, layar hasil dengan putaran tercepat, tombol Main lagi dan Pilih karakter. Setelah pemain finis, kart pemain berjalan otomatis. Kart tidak saling bertabrakan pada prototype ini.

## Stage 05: karakter dan visual
Karakter lama dipakai ulang: sprite RUTU, KIRA, ARKA, DINA 8 arah dari Kart Racing 2D (`assets/characters/`) dipasang sebagai billboard di dunia 3D. Frame dipilih dari sudut kart terhadap kamera, sehingga kart terlihat dari belakang, samping, atau depan sesuai arah. Ada bayangan, kemiringan saat belok dan drift, pantulan halus, asap saat drift, dan percikan api saat boost. Emosi pemain (santai, fokus, semangat, antusias, tegang, gembira, kecewa) tampil sebagai label berwarna di HUD.

Keterbatasan: wajah di sprite tidak berubah ekspresi di dunia 3D (wajah vektor milik versi 2D belum dipindahkan), roda tidak berputar karena menyatu di sprite, dan belum ada audio.

## Stage 06: optimasi
Tombol Grafik Tinggi atau Hemat (resolusi 3D 70 persen) tersimpan di perangkat. HUD menampilkan FPS untuk pengujian perangkat. Fisika memakai bola tabrakan agar tidak tersangkut sambungan mesh. Pengujian FPS, suhu, memori, dan ekspor APK belum dilakukan; lihat `ANDROID_TESTING.md`.

## Parameter awal
Terdapat di `data/kart_stats/balanced.json`: kecepatan maksimum 24 m/s, mundur 6 m/s, akselerasi 14, rem 30, belok maksimum 1,9 rad/s, grip 9, grip drift 2,4, kecepatan boost 32. Nilai ini untuk penyetelan, bukan final.
