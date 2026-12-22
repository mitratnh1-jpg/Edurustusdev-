# Skill 3D, web interaktif, dan animasi

Sumber: enam berkas yang diunggah pemilik pada 22 Desember 2026. Dipasang di `.claude/skills/`.

| Arsip | Isi | Lisensi |
|---|---|---|
| `claudedesignskills-main` | 23 skill web 3D dan animasi: `threejs-webgl`, `react-three-fiber`, `gsap-scrolltrigger`, `motion-framer`, `lottie-animations`, `pixijs-2d`, `modern-web-design`, dan lainnya | MIT |
| `claude-animation-skills-main` | 16 skill video pendek: `kurzgesagt`, `vox`, `stick-figure`, `map-route`, `graph`, `low-poly`, `roblox`, dan lainnya. Folder bersama `kit` ada di `.claude/kit` | MIT |
| `3d-engineering-video-claude-skills-main` | `3d-engineering-video`, `higgsfield-blender-render`, `reference-short-teardown` | GPL-3.0 |
| `cad-skill-main` | `parametric-3d-printing` | **PolyForm Noncommercial 1.0.0: hanya untuk keperluan nonkomersial** |
| `blender-skills-main` | 95 skill; semuanya sudah terpasang dengan isi yang sama, jadi tidak disalin ulang | MIT |
| `SKILL_1.md` | Sama persis dengan `web3d-integration-patterns` | MIT |

## Perbedaan dari arsip asli

- Tidak disalin: salinan zip ganda, gambar dokumentasi, dan pratinjau contoh.
- Emoji bintang berkilau di beberapa README dan skrip dihapus sesuai aturan nomor 7.
- Salah ketik f-string di `react-three-fiber/scripts/component_generator.py` diperbaiki; skrip aslinya tidak bisa dijalankan.

## Batas pemakaian

- `parametric-3d-printing` jangan dipakai untuk benda yang dijual atau untuk bagian produk berbayar.
- Kode GPL dari `3d-engineering-video` jangan disalin ke kode aplikasi atau game. Video hasilnya tidak terkena lisensi itu.
- Skill bergaya merek (`minecraft`, `roblox`, `sims`, `ps2`, `kurzgesagt`, `vox`, `anthropic`, dan sejenisnya) hanya untuk klip video. Game di repo ini tetap memakai tampilan, aset, dan nama buatan sendiri.
- Untuk tugas game, `router` tetap dimuat lebih dulu (lihat `docs/SKILL-GAMEDEV.md`).

## Yang perlu disiapkan sebelum dipakai

- Skill video: jalankan `bash .claude/kit/setup.sh` sekali. Pasang ffmpeg dan Node.js lebih dulu; skrip ini mengunduh three.js, Playwright, dan Chromium.
- `3d-engineering-video`: salin alatnya dulu dengan `cp -r .claude/skills/3d-engineering-video/kit ~/kit`. Langkah render memakai layanan GPU berbayar Higgsfield.
- `parametric-3d-printing`: `pip install -r .claude/skills/parametric-3d-printing/requirements.txt`.

Skill ini hanya alat bantu pengembangan. Tidak ada yang ikut ke situs atau aplikasi, dan pustaka yang dibahas di dalamnya tidak ditambahkan ke `package.json`.
