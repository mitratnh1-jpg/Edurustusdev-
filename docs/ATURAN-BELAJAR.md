# Aturan belajar: XP, bantuan belajar, dan energi
- Tiga jalur ekspedisi (Pemandu, Penjelajah, Penakluk) tidak mengubah soal, bantuan belajar, atau XP. Lihat [GREENWAY-3D-JALUR.md](GREENWAY-3D-JALUR.md).

Aturan ini berlaku di semua game Game Studio. Sumbernya dokumen pemilik "Rutusdev Edu: Aturan Game, XP, Remedial, dan Alur Permainan v1.0".

## XP

| Kejadian | XP | Berapa kali |
| --- | --- | --- |
| Soal utama benar tanpa salah | 100 | sekali per soal |
| Benar setelah satu putaran bantuan | 75 | sekali per soal |
| Benar setelah dua putaran atau lebih | 50 | sekali per soal |
| Jawaban salah, soal bantu, mengulang, atau ulasan | 0 | |
| Misi utama selesai | 150 | sekali per game |
| Benda atau rahasia edukatif | 25 | sekali per benda |
| Tantangan bonus (drift sempurna, boss, medali emas atau perak, teka-teki pulau) | 50 | sekali per tantangan |

- XP tidak pernah berkurang. Hadiah dicatat dengan kunci unik (`awardXpOnce`, `recordQuestionAttempt` di `masteryEngine.ts`). Kunci hadiah soal tidak ikut dipangkas.
- XP, skor sesi, energi, dan koin adalah empat hal terpisah. Nilai guru tetap memakai skor, bukan XP.
- Tingkat: 0 Penjelajah Pemula, 300 Penjelajah Muda, 800 Petualang, 1500 Petualang Cerdas, 2500 Ahli Tantangan, 4000 Penjelajah Hebat, 6000 Master Nusantara, 9000 Legenda Pengetahuan.
- XP dan tingkat tersimpan di perangkat murid (`localStorage` `rutusdev_mastery_xp_v1`), dan sama di semua game termasuk game 3D. Tidak ada akun murid dan tidak ada kiriman XP ke server.

## Alur setelah jawaban salah

1. **Periksa konsep dasar:** soal prasyarat. Salah di sini memberi petunjuk, murid tetap di langkah ini.
2. **Pelajari penjelasan:** konsepnya, tanpa jawaban soal utama.
3. **Selesaikan soal penguatan:** dilewati jika kosong. Salah di sini menampilkan penjelasan lagi.
4. **Tantangan utama:** soal yang sama dengan urutan pilihan baru. Salah berarti satu putaran lagi dengan bantuan lebih banyak.

- Jawaban benar tidak pernah ditandai setelah murid salah. Baru pada putaran ketiga pilihan yang pernah dicoba diberi tulisan "Sudah dicoba".
- Komponennya `RecoveryChallengePanel.tsx`, catatannya `remedial.ts` (`rutusdev_remedial_v1`, maksimal 40 soal). Kalau halaman tertutup di tengah jalan, murid kembali ke langkah yang sama.
- Mode latihan (`practiceMode`) tidak menahan permainan, tetapi soal yang salah tetap tercatat.

| Game | Yang terjadi saat salah |
| --- | --- |
| Quiz Racing, Kart Racing | Momentum ditahan, gerbang terbuka setelah bantuan selesai. Balapan tidak diulang. |
| Sort & Match | Kartu kembali ke meja, kartu yang sudah benar tetap. Setelah tiga kali salah atau energi habis, bantuan muncul. |
| Mystery Escape | Mekanisme tertahan. Energi habis membuka bantuan, lalu energi pulih. |
| Mystery Island, Adventure Quest | Pos misi ditahan, posisi dan cerita tetap. |

| Nusantara Greenway 3D | Soal tetap terbuka di panel yang sama, dunia di belakangnya berhenti. Bab, posisi, dan benda tetap. |

Tidak ada layar kalah. Sort & Match mode waktu masih bisa berakhir karena waktu habis.

## Isi soal

Tiga kolom opsional pada setiap soal, disimpan di `config_json` yang sudah ada, jadi tidak perlu migrasi D1:

| Kolom | Isi | Batas |
| --- | --- | --- |
| `prasyarat` | `prompt`, `options` (2 sampai 4), `correctIndex` | 240 dan 100 karakter |
| `penjelasan` | teks konsep, berbeda dari `explanation` (pembahasan setelah benar) | 400 karakter |
| `penguatan` | sama seperti `prasyarat` | 240 dan 100 karakter |

- Soal lama tetap jalan. Tanpa `prasyarat`, panel memakai soal yang sudah dikuasai murid atau pertanyaan cara berpikir. Tanpa `penjelasan`, panel memakai petunjuk atau pembahasan dengan sebutan pilihan jawaban disamarkan.
- Diisi di Editor pada bagian "Bantuan belajar saat murid salah" (tertutup di awal), atau lewat prompt AI:

```
> Prasyarat: pertanyaan | [x] jawaban benar | [ ] pilihan lain | [ ] pilihan lain
> Penjelasan konsep: satu atau dua kalimat
> Penguatan: pertanyaan | [x] jawaban benar | [ ] pilihan lain | [ ] pilihan lain
```

- Tautan murid Free membawa kolom ini. Kalau tautannya jadi melebihi batas, bantuan belajar dilepas dan soal utamanya tetap terkirim.
- Pembersihan di peramban ada di `rapikanSoalBantu`; di Worker di `bersihkanBantu`. Isinya ditampilkan sebagai teks biasa, tidak pernah sebagai HTML.

## Game 3D

Kodenya di `scripts/kuis/bantuan_belajar.gd`, `panel_kuis.gd`, dan `scripts/petualangan/petualangan.gd`.

