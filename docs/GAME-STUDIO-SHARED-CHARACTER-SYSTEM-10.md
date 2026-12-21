# Rutusdev Edu — Shared Character System 1.0

## Tujuan
Satu sistem identitas karakter yang konsisten untuk seluruh genre Game Studio. Sistem memperluas avatar lama tanpa mengganti engine, menghapus kostum, atau merusak progres yang tersimpan.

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
- Mystery Island 3D: `createExplorerModel` menerima gender, jenjang, dan warna kulit dari profil bersama; ekspresi ikut berubah saat berjalan dan melompat.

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
Kart Racing memakai sprite pembalap sendiri (RUTU, KIRA, ARKA), bukan renderer vektor. Identitasnya disatukan lewat jenjang di profil bersama: SD = RUTU, SMP = KIRA, SMA/SMK = ARKA. Menu pilih pembalap menandai "Sesuai profilmu", dan memilih pembalap menyimpan `ageGroup` ke profil sehingga game lain ikut menyesuaikan.
