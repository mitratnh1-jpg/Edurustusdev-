/**
 * Soal latihan & jenis kegiatan (dari Excel atau panel Soal Latihan). Dipakai bersama oleh RPP cetak
 * (Lampiran 1), slide HTML, dan prompt AI, supaya semuanya membaca sumber yang sama.
 * Jenis soal sama dengan Quiz Studio. Format satu soal per baris:
 *   Pilihan Ganda          : Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B
 *   Pilihan Ganda Kompleks : Soal | A. opsi | B. opsi | C. opsi | Kunci: A, C
 *   Benar / Salah          : Pernyataan | Kunci: Benar
 *   Menjodohkan            : Instruksi | kiri = kanan | kiri = kanan
 *   Isian Singkat          : Soal | Isian: jawaban1; jawaban2
 *   Uraian                 : Soal => pedoman jawaban   (pedoman boleh kosong)
 */

export type Soal =
  | { tipe: 'pg'; q: string; opsi: string[]; kunci: number }
  | { tipe: 'pgk'; q: string; opsi: string[]; kunci: number[] }
  | { tipe: 'bs'; q: string; benar: boolean }
  | { tipe: 'jodoh'; q: string; pasangan: [string, string][] }
  | { tipe: 'isian'; q: string; jawab: string[] }
  | { tipe: 'uraian'; q: string; jawab?: string };

export type JenisSoal = Soal['tipe'];

export const JENIS_SOAL: { id: JenisSoal; label: string; format: string }[] = [
  { id: 'pg', label: 'Pilihan Ganda', format: 'Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B' },
  { id: 'pgk', label: 'Pilihan Ganda Kompleks', format: 'Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: A, C' },
  { id: 'bs', label: 'Benar / Salah', format: 'Pernyataan | Kunci: Benar' },
  { id: 'jodoh', label: 'Menjodohkan', format: 'Instruksi | kiri = kanan | kiri = kanan | kiri = kanan' },
  { id: 'isian', label: 'Isian Singkat', format: 'Soal | Isian: jawaban1; jawaban2' },
  { id: 'uraian', label: 'Uraian', format: 'Soal => pedoman jawaban' },
];

const nomor = /^\s*\d+\s*[.)]\s+/;

export function barisSoal(text?: string): string[] {
  return (text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(nomor, '').trim())
    .filter(Boolean);
}

export function parseSoalBaris(line: string): Soal {
  const parts = line.split('|').map((p) => p.trim());
  const q = parts[0];
  const akhir = parts[parts.length - 1];
  if (parts.length >= 2) {
    const bs = parts.length === 2 ? /^kunci\s*[:=]?\s*(benar|salah)$/i.exec(akhir) : null;
    if (bs) return { tipe: 'bs', q, benar: bs[1].toLowerCase() === 'benar' };
    const isian = parts.length === 2 ? /^isian\s*[:=]\s*(.+)$/i.exec(akhir) : null;
    if (isian) return { tipe: 'isian', q, jawab: isian[1].split(';').map((j) => j.trim()).filter(Boolean) };
  }
  const m = parts.length >= 4 ? /^kunci\s*[:=]?\s*([A-Ha-h](?:\s*(?:,|;|&|dan)\s*[A-Ha-h])*)$/i.exec(akhir) : null;
  if (m) {
    const opsi = parts.slice(1, -1).map((o) => o.replace(/^[A-Ha-h]\s*[.)]\s*/, ''));
    const huruf = m[1].replace(/dan/gi, ',').match(/[A-Ha-h]/g) || [];
    const kunci = Array.from(new Set(huruf.map((h) => h.toUpperCase().charCodeAt(0) - 65))).sort();
    if (kunci.every((k) => k < opsi.length)) {
      return kunci.length > 1 ? { tipe: 'pgk', q, opsi, kunci } : { tipe: 'pg', q, opsi, kunci: kunci[0] };
    }
  }
  if (parts.length >= 3) {
    const pasangan = parts.slice(1).map((p) => /^(.+?)\s*=\s*(.+)$/.exec(p));
    if (pasangan.every(Boolean)) return { tipe: 'jodoh', q, pasangan: pasangan.map((p) => [p![1], p![2]]) };
  }
  const [tanya, ...rest] = line.split('=>');
  const jawab = rest.join('=>').trim();
  return { tipe: 'uraian', q: tanya.trim(), ...(jawab ? { jawab } : {}) };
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
