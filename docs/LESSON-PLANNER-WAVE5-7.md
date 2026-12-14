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

## Belum dikerjakan
- Wave 7A: preview desktop/ponsel di editor, editor elemen diagram (label, urutan proses, alt text visual), tambah/hapus blok konten, riwayat revisi lintas sesi.
- Impor keluaran JSON AI lewat UI (`parseKeluaranSlideAI` sudah ada dan teruji, belum ada tombolnya).
- `buildSlides()` belum otomatis membuat slide instruksional; role/layout diisi guru atau lewat adapter.
- Preset desain (Academic Clean / Expressive / Technical) dan layout khusus untuk semua 12 layout (baru `split` yang punya CSS dua kolom).
- Wave 8: integrasi RPP, Worksheet Studio, Job Sheet, asesmen.
- `schemaVersion` untuk localStorage dan migrasi massal dengan backup.
