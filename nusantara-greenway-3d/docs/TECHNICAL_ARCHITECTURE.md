# Arsitektur teknis Nusantara Greenway 3D

Godot 4.3, renderer Compatibility di web. Semua dunia dibangun dari kode; aset biner hanya model karakter, model kart, bunyi, dan musik. Penjelasan fitur ada di `docs/GREENWAY-3D-*.md` pada akar repo.

| Folder | Isi |
| --- | --- |
| `scripts/core/` | `main.gd` (alur babak), input, kualitas grafik adaptif, bunyi, musik, istilah |
| `scripts/vehicle/` | Fisika kart, model kart, kamera balap, tabrakan |
| `scripts/ai/`, `scripts/race/` | Rival, hitung mundur, putaran, peringkat |
| `scripts/track/` | Lintasan, pemandangan, gunung, kampung, jembatan, gua |
| `scripts/petualangan/` | Jalan kaki, perahu, kapal, pulau, gua, kepulangan, simpanan |
| `scripts/kuis/` | Bank soal, panel soal, bantuan belajar, tugas guru |
| `scripts/ui/`, `scripts/web/` | HUD, menu, tema, penghubung dengan halaman web |
| `web-shell/` | Halaman pembungkus tanpa skrip inline supaya patuh CSP |
| `tools/` | Pembuat bunyi, musik, dan model ringkas |
| `tests/` | `smoke_*.gd` (uji otomatis) dan `tangkap_*.gd` (gambar layar) |

## Menjalankan

```
godot --path nusantara-greenway-3d
godot --headless --path nusantara-greenway-3d --fixed-fps 60 -s res://tests/smoke_drive.gd
GODOT=/path/godot ./ekspor-web.sh
```

Setiap uji mencetak `SELESAI gagal=0` bila lulus.

## Versi web

- Alamat: `/game/greenway-3d/`. Ekspor tanpa utas, jadi tidak butuh header COOP/COEP.
- `index.wasm` mentah 35 MB melebihi batas berkas statis Cloudflare (25 MiB). Berkas disimpan sebagai `index.wasm.gz` dan dibuka di peramban oleh `web-shell/mulai.js`.
- `web/public/_headers` mengizinkan `wasm-unsafe-eval` hanya untuk path ini.

## Uji di perangkat asli

Belum ada angka FPS, suhu, dan memori dari HP atau tablet asli. Uji otomatis berjalan di komputer dengan grafis perangkat lunak, jadi angkanya tidak mewakili HP. Saat menguji, coba balapan penuh dan bab kapal, lalu catat merek HP, mode grafik, dan bagian yang terasa patah.
