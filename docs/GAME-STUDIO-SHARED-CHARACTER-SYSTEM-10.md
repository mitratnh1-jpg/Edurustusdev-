# Rutusdev Edu — Shared Character System 1.0

## Tujuan
Satu sistem identitas karakter yang konsisten untuk seluruh genre Game Studio. Sistem memperluas avatar lama tanpa mengganti engine, menghapus kostum, atau merusak progres yang tersimpan.

## Empat karakter bersama
Semua game memakai empat karakter yang sama, dari model buatan sendiri di `aset-sumber/karakter-kart-03/`:
- RUTU (laki-laki, gaya klasik): baju dan kart biru-kuning, rambut cokelat acak.
- ARKA (laki-laki, gaya petualang): baju dan kart merah, rambut runcing.
- KIRA (perempuan, gaya klasik): baju dan kart merah muda, kuncir kuda dengan ikat rambut merah muda.
- DINA (perempuan, gaya petualang): baju dan kart kuning, rambut bergelombang sebahu dengan bando kuning.

Daftar dan warnanya ada di `web/src/game-studio/karakterBersama.ts`.

Wujud karakter seragam di semua game, kecuali Nusantara Greenway 3D (Godot):
- Game 2D (Platform Adventure, Mystery Escape, Sort & Match, menu karakter): kepala memakai gambar asli `/assets/kart/<id>-tokoh.webp`; badan, kaki, dan tangan tetap dianimasikan secara vektor dengan warna baju karakter. Gambar itu berisi enam wajah (santai, senang, semangat, fokus, kaget, sedih), jadi mata, alis, dan mulut benar-benar berubah mengikuti `expression`. Selama gambar belum termuat, kepala vektor dipakai sebagai cadangan.
- Quiz Racing: kendaraan mobil memakai sprite kart yang sama dengan Kart Racing (frame belakang, serong saat berbelok). Motor, sepeda, dan roket tetap vektor.
- Mystery Island 3D: kepala sepenuhnya 3D (rambut, kuncir, bando, warna baju per karakter) tanpa tempelan gambar. Wajah berekspresi halus: gembira saat jawaban benar, sedih saat salah, kaget saat melompat, fokus saat berlari, dan berkedip (`MysteryIsland3D.tsx`, mata, mulut, alis, dan pipi di `ExplorerRig`).
- Kart Racing: sprite 16 arah, empat ban berputar di semua arah, dan wajah yang berubah saat balapan.

Semua URL aset memakai `asetKart()` dengan versi (`ASET_KART_VERSI`) agar cache peramban dan service worker tidak menyajikan gambar lama. Profil menyimpan `karakter`; gender dan gaya selalu diturunkan dari karakter. Profil lama dimigrasikan dari pasangan gender + gaya (laki/klasik = RUTU, laki/petualang = ARKA, perempuan/klasik = KIRA, perempuan/petualang = DINA). Menu "Pilih dan Atur Karakter" menampilkan empat kartu berpotret kepala.

## Variasi profil
- Gender: laki-laki dan perempuan.
- Jenjang: SD, SMP, SMA/SMK.
- Warna kulit: cerah, kuning langsat, sawo matang, gelap.
- Gaya: klasik dan petualang.
- Peran/kostum: Penjelajah, Cendekia, Ilmuwan, Teknisi, Pemandu.
- Aksesori progres: kompas, kacamata, jubah, bintang, sayap, mahkota.

## Ekspresi
`neutral`, `happy`, `focused`, `surprised`, `excited`, `worried`, `sad`. Jika ekspresi tidak diberikan, renderer memilih ekspresi berdasarkan pose.

## Pose / animasi
`idle`, `walk`, `run`, `jump`, `fall`, `interact`, `think`, `celebrate`, `hurt`, `defeat`. Gerakan anggota tubuh tetap menggunakan interpolasi/damping yang telah tersedia.

## Integrasi game
- Platform Adventure: `engine.ts` → `drawCharacter2D`.
- Mystery Escape: `MysteryEscapeGame.tsx` → `drawCharacter2D`.
- Sort & Match: `CharacterCompanion.tsx`.
- Quiz Racing dan Kart Racing: `drawRaceVehicle2D`, ekspresi pengemudi terlihat pada visor/helm.
- Mystery Island 3D: `createExplorerModel` menerima karakter, gender, jenjang, dan warna kulit dari profil bersama; rambut, ikat rambut/bando, dan warna baju mengikuti karakter; ekspresi ikut berubah saat berjalan dan melompat.
- Quiz Racing: tiga rival adalah tiga karakter lain selain pilihan pemain.
- Nusantara Greenway 3D (Godot) belum memakai karakter bersama karena perlu ekspor ulang dari Godot.

## Penyimpanan dan kompatibilitas
Profil tetap disimpan pada key `rutusdev_avatar_profile_v1`. Profil lama otomatis dimigrasikan saat dibaca: jika belum memiliki `ageGroup` atau `skinTone`, nilai default `sma-smk` dan `sawo-matang` diterapkan. Statistik dan aksesori yang sudah terbuka tetap dipertahankan.

## Performa dan biaya
Karakter 2D digambar melalui Canvas 2D secara lokal; model 3D dibuat melalui Three.js. Tidak ada request jaringan, tabel database baru, atau penyimpanan cloud tambahan untuk sistem karakter. Batasi DPR canvas sesuai implementasi yang ada dan hormati `prefers-reduced-motion`.

## File utama
- `web/src/game-studio/avatarProfile.ts` — profil, variasi, dan persistensi lokal.
- `web/src/game-studio/characterRenderer.ts` — renderer 2D, pose, ekspresi, dan pengemudi balap.
- `web/src/game-studio/components/CharacterCompanion.tsx` — komponen karakter bersama.
- `web/src/game-studio/components/AvatarCustomizerModal.tsx` — UI kustomisasi.
- `web/src/game-studio/engine3d/islandAssets.ts` — model explorer 3D.
- `web/public/assets/characters/character-system.json` — manifest variasi dan integrasi.

## Validasi
Jalankan `npm run test:characters`. Lakukan `npm run typecheck` dan `npm run build` pada lingkungan yang sudah memasang dependensi proyek sebelum deployment.

## Integrasi Kart Racing (catatan penerapan)
Kart Racing memakai sprite pembalap dari `aset-sumber/karakter-kart-03/` (diolah oleh `scripts/olah-karakter-kart.mjs`). Pilihan pembalap sama dengan `karakter` di profil bersama: memilih pembalap di Kart Racing mengganti karakter di semua game, dan sebaliknya. Menu menandai "Sesuai profilmu". Tiga rival adalah tiga karakter lain.
