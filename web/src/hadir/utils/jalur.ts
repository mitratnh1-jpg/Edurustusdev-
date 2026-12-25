import type { AttendanceRecord, AttendanceSession, AttendanceStatus, ClassRoom, Jalur, Student } from '../types';

export const JALUR: { id: Jalur; nama: string; judul: string; tugas: string; satuan: string; mapel: string }[] = [
  { id: 'mapel', nama: 'Guru mapel', judul: 'Absen mapel', tugas: 'Per pertemuan, sesuai jadwal', satuan: 'pertemuan', mapel: '' },
  { id: 'harian', nama: 'Wali kelas', judul: 'Absen harian', tugas: 'Sekali sehari untuk kelas wali', satuan: 'hari', mapel: 'Absen harian' },
  { id: 'bk', nama: 'Guru BK', judul: 'Absen BK', tugas: 'Per tanggal untuk murid yang diampu', satuan: 'layanan', mapel: 'Bimbingan konseling' },
];

const URUT = JALUR.map((x) => x.id);
const LONGGAR_MS = 15 * 60_000;
const KUNCI = 'edu.hadir.jalur';

export const infoJalur = (j: Jalur) => JALUR.find((x) => x.id === j) ?? JALUR[0];
export const jalurSiap = (classes: ClassRoom[]): boolean => classes.some((c) => c.jalur !== undefined);
export const belumBerperan = (cls: ClassRoom): boolean => cls.jalur === null || cls.jalur?.length === 0;
export const jalurKelas = (cls?: Pick<ClassRoom, 'jalur'> | null): Jalur[] => {
  const isi = URUT.filter((x) => cls?.jalur?.includes(x));
  return isi.length ? isi : ['mapel'];
};
export const punyaJalur = (cls: Pick<ClassRoom, 'jalur'> | null | undefined, j: Jalur) => jalurKelas(cls).includes(j);
export const jalurEfektif = (cls: Pick<ClassRoom, 'jalur'> | null | undefined, pilihan: Jalur): Jalur =>
  punyaJalur(cls, pilihan) ? pilihan : jalurKelas(cls)[0];
export const jalurSesi = (s?: Pick<AttendanceSession, 'jalur'> | null): Jalur => s?.jalur ?? 'mapel';
export const sesiJalur = (sessions: AttendanceSession[], j: Jalur) => sessions.filter((s) => jalurSesi(s) === j);
export const ringkas = (j: Jalur) => j !== 'mapel';

export function judulSesi(s: Pick<AttendanceSession, 'jalur' | 'pertemuanKe'>): string {
  const j = jalurSesi(s);
  return j === 'mapel' ? `Pertemuan Ke-${s.pertemuanKe}` : infoJalur(j).judul;
}

type Binaan = Record<string, string>;
const SEMUA = '*';
const sejakBinaan = (peta: Binaan, id: string): string | undefined => (id in peta ? peta[id] : peta[SEMUA]);
export const binaanSebagian = (cls?: ClassRoom | null): boolean => Boolean(cls?.bkMurid) && !(SEMUA in cls!.bkMurid!);

export function muridJalur(students: Student[], cls: ClassRoom | null | undefined, j: Jalur): Student[] {
  const pilih = j === 'bk' ? cls?.bkMurid : null;
  return pilih ? students.filter((s) => s.classId !== cls?.id || sejakBinaan(pilih, s.id) !== undefined) : students;
}

const waktu = (v?: string) => (v ? Date.parse(v) || 0 : 0);

export function hadirBawaan(student: Student, session: AttendanceSession, cls?: ClassRoom | null): boolean {
  const j = jalurSesi(session);
  if (!ringkas(j)) return false;
  const dibuka = waktu(session.createdAt);
  if (!dibuka) return true;
  if (waktu(student.createdAt) > dibuka) return false;
  const pilih = j === 'bk' ? cls?.bkMurid : null;
  if (!pilih) return true;
  const sejak = sejakBinaan(pilih, student.id);
  return sejak !== undefined && waktu(sejak) <= dibuka + LONGGAR_MS;
}

export function lengkapiHadir(
  students: Student[],
  sessions: AttendanceSession[],
  records: AttendanceRecord[],
  cls?: ClassRoom | null
): AttendanceRecord[] {
  const perlu = sessions.filter((s) => ringkas(jalurSesi(s)));
  if (!perlu.length) return records;
  const ada = new Set(records.map((r) => `${r.sessionId}:${r.studentId}`));
  const tambahan: AttendanceRecord[] = [];
  for (const s of perlu) {
    for (const m of students) {
      const id = `${s.id}:${m.id}`;
      if (m.classId === s.classId && !ada.has(id) && hadirBawaan(m, s, cls))
        tambahan.push({ id, sessionId: s.id, studentId: m.id, status: 'H', keterangan: '', updatedAt: s.createdAt });
    }
  }
  return tambahan.length ? [...records, ...tambahan] : records;
}

export function rapikanStatus(
  status: AttendanceStatus,
  keterangan: string,
  lama: AttendanceRecord | undefined,
  bawaanHadir: boolean
): { hapus: boolean; keterangan: string } {
  const isi = status === 'H' && lama && lama.status !== 'H' ? '' : keterangan;
  return { hapus: bawaanHadir && status === 'H' && !isi.trim(), keterangan: isi };
}

export function binaanBaru(lama: Binaan | null | undefined, dipilih: string[] | null, kini = new Date().toISOString()): Binaan | null {
  if (!dipilih) return lama ? (SEMUA in lama ? lama : { ...lama, [SEMUA]: kini }) : null;
  return Object.fromEntries(dipilih.map((id) => [id, lama ? sejakBinaan(lama, id) ?? kini : '']));
}

export function pekanDari(iso: string): string[] {
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const geser = (new Date(t).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => new Date(t + (i - geser) * 864e5).toISOString().slice(0, 10));
}

export const geserHari = (iso: string, n: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

export function bacaJalur(): Jalur {
  try {
    const v = localStorage.getItem(KUNCI) as Jalur;
    return URUT.includes(v) ? v : 'mapel';
  } catch {
    return 'mapel';
  }
}

export function simpanJalurTerakhir(j: Jalur): void {
  try { localStorage.setItem(KUNCI, j); } catch { return; }
}
