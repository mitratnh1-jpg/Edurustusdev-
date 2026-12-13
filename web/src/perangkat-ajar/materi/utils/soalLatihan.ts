/**
 * Soal latihan & jenis kegiatan dari kolom Excel (parser awal). Dipakai bersama oleh RPP cetak (Lampiran 1),
 * slide Blogger, dan prompt AI, supaya semuanya membaca sumber yang sama.
 *
 * Format satu soal per baris:
 *   Pilihan ganda : Pertanyaan | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B
 *   Uraian/isian  : Pertanyaan => pedoman jawaban   (pedoman boleh dikosongkan)
 */

export type Soal =
  | { tipe: 'pg'; q: string; opsi: string[]; kunci: number }
  | { tipe: 'uraian'; q: string; jawab?: string };

const nomor = /^\s*\d+\s*[.)]\s+/;

export function barisSoal(text?: string): string[] {
  return (text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(nomor, '').trim())
    .filter(Boolean);
}

export function parseSoalBaris(line: string): Soal {
  const parts = line.split('|').map((p) => p.trim());
  const m = parts.length >= 4 ? /^kunci\s*[:=]?\s*([A-Ea-e])$/i.exec(parts[parts.length - 1]) : null;
  if (m) {
    const opsi = parts.slice(1, -1).map((o) => o.replace(/^[A-Ea-e]\s*[.)]\s*/, ''));
    const kunci = m[1].toUpperCase().charCodeAt(0) - 65;
    if (opsi.length >= 2 && kunci < opsi.length) return { tipe: 'pg', q: parts[0], opsi, kunci };
  }
  const [q, ...rest] = line.split('=>');
  const jawab = rest.join('=>').trim();
  return { tipe: 'uraian', q: q.trim(), ...(jawab ? { jawab } : {}) };
}

export function parseSoal(text?: string): Soal[] {
  return barisSoal(text).map(parseSoalBaris);
}

/** Jenis kegiatan: satu per baris atau dipisah titik koma; awalan nomor/bullet dibuang. */
export function parseJenis(text?: string): string[] {
  return (text || '')
    .split(/\r?\n|;/)
    .map((l) => l.replace(/^\s*(?:\d+\s*[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean);
}
