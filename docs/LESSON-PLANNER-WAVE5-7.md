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

## Belum dikerjakan
- `buildSlides()` belum otomatis membuat slide instruksional; role/layout diisi guru, lewat adapter, atau lewat impor JSON AI (sengaja, agar alur Excel lama tidak berubah).
- Editor data grafik (`data-chart`: titik, satuan, sumber) di UI; saat ini hanya lewat impor JSON.
- Wave 8: integrasi RPP, Worksheet Studio, Job Sheet, asesmen (sumber tujuan/konsep bersama).
- Tes responsif, keyboard, dan tablet pada peramban nyata belum dijalankan; pratinjau ponsel hanya mensimulasikan lebar.
- Migrasi massal yang MENAIKKAN semua slide lama ke schemaVersion 2 sengaja tidak dilakukan (akan mengubah tampilan slide lama).
