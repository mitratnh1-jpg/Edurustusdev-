import type { AttendanceRecord, AttendanceSession, ClassRoom, Student } from '../types';
import { hariIniIso } from '../../lib/tanggal';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export interface PeriodeRekap {
  val: string;
  label: string;
  dari: string;
  sampai: string;
}

const dua = (n: number) => String(n).padStart(2, '0');
const awalBulan = (y: number, m: number) => `${y}-${dua(m)}-01`;
const akhirBulan = (y: number, m: number) => `${y}-${dua(m)}-${dua(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;

export function tahunAwalAjaran(tahunAjaran: string | undefined, hariIni = hariIniIso()): number {
  const m = /(20\d{2})/.exec(tahunAjaran || '');
  if (m) return Number(m[1]);
  const [y, b] = hariIni.split('-').map(Number);
  return b >= 7 ? y : y - 1;
}

export function daftarPeriode(cls: Pick<ClassRoom, 'tahunAjaran' | 'semester'> | null | undefined, hariIni = hariIniIso()): PeriodeRekap[] {
  const [y, b] = hariIni.split('-').map(Number);
  const lalu = b === 1 ? { y: y - 1, b: 12 } : { y, b: b - 1 };
  const t = tahunAwalAjaran(cls?.tahunAjaran, hariIni);
  const genap = cls?.semester === 'Genap';
  const th = genap ? t + 1 : t;
  const awal = genap ? 1 : 7;
  const nomor = genap ? 3 : 1;
  const triwulan = (n: number, m: number): PeriodeRekap => ({ val: `tri${n}`, label: `Triwulan ${n}`, dari: awalBulan(th, m), sampai: akhirBulan(th, m + 2) });
  return [
    { val: 'bulan-ini', label: `Bulan ini (${BULAN[b - 1]} ${y})`, dari: awalBulan(y, b), sampai: akhirBulan(y, b) },
    { val: 'bulan-lalu', label: `Bulan lalu (${BULAN[lalu.b - 1]} ${lalu.y})`, dari: awalBulan(lalu.y, lalu.b), sampai: akhirBulan(lalu.y, lalu.b) },
    triwulan(nomor, awal),
    triwulan(nomor + 1, awal + 3),
    { val: 'semester', label: `Semester ${genap ? 'Genap' : 'Ganjil'}`, dari: awalBulan(th, awal), sampai: akhirBulan(th, awal + 5) },
    { val: 'tahun', label: 'Satu tahun ajaran', dari: awalBulan(t, 7), sampai: akhirBulan(t + 1, 6) },
    { val: 'semua', label: 'Semua pertemuan', dari: '0000-01-01', sampai: '9999-12-31' },
  ];
}

export function sesiPeriode(sessions: AttendanceSession[], p: PeriodeRekap): AttendanceSession[] {
  return sessions.filter((s) => {
    const t = (s.tanggal || '').slice(0, 10);
    return t >= p.dari && t <= p.sampai;
  });
}

export interface RekapMurid {
  student: Student;
  h: number;
  s: number;
  i: number;
  a: number;
  d: number;
  percentage: number | null;
  keterangan: string;
}

function predikat(p: number | null): string {
  if (p === null) return 'Belum ada data';
  if (p < 75) return 'Perlu Perhatian Khusus';
  if (p < 85) return 'Cukup Baik';
  if (p < 95) return 'Baik';
  return 'Sangat Baik';
}

export function rekapPresensi(students: Student[], sessions: AttendanceSession[], records: AttendanceRecord[]): RekapMurid[] {
  const sesi = new Set(sessions.map((x) => x.id));
  const hitung = new Map(students.map((x) => [x.id, { H: 0, S: 0, I: 0, A: 0, D: 0 }]));
  for (const r of records) {
    const n = sesi.has(r.sessionId) ? hitung.get(r.studentId) : undefined;
    if (n && r.status in n) n[r.status]++;
  }
  return students.map((student) => {
    const n = hitung.get(student.id)!;
    const total = n.H + n.S + n.I + n.A + n.D;
    const percentage = total ? Math.round((n.H / total) * 100) : null;
    return { student, h: n.H, s: n.S, i: n.I, a: n.A, d: n.D, percentage, keterangan: predikat(percentage) };
  });
}

export function sesiBawaan(sessions: AttendanceSession[], hariIni = hariIniIso()): AttendanceSession | null {
  const urut = [...sessions].sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.pertemuanKe - b.pertemuanKe);
  const lewat = urut.filter((s) => s.tanggal.slice(0, 10) <= hariIni);
  return lewat[lewat.length - 1] ?? urut[0] ?? null;
}
