# Nusantara Greenway — Track Interactions 07

## Tujuan
Tahap 07 membuat lintasan terasa memberi respons terhadap keputusan pemain tanpa menambah kontrol baru, layanan jaringan, atau beban backend.

## Perubahan

### 1. Shortcut dengan reward terukur
- Ketika kart pertama kali memasuki jalur shortcut, kart memperoleh boost singkat selama 0,42 detik dan tambahan energi turbo 0,12.
- Reward hanya diberikan pada transisi masuk, bukan setiap frame selama kart berada di jalur.
- Pencatatan shortcut pemain tetap berjalan; rival dan pemain menerima reward yang sama.
- Jalur shortcut dan geometri track tidak diubah.

### 2. Penanda pendekatan jembatan
- Pos lampu di kedua sisi pendekatan jembatan berkedip bergantian.
- Posisi penanda dihitung dari titik jembatan yang sama dengan geometri sungai, sehingga mengikuti track.
- Saat kart memasuki zona jembatan, sistem memunculkan sedikit partikel emas satu kali per kunjungan.
- Deteksi zona memperhitungkan sambungan awal/akhir lintasan (wrap-around).

### 3. Stabilitas dan performa
- Tidak ada timer browser, request jaringan, database, atau aset eksternal baru.
- Efek partikel tetap mengikuti pengaturan reduced-motion melalui helper spawn yang sudah ada.
- Tidak mengubah Quiz Racing, input sentuh, checkpoint, lap, item, atau struktur track.

## Pengujian
Jalankan:

```bash
node tests/nusantara-track-interactions.mjs
node tests/nusantara-dynamic-events.mjs
node tests/nusantara-interactive-hazards.mjs
node tests/nusantara-dynamic-world.mjs
```

Pengujian ini memeriksa keberadaan dan pola implementasi sumber. Build/typecheck penuh tetap perlu dijalankan di lingkungan proyek setelah dependency di-install (`npm ci`).
