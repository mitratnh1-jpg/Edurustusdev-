# Nusantara Greenway — Track Event System 08

## Ringkasan
Stage 08 menambahkan event angin lembah yang aktif secara deterministik selama 8 detik pada setiap siklus 56 detik. Event hanya memengaruhi koridor lokal di sekitar 68% panjang lintasan, sehingga pemain dapat mengantisipasi area yang terdampak.

## Perilaku
- Semua kart, termasuk rival AI, menggunakan pemeriksaan zona dan event yang sama.
- Angin memberi dorongan lateral kecil yang berubah arah secara halus; grip, drift grip, dan respons kemudi sedikit disesuaikan.
- Efek partikel daun hanya muncul ketika kart memasuki zona, bukan setiap frame.
- Penanda garis angin dan daun ambient tampil ketika event aktif.
- Jumlah efek dibatasi; partikel mengikuti reduced-motion, sementara mekanik event tetap konsisten.
- Tidak ada timer browser, request jaringan, backend, atau perubahan konfigurasi kendaraan permanen.

## Pengujian
Jalankan `node tests/nusantara-track-events.mjs` atau `npm run test:nusantara:gusts`.

## Batas validasi
Tes ini memeriksa kontrak sumber secara statis. Build, typecheck, dan uji gameplay runtime perlu dijalankan di lingkungan proyek dengan dependensi terpasang.
