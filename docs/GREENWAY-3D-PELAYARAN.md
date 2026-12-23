# Greenway 3D: The Great Voyage (Babak 5)

Setelah River Adventure, murid naik **Kapal Ekspedisi Nusantara**, sebuah kapal pinisi, lalu berlayar hampir 2 km ke Pulau Misteri. Kapal ini bukan sekadar kendaraan. Murid berjalan bebas di dek, masuk ruang kapten dan palka, berbicara dengan awak, dan menyelesaikan tantangan supaya kapal bisa melaju.

Alur petualangan: Balapan → Candi → Dermaga Hulu → River Adventure → **The Great Voyage** → Mystery Island.

![Kapal, ruang kapten, palka, dan badai](img/pelayaran.jpg)

## Berkas

| Berkas | Isi |
| --- | --- |
| `scripts/petualangan/kapal_pinisi.gd` | `KapalPinisi`: model dan tabrakan kapal |
| `scripts/petualangan/pelayaran.gd` | `Pelayaran`: alur babak, awak, tantangan, badai, UI misi |
| `scripts/kuis/panel_kuis.gd` | Mode `coba_lagi` untuk soal di kapal |
| `scripts/core/main.gd` | `_mulai_babak_laut`, `_naik_kapal`, `_saat_pelayaran_selesai` |
| `tests/smoke_pelayaran.gd` | Uji seluruh babak dari naik kapal sampai turun di pulau |
| `tests/smoke_kapal.gd` | Uji naik kapal langsung dari balap sungai: tubuh pemain terlihat, arah jalan, dan kamera di dek, palka, ruang kapten, serta dekat tiang |

## Kapal pinisi

Model dibuat lewat kode dengan `Rakit`, tanpa aset baru. Ukurannya ±27 m dari buritan ke haluan dan 7,2 m lebarnya. Sumbu +Z lokal adalah arah haluan.

- **Lambung** melengkung: lunas cokelat tua, badan cokelat kayu, garis merah, dan pinggiran krem. Haluan meruncing dengan cucur (bowsprit) panjang.
- **Dek** dari papan kayu (tinggi 3,4 m di atas air) dengan pagar dan tiang pagar di sepanjang tepi. Pinggiran haluan naik 1 m, jadi sisi dalamnya ditutup dinding kayu dari dek sampai bibir lambung (`TEBAL_SISI`) dengan bibir di atasnya. Tiang pagar berdiri di bibir itu, tidak melayang.
- **Lubang palka** di tengah dek, dengan tangga landai (±26°) turun ke **palka** (lantai 1,0 m). Di palka ada balok langit-langit, lentera, rak muatan bergaris kuning, dan peti-peti.
- **Ruang kapten** di buritan: dinding krem, jendela, pintu terbuka, meja peta (peta, laut, pulau, kompas kuningan), dan papan peta di dinding. Atap kabin menjadi alas tiang belakang.
- **Kemudi** beruji delapan di depan kabin; karakter berdiri di belakangnya menghadap haluan.
- **Dua tiang** dengan layar gaff krem, dua layar haluan segitiga, tali-temali, dan bendera merah putih yang berkibar.
- **Layar bisa naik-turun** (`atur_layar(i, f)`): layar menggulung ke atas sesuai nilai 0–1.

Kapal menggerakkan tiga bagian:

- `badan`: `AnimatableBody3D` di layer 6 berisi semua tabrakan (lantai dek, tangga, lantai palka, dinding palka, pagar, dinding kabin, atap, meja, kemudi). Badan dipindah di langkah fisika (`gerak_ke`).
- `badan_tiang`: tabrakan dua tiang layar. Dipisah supaya kamera bisa mengabaikannya.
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
- Laju berjalan di kapal 78% (`LAJU_DEK`), dan 62% saat membawa peti (`LAJU_BAWA`).

## Awak kapal

Tiga awak memakai model karakter RUTU yang sama dengan pembalap, dengan penanda berbeda:

| Awak | Model | Penanda | Tempat | Tugas |
| --- | --- | --- | --- | --- |
| Kapten Daeng | merah, sedikit lebih besar | topi kapten putih | ruang kapten | navigasi, kemudi saat badai |
| Awak Sari | pink | ikat kepala merah | dek depan | layar dan tali |
| Awak Bima | biru | caping | palka | muatan |

