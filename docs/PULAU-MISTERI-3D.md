# Pulau Misteri 3D

Game ini tetap memakai Three.js tanpa dependensi baru. Fase 1 memperbaiki fisika, kaki, dan kamera. Fase 2 sampai 4 menambah lima kawasan Nusantara, petualangan, dan penghematan grafis. Karakter, soal guru, skor, dan penyimpanan nilai tidak diganti.

## Mengapa tidak memakai Rapier

Rapier menambah berkas WASM sekitar 2 MB dan waktu mulai di ponsel murid, padahal game ini hanya butuh satu karakter, benda diam, pintu, dan beberapa peti. Fungsi yang sama ditulis di `engine3d/fisikaPulau.ts` tanpa dependensi baru. Satu langkah fisika memakan sekitar 0,01 ms di mesin uji.

## Berkas

| Berkas | Isi |
| --- | --- |
| `engine3d/fisikaPulau.ts` | Bentuk tabrakan, gerak karakter, lompat, peti, pintu, jarak kamera |
| `engine3d/gaitPulau.ts` | Irama langkah dan perhitungan tekuk kaki (IK) |
| `engine3d/animasiPenjelajah.ts` | Animasi badan, lengan, dan kaki dari keadaan fisika |
| `engine3d/pengaturanKamera.ts` | Kecepatan putar kamera dan bantuan gerak (disimpan di perangkat) |
| `engine3d/islandWorld.ts` | Ukuran pulau, letak gerbang, sungai, gua, candi, warga, satwa, dan benda teka-teki |
| `engine3d/islandAssets.ts` | Medan, batu, palem, semak, gerbang, mercusuar, peti harta |
| `engine3d/nusantaraAssets.ts` | Rumah, bambu, beringin, mangrove, gua karst, air terjun, candi, warga, satwa, benda teka-teki |
| `engine3d/adeganPulau.ts` | Menyusun semua benda per bab, menggerakkannya, dan mencari aksi terdekat |
| `engine3d/petualanganPulau.ts` | Aturan teka-teki, XP jelajah, lencana, koleksi, dan soal ulasan (tanpa Three.js) |
| `components/JurnalPulau.tsx` | Jurnal: peta, bab, koleksi, lencana |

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
- **Kamera** naik dan melihat dari atas bila terhalang dari belakang, mendekat bila atasnya juga tertutup, bergeser ke samping bila ruangnya sempit, dan daun palem yang menghalangi menjadi tembus pandang.
- **Jawaban salah** (mode latihan) menampilkan petunjuk soal, bukan kunci. Kunci baru terlihat setelah benar. Mode kelas dan tugas tetap mengikuti penilaian server.

## Lima bab

| Bab | Kawasan | Teka-teki |
| --- | --- | --- |
| 1. Pulau yang Hilang | Pantai dan Desa Nelayan | Kumpulkan tiga pecahan peta |
| 2. Hutan yang Menyimpan Rahasia | Hutan Tropis | Dorong dua peti ke batu pijak |
| 3. Sungai dan Gua Tersembunyi | Sungai dan Gua Karst | Tarik tiga tuas menurut prasasti, jembatan naik |
| 4. Candi yang Terlupakan | Pelataran Candi | Putar tiga arca ke arah mata angin |
| 5. Misteri di Balik Pulau | Puncak Mercusuar | Putar tiga cermin sampai mercusuar menyala |

- Gerbang terbuka setelah **teka-teki dan semua pos misi** di bab itu selesai. Guru yang membuat sedikit misi tetap mendapat lima kawasan; bab tanpa misi hanya berisi teka-teki.
- Peti harta terbuka setelah semua misi selesai dan mercusuar menyala.
- Urutan tuas dan arah arca berbeda antar game, tetapi sama untuk semua murid di game yang sama, dan tidak berubah saat halaman dimuat ulang.
- Sungai tidak bisa dilompati sebelum jembatan naik. Pemain yang tercebur kembali ke tepian tanpa kehilangan nilai.
- Peti yang salah dorong bisa dikembalikan lewat tombol "Kembalikan peti".

## Soal guru dan pengulangan

- Skor, akurasi, dan hasil yang dikirim ke guru hanya berasal dari pos misi, seperti sebelumnya.
- Soal yang pernah dijawab salah muncul lagi di **Batu Ulasan** pada bab berikutnya, dengan urutan pilihan diacak dan petunjuk bila masih salah. Jawaban di sini tidak mengubah nilai.
- Layar akhir menampilkan daftar "Pelajari lagi" untuk soal yang belum dikuasai.

## XP jelajah, lencana, dan koleksi

XP jelajah terpisah dari skor guru. Datanya disimpan di perangkat dengan kunci `rutusdev.game-studio.pulau-koleksi.v1`, tanpa server, dan divalidasi saat dibaca.

## Kinerja

- Pulau dibagi per bab dan per potongan medan. Yang jauh tidak digambar; tanaman kecil dan rumput hilang lebih dulu.
- Tanaman sejenis digambar sekali jalan (instancing). Setiap model digabung menjadi satu mesh dengan warna di titiknya, jadi tidak ada berkas tekstur yang diunduh.
- Resolusi layar dibatasi 1,75 kali. Bila bingkai terlalu lambat, resolusi turun, lalu bayangan mati dan jarak pandang memendek dengan sendirinya. Mode "Ringan" memperpendek jarak pandang dan mematikan bayangan.

## Menambah benda baru

Tentukan letaknya di `islandWorld.ts`, buat modelnya di `nusantaraAssets.ts`, lalu daftarkan bentuk tabrakannya di `fisikaPulau.ts`. Pakai `tipis: true` untuk benda kurus agar kamera tidak mendekat setiap kali melewatinya.

## Uji

`npm run test:pulau` menguji tabrakan dari 16 arah ke semua benda, gerak acak 4 menit, gerbang, lompat, lereng, peti, kamera, selip kaki, dan biaya per langkah. Uji ini juga memeriksa bahwa tiap bab bisa dicapai dengan jalan kaki, semua teka-teki punya jawaban, sungai tidak bisa dilompati, dan soal ulasan muncul kembali.

## Belum diuji

Kelancaran di ponsel Android sungguhan. Semua uji memakai peramban di komputer dengan layar sentuh tiruan.
