# Greenway 3D: Bab 8, Rahasia Jantung Bumi

Bab ini dimulai setelah Bab 7 selesai (tombol "Lanjutkan" di panel rekap) atau dari tombol "Lanjutkan" di menu.

## Lima misi

| Misi | Yang dilakukan murid | Kalau gagal |
| --- | --- | --- |
| Satukan Semua Petunjuk | Membawa 4 benda petunjuk satu per satu ke altar sesuai urutan perjalanan: kart, candi, kapal, gua. | Benda tetap dibawa dan petunjuk altar muncul. Setelah salah dua kali, penunjuk mengarah ke altar yang cocok. |
| Buka Gerbang Terakhir | Melompati 3 batu bergerak dan 3 pulau batu, lalu menginjak 2 segel cahaya. | Kembali ke pulau batu terakhir. Segel yang sudah menyala tetap menyala. |
| Hadapi Ujian Penjaga | Melompati gelombang cahaya dari hentakan arca (2, 3, lalu 4 gelombang), dan menjawab satu pertanyaan di tiap ronde. | Terdorong mundur, tidak mengulang. Gelombang melambat setiap kali kena. |
| Ungkap Rahasia Peradaban | Naik ke altar besar, menyentuh Peninggalan Terakhir, dan menjawab satu pertanyaan. Setelah itu kristal menyala, relief terbuka, dan pesan prasasti muncul. | Jawaban salah memberi petunjuk dan boleh diulang. |
| Selesaikan Ekspedisi Nusantara | Berlari ke permukaan melewati 2 jembatan rapuh dan batu jatuh, dengan runtuhan di belakang. | Kembali ke titik lanjut terdekat. Runtuhan lebih pelan dan lebih jauh setiap kali menyusul. |

Ada dua kotak pertanyaan dan empat pertanyaan wajib. Soal guru dipakai kalau ada. Tidak ada pertanyaan saat gelombang atau runtuhan berjalan.

Peradaban, arca penjaga, dan prasastinya adalah karangan untuk cerita. Bentuk arca dirancang sendiri dan tidak meniru arca atau tempat suci tertentu.

## Berkas

- `scripts/petualangan/bab_jantung.gd` (`BabJantung`): aturan misi dan adegan. Kerangkanya dari `BabBawah`.
- `scripts/track/jantung_bumi.gd` (`JantungBumi`): ruang Bab 8 sepanjang 464 m. Kerangkanya dari `RuangGua`.
- Papan rapuh, batu jatuh, batu bergerak, dan cahaya halo yang juga dipakai Bab 6 dan 7 ada di `RuangGua` dan `BabBawah`.

## Penyetelan

- `BabJantung`: `LOLOS_PERLU`, `LAJU_GELOMBANG`, `JEDA_HANTAM`, `PELAN_MIN`, `LAJU_RUNTUH`, `LAJU_RUNTUH_MIN`, `JARAK_RUNTUH`, `LONGGAR_RUNTUH`.
- `JantungBumi`: letak benda petunjuk, altar, dan pulau batu ada di konstanta di atas berkas. Lompatan lari menjangkau sekitar 4 m, jadi celah antarbatu dijaga sekitar 2,2 m.

## Simpanan

Format simpanan tidak berubah. Misi yang selesai dicatat sebagai sumber pengalaman `jantung.misi1` sampai `jantung.misi5`, dan babak menjadi `jantung` setelah tamat.

## Beban

Ruang dibangun saat bab dimulai (452–465 ms di komputer uji). Setiap sudut pandang yang diukur memakai 5–203 panggilan gambar dan 3–91 ribu segitiga. Hanya inti yang memakai lampu sungguhan, tanpa bayangan. Belum diukur di HP atau tablet sungguhan.

## Uji

`tests/smoke_jantung.gd` memainkan bab dari awal sampai tamat, termasuk altar yang salah, jatuh ke lautan inti, kena gelombang, dan tersusul runtuhan. Uji ini juga melanjutkan simpanan dari misi 4 dan keluar ke menu.
