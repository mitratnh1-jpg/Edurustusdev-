# Greenway 3D: peta dan belajar navigasi

Peta kecil bergaya peta daring di Pulau Rahasia, di laut (kapal besar), dan di perjalanan pulang. Kode: `scripts/petualangan/peta_navigasi.gd` (`PetaNavigasi`, anak `LayarJalan`).

## Yang dilihat murid

- **Peta kecil** di kiri atas: utara selalu di atas, panah biru menunjukkan posisi dan arah hadap, garis biru rute, pin merah tujuan. Bila tujuan di luar peta, panah merah menempel di tepi. Ada garis skala.
- **Kartu petunjuk** hijau: "30 m lagi belok kiri ke Timur Laut", "Putar balik ke Barat", "Sisa 60 m". Petunjuk ini juga dibacakan.
- **Peta penuh**: ketuk peta kecil, tombol M, atau Y di gamepad. Permainan berhenti sementara. Ada petak A sampai G dan 1 sampai 7, mawar angin, skala, dan nama tempat. Tombol X merah menutupnya.

## Latihan membaca peta

Tiga soal di peta penuh, disusun dari posisi murid saat itu: **arah** mata angin ke tujuan, **petak** tempat murid berada, dan **jarak** memakai skala. Jawaban salah memberi petunjuk dan boleh dicoba lagi. Tiap jenis memberi 25 XP satu kali per peta (`peta.<id>.<jenis>`). Soal disusun di perangkat, tidak meminta server.

## Cara kerja

| Fungsi | Isi |
|---|---|
| `data_pulau`, `data_laut` | bentuk darat, jalan, tempat, daerah badai |
| `rute_jalan` | rute lewat jalan setapak dari posisi murid ke tujuan |
| `belokan`, `susun_perintah` | belokan berikutnya dan kalimat petunjuk |
| `pasang`, `perbarui`, `lepas` | dipanggil babak yang memakai peta |

- Peta digambar ulang tiap 0,2 detik, bukan tiap frame.
- Di kapal, peta baru muncul setelah tugas kompas bersama kapten selesai, supaya jawabannya tidak bocor.
- Rute di badai memakai celah karang; di luar badai memakai gerbang pelampung lalu dermaga.

## Uji

`tests/smoke_peta.gd` memeriksa petunjuk belok, rute, tiga latihan, XP satu kali, dan peta di pulau serta laut. Gambar: `tests/tangkap_peta.gd` (argumen kedua `laut` untuk peta laut).
