# Nusantara Greenway — Gameplay Upgrade 03

## Tujuan
Menambahkan bahaya lintasan yang benar-benar memengaruhi kendali balap, bukan hanya dekorasi visual.

## Perubahan
- `TrackDefinition` kini mendukung `obstacles` opsional agar track lain tidak wajib mendefinisikan rintangan.
- Nusantara Greenway memiliki empat obstacle: dua batang kayu dan dua batu.
- Obstacle dirender mengikuti koordinat lintasan dan offset lateral.
- Ketika kart menyentuh obstacle saat grounded dan tanpa shield, kart mendapat slow effect singkat, collision state, dorongan lateral, serta cooldown agar tidak terkena berulang setiap frame.
- Shortcut perkebunan dan ramp lama tetap dipertahankan.
- Menambahkan `tests/nusantara-greenway.mjs` untuk memeriksa definisi obstacle, posisi terhadap track, ID unik, shortcut, dan ramp.
- `npm run test:race` kini juga menjalankan tes Greenway.

## File yang diubah
- `web/src/game-studio/games/kart-racing/track/trackPath.ts`
- `web/src/game-studio/games/kart-racing/track/greenValley.ts`
- `web/src/game-studio/games/kart-racing/scenes/RaceScene.ts`
- `tests/nusantara-greenway.mjs` (baru)
- `package.json`

## Batasan saat ini
- Obstacle masih statis, belum bergerak.
- Jembatan dan sungai masih landmark visual; belum memiliki collision khusus atau perubahan grip permukaan.
- Shortcut masih berupa jalur tanah yang sudah didefinisikan sebelumnya, belum menjadi percabangan spline terpisah.
- Belum ada screenshot gameplay hasil browser/device.

## Validasi
Perintah yang perlu dijalankan dari root:

```bash
npm ci
npm run typecheck
npm run test:kart
npm run test:race
npm run build
```

Dalam lingkungan pembuatan patch, `npm ci --ignore-scripts` tidak selesai sebelum batas waktu dan `tsc` global tidak dapat menemukan `vite/client`. Karena itu build/typecheck dan tes berbasis esbuild belum dapat diklaim lulus. Jalankan ulang pada Codespaces dengan Node.js >=22.19 sesuai engine requirement Wrangler pada lockfile.