| Kejadian di game 3D | XP |
| --- | --- |
| Soal di kotak, titik candi, keping, tali, kerang sandi, peti | 100, 75, atau 50, sekali per soal |
| Tamat bab (gerbang candi, candi, balap sungai, tiba di pulau, pulau, gua, perut bumi, jantung bumi, pulang) | 150 |
| Titik candi, keping, kerang emas, peti kuno, peti bersandi | 25 |
| Latihan perahu selesai, dua besar balap sungai, kalung kerang, sampai di dermaga laut, empat tantangan kapal | 50 |

- Soal yang sama dikenali dari isi pertanyaan dan pilihannya, jadi soal yang muncul di dua bab hanya memberi XP sekali. Soal yang dilewati karena gangguan internet tidak memberi XP.
- Game 3D selalu memakai pertanyaan cara berpikir bila `prasyarat` kosong, karena catatan soal yang dikuasai ada di halaman web.
- XP game 3D ditulis ke `edu.greenway.xp`. `masteryEngine.ts` menambahkan selisihnya ke XP bersama dan mencatatnya di `xpGreenway`, jadi tidak terhitung dua kali. Game 3D membaca XP game lain dari catatan yang sama untuk menghitung tingkat.

## Pengaturan guru

Diisi di Editor pada bagian "Aturan belajar dan aksesibilitas" (tertutup di awal). Kode: `aturanGuru.ts`, `AturanGuruEditor.tsx`, `BantuSoal.tsx`; di game 3D `scripts/kuis/aturan_guru.gd`.

| Kolom `aturan` | Pilihan (bawaan di depan) |
| --- | --- |
| `pembahasan` | `benar`, `remedial` (hanya setelah bantuan belajar), `misi` (dikumpulkan sampai misi selesai) |
| `petunjuk` | `standar`, `mati`, `intensif` |
| `waktuSoal` | 0 (tanpa batas) atau 15 sampai 300 detik; standar 60 |
| `penalti` | `standar`, `ringan`, `adaptif` (meringan setelah dua kali salah berturut-turut) |
| `remedial` | `wajib` (empat langkah), `singkat` (penjelasan lalu soal utama) |
| `acakUlang`, `bonusCepat` | aktif |
| `mainUlang` | `bebas`, `dibatasi` (satu kali tamat per perangkat pada tautan Free) |
| `teksBesar`, `bacakan`, `waktuTambahan` (50 persen), `kurangiGerak` | mati |

- Hanya nilai yang berbeda dari bawaan yang disimpan. Game lama tanpa `aturan` berjalan seperti sebelumnya. Worker menyaring ulang isinya di `bersihkanAturan`.
- Tidak ada pengaturan yang mengubah XP. Remedial tidak bisa dimatikan, hanya dipersingkat, jadi murid selalu punya jalan untuk berhasil.
- Kunci jawaban tidak tampil sebelum murid berhasil, apa pun pilihannya.
- Waktu habis menampilkan petunjuk dan tidak dihitung salah.
- Batas `mainUlang` ada di perangkat murid, jadi menghapus data peramban membukanya lagi. Tautan tugas PRO tetap dibatasi server.
- Di game 3D, `penalti`, `mainUlang`, dan `bonusCepat` tidak berpengaruh. `waktuSoal` 0 berarti tanpa batas waktu untuk soal guru; kolom `waktu` pada satu soal tetap menang.

## Laporan guru

`laporan.ts` menyusun laporan di peramban guru: persen tepat pada jawaban pertama, jumlah bantuan belajar, waktu rata-rata, soal dari yang paling sering keliru beserta pengecohnya, topik yang sering memerlukan bantuan, dan murid yang mungkin perlu didampingi (di bawah 60 persen, minimal tiga jawaban atau semua soal bila kurang dari tiga).

- Beban server: jumlah bantuan belajar menumpang pada penyimpanan jawaban berikutnya, jadi tidak ada tulisan D1 tambahan. Laporan dibaca hanya saat guru membukanya, tanpa polling. Laporan ruang memakai indeks `edu_game_sessions_room_token_idx` dan paling banyak 200 murid.
- Guru hanya melihat tautan dan ruang miliknya. Akun lain mendapat 404.
- Bantuan belajar pada soal terakhir tercatat minimal 1, karena tidak ada jawaban sesudahnya yang membawa jumlah sebenarnya.
- Daftar pendampingan adalah petunjuk awal, bukan penilaian akhir.

## Server

- Soal dikirim tanpa kunci, pembahasan, dan bantuan belajar. Setelah salah, server hanya mengirim bantuan belajar (`remedial`) dengan `correctIndex: -1` dan `explanation: ''`. Kunci dan pembahasan baru dikirim setelah benar.
- Kunci soal bantu ikut terkirim karena soal bantu diperiksa di perangkat dan tidak dinilai.
- Mencoba lagi memakai `ulang: true` pada `answer` atau `sort`. Server menolak jika soal belum pernah dijawab. Permintaan ini membaca sesi seperti jawaban biasa, tidak menulis ke D1, tidak menambah skor, dan tetap kena batas laju.
- Nilai untuk guru tetap berdasarkan jawaban pertama.
- Murid yang halamannya masih versi lama saat pembaruan dirilis akan melihat hasil salah tanpa kunci. Muat ulang halaman menyelesaikannya.

## Uji

`npm run test:belajar` (XP, tingkat, catatan bantuan, pembaca prompt, tautan, pengaturan guru, laporan, klasemen), `npm run test:game` (kunci tersembunyi, `ulang`, penyaringan `aturan`, laporan), `npm run test:race`. Untuk game 3D: `tests/smoke_belajar.gd`, `smoke_tugas.gd`, `smoke_panel.gd`, `smoke_simpanan.gd`.
