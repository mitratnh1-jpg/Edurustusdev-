# Patch: sampul dan ikon judul bisa diedit, pustaka ikon, kartu editor tertutup, aturan AI

Perubahan:
- Slide 1 (sampul) bisa diedit per unit: judul, teks tambahan, ikon, logo, label, dan nama sekolah.
- Judul slide punya pilihan ikon: otomatis, tanpa ikon, atau pilih dari pustaka. Ada sakelar untuk mematikan ikon otomatis seluruh deck.
- Pustaka ikon baru (300+ entri, saringan jenjang SD sampai SMK dan kategori, pencarian, ikon sendiri) dipakai juga pada editor ilustrasi ikon bergerak.
- Kartu slide dan kartu Sampul tertutup secara bawaan dan terbuka lewat tombol Edit. Hapus slide dipindah ke dalam kartu dan meminta konfirmasi.
- Tombol Escape pada lembar bertumpuk hanya menutup lembar paling atas.
- Perbaikan galat tipe lama di ImporSlideAIPanel agar `npm run typecheck` lulus.
- Aturan baku editan AI: docs/ATURAN-AI.md, AGENTS.md, CLAUDE.md. Catatan fitur: docs/SLIDE-EDITOR.md.

Migrasi D1: tidak ada.
Beban server: tidak ada tambahan, seluruh perubahan berjalan di peramban.
Dependensi baru: tidak ada.
