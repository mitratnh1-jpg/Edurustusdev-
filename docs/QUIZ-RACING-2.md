# Quiz Racing 2.0: kemudi analog (Milestone A)

Rancangan "Quiz Racing 2.0 / Educational Arcade Racing" dikerjakan bertahap. Dokumen ini mencatat tahap yang sudah selesai dan apa yang sengaja belum dikerjakan.

## Prinsip yang dijaga

- Tetap Canvas 2D, tanpa dependensi baru, tanpa migrasi D1, tanpa polling. Seluruh fisika berjalan di sisi klien.
- Jawaban benar tidak pernah pindah ke klien. Penilaian tetap lewat `onSubmitAnswer` (server). XP, mastery, remedial, Solo, Kelas, dan PRO tidak berubah.
- Tombol, keyboard, dan jentik tetap tersedia sebagai alternatif. Joystick tidak diterjemahkan menjadi `shiftLane`.

## Tahap yang selesai: fisika kendaraan analog

Berkas baru di `web/src/game-studio/racing/`:

| Berkas | Isi |
| --- | --- |
| `analogController.ts` | `STICK_DEAD_ZONE = 0,12`, kurva `STICK_CURVE = 1,35`, `applyDeadZone`, `analogSteer` (masukan tidak valid dianggap 0). |
| `vehicleHandling.ts` | Tabel karakter per kendaraan dan `handlingFor` (kendaraan tak dikenal memakai mobil). |
| `vehiclePhysics.ts` | `stepAnalog` (kemudi bebas), `stepAssist` (pegas pindah jalur), `speedSteerFactor`, batas jalan. |

Posisi lateral `x` memakai koordinat jalur: pusat jalur ke-i bernilai `i` (0 sampai 2). Batas jalan `-0,2` sampai `2,2`.

### Cara kerja

- Langkah fisika tetap `1/120` detik (sub-step) dan `dt` per frame dibatasi `0,05` detik, jadi hasilnya tidak bergantung refresh rate (diuji 30, 45, 60, 90, 120, 144 Hz).
- Kemudi analog: masukan dihaluskan (`tau` 0,05 detik), percepatan lateral = `steerPower × faktorKecepatan × grip × permukaan × kemudi − redaman × kecepatanLateral`. Dilepas = kendaraan meluncur lalu berhenti di tempat, tidak otomatis kembali ke tengah.
- Faktor kecepatan: respons kemudi naik dari `idleSteer` (pelan) ke 1 (kecepatan jelajah), sehingga tetap bisa digerakkan saat pelan.
- Genangan: `permukaan = 1 − 0,55 × puddleSlip` mengurangi daya kemudi dan redaman.
- Dinding: posisi dijepit, kecepatan lateral memantul 25%, kecepatan maju meredam (`exp(-1,8·dt)`), dan getar ringan bila benturan keras (jeda 0,5 detik).
- Bantuan jalur (tombol, keyboard, jentik) memakai pegas teredam lama yang kini disetel per kendaraan, dan menempel ke pusat jalur saat galat < 0,002.
- `laneRef` tetap disinkronkan ke jalur terdekat (`round(x)`) agar pilihan jawaban gerbang dan logika lawan tidak berubah. Tabrakan penghalang, bintang, genangan, dan gerbang bergerak memakai posisi visual yang kontinu.

### Karakter kendaraan

| Kendaraan | Daya kemudi | Redaman | Grip | Maks. lateral | Laju jelajah | Akselerasi |
| --- | --- | --- | --- | --- | --- | --- |
| Mobil | 21 | 6,5 | 1,00 | 3,4 | 1,00 | 1,00 |
| Motor | 30 | 7,2 | 0,94 | 4,1 | 1,02 | 1,10 |
| Roket | 27 | 4,0 | 0,76 | 4,8 | 1,10 | 1,30 |
| Sepeda | 15 | 7,5 | 1,00 | 2,3 | 0,90 | 0,85 |

Mobil stabil, motor lincah, roket cepat dan meluncur jauh (grip rendah), sepeda lambat dan stabil.

### Pembersihan masukan

Joystick dilepas, dibatalkan (`pointercancel`), kehilangan tangkapan (`lostpointercapture`), jendela kehilangan fokus (`blur`), tab tersembunyi (`visibilitychange`), atau game dijeda: masukan analog langsung nol. Menekan tombol atau panah memindahkan kendali kembali ke bantuan jalur.

## Pengujian

