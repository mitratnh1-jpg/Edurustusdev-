# Lesson Planner — Wave 5, 6, dan 7 (sebagian)

Patch ini aditif: properti `Slide` lama tidak diubah, semua field baru opsional, dan slide lama dirender persis seperti sebelumnya.

## Sudah ada
| Area | File | Isi |
|---|---|---|
| 5A/5B Konteks & kedalaman | `materi/utils/contextProfile.ts` | Profil konteks dengan sumber data (guru / asumsi jenjang / kosong), strategi per mapel, pemilihan 8 lapisan materi beralasan, blok prompt |
| 5C Alignment | `materi/utils/alignmentTrace.ts` | Temuan terstruktur (lokasi, alasan, dampak, tindakan, prioritas), tanpa skor tunggal |
| 6A/6B Model slide | `materi/utils/slideModel.ts` | `InstructionalSlide`, role/layout, adapter legacy dua arah, normalisasi dan parse keluaran AI (batas + laporan perbaikan) |
| 6C Visual | `materi/utils/visualRegistry.ts` | Process, cause-effect, timeline, anatomy/concept-map (hanya relasi eksplisit), comparison (tabel), worked-example, case-study, context-scene, data-chart; semua di-escape dan dibatasi |
| 6D Renderer | `materi/utils/materiHtml.ts` | Atribut role/layout, pesan utama, visual terstruktur; catatan guru tidak diekspor |
| 7A Editor | `workflow/SlideInspectorPanel.tsx`, `SlideEditor.tsx` | Pilih role/layout, pesan utama, tujuan per slide, catatan guru |
| 7B Inspector | `materi/utils/qualityInspector.ts` | Temuan berbukti, auto-fix murni dan dapat diurungkan |
| UI konteks | `materi/components/ContextAlignmentPanel.tsx` | Profil konteks dan temuan alignment |
| Prompt | `materi/utils/promptGenerator.ts` | Blok profil konteks, alignment, komposisi slide, pedagogi visual |
| Tes | `tests/lesson-planner.mjs` | Tes baru Wave 5–7 |
| 6D Layout & preset | `materi/utils/slideStyles.ts` | CSS khusus untuk 11 layout (split tetap di CSS_STRUKTUR) dan preset Academic Clean / Expressive Learning / Technical-Vocational (hanya design token, CSS statis) |
| 7A Impor JSON AI | `workflow/ImporSlideAIPanel.tsx`, `materi/utils/slideImpor.ts` | Periksa dulu, tampilkan setiap perbaikan/ID asing, lalu Terapkan (tambah/perbarui atau ganti); warna, gambar, video guru dipertahankan |
| 7A Blok & visual | `workflow/SlideBlokEditor.tsx` | Tambah/hapus/urut/ubah blok konten; editor elemen visual (label, urutan proses, relasi, catatan akurasi, alt text) |
| 7A Pratinjau | `workflow/SlidePratinjauPanel.tsx` | Pratinjau desktop dan ponsel (iframe sandbox) memakai HTML yang sama dengan ekspor |
| 7A Riwayat | `workflow/SlideRevisiPanel.tsx`, `materi/utils/slideRiwayat.ts` | Titik revisi lintas sesi per unit (maks. 8, dibatasi ukuran); memulihkan menyimpan keadaan sekarang lebih dulu |
| Penyimpanan | `materi/utils/slideRiwayat.ts` (`migrasiDenganBackup`) | schemaVersion 2 hanya diberikan pada slide yang sudah memuat field instruksional; backup ditulis sebelum penanda versi; slide lama tidak berubah |
| 6/7 Susun otomatis lanjutan | `materi/utils/komposisiOtomatis.ts` | Pesan utama = kalimat pertama prosa guru (daftar langkah dan tabel tidak diberi pesan dari butir pertama). Diagram dibuat HANYA dari struktur yang tertulis: tabel `Aspek \| A \| B` (perbandingan), baris bertahun (linimasa), rantai berpanah atau baris Sebab/Mekanisme/Akibat (sebab-akibat), semua baris `A -> B : ket` (peta konsep), `langkah \| alasan` (contoh terselesaikan). Satu baris yang tidak cocok membatalkan diagram |
| Anti-ganda | `visualRegistry.ts` (`sumberIsi`, `visualMenggantikanIsi`) | Visual otomatis menggantikan daftar teks hanya selama isi slide sama dengan tanda saat disusun; bila guru mengedit isi, teks tampil lagi |
| 8 Assessment Studio | `materi/utils/lintasStudio.ts` (`kisiKisiAsesmen`, `kisiKisiJson`), `Wave3Tools.tsx` | Unduh kisi-kisi `.json` yang dibaca Impor Assessment Studio (hanya data master, soal tidak diubah). Level/dimensi/kesukaran ditandai usulan |
| 8 RPP | `lintasStudio.ts` (`periksaKeterlacakanRpp`), `Wave3Tools.tsx`, `MateriStep.tsx` | TP RPP dibandingkan dengan tujuan peta konsep (dua arah, kemiripan kata). Hanya melaporkan; RPP tidak diubah |
| 8 Worksheet Studio dua arah | `lintasStudio.ts` (`gabungHandoff`), `web/public/tools/worksheet-studio/app.js` (`lpCard`) | Planner menulis handoff ke localStorage (`edu.handoff.lp`, maks. 10 unit); Worksheet Studio menawarkan "Buat lembar" / "Buat versi terbaru". Pembaruan selalu menjadi lembar baru, lembar yang sudah diedit tidak ditimpa |

## Belum dikerjakan
- Penulisan balik ke dokumen RPP (mengubah TP di `modulAjarList`) belum ada; integrasi RPP baru berupa pemeriksaan keterlacakan.
- Assessment Studio hanya menerima kisi-kisi searah (JSON). Soal dan hasil asesmen belum dibaca kembali ke Lesson Planner.
- Handoff Worksheet Studio hanya bekerja di peramban dan origin yang sama; pembaruan tidak menggabungkan (merge) ke lembar yang sudah diedit.
- Diagram otomatis tidak mencakup grafik data (butuh angka, satuan, dan sumber dari guru), anatomi komponen, dan konteks-scene.
- `buildSlides()` tidak diubah; penyusunan tetap lewat tombol di editor.
- Typecheck penuh dan `vite build` belum dapat dijalankan di lingkungan penyusun (dependensi tidak terpasang); jalankan `npm run typecheck && npm run build` di Codespace.
- Uji antarmuka di peramban (tombol baru, editor grafik, keyboard, tablet) belum dilakukan.
- Migrasi massal yang menaikkan semua slide lama ke schemaVersion 2 sengaja tidak dilakukan.
