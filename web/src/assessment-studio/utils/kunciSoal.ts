import type { DataSoalItem, TipePilihanGanda } from '../types';

const POSITIF = ['b', 'benar', 'sesuai', 'ya', 'true', 'betul', 'setuju'];
const NEGATIF = ['s', 'salah', 'tidak', 'tidak sesuai', 'tidak benar', 'bukan', 'false', 'tidak betul', 'tidak setuju'];
const HURUF = ['A', 'B', 'C', 'D', 'E'];

const ringkas = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');

export function tebakTipe(tipeRaw: string, kunciRaw: string): TipePilihanGanda {
  const t = tipeRaw.toLowerCase();
  if (t) {
    if (/kategori|benar\s*\/\s*salah|sesuai|\bb\s*\/\s*s\b|3\s*pernyataan|tiga/.test(t)) return 'PGK_KATEGORI';
    if (/mcma|kompleks|multiple|\bpgk\b|lebih dari satu|5\s*pernyataan|lima/.test(t)) return 'PGK_MCMA';
    return 'PG_SEDERHANA';
  }
  const k = ringkas(kunciRaw);
  if (/benar|salah|sesuai|setuju/.test(k) || /^[bs](\s*[-,;/]\s*[bs]){2}$/.test(k) || /^[bs]{3}$/.test(k)) return 'PGK_KATEGORI';
  if (/(^|[^a-z])[a-e]\s*(,|;|dan|&)\s*[a-e]([^a-z]|$)/.test(k) || /[1-5]\s*(,|;|dan)\s*[1-5]/.test(k) || /^[a-e]{2,5}$/.test(k)) return 'PGK_MCMA';
  return 'PG_SEDERHANA';
}

function bacaKunciMcma(raw: string): string[] {
  const rapat = raw.trim();
  const token = /^[A-Ea-e]{2,5}$/.test(rapat) ? [...rapat] : raw.split(/[,;/&\s]+|\bdan\b/i);
  const set = new Set<string>();
  token.forEach((tok) => {
    const t = tok.trim();
    if (/^[A-Ea-e]$/.test(t)) set.add(t.toUpperCase());
    else if (/^[1-5]$/.test(t)) set.add(HURUF[Number(t) - 1]);
  });
  return [...set].sort();
}

export function bacaKunciKategori(raw: string, label1: string, label2: string): string[] {
  const l1 = ringkas(label1);
  const l2 = ringkas(label2);
  const rapat = ringkas(raw);
  const koma = raw.split(/[,;]/).map(ringkas).filter(Boolean);
  const token = /^[bs]{3}$/.test(rapat) ? [...rapat] : koma.length >= 3 ? koma : raw.split(/[,;/\-–]|\bdan\b/i).map(ringkas).filter(Boolean);
  return token.map((tok) => {
    if (tok === l1) return label1;
    if (tok === l2) return label2;
    if (NEGATIF.includes(tok)) return label2;
    if (POSITIF.includes(tok)) return label1;
    return '';
  });
}

export function jawabanKategori(soal: Pick<DataSoalItem, 'kunci' | 'kategoriLabel1' | 'kategoriLabel2'>): (1 | 2 | 0)[] {
  const label1 = soal.kategoriLabel1 || 'Benar';
  const label2 = soal.kategoriLabel2 || 'Salah';
  const hasil = bacaKunciKategori(soal.kunci || '', label1, label2);
  return [0, 1, 2].map((i) => (!hasil[i] ? 0 : hasil[i] === label1 ? 1 : 2));
}

export interface KunciTertata {
  tipe: TipePilihanGanda;
  kunci: string;
  label1: string;
  label2: string;
  peringatan: string[];
}

export function tataKunci(nama: string, tipeRaw: string, kunciRaw: string, labelRaw: string, jumlahOpsi: number): KunciTertata {
  const tipe = tebakTipe(tipeRaw, kunciRaw);
  const peringatan: string[] = [];
  let kunci = '';
  let label1 = 'Benar';
  let label2 = 'Salah';

  if (tipe === 'PGK_KATEGORI') {
    if (labelRaw.includes('/')) {
      const [a, c] = labelRaw.split('/');
      label1 = a.trim() || label1;
      label2 = c.trim() || label2;
    } else if (/sesuai/i.test(kunciRaw)) {
      label1 = 'Sesuai';
      label2 = 'Tidak Sesuai';
    } else if (/setuju/i.test(kunciRaw)) {
      label1 = 'Setuju';
      label2 = 'Tidak Setuju';
    } else if (/\bya\b/i.test(kunciRaw)) {
      label1 = 'Ya';
      label2 = 'Tidak';
    }
    if (jumlahOpsi !== 3) peringatan.push(`${nama}: tipe Benar/Salah sebaiknya 3 pernyataan (A, B, C), terbaca ${jumlahOpsi}.`);
    const hasil = bacaKunciKategori(kunciRaw, label1, label2);
    const tiga = [0, 1, 2].map((i) => hasil[i] || '');
    if (tiga.some((x) => !x)) {
      peringatan.push(`${nama}: kunci Benar/Salah belum lengkap (butuh 3 jawaban, contoh: Benar, Salah, Benar). Periksa lewat tombol Edit.`);
    }
    kunci = tiga.map((x) => x || label1).join(', ');
  } else if (tipe === 'PGK_MCMA') {
    const huruf = bacaKunciMcma(kunciRaw);
    if (huruf.length === 0) peringatan.push(`${nama}: kunci belum terbaca (contoh: A, C, E). Diisi A, periksa lewat tombol Edit.`);
    if (jumlahOpsi !== 5) peringatan.push(`${nama}: tipe MCMA sebaiknya 5 pernyataan (A-E), terbaca ${jumlahOpsi}.`);
    kunci = (huruf.length ? huruf : ['A']).join(', ');
  } else {
    const m = kunciRaw.match(/(?:^|[^A-Za-z])([A-Ea-e])(?![A-Za-z])/);
    if (!m) peringatan.push(`${nama}: kunci belum terbaca (tulis satu huruf A-E). Diisi A, periksa lewat tombol Edit.`);
    kunci = m ? m[1].toUpperCase() : 'A';
    if (jumlahOpsi < 5) peringatan.push(`${nama}: hanya ${jumlahOpsi} pilihan terbaca (standar A-E).`);
  }
  return { tipe, kunci, label1, label2, peringatan };
}
