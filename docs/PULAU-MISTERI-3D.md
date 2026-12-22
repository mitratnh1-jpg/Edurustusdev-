# Pulau Misteri 3D: fisika, kaki, dan kamera

Game ini tetap memakai Three.js. Fase 1 memperbaiki fondasi gerak; peta, karakter, soal guru, skor, XP, dan penyimpanan tidak diganti.

## Mengapa tidak memakai Rapier

Rapier menambah berkas WASM sekitar 2 MB dan waktu mulai di ponsel murid, padahal game ini hanya butuh satu karakter, benda diam, pintu, dan beberapa peti. Fungsi yang sama ditulis di `engine3d/fisikaPulau.ts` tanpa dependensi baru. Satu langkah fisika memakan sekitar 0,01 ms di mesin uji.

## Berkas

| Berkas | Isi |
| --- | --- |
| `engine3d/fisikaPulau.ts` | Bentuk tabrakan, gerak karakter, lompat, peti, pintu, jarak kamera |
| `engine3d/gaitPulau.ts` | Irama langkah dan perhitungan tekuk kaki (IK) |
| `engine3d/animasiPenjelajah.ts` | Animasi badan, lengan, dan kaki dari keadaan fisika |
| `engine3d/pengaturanKamera.ts` | Kecepatan putar kamera dan bantuan gerak (disimpan di perangkat) |
| `engine3d/islandAssets.ts` | Model; batu dan daun palem digabung agar lebih ringan |

## Cara kerja

- **Langkah tetap 1/60 detik** dengan interpolasi, jadi jarak tempuh sama di 20 FPS dan 120 FPS.
- **Karakter** berupa kapsul berjari-jari 0,4 m dan tinggi 1,85 m.
- **Bentuk tabrakan:** batang palem = lima tabung kecil yang mengikuti lengkung batang; batu = peta tinggi dari mesh batunya sendiri; pilar, gerbang, peti harta, dan dermaga = balok atau tabung; mercusuar = dua tabung; daun pintu = balok yang ikut bergeser.
- **Pijakan tanah** dihitung dari segitiga mesh yang sama dengan yang digambar (`tinggiMedan`), bukan dari rumus bentuk pulau.
- **Undakan** sampai 0,4 m dinaiki tanpa lompat. Lereng di atas 50 derajat mendorong turun. Di lereng biasa karakter diam di tempat.
- **Lompat:** naik, turun, mendarat, pulih. Tombol yang ditekan 0,14 detik sebelum mendarat tetap dihitung, begitu juga 0,1 detik setelah meninggalkan tepi.
- **Kaki:** kaki tumpu bergerak mundur persis secepat badan maju supaya tidak menyeret. Tiap kaki mencari permukaan di bawahnya, pinggul turun mengikuti kaki terendah, dan telapak miring mengikuti lereng.
- **Peti kayu** bisa didorong, dinaiki, dan kembali ke tempat awal saat game diulang.
- **Gerbang** baru terbuka setelah semua pos di zona sebelumnya selesai. Sebelumnya gerbang terbuka satu zona lebih awal.
- **Kamera** mendekat bila terhalang benda besar, bergeser ke samping bila ruangnya sempit, dan daun palem yang menghalangi menjadi tembus pandang.
- **Jawaban salah** (mode latihan) menampilkan petunjuk soal, bukan kunci. Kunci baru terlihat setelah benar. Mode kelas dan tugas tetap mengikuti penilaian server.

## Menambah benda baru

Tambahkan modelnya di `islandAssets.ts`, lalu daftarkan bentuknya di `buatDunia()`. Pakai `tipis: true` untuk benda kurus agar kamera tidak mendekat setiap kali melewatinya.

## Uji

`npm run test:pulau` menguji tabrakan dari 16 arah ke semua benda, gerak acak 4 menit, gerbang, lompat, lereng, peti, kamera, selip kaki, dan biaya per langkah.

## Berikutnya

- Fase 2: lingkungan Nusantara (hutan tropis, bambu, beringin, gua karst, sungai dan air terjun, candi, mangrove, desa).
- Fase 3: lima bab, teka-teki mekanik, NPC, jurnal, peta bertahap, dan pengulangan materi yang pernah salah.
- Fase 4: LOD, tekstur, dan uji di ponsel Android sungguhan.