- `npm run test:race` (`tests/racing-physics.mjs` 25 uji dan `tests/racing-road.mjs` 46 uji): fisika kendaraan dan mesin jalan. Rincian fisika: 25 uji (zona mati, kurva, tanpa drift saat diam, momentum, batas jalan, tidak tembus dinding, independen refresh rate, perbedaan kendaraan, grip genangan, faktor kecepatan, bantuan jalur).
- Uji peramban (Playwright, layar 390 dan 320 px, sentuhan ganda GAS + joystick lewat CDP): mobil bergeser kontinu mengikuti sapuan, berhenti di tempat setelah jari dilepas, tidak terus mendorong setelah `blur`; mode Tombol tetap menempel ke tiga jalur tanpa getar; tanpa luapan horizontal.

## Fase 3 selesai: mesin segmen jalan

Berkas: `racing/roadTrack.ts` (data lintasan), `racing/roadProjection.ts` (proyeksi), diuji `tests/racing-road.mjs`.

- **Segmen:** `RoadSegment` memuat `type` (`straight`, `curve-left`, `curve-right`, `hill-up`, `hill-down`, `bridge`, `split`, `jump`), panjang, `curveStrength` bertanda (kiri negatif), `elevation`, `surface` (`normal`, `wet`, `mud`, `boost`), `biomeId`, dan `obstaclePattern` opsional.
- **Rencana per zona:** `ZONE_ROAD_PLANS` (lurus, tikungan, tanjakan, jembatan, lompatan, jalan basah dan lumpur, jalur boost). Zona tetap seperlima lintasan seperti sebelumnya. Panjang segmen menyesuaikan panjang lintasan (satuan maksimum 700, rencana diulang bila zona panjang), jadi lima zona selalu memuat seluruh rencananya dan segmen terakhir selalu lurus dan datar sebelum garis finis.
- **Kemulusan:** kekuatan tikungan berpindah dengan kurva halus (maksimum 0,72), tinggi memakai kurva halus sehingga tidak ada patahan.
- **Proyeksi:** pergeseran tikungan dihitung dengan integrasi ganda kelengkungan sepanjang jarak pandang (seperti jalan OutRun), dihitung sekali per frame dan di-cache (`RoadView`, tanpa alokasi baru). Tanjakan menggeser titik jalan secara vertikal relatif terhadap tinggi mobil. Kemiringan dibatasi saat lintasan dibangun supaya proyeksi selalu menanjak monoton (jalan tidak melipat); diuji untuk semua zona, lima panjang lintasan, dan jarak pandang 1260 sampai 1850.
- **Posisi pemain:** pemain selalu di titik tengah jalan (pergeseran tikungan dan tanjakan di jarak nol adalah nol), jadi mobil tetap di jalan saat berbelok. Semua benda memakai `projectZ`, sehingga ikut membelok tanpa mengubah logika tabrakan.
- **Efek ke gameplay:** tanjakan memperlambat dan turunan mempercepat (maks ±7%); permukaan mengubah grip dan laju (basah 0,78 dan 0,98; lumpur 0,6 dan 0,88; boost 1 dan 1,1); tikungan mendorong mobil ke sisi luar hanya pada kemudi analog (`curveLateralForce`, dorongan lembut, dapat diimbangi kemudi kecil). Bantuan jalur (tombol dan jentik) tidak didorong.
- **Tampilan:** permukaan digambar di atas aspal (kilap dan garis basah, bercak lumpur, panah boost bergulir). Mode kurangi gerakan mematikan tikungan, tanjakan, dan dorongan tikungan.

## Fase 4 selesai: game feel dan kualitas grafis

Berkas: `racing/driftController.ts`, `racing/graphicsQuality.ts`, diuji `tests/racing-feel.mjs` (37 uji).

