/**
 * Pembaca kolom Excel untuk bentuk refleksi, rubrik penilaian, dan daftar pendekatan.
 * Dipakai bersama oleh RPP cetak, slide HTML materi, dan prompt AI.
 *
 * Format sel:
 *   Bentuk Refleksi  : satu bentuk per baris, "Nama: cara pelaksanaan"
 *   Rubrik Penilaian : satu rubrik per baris,
 *                      "Nama :: Aspek | Level 4 | Level 3 | Level 2 | Level 1 ; Aspek | ..."
 *                      Baris pertama tabel boleh berupa judul level: "Aspek | Mahir | Cakap | Berkembang".
 *                      Tanpa "::" baris dibaca sebagai nama rubrik saja (tanpa tabel).
 */

const awalanNomor = /^\s*(?:\d+\s*[.)]|[-•*])\s*/;

/** Pecah daftar dipisah baris baru, titik koma, atau koma (koma di dalam tanda kurung tidak memecah). */
export function pecahDaftar(text?: string): string[] {
  const hasil: string[] = [];
  for (const baris of (text || '').split(/\r?\n|;/)) {
    let kedalaman = 0;
    let buf = '';
    for (const ch of baris) {
      if (ch === '(') kedalaman++;
      if (ch === ')') kedalaman = Math.max(0, kedalaman - 1);
      if (ch === ',' && kedalaman === 0) {
        hasil.push(buf);
        buf = '';
      } else buf += ch;
    }
    hasil.push(buf);
  }
  return hasil.map((s) => s.replace(awalanNomor, '').trim()).filter(Boolean);
}

export interface RefleksiItem {
  nama: string;
  cara: string;
}

export function parseRefleksi(text?: string): RefleksiItem[] {
  return (text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(awalanNomor, '').trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^(.{1,60}?)\s*:\s+(.+)$/.exec(l);
      return m ? { nama: m[1].trim(), cara: m[2].trim() } : { nama: l, cara: '' };
    });
}

export interface RubrikBaris {
  aspek: string;
  skor: string[];
}

export interface RubrikTabel {
  nama: string;
  /** Judul kolom level dari yang tertinggi ke terendah. Kosong bila rubrik tanpa tabel. */
  level: string[];
  baris: RubrikBaris[];
}

const LEVEL_BAWAAN: Record<number, string[]> = {
  4: ['Sangat Baik (4)', 'Baik (3)', 'Cukup (2)', 'Perlu Bimbingan (1)'],
  3: ['Mahir (3)', 'Cakap (2)', 'Berkembang (1)'],
  2: ['Tercapai (2)', 'Belum Tercapai (1)'],
};

export function parseRubrik(text?: string): RubrikTabel[] {
  const out: RubrikTabel[] = [];
  // Excel sering menyimpan satu rubrik dalam beberapa baris visual. Baris yang
  // diawali nama + "::" adalah rubrik baru; baris berikutnya dianggap lanjutan
  // sampai ditemukan rubrik berikutnya. Format satu rubrik per baris tetap valid.
  const records: string[] = [];
  for (const line of (text || '').split(/\r?\n/)) {
    const value = line.trim();
    if (!value) continue;
    if (value.includes('::') || records.length === 0) records.push(value);
    else records[records.length - 1] += ` ${value}`;
  }
  for (const mentah of records) {
    const l = mentah.replace(awalanNomor, '').trim();
    if (!l) continue;
    const i = l.indexOf('::');
    if (i < 0) {
      out.push({ nama: l, level: [], baris: [] });
      continue;
    }
    const nama = l.slice(0, i).trim() || 'Rubrik Penilaian';
    let rows = l
      .slice(i + 2)
      .split(';')
      .map((r) => r.split('|').map((c) => c.trim()))
      .filter((r) => r.some(Boolean));
    let level: string[] = [];
    if (rows.length > 0 && /^(aspek|kriteria|indikator)$/i.test(rows[0][0] || '')) {
      level = rows[0].slice(1).filter(Boolean);
      rows = rows.slice(1);
    }
    const lebar = Math.max(level.length, ...rows.map((r) => r.length - 1), 0);
    if (lebar === 0) {
      out.push({ nama, level: [], baris: [] });
      continue;
    }
    if (level.length === 0) level = LEVEL_BAWAAN[lebar] ?? Array.from({ length: lebar }, (_, k) => `Level ${lebar - k}`);
    out.push({
      nama,
      level,
      baris: rows.map((r) => ({
        aspek: r[0] || '',
        skor: level.map((_, k) => r[k + 1] || ''),
      })),
    });
  }
  return out;
}

/** Ringkas satu rubrik menjadi baris-baris teks untuk kartu slide: "Aspek: Level - isi; Level - isi". */
export function rubrikKeBaris(r: RubrikTabel): string[] {
  if (r.baris.length === 0) return [r.nama];
  return [
    `Rubrik: ${r.nama}`,
    ...r.baris.map((b) => `${b.aspek}: ${b.skor.map((s, k) => (s ? `${r.level[k]} = ${s}` : '')).filter(Boolean).join('; ')}`),
  ];
}
