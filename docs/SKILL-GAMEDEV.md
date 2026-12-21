# Skill pengembangan game (gamedev)

Sumber: arsip `awesome-gamedev-agent-skills` (Apache-2.0, salinan lisensi di `.claude/skills/router/LICENSE-gamedev-skills`) yang diunggah pemilik pada 21 Desember 2026.

## Yang dipasang

- `router` dan 82 skill di `.claude/skills/` (Godot, Unity, Unreal, three.js, Phaser, disiplin seperti `game-feel`, `audio-design`, `game-visuals`, `physics-tuning`, genre, dan alur kerja).
- `CLAUDE.md` berisi baris: untuk setiap tugas pengembangan game, muat skill `router` lebih dulu lalu ikuti skill yang ditunjuknya.
- Skill `godot-export` dari arsip ini dipasang dengan nama `godot-project-export` karena nama `godot-export` sudah dipakai skill Blender (ekspor GLB untuk Godot). Router sudah menunjuk nama baru.
- `design-system` (SKILL.md terpisah dari pemilik) dipasang di `.claude/skills/design-system/`. Skill ini merujuk berkas `references/*.md`, `hooks/yaml-helper.sh` dan `.claude/docs/` yang tidak ikut dikirim, jadi hanya kerangka alurnya yang bisa dipakai (penulisan GDD per bagian di `design/gdd/`). Kirim berkas pendukungnya bila ingin dipakai penuh.

## Skill yang paling relevan untuk proyek ini

| Pekerjaan | Skill |
|---|---|
| Nusantara Greenway 3D (Godot 4.3) | `godot-3d-essentials`, `godot-physics`, `godot-audio`, `godot-shaders`, `godot-project-export`, `godot-gdscript-headless-testing` |
| Rasa tabrakan, guncangan kamera, hit-stop | `game-feel`, `physics-tuning`, `camera-systems` |
| Efek suara dan mixing | `audio-design`, `godot-audio` |
| Jalan, langit, pemandangan, partikel | `game-visuals`, `shader-programming` |
| Kart Racing 2D dan Quiz Racing (Phaser) | `phaser-core`, `phaser-arcade-physics`, `web-game-playtest` |
