# Nusantara Greenway — Dynamic Track Events 06

## Tujuan
Menambahkan perubahan kondisi lintasan yang terasa saat balapan tanpa mengganti engine, sistem kontrol, atau statistik dasar kelas kart.

## Perubahan
- Siklus hujan deterministik: aktif pada detik 20–32 dalam siklus 42 detik permainan.
- Dua genangan dangkal ditempatkan sesudah area penyeberangan sungai, pada dua sisi racing line.
- Saat hujan, grip dan drift grip turun ringan serta respons kemudi sedikit berkurang.
- Saat melintasi genangan, efek handling lebih kuat dan kecepatan puncak sementara sedikit dibatasi.
- Percikan air dibuat saat kart memasuki genangan; efek mengikuti batas reduced-motion melalui sistem partikel yang sudah ada.
- Puddle dan rain streak dirender pada layer ambience/prop yang sudah tersedia.

## Prinsip kompatibilitas
- Tidak menambah dependency.
- Tidak mengubah `KART_CLASSES` atau menyimpan modifikasi ke `r.cfg`; handling basah dibuat sebagai objek sementara per langkah fisika.
- Cuaca dihitung dari clock game, sehingga tidak membutuhkan timer browser, jaringan, atau backend.
- Collision rintangan Tahap 05, checkpoint, lap, Quiz Racing, dan sistem item tetap dipertahankan.

## Pengujian
Jalankan:

```bash
npm run test:nusantara:events
npm run test:nusantara:hazards
npm run test:nusantara:dynamic
npm run test:race
npm run typecheck
npm run build
```

Tes source-level baru memeriksa siklus hujan, zona genangan, penyesuaian grip, percikan, dan rendering. Tes ini bukan pengganti pengujian visual/gameplay di browser dan perangkat Android.
