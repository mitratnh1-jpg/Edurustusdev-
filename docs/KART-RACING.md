# Rutusdev Kart Racing (prototipe fase 0 dan 1)

Game baru yang berdiri sendiri di samping Quiz Racing Classic. Engine, fisika, render, dan aset terpisah. Quiz Racing tidak diubah.

## Fase 0: hasil audit

| Area | Temuan |
| --- | --- |
| Registry genre | `types.ts` (`GameGenre`), `templates.ts`, `access.ts` (`ALL_GENRES`, `FREE_GENRES`), `contentAdapter.ts`, `App.tsx` (render per `activeGenre`), `StudentLinkView.tsx` |
| Kontrak game | `QuizRacingGame` menerima `game, playerName, mode, roomCode, difficulty, initialProgress, onSubmitAnswer, onProgress, onComplete, onExit, holdPause` |
| XP dan mastery | `masteryEngine.ts` (`awardXpOnce`, `XP_RULES`), `RecoveryChallengePanel.tsx` |
| Nilai ke server | `kirimNilai.ts`, handler `handleSubmitAnswer`, `handleProgress`, `handleComplete` di `App.tsx` |
| Build | Vite, React 18. Phaser dimuat lewat `import()` sehingga hanya terunduh saat Kart Racing dibuka. Bundel offline Free (`pemain.js`) tidak memuat Phaser |
| Database | Tidak ada perubahan D1 pada fase ini |

Keputusan: prototipe diluncurkan lewat `?kart=prototipe` di halaman Game Studio. Pendaftaran genre baru ke katalog, editor, dan paket akses dikerjakan di fase 7 supaya Quiz Racing tidak berisiko.

## Dependensi baru

`phaser` 4.3.0 (versi dikunci, tanpa tanda `^`). Dipilih sesuai spesifikasi produk. Hanya dimuat lazy.

## Fase 1: yang ada

- Fisika kart kustom (`kart/kartPhysics.ts`): langkah waktu tetap 1/60 dtk dengan interpolasi render, akselerasi bertahap, rem dan mundur terbatas, kemudi tergantung kecepatan dengan momentum, cengkeraman lateral, tabrakan dinding dengan pantulan dan kehilangan kecepatan menurut bobot.
- Drift dan turbo dasar: drift mengisi tiga tingkat, energi tersimpan, tombol turbo menghabiskan energi.
- Tiga kelas kart (`config/vehicles.ts`): Speed, Balanced, Heavy dengan angka handling berbeda.
- Lintasan (`track/trackPath.ts`, `track/greenValley.ts`): garis tengah spline tertutup, batas kiri dan kanan, 4 checkpoint berurutan, 3 putaran, validasi bahwa checkpoint tidak bisa dilompati dan balik arah tidak dihitung.
- Proyeksi isometrik diagonal (`core/isoProjection.ts`). Fisika memakai koordinat dunia 2D, layar hanya hasil proyeksi.
- Scene Phaser (`scenes/RaceScene.ts`): kamera mengikuti dengan peredaman, look-ahead, zoom turbo, guncangan terbatas saat tabrakan, partikel asap dan api dengan batas 70, lintasan digambar sekali.
- Kontrol: joystick analog melayang, GAS, REM, DRIFT, TURBO dengan multitouch. Semua input dilepas saat `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, dan `orientationchange`. Keyboard: panah atau WASD, Spasi drift, Shift turbo.
- Jeda otomatis saat tab disembunyikan, hitung mundur, layar hasil, ulangi, ganti kart.

## Belum dibuat (fase berikutnya)

Lompatan dan ramp, shortcut, zona respawn, tiga rival AI, item box, sprite dan aset orisinal, dua lintasan lain, Knowledge Gate dan integrasi XP, launcher dan Class Tournament, pengujian di perangkat nyata. Visual kart saat ini bentuk geometris sementara, bukan sprite final.

## Pengujian

`npm run test:kart` menjalankan 31 pengujian: fisika, drift, turbo, tabrakan, lintasan, putaran, penyetir uji yang menyelesaikan 3 putaran dengan dan tanpa drift.
