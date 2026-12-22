# Skill web 3D, animasi video, dan CAD

Sumber: `SKILL_1.md` dan lima arsip zip yang diunggah pemilik pada 22 Desember 2026. Semua isi sudah dibaca sebelum dipasang: tidak ada hook, tidak ada instruksi tersembunyi, tidak ada kredensial. Skill baru terbaca oleh sesi yang dimulai dari cabang yang memuat berkas ini.

## Yang dipasang

| Arsip | Skill di `.claude/skills/` | Lisensi | Salinan lisensi |
|---|---|---|---|
| `claudedesignskills-main` dan `SKILL_1.md` | `aframe-webxr`, `animated-component-libraries`, `animejs`, `babylonjs-engine`, `barba-js`, `blender-web-pipeline`, `gsap-scrolltrigger`, `lightweight-3d-effects`, `locomotive-scroll`, `lottie-animations`, `modern-web-design`, `motion-framer`, `pixijs-2d`, `playcanvas-engine`, `react-spring-physics`, `react-three-fiber`, `rive-interactive`, `scroll-reveal-libraries`, `skill-creator`, `spline-interactive`, `substance-3d-texturing`, `threejs-webgl`, `web3d-integration-patterns` | MIT (`skill-creator`: Apache-2.0) | `web3d-integration-patterns/LICENSE-claudedesignskills`, `skill-creator/LICENSE.txt` |
| `claude-animation-skills-main` | `anthropic`, `breakdown`, `dan-koe`, `graph`, `kurzgesagt`, `low-poly`, `map-route`, `minecraft`, `minimalistic-graphics`, `ps2`, `roblox`, `sims`, `stick-figure`, `vox`, `zach-3d-films`, `zach-d-films` | MIT, huruf memakai OFL | `.claude/kit/LICENSE`, `.claude/kit/fonts/OFL-*.txt`, `stick-figure/engine/template/web/fonts/OFL-*.txt` |
| `3d-engineering-video-claude-skills-main` | `3d-engineering-video`, `higgsfield-blender-render`, `reference-short-teardown` | GPL-3.0-or-later | `LICENSE` di tiap folder |
| `cad-skill-main` | `parametric-3d-printing` | PolyForm Noncommercial 1.0.0 | `parametric-3d-printing/LICENSE` |
| `blender-skills-main` | Tidak ada yang baru: 96 skill-nya sudah terpasang dan isinya sama persis | - | - |

`SKILL_1.md` sama persis dengan `web3d-integration-patterns` di arsip `claudedesignskills-main`, jadi hanya dipasang sekali.

## Batas pemakaian

- `parametric-3d-printing` hanya boleh dipakai untuk keperluan nonkomersial. Jangan dipakai untuk benda yang dijual atau untuk bagian produk berbayar.
- Kode GPL dari `3d-engineering-video` jangan disalin ke kode aplikasi atau game. Video hasilnya tidak terkena lisensi itu.
- Skill bergaya merek (`minecraft`, `roblox`, `sims`, `ps2`, `kurzgesagt`, `vox`, `anthropic`, dan sejenisnya) hanya untuk klip video. Game di repo ini tetap memakai tampilan, aset, dan nama buatan sendiri.

## Yang perlu disiapkan sebelum dipakai

Tidak ada program tambahan yang dipasang bersama skill ini. Pemasangan berikut dilakukan hanya setelah pemilik setuju.

- Skill animasi video memakai `.claude/kit/` lewat jalur `../../kit` dari folder skill, jadi folder itu jangan dipindah. Pemakaian pertama menjalankan `bash .claude/kit/setup.sh` (mengunduh three.js, GSAP, HyperFrames, dan Playwright). `stick-figure` dan `zach-d-films` butuh `--voice` (sekitar 1 GB). Hasil unduhan sudah diabaikan oleh `.claude/kit/.gitignore`.
- Contoh suara `stick-figure` (`vo_kokoro.wav`, 1,7 MB) tidak disertakan. `make.sh` membuatnya lagi dengan suara gratis Kokoro.
- `3d-engineering-video` dan `higgsfield-blender-render` butuh konektor Higgsfield dengan kredit berbayar. Kit-nya ada di `.claude/skills/3d-engineering-video/kit/`; bila GitHub sumbernya tidak terjangkau, salin dengan `cp -r .claude/skills/3d-engineering-video/kit ~/kit`.
- `parametric-3d-printing` butuh Python 3.10 sampai 3.12 dan paket di `requirements.txt` miliknya, dipasang di lingkungan virtual terpisah.

## Yang tidak dipasang

Situs contoh, gambar pratinjau, salinan zip, `CLAUDE.md` milik arsip, serta konfigurasi MCP (`.mcp.json`, `.cursor/mcp.json`).

## Skill yang relevan untuk proyek ini

| Pekerjaan | Skill |
|---|---|
| Aset 3D dari Blender ke web | `blender-web-pipeline`, `substance-3d-texturing` |
| Game Studio 3D (three.js) | `threejs-webgl`, `web3d-integration-patterns` |
| Animasi halaman web | `modern-web-design`, `gsap-scrolltrigger`, `motion-framer` (pustaka baru tetap perlu persetujuan) |
| Klip promosi atau materi belajar | `kurzgesagt`, `stick-figure`, `breakdown`, `map-route`, `graph` |

Untuk tugas game, `router` tetap dimuat lebih dulu (lihat `docs/SKILL-GAMEDEV.md`).
