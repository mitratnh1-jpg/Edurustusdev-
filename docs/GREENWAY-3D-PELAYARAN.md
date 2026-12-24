# Bab 4: Rahasia Kapal Tua (The Great Voyage)

Setelah River Adventure, murid naik **Kapal Ekspedisi Nusantara**, sebuah kapal pinisi, lalu berlayar hampir 2 km ke Pulau Misteri. Kapal ini bukan sekadar kendaraan. Murid berjalan bebas di dek, masuk ruang kapten dan palka, berbicara dengan awak, dan menyelesaikan tantangan supaya kapal bisa melaju.

Alur petualangan: Balapan → Candi → Dermaga Hulu → River Adventure → **The Great Voyage** → Mystery Island.

![Kapal, ruang kapten, palka, dan badai](img/pelayaran.jpg)

## Berkas

| Berkas | Isi |
| --- | --- |
| `scripts/petualangan/kapal_pinisi.gd` | `KapalPinisi`: model dan tabrakan kapal |
| `scripts/petualangan/pelayaran.gd` | `Pelayaran`: alur babak, awak, tantangan, badai, UI misi |
| `scripts/petualangan/kemudi_kapal.gd` | `KemudiKapal`: kapal dikemudikan murid, gerbang pelampung, peti soal, kayu hanyut, tiupan angin, buih |
| `scripts/petualangan/suara_laut.gd` | `SuaraLaut`: air di lambung, badai, guntur, derit kayu, camar |
| `scripts/kuis/panel_kuis.gd` | Panel soal dengan bantuan belajar |
| `scripts/core/main.gd` | `_mulai_babak_laut`, `_naik_kapal`, `_saat_pelayaran_selesai` |
| `tests/smoke_pelayaran.gd` | Uji seluruh babak dari naik kapal sampai turun di pulau |
| `tests/smoke_kapal.gd` | Uji naik kapal langsung dari balap sungai: tubuh pemain terlihat, arah jalan, dan kamera di dek, palka, ruang kapten, serta dekat tiang |

## Kapal pinisi

Model dibuat lewat kode dengan `Rakit`, tanpa aset baru. Ukurannya ±27 m dari buritan ke haluan dan 8,8 m lebarnya (`LEBAR`), 8 m di buritan. Sumbu +Z lokal adalah arah haluan.

- **Lambung** melengkung: lunas cokelat tua, badan cokelat kayu, garis merah, dan pinggiran krem. Haluan meruncing dengan cucur (bowsprit) panjang.
- **Dek** dari papan kayu (tinggi 4,2 m di atas air) dengan pagar dan tiang pagar di sepanjang tepi. Pinggiran haluan naik 1 m, jadi sisi dalamnya ditutup dinding kayu dari dek sampai bibir lambung (`TEBAL_SISI`) dengan bibir di atasnya. Tiang pagar berdiri di bibir itu, tidak melayang.
- **Lubang palka** di tengah dek, dengan tangga landai (±26°) turun ke **palka** (lantai 0,5 m, ruang 7 × 15,5 m, langit-langit ±3,7 m). Di palka ada balok langit-langit, lentera, tempat tidur susun awak, tong, rak muatan bergaris kuning, dan peti-peti.
- **Ruang kapten** di buritan: dinding krem, jendela, pintu terbuka, meja peta (peta, laut, pulau, kompas kuningan), dan papan peta di dinding. Atap kabin menjadi alas tiang belakang.
- **Kemudi** beruji delapan di depan kabin; karakter berdiri di belakangnya menghadap haluan.
- **Dua tiang** dengan layar gaff krem, dua layar haluan segitiga, tali-temali, dan bendera merah putih yang berkibar.
- **Layar bisa naik-turun** (`atur_layar(i, f)`): layar menggulung ke atas sesuai nilai 0–1.

Kapal menggerakkan empat bagian:

- `badan`: `AnimatableBody3D` di layer 6 berisi semua tabrakan (lantai dek, tangga, lantai palka, dinding palka, pagar, dinding kabin, atap, meja, kemudi). Badan dipindah di langkah fisika (`gerak_ke`).
- `badan_tiang`: tabrakan dua tiang layar. Dipisah supaya kamera bisa mengabaikannya.
- `badan_tipis`: tabrakan peti, rak, tong, dan awak di lapisan 7. Menahan karakter, tetapi tidak mendekatkan kamera ([catatan](GREENWAY-3D-TABRAKAN-SUARA-EKSPRESI.md#benda-padat-di-babak-jalan-kaki)).
- `visual`: model yang diinterpolasi di `_process` dengan pecahan fisika, plus goyang kecil (oleng dan angguk) yang membesar saat badai.

Karakter berdiri di atas `badan`. `Pelayaran` memindahkan karakter bersama kapal setiap langkah fisika (posisi lokal dipertahankan), dan `platform_floor_layers` karakter dimatikan selama pelayaran supaya kecepatan kapal tidak terhitung dua kali. Setelah turun, nilainya dipulihkan.

`badan` tidak ikut bergoyang. Karena itu karakter digambar lewat `kapal.ikut_goyang(t)`, supaya kakinya tetap menempel di dek yang terlihat. Tangga palka ditandai `KarakterJalan.tandai_tangga` supaya kaki pas di anak tangga.

`batasi(pos)` menahan karakter di dalam kapal (dan di dalam palka bila berada di bawah dek). Bila karakter tetap jatuh keluar, ia dikembalikan ke dek dengan pesan "Hati-hati!".

### Turun dari perahu balap

Di balap sungai karakter duduk lewat `naik_ke(kursi)`, sehingga tubuhnya digambar di kursi perahu. `KarakterJalan.tempatkan()` sekarang selalu melepas `tumpangan`. Tanpa itu, murid yang naik kapal langsung dari balap sungai hanya melihat kamera berjalan: tubuhnya tertinggal di sungai, 305 m dari kapal (terukur di `smoke_kapal`). Murid yang melanjutkan dari simpanan tidak terkena, karena itu uji lama tidak menangkapnya.

### Kendali dan kamera di kapal

`kapal.ramah_kamera(kamera)` menyalakan mode `sempit` pada `KameraJalan`. `ikuti()` mematikannya lagi, jadi babak lain tidak berubah.

- Menahan stik ke bawah berjalan lurus ke arah kamera. Dulu kamera ikut berputar sehingga karakter berbelok sendiri.
- Setelah berjalan ke arah kamera lalu berhenti 0,3 detik, kamera pindah ke belakang karakter. Geseran jari murid membatalkannya.
- Bila langit-langit menghalangi (palka, ruang kapten), kamera turun dulu sebelum mendekat.
- Tiang layar tidak membuat kamera melompat ke kepala karakter. Saat karakter berhenti dan tiang menutupinya, kamera bergeser ke samping.
- Di dalam palka dan ruang kapten, `ruang_kamera` memberi tahu kamera bahwa ruangnya tertutup dan setinggi apa atapnya. Kamera memeriksa jalan dengan bola berjari-jari 0,25 m (`JARI_KAMERA`), tidak naik melewati langit-langit, dan ikut goyang kapal, jadi tidak pernah berada di luar dinding. Bila kamera terlalu dekat ke badan (0,85 m), badan disembunyikan sesaat. Bila ruang sempit, kamera mencari arah yang lebih lega.
- Permukaan laut tidak digambar selama kamera di palka, karena lantai palka lebih rendah daripada ombak.
- Laju berjalan di kapal 78% (`LAJU_DEK`), dan 62% saat membawa peti (`LAJU_BAWA`). Peti bertumpu di kepala dengan kedua tangan terangkat. Lompatan saat membawa peti lebih rendah (`LOMPAT_BAWA`) supaya peti tidak menembus balok langit-langit.

## Awak kapal

Tiga awak memakai model karakter RUTU yang sama dengan pembalap, dengan penanda berbeda:

| Awak | Model | Penanda | Tempat | Tugas |
| --- | --- | --- | --- | --- |
| Kapten Daeng | merah, sedikit lebih besar | topi kapten putih | ruang kapten | navigasi, kemudi saat badai |
| Awak Sari | pink | ikat kepala merah | dek depan | layar dan tali |
| Awak Bima | biru | caping | palka | muatan |

Tiap awak punya papan nama dan tanda **!** kuning yang melayang bila masih ada tugas darinya. Awak menoleh ke murid saat didekati. Awak memakai kelas `Warga`, dengan bayangan lembut di bawah kaki. Tombol aksi menjadi **BICARA**, dan dialognya berubah sesuai tahap.

## Tantangan

Semua soal diambil dari bank soal guru, atau kelompok bawaan "Bahari Nusantara" bila guru belum mengirim soal (`BankSoal.muat("kapal")`), sama seperti kotak pertanyaan di babak lain. Jadi materi pelajaran apa pun bisa dipakai.

### Jawaban salah

Memakai bantuan belajar yang sama dengan bab lain, lihat [GREENWAY-3D-EKSPEDISI.md](GREENWAY-3D-EKSPEDISI.md).

### 1. Navigasi bersama kapten (Captain Challenge)

Di meja peta, tombol **BUKA PETA**: jawab soal guru, lalu buka peta kompas 8 arah. Peta menunjukkan kapal (segitiga merah) dan pulau. Murid memilih arah mata angin pulau dari kapal (Utara di atas peta, yaitu −Z dunia). Arah benar dihitung dari letak pulau sebenarnya (`arah_pulau()`). Arah salah dicoret dan diberi petunjuk cara membaca arah. Bila benar, tugas navigasi selesai. Kapal tetap bersauh sampai layar dan muatan beres.

### 2. Tali dan layar (Sailor Mission)

Tiga tiang tali di dek (penunjuk kuning mengarah ke tiang berikutnya). **TARIK TALI** → soal guru → layar terkait naik. Tali 1 menaikkan dua layar haluan, tali 2 layar depan, tali 3 layar belakang. Kapal baru angkat sauh bila navigasi, tiga layar, dan tiga muatan selesai (`siap_berlayar`). Urutan layar dan muatan bebas. Setiap tugas selesai, pesan di layar menyebut tugas yang tersisa.

### 3. Menata muatan (Cargo Puzzle)

Di palka, papan tugas Bima menampilkan soal guru. Peti hanya diberi huruf besar A–D, sedangkan isi pilihannya ditulis di papan tugas supaya jawaban panjang tetap terbaca dan tidak saling menimpa. Murid **ANGKAT PETI** yang jawabannya benar (peti terbawa di atas kepala, langkah sedikit melambat), lalu **LETAKKAN** di **RAK MUATAN**.

- Peti salah kembali ke tempatnya dan bantuan belajar terbuka. Setelah selesai, murid memilih lagi dari semua peti dengan huruf yang diacak ulang.
- Tiga ronde, tiap ronde soal baru. Peti yang benar menumpuk di rak.

### 4. Rahasia: peti bersandi (Mystery Cabin, opsional)

Tiga kerang bercahaya bertanda **?** tersembunyi di kapal: di haluan, di sudut palka, dan di dekat kemudi. **PERIKSA** → soal guru → angka sandi tampil di kerang. Peti bersandi di sudut ruang kapten dibuka dengan tiga angka itu (urut haluan, palka, kemudi). Peti memberi **+25 XP** dan artefak **Petunjuk Pulau** (`petunjuk_pulau`), gulungan tentang Gua Misteri.

Tantangan ini tidak wajib dan bisa dikerjakan kapan saja sebelum kapal tiba.

### Mengemudikan kapal

Setelah kapal angkat sauh (navigasi, tiga layar, tiga muatan), murid boleh memegang kemudi kapan saja (tombol PEGANG KEMUDI di roda kemudi, LEPAS KEMUDI untuk kembali berjalan). Bila tidak dipegang, kapal tetap berlayar pelan sendiri, jadi tugas di dek tetap bisa dikerjakan.

- **Laju:** meluncur 5 m/s, LAJU 13 m/s, REM 1,5 m/s, dengan angin buritan 17 m/s.
- **Gerbang pelampung** tiap 95 m, merah di kiri dan hijau di kanan. Gerbang yang dilewati memberi angin buritan 5 detik; beruntun dihitung.
- **Peti pertanyaan terapung** ada di setiap gerbang ketiga. Jawaban tepat memberi angin 10 detik.
- **Kayu hanyut** memperlambat kapal. **Tiupan angin** tiap 6 sampai 9 detik mendorong kapal ke samping, dan murid harus melawannya.
- **Suara** mengikuti keadaan: air di lambung mengikuti laju, derit kayu, camar saat cerah. Badai dibuka dengan terompet dan guntur, disusul deru angin, petir yang terdengar 0,25 sampai 1,1 detik setelah kilat, dan ombak menghantam lambung.

### 5. Badai (Storm Survival)

Di 45% rute badai datang:

- Langit dan cahaya meredup, kabut menebal, hujan turun, kilat sesekali menyala dengan suara gemuruh. Ombak naik ke ±1,5 m dan kapal oleng jauh lebih kuat.
- Hujan tidak turun di kabin dan di bawah dek. `KapalPinisi.bahan_hujan()` mengecilkan tetes yang berada di dalam ruang kapal, dihitung terhadap kapal sehingga tetap benar saat oleng. Hujan dan laut di luar tetap terlihat dari pintu dan lubang tangga.
- Terang kilat diredupkan 85 persen saat kamera di palka dan 64 persen di kabin (`KapalPinisi.keteduhan()`). Uji: `tests/smoke_hujan.gd`, perlu layar.
- **Keputusan 1:** TUTUP PALKA (soal guru). Tutup kanvas dipasang di atas lubang palka. Bila murid masih di tangga, ia dipindah ke dek.
- **Keputusan 2:** GULUNG LAYAR bersama Sari (soal guru). Layar utama digulung setengah.
- **Kemudi:** PEGANG KEMUDI. Kamera berada di belakang kapal sehingga nakhoda dan haluan terlihat. Stik membelokkan kapal, LAJU dan REM mengatur kecepatan. Rute badai sejauh 420 m melewati deretan karang berjarak 58 m. Tiap deret punya satu celah selebar ±11 m yang ditandai dua pelampung merah putih, bergantian di kanan dan kiri. Tiap tabrakan mengurangi lambung 25. Bila lambung habis, kapten menambal lambung dan bagian kemudi diulang dari awal (tanpa hukuman lain).
- **Pertanyaan di tengah badai:** gelombang raksasa datang setelah deret karang ke-2 dan ke-5 (`DERET_SOAL`). Jawaban tepat membelah ombak: lambung ditambal 10 dan angin mereda 7 detik.

Setelah karang terlewati, badai reda, layar dikembangkan lagi, dan kapal melaju 8 m/s ke pulau.

### 6. Tiba di pulau

Kapal berlabuh 60 m sebelum dermaga pulau. Panel rekap menampilkan jawaban benar langsung, XP pelayaran, **Voyage Badge** (bila navigasi, layar, muatan, dan badai beres), dan status Petunjuk Pulau. Setelah Lanjut, layar meredup, murid diturunkan di dermaga pulau, dan Babak 6: Mystery Island dimulai.

## Laju dan waktu

| Kondisi | Laju |
| --- | --- |
| Navigasi, layar, atau muatan belum beres | 0 (bersauh) |
| Semua tugas beres | 6 m/s |
| Badai (sebelum kemudi) | 2 m/s |
| Kemudi dipegang | 1,5 sampai 17 m/s sesuai LAJU, REM, dan angin |
| Setelah badai | 8 m/s |

Rute ±1.680 m. Dengan tantangan, satu pelayaran makan waktu sekitar 5–10 menit (perkiraan dari tabel laju: ±5,5 menit berlayar tanpa henti, ditambah waktu mengerjakan tantangan).

## XP dan simpanan

| Sumber | XP |
| --- | --- |
| Tiap soal, termasuk soal peti | 100, 75, atau 50 |
| Arah kompas, tiga layar, tiga muatan, kemudi melewati badai | 50 masing-masing |
| Peti bersandi | 25 |
| Tiba di pulau | 150 |

Simpanan: tantangan yang selesai dicatat sebagai artefak (`kapal_navigasi`, `kapal_layar`, `kapal_muatan`, `petunjuk_pulau`). Bila murid keluar di tengah pelayaran, **Lanjutkan Petualangan: The Great Voyage** membuka kapal lagi dari muara, dan tantangan yang sudah selesai tidak diulang. Saat tiba, babak tercatat `laut`.

## HUD

- **Tujuan** di atas layar dan **penunjuk** kuning ke titik tugas berikutnya, dalam koordinat kapal sehingga ikut bergerak.
- **Daftar misi** di kanan (disembunyikan selama spanduk pesan tampil): navigasi, layar 0/3, muatan 0/3, badai, rahasia (angka 0/3).
- **Papan tugas** muatan saat murid berada di palka.
- **Bilah lambung** di bawah layar saat memegang kemudi.

- **Peta kecil** dan petunjuk belok muncul setelah tugas navigasi selesai ([catatan](GREENWAY-3D-NAVIGASI.md)).

## Uji

`tests/smoke_lanjut.gd` memeriksa lanjutan di tengah badai dan setelah badai.

`tests/smoke_pelayaran.gd` menjalankan seluruh babak: naik kapal, berjalan di dek, jatuh ke laut lalu kembali, navigasi dengan dua jawaban salah dan arah salah, kapal ikut membawa murid, kapal tetap bersauh sampai layar dan muatan beres, tiga tali, peti salah lalu tiga peti benar, kerang dan sandi salah/benar, badai (hujan, ombak, gelap), palka, gulung layar, kemudi dengan satu tabrakan karang, tiba, simpanan artefak, dan turun di dermaga pulau. Murid juga dijalankan dengan stik (bukan dipindah langsung) menuruni tangga palka, ke dekat peti, naik lagi, lalu masuk ruang kapten.

`tests/smoke_pintu.gd` masuk pintu ruang kapten 240 kali dari titik yang berbeda dan memastikan karakter tidak tersangkut.

`tests/smoke_palka.gd` berjalan mengelilingi palka dan ruang kapten dan memeriksa di setiap bingkai bahwa kamera tidak keluar dari dinding dan laut tidak terlihat.

Gambar: `tests/tangkap_pelayaran.gd` (dengan `xvfb-run`, argumen folder keluaran setelah `--`).

## Kemajuan badai tersimpan

- Tahap badai dicatat di `petualangan.adegan`: `laut.badai` (badai mulai), `laut.palka`, `laut.gulung`, `laut.kemudi` (badai lewat). Tidak ada format simpanan baru, jadi simpanan lama tetap terbaca.
- Bila murid keluar di tengah badai, kapal muncul lagi di 45% rute dengan palka dan layar sesuai pekerjaan terakhir. Bila keluar setelah badai, kapal melanjutkan dari titik setelah karang.
- Tanda dihapus saat kapal tiba di pulau (`lupakan_adegan`) supaya bab bisa diulang utuh dari Kampung Nusantara.
- Palka terbuka lagi setelah badai, sehingga kerang di palka tetap bisa diambil.

## Awak berjalan

- `Warga.patung_jalan()` memisahkan segitiga kaki dari model awak menjadi dua mesh berporos di pinggul (tinggi 0,56). Model aslinya tidak diubah.
- Tiap awak punya `rute` di `AWAK`. Mereka berjalan 1,15 m/s, berhenti 1,6 sampai 4,2 detik di tiap titik, dan berhenti lalu menoleh bila murid mendekat (3,4 m). Saat badai mereka kembali ke pos.
- Awak kini padat. Rute mereka tidak melewati pintu kabin dan lorong sempit supaya murid tidak terhalang.
- Tombol tugas (tali, peti, kerang) didahulukan daripada BICARA, karena awak bisa lewat di dekat tugas.

## Guncangan kamera

Guntur 0,42, gelombang besar 0,3 tiap 2,4 sampai 4,6 detik, karang 0,85 (`KameraPerahu.guncang`). Tombol **Guncangan** di Pengaturan mematikan guncangan di semua babak dan di balap kart. Nilai awalnya mengikuti setelan "kurangi gerakan" di perangkat.

## Yang belum ada

- Kapal tidak naik-turun mengikuti ombak; hanya oleng dan angguk visual. Lantai tabrakan tetap datar supaya murid tidak tergelincir.
