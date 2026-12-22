# Aturan pemeriksa slide

Pemeriksa otomatis di editor, prompt AI, template, dan impor memakai satu sumber aturan: `web/src/perangkat-ajar/materi/utils/aturanSlide.ts`.

| Aturan (`BATAS_INSPEKSI`) | Batas |
|---|---|
| Teks per slide | 700 karakter |
| Teks tanpa gambar | 500 karakter |
| Baris per slide | 8 |
| Elemen visual | 8 |
| Judul | 80 karakter |
| Label diagram | 40 karakter |

- Yang dihitung hanya teks yang dilihat murid. Tag, pengaturan ilustrasi, dan kunci tidak ikut dihitung.
- `[Ilustrasi]`, ikon, gambar, video, dan rancangan visual dihitung sebagai visual.
- Slide Refleksi otomatis di akhir deck dihitung sebagai refleksi.

## Tempat aturan dipakai

- **Editor:** `qualityInspector.ts` dan `periksaSlide` di `wave3.ts`.
- **Prompt AI:** `aturanPemeriksa('teks')` dan `aturanPemeriksa('json')` menulis batas yang sama ke dalam prompt slide di editor, prompt JSON, dan prompt Materi Lampiran. Contoh di dalam prompt juga lolos pemeriksa.
- **Hasil AI, template, impor teks dan CSV/Excel:** `rapikanSemua` memecah slide terlalu padat menjadi "(2)", "(3)", dan memindahkan sisa judul terlalu panjang ke isi. Tidak ada isi yang dibuang. Slide soal dan slide dengan blok konten tidak diubah.
- **Panel tempel hasil AI:** menampilkan "Pemeriksaan otomatis: lolos." atau daftar yang perlu dilihat, sebelum guru memuatnya. Kaitan konsep diisi otomatis sebagai saran; guru tetap perlu memeriksanya.
- **Template:** konsep yang panjang mendapat ilustrasi kecil, dan contoh yang membuat slide terlalu padat dipindah ke slide "Contoh".

Slide yang sudah disimpan guru tidak diubah.

## Uji

- `npm run test:template`: semua template (termasuk varian British) harus tanpa temuan.
- `npm run test:prompt`: aturan ada di prompt, contoh lolos, pemecahan tidak menghilangkan isi.
