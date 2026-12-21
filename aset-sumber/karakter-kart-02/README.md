# Shared Character Pack 02

Empat karakter bersama Rutusdev Game Studio, dipotong dari lembar desain milik proyek (`source/lembar-karakter-asli.jpg`):

- RUTU (laki-laki): kart biru-kuning, huruf R
- ARKA (laki-laki): kart merah, huruf A
- KIRA (perempuan): kart merah muda, huruf K, kuncir kuda
- DINA (perempuan): kart kuning emas, huruf D, bando kuning

Tiap karakter punya 4 pose (`front`, `front-three-quarter`, `side`, `rear`). Pose samping dan depan-3/4 disimpan menghadap kiri. Folder `ekspresi/` berisi lima ekspresi RUTU (fokus, senang, kaget, marah, menang).

Suntingan manual pada potongan:
- Lembar asli menulis huruf R di sisi kart KIRA, ARKA, dan DINA. Huruf lencana di pose `side` dan `front-three-quarter` digambar ulang (K, A, D; RUTU tetap R) dengan huruf DejaVu Sans Bold.
- Berkas `*_cermin.png` adalah versi cermin dengan huruf yang sudah dibalik kembali, dipakai untuk arah menghadap kanan supaya huruf tidak terbalik.
- Pose belakang KIRA di lembar asli tidak berkuncir; kuncir dan ikat rambut merah muda dipindahkan dari pose sampingnya.

Latar dihapus dengan matte otomatis (rembg u2net). Setelah mengganti gambar di sini, jalankan `node scripts/olah-karakter-kart.mjs`.
