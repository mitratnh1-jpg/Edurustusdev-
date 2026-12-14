/**
 * Impor keluaran JSON AI ke daftar slide (Wave 6A/7A). Fungsi murni: tidak menyentuh penyimpanan atau DOM.
 * Properti slide lama (gambar, video, warna, bagian, kind, no) dipertahankan bila ID sama.
 */
import type { Slide } from './materiHtml';
import { instructionalSlideToLegacy, type InstructionalSlide } from './slideModel';

export type ModeImpor = 'tambah' | 'ganti';

export interface HasilTerapanImpor {
  slides: Slide[];
  /** Jumlah slide yang menimpa slide ber-ID sama (penyesuaian lokal guru tetap dibawa). */
  diperbarui: number;
  baru: number;
}

/**
 * - 'tambah': slide ber-ID sama diperbarui di tempat; sisanya ditambahkan di akhir. Slide lain tidak disentuh.
 * - 'ganti' : daftar diganti sesuai urutan keluaran AI; slide lama ber-ID sama membawa gambar/video/warna-nya.
 */
export function terapkanImporSlide(lama: Slide[], impor: InstructionalSlide[], mode: ModeImpor): HasilTerapanImpor {
  const peta = new Map(lama.map((s) => [s.id, s]));
  let diperbarui = 0; let baru = 0;
  const jadi = impor.map((is) => {
    const dasar = peta.get(is.id);
    if (dasar) diperbarui++; else baru++;
    return instructionalSlideToLegacy(is, dasar ?? { bagian: 'materi', kind: 'kartu' });
  });
  if (mode === 'ganti') return { slides: jadi, diperbarui, baru };
  const jadiPerId = new Map(jadi.map((s) => [s.id, s]));
  const dipakai = new Set<string>();
  const diperbaruiDiTempat = lama.map((s) => { const n = jadiPerId.get(s.id); if (n) { dipakai.add(s.id); return n; } return s; });
  return { slides: [...diperbaruiDiTempat, ...jadi.filter((s) => !dipakai.has(s.id))], diperbarui, baru };
}

/** Contoh bentuk JSON yang diminta dari AI. Ditampilkan di UI agar guru dapat menyalinnya ke prompt. */
export const CONTOH_JSON_SLIDE = `{
  "slides": [
    {
      "id": "s1",
      "role": "process",
      "layout": "process",
      "title": "Alur kerja rem hidraulis",
      "keyMessage": "Tekanan fluida meneruskan gaya pedal ke kampas rem.",
      "objectiveIds": ["<id tujuan>"],
      "conceptIds": ["<id konsep>"],
      "content": [
        { "type": "steps", "items": ["Pedal ditekan", "Tekanan diteruskan lewat saluran", "Kaliper menekan kampas ke piringan"] },
        { "type": "callout", "tone": "safety", "text": "Gunakan APD saat memeriksa sistem rem." }
      ],
      "visualIntent": {
        "type": "process",
        "purpose": "Menjelaskan alur gaya dan tekanan",
        "subject": "Prinsip umum rem cakram hidraulis",
        "keyElements": ["pedal rem", "master silinder", "saluran hidraulis", "kaliper"],
        "relationships": ["pedal rem -> master silinder : memberi gaya"],
        "labels": ["gaya input", "tekanan fluida"],
        "accuracyNotes": ["Diagram prinsip umum, bukan satu model kendaraan"],
        "altText": "Diagram alur prinsip kerja rem cakram hidraulis"
      },
      "speakerNotes": "Catatan untuk guru"
    }
  ]
}`;