- **Drift (hanya kemudi analog):** dimulai bila stik hampir penuh ke satu arah (kemudi ≥ 0,78), kendaraan sudah meluncur ke arah itu (kecepatan samping ≥ 55% maksimum) dan laju ≥ 62% jelajah, tidak menempel dinding. Selama drift, kecepatan samping ditahan (`DRIFT_CAP_REDUCTION`, tersisa 28%) sehingga kendaraan meluncur terkendali dan drift lama bisa terjadi di jalan selebar 2,4 jalur. Syarat bertahan lebih longgar (kemudi ≥ 0,6, laju ≥ 55%).
- **Hadiah dan risiko:** muatan naik 0,42 per detik. Dilepas (atau menyentuh dinding) dengan muatan ≥ 0,2 menambah Turbo sebesar muatan × 0,6; muatan ≥ 0,6 disebut Drift Sempurna (hanya label dan suara berbeda). Setelah 2,6 detik kendaraan kehilangan kendali: laju turun 26%, melambat 0,9 detik, layar bergetar, ada masa tunggu 1,1 detik. Tidak ada tambahan skor atau XP, jadi tidak ada pemberian ganda dan XP Skill yang disebut di spek sengaja belum dibuat.
- **Visual:** badan mobil miring mengikuti arah drift dan kecepatan samping, asap ban di roda belakang, bar muatan (biru, kuning saat sempurna, merah berkedip saat hampir lepas). Kamera sedikit miring mengikuti kemudi dan tikungan (maks sekitar 1°, ujung kanvas tetap tertutup), latar langit dan perbukitan bergeser sesuai tikungan (paralaks). Mode kurangi gerakan mematikan semua ini.
- **Kualitas grafis:** Otomatis, Rendah, Sedang, Tinggi di menu jeda, disimpan di `localStorage rutusdev.game-studio.gfx.v1`. Otomatis memakai rekomendasi perangkat (inti CPU, memori, mode hemat data) lalu mengukur frame rata-rata tiap 120 frame: bila di bawah 38 FPS, turun satu tingkat (tidak pernah naik sendiri agar tidak bolak-balik). Profil mengatur batas DPR, jumlah partikel, kemiringan kamera, dekorasi permukaan, hujan, garis kecepatan, vinyet, asap ban, dan kerapatan dekorasi tepi jalan.

## Fase 5 selesai sebagian: rival berkarakter dan near miss

Berkas: `racing/rivalAI.ts`, diuji `tests/racing-rival.mjs` (21 uji).

- **Tiga karakter rival:** Agresif (sering menyalip, memilih jalur di samping pemain, memutuskan paling sering, memakai Turbo saat menyerang dekat), Defensif (menutup jalur pemain bila pemain tepat di belakang, jarang memakai Turbo, sedikit lebih lambat), Adaptif (menyerang bila tertinggal, bertahan bila unggul dekat, santai bila jauh, kecepatan mengikuti selisih jarak secara halus). Dua rival lalu lintas bertipe agresif dan defensif; rival pengejar di 80% lintasan bertipe adaptif dan diberi label **BOSS**.
- **Tetap bisa dikalahkan:** penyesuaian kecepatan dibatasi antara -6% dan +8%, rival tidak pernah berbagi jalur dengan pemain pada jarak dekat dan tidak memilih jalur yang sedang diambil rival lain. Keputusan memakai pengacak, tidak mengikuti pemain dengan sempurna.
- **Near miss:** melewati penghalang dengan celah samping 0,44 sampai 0,82 jalur memberi Turbo +0,12 (naik sampai +0,08 untuk beruntun dalam 2,5 detik) dan label NEAR MISS. Tidak ada tambahan skor atau XP. Dengan bantuan jalur (jarak selalu 0 atau 1 jalur) near miss hanya mungkin saat berpindah jalur, jadi fitur ini terutama untuk kemudi analog.
- **Knowledge Gate:** perilaku yang sudah ada dipertahankan dan sesuai spek: penghalang, genangan, dan gerbang bergerak tidak diletakkan dalam 260 satuan dari gerbang pertanyaan, jarak ke gerbang tampil di HUD, dan jawaban dinilai server lewat `onSubmitAnswer`.
- **Belum dibuat dari daftar spek:** Time Trial, Route Challenge, Drift Challenge, Boss Race penuh (saat ini boss = rival pengejar di 80% lintasan), XP Skill dari drift sempurna, dan Recovery Bonus baru. Alasannya antara lain menyangkut pemberian XP dan skor yang diatur server, jadi perlu keputusan tersendiri agar tidak ada pemberian ganda.

## Fase 6: validasi dan rilis

- **Kurangi gerakan:** tikungan, tanjakan, dorongan tikungan, kemiringan kamera, paralaks, miring badan mobil, dan partikel dimatikan (diverifikasi di peramban dengan `prefers-reduced-motion`: jalan lurus, tanpa galat).
- **Kinerja:** satu loop `requestAnimationFrame`; `updateRoadView` memakai larik yang dipakai ulang tanpa alokasi baru; proyeksi dua arah memakai pencarian biner 16 langkah. Di peramban uji (rasterisasi perangkat lunak, 390 × 844, DPR 2) semua kualitas stabil 60 FPS; resolusi kanvas turun menjadi 488 × 1055 (Rendah), 683 × 1477 (Sedang), 780 × 1688 (Tinggi), jadi piksel yang digambar Rendah sekitar 26% dari Tinggi. Angka ini bukan pengukuran perangkat nyata.
- **Regresi yang dijalankan:** `typecheck` (hanya 23 galat lama di `materiHtml.ts`), `vite build`, `test:race` (140 uji), `test:game`, `test:smoke`, `test:edu`, `test:quiz`, `test:worksheet`, `test:android`, balapan penuh sampai finis di peramban (lima zona, semua gerbang dijawab, hasil dan XP tampil), alur Free sampai berkas HTML mandiri, tata letak menu jeda di 320 px. Ukuran `pemain.js` Free sekitar 504 KB.