Tiap awak punya papan nama dan tanda **!** kuning yang melayang bila masih ada tugas darinya. Awak menoleh ke murid saat didekati. Bayangan awak memakai bentuk tubuhnya sendiri; bentuk bayangan kasar `Bayang` menembus permukaan dan membuat rambut serta baju tampak belang. Tombol aksi menjadi **BICARA**, dan dialognya berubah sesuai tahap.

## Tantangan

Semua soal diambil dari bank soal guru (`BankSoal.muat()`), sama seperti kotak pertanyaan di babak lain. Jadi materi pelajaran apa pun bisa dipakai.

### Jawaban salah: petunjuk dan coba lagi

Di kapal, `PanelKuis.coba_lagi = true`:

- Jawaban salah **tidak** membuka jawaban benar. Pilihan yang salah dicoret dan dinonaktifkan, lalu murid mencoba lagi.
- Salah pertama: "Baca lagi soalnya pelan-pelan, lalu coba lagi!"
- Salah kedua dan seterusnya: petunjuk dari kolom `penjelasan` soal.
- Waktu habis juga dihitung sebagai salah, lalu waktu diisi ulang.
- XP penuh bila benar langsung. Bila ada salah, XP dibagi (1 + jumlah salah), minimal 3.

Babak lain tetap memakai perilaku lama (jawaban benar ditunjukkan).

### 1. Navigasi bersama kapten (Captain Challenge)

Di meja peta, tombol **BUKA PETA**: jawab soal guru, lalu buka peta kompas 8 arah. Peta menunjukkan kapal (segitiga merah) dan pulau. Murid memilih arah mata angin pulau dari kapal (Utara di atas peta, yaitu −Z dunia). Arah benar dihitung dari letak pulau sebenarnya (`arah_pulau()`). Arah salah dicoret dan diberi petunjuk cara membaca arah. Bila benar, kapal angkat sauh.

### 2. Tali dan layar (Sailor Mission)

Tiga tiang tali di dek (penunjuk kuning mengarah ke tiang berikutnya). **TARIK TALI** → soal guru → layar terkait naik. Tali 1 menaikkan dua layar haluan, tali 2 layar depan, tali 3 layar belakang. Setelah ketiganya, laju kapal naik dari 3,5 ke 6 m/s.

### 3. Menata muatan (Cargo Puzzle)

Di palka, papan tugas Bima menampilkan soal guru. Peti hanya diberi huruf besar A–D, sedangkan isi pilihannya ditulis di papan tugas supaya jawaban panjang tetap terbaca dan tidak saling menimpa. Pilihan yang sudah salah hilang dari papan. Murid **ANGKAT PETI** yang jawabannya benar (peti terbawa di atas kepala, langkah sedikit melambat), lalu **LETAKKAN** di **RAK MUATAN**.

- Peti salah kembali ke tempatnya dengan label merah. Setelah dua kesalahan, muncul petunjuk dari `penjelasan`.
- Tiga ronde, tiap ronde soal baru. Peti yang benar menumpuk di rak.

### 4. Rahasia: peti bersandi (Mystery Cabin, opsional)

Tiga kerang bercahaya bertanda **?** tersembunyi di kapal: di haluan, di sudut palka, dan di dekat kemudi. **PERIKSA** → soal guru → angka sandi tampil di kerang. Peti bersandi di sudut ruang kapten dibuka dengan tiga angka itu (urut haluan, palka, kemudi). Peti memberi **+60 XP** dan artefak **Petunjuk Pulau** (`petunjuk_pulau`), gulungan tentang Gua Misteri.

Tantangan ini tidak wajib dan bisa dikerjakan kapan saja sebelum kapal tiba.

### 5. Badai (Storm Survival)

Kapal menunggu di 42% rute sampai layar dan muatan beres. Setelah itu, di 45% rute badai datang:

- Langit dan cahaya meredup, kabut menebal, hujan turun, kilat sesekali menyala dengan suara gemuruh. Ombak naik ke ±1 m dan kapal oleng lebih kuat.
- **Keputusan 1:** TUTUP PALKA (soal guru). Tutup kanvas dipasang di atas lubang palka. Bila murid masih di tangga, ia dipindah ke dek.
- **Keputusan 2:** GULUNG LAYAR bersama Sari (soal guru). Layar utama digulung setengah.
- **Kemudi:** PEGANG KEMUDI. Kamera pindah ke belakang atas kapal. Stik kiri/kanan (atau A/D) menggeser kapal sejauh 420 m melewati deretan karang yang berjarak 58 m. Tiap deret punya satu celah selebar ±11 m yang ditandai dua pelampung merah putih, bergantian di kanan dan kiri, sehingga diam di satu posisi tidak bisa melewati semuanya. Tiap tabrakan mengurangi lambung 25. Bila lambung habis, kapten menambal lambung dan bagian kemudi diulang dari awal (tanpa hukuman lain).

