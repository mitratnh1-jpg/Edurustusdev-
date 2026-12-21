# Nusantara Greenway — Dynamic World 04

## Tujuan
Menambahkan ambience hidup pada lintasan tanpa mengubah physics, racing line, checkpoint, collision, XP, atau integrasi pembelajaran.

## Implementasi
- `RaceScene` memiliki graphics layer ambience pada depth 4.5 (di bawah kart, di atas dekorasi).
- Daun tropis bergerak mengikuti jalur deterministik di area luar lintasan.
- Glints di sekitar sungai memberi kesan pantulan air.
- Kunang-kunang bergerak di area desa/air terjun.
- Jumlah efek dibatasi (18 daun, 9 glints, 7 kunang-kunang).
- Efek dinonaktifkan untuk reduced-motion dan ketika game pause.
- Efek dekoratif tidak memengaruhi collision atau skor.

## File berubah
- `web/src/game-studio/games/kart-racing/scenes/RaceScene.ts`
- `package.json` (script test baru)
- `tests/nusantara-dynamic-world.mjs` (test source-level)

## Pengujian
Jalankan:
```bash
npm ci
npm run test:nusantara:dynamic
npm run test:nusantara
npm run test:race
npm run typecheck
npm run build
```

## Batasan
Ini adalah tahap ambience dinamis, bukan simulasi air 3D atau animasi tile. Efek digambar secara procedural dengan Phaser Graphics. Build/typecheck penuh belum dijalankan dalam lingkungan patch karena dependency `node_modules` tidak tersedia.
