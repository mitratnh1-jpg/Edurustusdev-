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

- `npm run test:race` (`tests/racing-physics.mjs`): 25 uji (zona mati, kurva, tanpa drift saat diam, momentum, batas jalan, tidak tembus dinding, independen refresh rate, perbedaan kendaraan, grip genangan, faktor kecepatan, bantuan jalur).
- Uji peramban (Playwright, layar 390 dan 320 px, sentuhan ganda GAS + joystick lewat CDP): mobil bergeser kontinu mengikuti sapuan, berhenti di tempat setelah jari dilepas, tidak terus mendorong setelah `blur`; mode Tombol tetap menempel ke tiga jalur tanpa getar; tanpa luapan horizontal.

## Belum dikerjakan (tahap berikutnya, menunggu persetujuan)

Mesin segmen jalan dan proyeksi pseudo-3D, drift, kepribadian lawan (agresif, defensif, adaptif), perbaikan Knowledge Gate, visual lingkungan per zona, near miss, time trial, route challenge, boss race, tingkat kualitas grafis, dan optimasi lanjutan.
