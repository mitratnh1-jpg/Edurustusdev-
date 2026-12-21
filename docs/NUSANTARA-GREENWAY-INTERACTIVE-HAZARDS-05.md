# Nusantara Greenway — Interactive Track Hazards (Tahap 05)

## Tujuan
Meningkatkan variasi tantangan lintasan tanpa mengubah sistem inti fisika kart, checkpoint, lap, shortcut, item, atau Quiz Knowledge Gate.

## Perubahan
- Batang kayu di area desa (`log-village-1`) kini bergerak menyapu lateral secara periodik.
- Gerakan dibatasi pada amplitudo 28 unit dari posisi dasar, sehingga tetap berada dalam koridor lintasan yang telah disiapkan.
- Posisi visual dan posisi collision memakai helper yang sama agar tidak terjadi ketidaksesuaian antara gambar dan hitbox.
- Renderer statis melewati batang kayu tersebut; renderer race-loop menggambarnya ulang setiap frame dengan highlight ringan.
- Tiga rintangan lain tetap statis.
- Saat reduced-motion aktif, batang kayu kembali ke posisi dasar.

## File berubah
- `web/src/game-studio/games/kart-racing/scenes/RaceScene.ts`
- `tests/nusantara-interactive-hazards.mjs`
- `package.json`

## Pengujian
Jalankan:

```bash
node tests/nusantara-interactive-hazards.mjs
npm run test:nusantara
npm run test:race
npm run typecheck
npm run build
```

Tes sumber tahap 05 memeriksa helper posisi dinamis, batas gerak, sinkronisasi collision-render, dan renderer visual. Pemeriksaan typecheck/build penuh perlu dilakukan pada lingkungan proyek setelah dependensi diinstal.

## Batasan tahap ini
Ini merupakan satu rintangan bergerak deterministik, bukan sistem hazard generik/editor lintasan. Belum ada animasi jembatan yang dapat runtuh, obstacle yang muncul acak, atau event cuaca yang mengubah handling. Pengembangan tersebut sebaiknya menjadi tahap terpisah setelah uji playtest.
