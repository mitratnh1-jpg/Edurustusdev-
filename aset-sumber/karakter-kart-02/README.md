# Shared Character Pack 02

Empat karakter bersama Rutusdev Game Studio, dipotong dari lembar desain milik proyek (`source/lembar-karakter-asli.jpg`):

- RUTU (laki-laki): kart biru-kuning, huruf R
- ARKA (laki-laki): kart merah, huruf A
- KIRA (perempuan): kart merah muda, huruf K, kuncir kuda
- DINA (perempuan): kart kuning emas, huruf D, bando kuning

Tiap karakter punya 4 pose (`front`, `front-three-quarter`, `side`, `rear`). Pose samping dan depan-3/4 disimpan menghadap kiri. Folder `ekspresi/` berisi lima ekspresi RUTU (fokus, senang, kaget, marah, menang).

Latar dihapus dengan matte otomatis (rembg u2net). Setelah mengganti gambar di sini, jalankan `node scripts/olah-karakter-kart.mjs`.
