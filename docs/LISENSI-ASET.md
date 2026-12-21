# Lisensi aset

Berkas ini dibuat oleh `scripts/render-kart-sprites.mjs` bersama `web/public/assets/lisensi-aset.json`. Jangan diedit manual; ubah skripnya lalu jalankan ulang.

## Kebijakan

- Hanya aset berlisensi CC0, atau CC-BY dengan atribusi yang tercatat di manifes.
- GPL, CC-BY-SA, dan lisensi NonCommercial (NC) ditolak. `scripts/lib-lisensi.mjs` memeriksa `License.txt` paket sumber dan menghentikan render bila tidak memenuhi.
- `npm run test:aset` memeriksa manifes, SHA-256 berkas asal, dan anggaran ukuran sprite.

## Paket sumber

Kenney Car Kit 3.1, penulis Kenney (https://kenney.nl), lisensi CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). SHA-256 zip unduhan: `fac7dacac5c7874348cf19729af3ef205f3d366493edaf0a827d93f4fdf3d0c4`. Salinan model GLB, pratinjau, dan License.txt ada di `aset-sumber/kenney-car-kit/`.

## Aset yang dipakai

| Nama | Penulis | URL sumber | Lisensi | Tanggal unduh | Berkas asal | SHA-256 berkas asal | Catatan modifikasi |
| --- | --- | --- | --- | --- | --- | --- | --- |
| kart-oopi | Kenney | https://kenney.nl/assets/car-kit | CC0 1.0 | 2026-12-21 | `Car Kit 3.1: Models/GLB format/kart-oopi.glb` | `09c1a7522345761dec9d0d1efbf6093aa1611a5ccbd825e1e3260b1607a2d8ab` | Dirender menjadi sprite 16 arah (tiap 22,5 derajat, elevasi kamera 20 derajat, latar transparan) dengan Three.js; tidak ada perubahan pada model. |
| kart-oobi | Kenney | https://kenney.nl/assets/car-kit | CC0 1.0 | 2026-12-21 | `Car Kit 3.1: Models/GLB format/kart-oobi.glb` | `035c80531d201f050fb38c3edb348833fd0f6be0b2a132fe8d804f52a15e5756` | Dirender menjadi sprite 16 arah (tiap 22,5 derajat, elevasi kamera 20 derajat, latar transparan) dengan Three.js; tidak ada perubahan pada model. |
| kart-oozi | Kenney | https://kenney.nl/assets/car-kit | CC0 1.0 | 2026-12-21 | `Car Kit 3.1: Models/GLB format/kart-oozi.glb` | `116afde6ab8e4b94ff8f2d79ea0ef8cca15bab3a3aad2c5d73c0dc0fed5da654` | Dirender menjadi sprite 16 arah (tiap 22,5 derajat, elevasi kamera 20 derajat, latar transparan) dengan Three.js; tidak ada perubahan pada model. |
| colormap | Kenney | https://kenney.nl/assets/car-kit | CC0 1.0 | 2026-12-21 | `Car Kit 3.1: Models/GLB format/Textures/colormap.png` | `f3622a03a20c6696065cae9cbe391351be873508af190c2ebd1d420c055787a5` | Warna ungu pada tekstur digeser (hue) untuk 6 varian warna kart saat dirender; tekstur asli tidak diubah di repo. |

## Berkas turunan

Sprite sheet 4 x 4 (16 arah) WebP per kelas kart dan warna, ditambah `bayangan.webp`, di `web/public/assets/kart/`. Total 378.2 KB dari anggaran 400 KB.

Karakter di halaman Kredit (Game Studio) menyebut Kenney.nl, meski CC0 tidak mewajibkannya.
