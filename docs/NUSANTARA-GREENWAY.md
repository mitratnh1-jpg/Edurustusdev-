# Nusantara Greenway — World 01

Implementasi pertama lintasan bertema Indonesia untuk Rutusdev Kart Racing.

## Perubahan
- Nama lintasan pada UI: `Nusantara Greenway`.
- ID internal `green-valley` dipertahankan agar kontrak prototipe, pengujian, dan progres lama tidak berubah.
- Warna latar arena digeser ke hijau-toska tropis.
- Vegetasi memakai palet hijau tropis yang lebih beragam.
- Landmark statis ditambahkan di sekitar sirkuit: sawah terasering, rumah desa, kolam/sungai kecil, air terjun, dan kelompok pohon kelapa.
- Landmark hanya dekorasi visual; tidak mengubah collision, jalur AI, checkpoint, item, shortcut, atau fisika.

## Gameplay yang tetap dipertahankan
- 3 putaran.
- 4 checkpoint berurutan.
- 2 ramp.
- 1 shortcut tanah.
- 15 kotak item.
- 3 gerbang Knowledge Racing per putaran.
- 3 rival AI.
- Kontrol analog dan tombol sentuh yang sudah ada.

## File yang diubah
- `web/src/game-studio/games/kart-racing/track/greenValley.ts`
- `web/src/game-studio/games/kart-racing/scenes/RaceScene.ts`

## Catatan teknis
Landmark dirender sebagai geometri Phaser Graphics pada saat scene dibuat, sehingga tidak menambah request jaringan atau file tekstur eksternal. Dekorasi tidak memiliki body fisika dan tidak ikut dihitung sebagai obstacle.

## Verifikasi yang harus dijalankan di lingkungan proyek
```bash
npm ci
npm run typecheck
npm run test:kart
npm run test:race
npm run build
```

Lakukan uji visual pada Android portrait dan landscape. Periksa apakah landmark terlihat dari kamera saat kart bergerak dan tidak menutupi jalan. Karena dependensi belum dipasang dalam lingkungan pembuatan patch, hasil typecheck/build belum diklaim lulus.
