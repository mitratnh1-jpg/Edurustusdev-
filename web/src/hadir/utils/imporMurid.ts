import type { Student } from '../types';

export type BarisImpor = Omit<Student, 'id' | 'noUrut' | 'classId'> & { genderAda?: boolean };

export interface RencanaImpor {
  perbarui: Student[];
  baru: (Omit<BarisImpor, 'genderAda'> & { noUrut: number })[];
  hilang: Student[];
}

const nisnSah = (v: string) => (/^\d{8,12}$/.test(v) && !/^0010000\d{3}$/.test(v) ? v.padStart(10, '0') : '');
const kunciNama = (v: string) => v.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function petaTunggal<T>(list: T[], kunci: (x: T) => string): Map<string, T> {
  const peta = new Map<string, T>();
  const ganda = new Set<string>();
  for (const x of list) {
    const k = kunci(x);
    if (!k) continue;
    if (peta.has(k)) ganda.add(k);
    peta.set(k, x);
  }
  ganda.forEach((k) => peta.delete(k));
  return peta;
}

export function rencanaImpor(lama: Student[], masuk: BarisImpor[]): RencanaImpor {
  const perNisn = petaTunggal(lama, (s) => nisnSah(s.nisn || ''));
  const terpakai = new Set<string>();
  const cocok = new Map<number, Student>();
  masuk.forEach((b, i) => {
    const s = perNisn.get(nisnSah(b.nisn || ''));
    if (s && !terpakai.has(s.id)) { cocok.set(i, s); terpakai.add(s.id); }
  });
  const antre = new Map<string, Student[]>();
  [...lama].sort((a, b) => a.noUrut - b.noUrut).forEach((s) => {
    const k = kunciNama(s.nama);
    if (k && !terpakai.has(s.id)) antre.set(k, [...(antre.get(k) || []), s]);
  });
  masuk.forEach((b, i) => {
    if (cocok.has(i)) return;
    const daftar = antre.get(kunciNama(b.nama)) || [];
    const n = nisnSah(b.nisn || '');
    const k = daftar.findIndex((s) => !n || !nisnSah(s.nisn || '') || nisnSah(s.nisn) === n);
    if (k < 0) return;
    const [s] = daftar.splice(k, 1);
    cocok.set(i, s);
    terpakai.add(s.id);
  });
  const perbarui: Student[] = [];
  const baru: RencanaImpor['baru'] = [];
  masuk.forEach(({ genderAda, ...b }, i) => {
    const s = cocok.get(i);
    if (!s) { baru.push({ ...b, noUrut: i + 1 }); return; }
    perbarui.push({
      ...s,
      noUrut: i + 1,
      nama: b.nama || s.nama,
      nisn: b.nisn || s.nisn,
      gender: genderAda === false ? s.gender : b.gender,
      kontakOrtu: b.kontakOrtu || s.kontakOrtu,
      catatan: b.catatan && b.catatan !== 'Diimpor dari Excel' ? b.catatan : s.catatan,
    });
  });
  return { perbarui, baru, hilang: lama.filter((s) => !terpakai.has(s.id)) };
}