## Lanjutan: tantangan balap, REM, dan XP keterampilan

Berkas: `racing/challenges.ts`, diuji `tests/racing-challenge.mjs` (11 uji).

- **Time Trial (target waktu):** target dihitung dari panjang lintasan, laju jelajah, dan karakter kendaraan (sepeda dihitung lebih lama, roket lebih singkat): Emas ≤ 93%, Perak ≤ 105%, Perunggu ≤ 125% dari waktu acuan. Waktu yang dipakai adalah waktu balapan berjalan (jeda dan panel soal tidak dihitung). Medali dan target tampil di layar hasil. Dikalibrasi dengan satu balapan uji yang hanya menahan GAS (sekitar 95% waktu acuan, yaitu mendekati Emas), jadi Emas butuh jalur bersih dan Turbo, belum diuji pada murid sungguhan.
- **Drift Challenge:** layar hasil menampilkan drift sempurna dari total drift. Drift sempurna memberi XP keterampilan `racingDriftSkill` (15) lewat `awardXpOnce` dengan kunci per game dan per zona, jadi paling banyak lima kali seumur game dan tidak bisa diulang-ulang.
- **Boss Race:** saat mencapai 72% lintasan muncul pengumuman "Boss Race!", boss (rival adaptif) mulai melaju dari 80,5%. Menyalipnya sebelum finis memberi +50 poin dan +50% Turbo yang sudah ada serta XP keterampilan `racingBossSkill` (40) sekali per game; layar hasil menampilkan status boss.
- **Route Challenge:** percabangan AMAN dan BONUS (tiga per lintasan) yang sudah ada tetap menjadi tantangan rute: jalur bonus berisi bintang data, panel boost, dan satu kerucut berisiko. Layar hasil kini menghitung bintang data (bintang biru yang ada di jalur bonus dan di beberapa zona lain).
- **Medali XP:** Emas memberi `racingTimeSkill` (20) dan Perak setengahnya, sekali per game per medali.
- **Near miss:** jumlah near miss ikut tampil di layar hasil.
- **Tombol REM:** di atas GAS (juga tombol panah bawah atau S). Menahan REM menurunkan laju dengan cepat (laju turun ke nol dalam sekitar satu detik) dan mengalahkan GAS; berguna untuk membaca soal sebelum gerbang. Pointer dibersihkan saat dilepas, dibatalkan, kehilangan tangkapan, jendela blur, dan jeda.
- **Tidak ada XP ganda:** semua XP baru memakai `awardXpOnce` yang sama dengan koin dan gerbang (bukan sistem XP kedua) dan tidak ada tambahan skor. Skor dan nilai Hadir tidak berubah.

## Gas manual wajib

Mobil hanya melaju saat GAS ditahan (tombol GAS, W, atau panah atas). NITRO tidak lagi mendorong mobil tanpa gas: kecepatan sasaran saat gas dilepas selalu 0, dan percepatan nitro hanya berlaku selama gas ditahan. Gerbang pengetahuan tetap wajib di setiap balapan.

## Belum dikerjakan

- **Tantangan lanjutan:** mode Time Trial terpisah dengan hantu (ghost), Route Challenge dengan jalur pintas baru, dan Recovery Bonus baru.
- **HUD:** indikator energi di HUD (indikator drift saat ini digambar di kanvas dekat mobil).
- **Visual:** efek cuaca dan lingkungan per zona yang lebih kaya (saat ini paralaks, hujan, permukaan jalan), efek tabrakan baru, object pooling penuh untuk objek lintasan.
- **Konfigurasi:** `RaceConfig` terpusat satu berkas (saat ini terbagi di `vehicleHandling.ts`, `roadTrack.ts`, `graphicsQuality.ts`, dan profil kesulitan yang sudah ada).
- **Perangkat nyata:** pengujian di ponsel kelas menengah dan rendah, sentuhan ganda pada perangkat fisik, penyetelan angka karakter kendaraan, dan penyetelan ambang medali.
