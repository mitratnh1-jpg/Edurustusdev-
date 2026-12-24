# Draf jawaban murid di halaman /s/ID

Halaman murid tampil dalam bingkai terbatas (sandbox tanpa akses ke situs), jadi peramban melarangnya menyimpan apa pun. Akibatnya jawaban hilang bila halaman termuat ulang. Bagian ini menjelaskan cara draf disimpan tanpa membuka batas itu.

## Alur

1. `/s/ID` menyajikan pembungkus kecil (`worker/draf-murid.ts`, fungsi `bingkai`). Isinya hanya judul dan satu skrip yang dikunci dengan sidik SHA-256 di CSP. Isi buatan guru tidak pernah masuk ke halaman ini.
2. Pembungkus membuka `/s/ID/isi` di iframe sandbox. CSP sandbox tetap dikirim pada `/isi`, jadi batasnya sama walau alamat itu dibuka langsung. `/isi` hanya boleh dibingkai oleh situs sendiri; pembungkus tidak boleh dibingkai siapa pun.
3. Worker menyisipkan `JS_DRAF` di awal `<head>` isi. Skrip ini mengganti `localStorage` dan `indexedDB` dengan versi yang mengirim data ke pembungkus lewat `postMessage`. Kuis dan LKPD lama ikut terbantu tanpa diterbitkan ulang.
4. Pembungkus menyimpan ke IndexedDB `rutu-murid`, tabel `draf`, dengan kunci berawalan ID halaman. Satu halaman tidak bisa membaca draf halaman lain.

Batas: umur 30 hari, 1,5 MB untuk data teks, 12 MB per gambar atau lampiran, 60 kunci per halaman. Bila penyimpanan peramban mati (mode privat tertentu), halaman tetap terbuka tanpa draf.

## Aturan di halaman murid

- Tidak ada tombol yang menghapus jawaban. Beberapa murid boleh memakai satu perangkat; draf dipisah menurut nama dan kelas.
- Nama murid sebelumnya tidak diisikan otomatis. Yang tampil hanya tawaran "Lanjutkan".
- Kuis: jawaban dari versi lama tetap bisa dikirim selama guru masih membuka kuis, dan dinilai dengan kunci versinya. Batas percobaan dihitung lintas versi.
- Nilai disebut "sementara" selama ada bagian yang belum dinilai guru.
- Bila kiriman gagal, murid bisa mengunduh atau menyalin jawabannya.
- Kiriman ulang dengan nama yang sudah tercatat tidak menampilkan nilai, karena nama saja tidak membuktikan siapa yang mengetik.
- LKPD: foto dan gambar tidak ikut terkirim. Laporan memberi tombol unduh dan memberi tahu murid agar mengirimkannya sendiri.
- Materi slide yang terbit sebelum perubahan ini baru menyimpan draf setelah tautannya diperbarui guru.

## Sisi guru

- Ruang pengumpulan menampilkan murid yang sudah mulai tetapi belum mengumpulkan, dan tombol "Beri kesempatan lagi" (`POST collectors/:id/ulang`). Percobaan lama ditandai `void` dan tidak dihitung.
- Setiap media baru di Learning Media Studio punya kunci acak `kid`, jadi tautan, rekap, dan batas kirimannya sendiri. Media lama tanpa `kid` memakai kunci lama supaya tautan yang sudah beredar tidak putus.
- Bila tautan sudah dihapus, studio menjawab dengan pesan dan tidak membuat alamat baru sendiri (kepala permintaan `X-Page-Tetap: 1`, balasan 410).

## Beban server

Setiap pembukaan halaman murid memakai satu permintaan Worker tambahan dan paling banyak satu baca D1 per halaman per 60 detik di tiap lokasi tepi. Penyimpanan draf tidak menambah beban server.

## Uji

`npm run test:tautan:e2e` (peramban sungguhan, semua permintaan diarahkan ke Worker lokal), `npm run test:edu`, `npm run test:app`.