Setelah karang terlewati, badai reda, layar dikembangkan lagi, dan kapal melaju 8 m/s ke pulau.

### 6. Tiba di pulau

Kapal berlabuh 60 m sebelum dermaga pulau. Panel rekap menampilkan jawaban benar langsung, XP pelayaran, **Voyage Badge** (bila navigasi, layar, muatan, dan badai beres), dan status Petunjuk Pulau. Setelah Lanjut, layar meredup, murid diturunkan di dermaga pulau, dan Babak 6: Mystery Island dimulai.

## Laju dan waktu

| Kondisi | Laju |
| --- | --- |
| Sebelum navigasi | 0 (berlabuh) |
| Navigasi selesai, layar belum lengkap | 3,5 m/s |
| Tiga layar naik | 6 m/s |
| Di 42% rute, layar atau muatan belum beres | berhenti menunggu |
| Badai (sebelum kemudi) | 2 m/s |
| Kemudi melewati karang | 7 m/s |
| Setelah badai | 8 m/s |

Rute ±1.680 m. Dengan tantangan, satu pelayaran makan waktu sekitar 5–10 menit (perkiraan dari tabel laju: ±5,5 menit berlayar tanpa henti, ditambah waktu mengerjakan tantangan).

## XP dan simpanan

| Sumber | XP |
| --- | --- |
| Navigasi (soal + kompas) | 20 + 20 |
| Tiap tali, peti, palka, gulung layar | 15 |
| Tiap kerang sandi | 5 |
| Kemudi melewati badai | 40 (20 bila ada tabrakan) |
| Peti bersandi | 60 |
| Tiba di pulau | 50 |

Simpanan: tantangan yang selesai dicatat sebagai artefak (`kapal_navigasi`, `kapal_layar`, `kapal_muatan`, `petunjuk_pulau`). Bila murid keluar di tengah pelayaran, **Lanjutkan Petualangan: The Great Voyage** membuka kapal lagi dari muara, dan tantangan yang sudah selesai tidak diulang. Saat tiba, babak tercatat `laut`.

## HUD

- **Tujuan** di atas layar dan **penunjuk** kuning ke titik tugas berikutnya, dalam koordinat kapal sehingga ikut bergerak.
- **Daftar misi** di kanan (disembunyikan selama spanduk pesan tampil): navigasi, layar 0/3, muatan 0/3, badai, rahasia (angka 0/3).
- **Papan tugas** muatan saat murid berada di palka.
- **Bilah lambung** di bawah layar saat memegang kemudi.

## Uji

`tests/smoke_pelayaran.gd` menjalankan seluruh babak: naik kapal, berjalan di dek, jatuh ke laut lalu kembali, navigasi dengan dua jawaban salah dan arah salah, kapal ikut membawa murid, kapal menunggu di 42%, tiga tali, peti salah lalu tiga peti benar, kerang dan sandi salah/benar, badai (hujan, ombak, gelap), palka, gulung layar, kemudi dengan satu tabrakan karang, tiba, simpanan artefak, dan turun di dermaga pulau. Murid juga dijalankan dengan stik (bukan dipindah langsung) menuruni tangga palka, ke dekat peti, naik lagi, lalu masuk ruang kapten.

`tests/smoke_pintu.gd` masuk pintu ruang kapten 240 kali dari titik yang berbeda dan memastikan karakter tidak tersangkut.

Gambar: `tests/tangkap_pelayaran.gd` (dengan `xvfb-run`, argumen folder keluaran setelah `--`).

## Yang belum ada

- Kemajuan badai tidak disimpan. Bila murid keluar saat badai, kapal berangkat lagi dari muara dengan navigasi, layar, dan muatan sudah beres.
- Guncangan kamera saat badai belum dibuat (yang ada: oleng kapal, kilat, hujan, ombak).
- Kapal tidak naik-turun mengikuti ombak; hanya oleng dan angguk visual. Lantai tabrakan tetap datar supaya murid tidak tergelincir.
- Awak belum punya animasi berjalan; mereka berdiri di pos masing-masing dan menoleh ke murid.
