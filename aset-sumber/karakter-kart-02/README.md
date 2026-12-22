# Shared Character Pack 02

Empat karakter bersama Rutusdev Game Studio, dipotong dari lembar desain milik proyek (`source/lembar-karakter-asli.jpg`):

- RUTU (laki-laki): kart biru-kuning
- ARKA (laki-laki): kart merah
- KIRA (perempuan): kart merah muda, kuncir kuda
- DINA (perempuan): kart kuning emas, bando kuning

Tiap karakter punya 4 pose (`front`, `front-three-quarter`, `side`, `rear`). Pose samping dan depan-3/4 disimpan menghadap kiri. Folder `ekspresi/` berisi lima ekspresi RUTU (fokus, senang, kaget, marah, menang).

Suntingan manual pada potongan:
- Lencana huruf di kart (depan, depan-3/4, samping, dan versi cerminnya) dihapus dan diisi ulang dengan warna bodi (inpainting OpenCV di luar repo, sekali jalan).
- Berkas `*_cermin.png` adalah versi cermin pose samping dan depan-3/4, dipakai untuk arah menghadap kanan.
- Ujung rambut ARKA di `arka_front.png` terpotong rata di lembar asli; ditambah 13 px rambut dari pantulan helai di bawahnya dengan tepi membulat. Skrip mengabaikan tambahan ini saat menghitung skala (`rambutTambahan`).
- Pose belakang KIRA di lembar asli tidak berkuncir; kuncir dan ikat rambut merah muda dipindahkan dari pose sampingnya.

Latar dihapus dengan matte otomatis (rembg u2net). Setelah mengganti gambar di sini, jalankan `node scripts/olah-karakter-kart.mjs`.
