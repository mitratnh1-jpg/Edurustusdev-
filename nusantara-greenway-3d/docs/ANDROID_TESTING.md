# Pengujian Android

Belum dilakukan. Stage 01 baru diuji di PC (headless dan tangkapan layar dengan renderer OpenGL perangkat lunak).

Langkah berikutnya: pasang Android SDK dan export template Godot 4.3, buat preset ekspor Android, uji Mobile renderer lalu Compatibility pada perangkat kelas bawah, menengah, dan atas. Catat FPS, suhu, dan memori. Target 30 FPS minimum; 60 FPS adalah sasaran, bukan jaminan.

## Hasil sementara
Balapan penuh (4 pembalap, 3 putaran) selesai tanpa jatuh pada uji headless. FPS pada tangkapan layar OpenGL perangkat lunak (11 sampai 18 FPS) tidak mewakili perangkat Android. Gunakan angka FPS di HUD dan tombol Grafik Hemat saat menguji.
