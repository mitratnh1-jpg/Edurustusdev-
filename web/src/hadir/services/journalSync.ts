/**
 * Logika bisnis murni: menyusun catatan presensi & agenda mengajar dari sebuah
 * sesi. Dipisah dari React/hook agar mudah diuji dan tidak menumpuk di App.tsx.
 */
import {
  AttendanceRecord,
  AttendanceSession,
  ClassRoom,
  JournalEntry,
  Student,
} from '../types';

const NOTE_BARU = 'Presensi pertemuan baru dibuka (absen kosong, siap diisi).';
const rapi = (v?: string) => (v || '').replace(/[()]/g, ' ').replace(/;/g, ',').replace(/\s+/g, ' ').trim().slice(0, 80);

/** Ringkasan kehadiran satu sesi → teks `absensiCatatan` pada jurnal. */
export function buildAttendanceNote(
  classStudents: Student[],
  sessionRecords: AttendanceRecord[]
): string {
  let hadir = 0;
  let sakit = 0;
  let izin = 0;
  let alpa = 0;
  let dispen = 0;
  const keteranganList: string[] = [];

  classStudents.forEach((std) => {
    const rec = sessionRecords.find((r) => r.studentId === std.id);
    if (rec?.status === 'H') hadir++;
    else if (rec?.status === 'S') {
      sakit++;
      keteranganList.push(`${std.nama} (Sakit${rapi(rec.keterangan) ? ': ' + rapi(rec.keterangan) : ''})`);
    } else if (rec?.status === 'I') {
      izin++;
      keteranganList.push(`${std.nama} (Izin${rapi(rec.keterangan) ? ': ' + rapi(rec.keterangan) : ''})`);
    } else if (rec?.status === 'A') {
      alpa++;
      keteranganList.push(`${std.nama} (Alfa)`);
    } else if (rec?.status === 'D') {
      dispen++;
      keteranganList.push(`${std.nama} (Dispen)`);
    }
  });

  const totalFilled = hadir + sakit + izin + alpa + dispen;
  if (totalFilled === 0) {
    return NOTE_BARU;
  }
  const kosong = classStudents.length - totalFilled;
  if (kosong === 0 && hadir === totalFilled) {
    return `Hadir lengkap 100% (${hadir}/${classStudents.length} murid).`;
  }
  const belum = kosong > 0 ? `, belum diisi: ${kosong}` : '';
  const catatan = keteranganList.length > 0 ? ' Catatan: ' + keteranganList.join('; ') : '';
  return `H: ${hadir}, S: ${sakit}, I: ${izin}, A: ${alpa}, D: ${dispen}${belum}.${catatan}`;
}

export function combineMateriKegiatan(materi?: string, kegiatan?: string): string {
  const m = (materi || '').trim();
  const k = (kegiatan || '').trim();
  if (m && k) return `${m} — ${k}`;
  return m || k;
}

const MURID_CATATAN = String.raw`[^;\n]*? \((?:Sakit|Izin|Alfa|Dispen)(?:: (?:[^()]|\([^()]*\))*)?\)`;
const NOTE_OTOMATIS = new RegExp(
  String.raw`Presensi pertemuan baru dibuka \(absen kosong, siap diisi\)\.|Hadir lengkap 100% \(\d+\/\d+ murid\)\.|Nihil \/ Seluruh murid hadir tertib\.|H: \d+, S: \d+, I: \d+, A: \d+, D: \d+(?:, belum diisi: \d+)?\.(?: Catatan: ${MURID_CATATAN}(?:; ${MURID_CATATAN})*)?`
);
const MATERI_BAWAAN = /^(?:Pertemuan Ke-\d+ - )?Pembelajaran tatap muka(?: & praktikum)?(?: pertemuan ke-\d+)?$/i;

export const materiBawaan = (pertemuanKe: number): string => `Pembelajaran tatap muka pertemuan ke-${pertemuanKe}`;
export const materiKosong = (teks?: string): boolean => !(teks || '').trim() || MATERI_BAWAAN.test((teks || '').trim());

const kunciMapel = (v?: string) => (v || '').trim().toLowerCase().replace(/\s+/g, ' ');
const nomor = (v: unknown) => Number(v) || 1;
const samaMapel = (a?: string, b?: string) => !kunciMapel(a) || !kunciMapel(b) || kunciMapel(a) === kunciMapel(b);

function materiSesi(session: AttendanceSession): string {
  const isi = combineMateriKegiatan(session.materi, session.kegiatan);
  if (isi) return isi;
  return materiKosong(session.catatan) ? '' : (session.catatan || '').trim();
}

export function findJournalForSession(
  journals: JournalEntry[],
  session: AttendanceSession,
  asal?: AttendanceSession,
  sesiKelas: AttendanceSession[] = []
): JournalEntry | undefined {
  const tertaut = journals.find((j) => j.id === session.id);
  if (tertaut) return tertaut;

  const lain = sesiKelas.filter((x) => x.id !== session.id && x.classId === session.classId);
  const milikLain = new Set(lain.map((x) => x.id));
  const kunci = (j: JournalEntry, x: AttendanceSession) =>
    j.tanggal === x.tanggal && nomor(j.pertemuanKe) === nomor(x.pertemuanKe) && samaMapel(j.mapel, x.mapel);
  const bebas = journals.filter((j) => j.classId === session.classId && !milikLain.has(j.id));

  for (const acuan of asal ? [asal, session] : [session]) {
    const persis = bebas.find((j) => kunci(j, acuan));
    if (!persis) continue;
    const kembar = lain.filter((x) => kunci(persis, x));
    const umur = (x: AttendanceSession) => `${x.createdAt || ''}|${x.id}`;
    if (kembar.every((x) => umur(x) > umur(session))) return persis;
  }
  if (!sesiKelas.length) return undefined;

  const longgar = bebas.filter((j) => !lain.some((x) => kunci(j, x)));
  const satu = (cocok: (tanggal: string, no: number, mapel?: string) => boolean) => {
    if (lain.some((x) => cocok(x.tanggal, nomor(x.pertemuanKe), x.mapel))) return undefined;
    const calon = longgar.filter((j) => cocok(j.tanggal, nomor(j.pertemuanKe), j.mapel));
    return calon.length === 1 ? calon[0] : undefined;
  };
  const acuan = asal ?? session;
  const no = nomor(acuan.pertemuanKe);
  return (
    satu((tanggal, _no, mapel) => tanggal === acuan.tanggal && samaMapel(mapel, acuan.mapel)) ??
    (no > 1 ? satu((_tanggal, n, mapel) => n === no && samaMapel(mapel, acuan.mapel)) : undefined)
  );
}

export function gabungCatatanAbsensi(lama: string | undefined, baru: string): string {
  const teks = (lama || '').trim();
  if (!teks) return baru;
  const cocok = NOTE_OTOMATIS.exec(teks);
  if (!cocok) return teks;
  return teks.slice(0, cocok.index) + baru + teks.slice(cocok.index + cocok[0].length);
}

export function mergeSessionIntoJournal(
  existing: JournalEntry,
  session: AttendanceSession,
  absensiCatatan: string,
  asal?: AttendanceSession
): JournalEntry {
  const berubah = (f: 'tanggal' | 'mapel' | 'jamPelajaran') => Boolean(asal) && (asal![f] || '') !== (session[f] || '');
  const pilih = (f: 'tanggal' | 'mapel' | 'jamPelajaran') =>
    berubah(f) || !existing[f] ? session[f] || existing[f] || '' : existing[f];
  const isi = materiSesi(session);
  const lama = (existing.materiKegiatan || '').trim();
  const gantiMateri = Boolean(isi) && isi !== lama && (materiKosong(lama) || (Boolean(asal) && lama === materiSesi(asal!)));
  const nomorBerubah = Boolean(asal) && nomor(asal!.pertemuanKe) !== nomor(session.pertemuanKe);
  const pertemuanKe = nomorBerubah || !existing.pertemuanKe ? nomor(session.pertemuanKe) : existing.pertemuanKe;
  return {
    ...existing,
    tanggal: pilih('tanggal'),
    mapel: pilih('mapel'),
    jamPelajaran: pilih('jamPelajaran'),
    pertemuanKe,
    materiKegiatan: gantiMateri ? isi : materiKosong(lama) ? materiBawaan(pertemuanKe) : lama,
    materi: gantiMateri ? session.materi : existing.materi,
    kegiatan: gantiMateri ? session.kegiatan : existing.kegiatan,
    absensiCatatan: gabungCatatanAbsensi(existing.absensiCatatan, absensiCatatan),
  };
}

const KOLOM_JURNAL = ['tanggal', 'mapel', 'jamPelajaran', 'pertemuanKe', 'materiKegiatan', 'absensiCatatan'] as const;
export const jurnalSama = (a: JournalEntry, b: JournalEntry): boolean =>
  KOLOM_JURNAL.every((f) => String(a[f] ?? '') === String(b[f] ?? ''));

export function jurnalOtomatisMurni(j: JournalEntry, session: AttendanceSession): boolean {
  const isi = (j.materiKegiatan || '').trim();
  const catatan = (j.absensiCatatan || '').trim();
  return (materiKosong(isi) || isi === materiSesi(session)) && !catatan.replace(NOTE_OTOMATIS, '').trim();
}

export function nomorBerikutnya(
  daftar: { classId: string; mapel?: string; pertemuanKe: number }[],
  classId: string,
  mapel?: string
): number {
  return daftar
    .filter((x) => x.classId === classId && samaMapel(x.mapel, mapel))
    .reduce((max, x) => Math.max(max, Number(x.pertemuanKe) || 0), 0) + 1;
}

/** Buat agenda baru dari sebuah sesi. */
export function createJournalFromSession(
  id: string,
  session: AttendanceSession,
  cls: ClassRoom | undefined,
  teacherName: string,
  absensiCatatan: string
): JournalEntry {
  const pertemuanKe = Number(session.pertemuanKe) || 1;
  return {
    id,
    tanggal: session.tanggal,
    pendidik: teacherName,
    mapel: session.mapel,
    classId: session.classId,
    className: cls?.nama || 'Kelas',
    pertemuanKe,
    jamPelajaran: session.jamPelajaran || '',
    materiKegiatan: materiSesi(session) || materiBawaan(pertemuanKe),
    materi: session.materi,
    kegiatan: session.kegiatan,
    absensiCatatan,
    semester: cls ? `${cls.tahunAjaran} (${cls.semester})` : 'Ganjil',
  };
}

export function buildGradeDescription(studentName: string, nilai: number | null | undefined, kkm: number): string {
  if (nilai === null || nilai === undefined) return '';
  if (nilai < kkm) return `${studentName} memerlukan pendampingan untuk mencapai tujuan pembelajaran yang belum tuntas.`;
  if (nilai >= Math.max(88, kkm)) return `${studentName} menunjukkan penguasaan yang sangat baik pada tujuan pembelajaran yang telah dinilai.`;
  return `${studentName} menunjukkan penguasaan yang baik pada tujuan pembelajaran yang telah dinilai dan dapat meningkatkan ketelitiannya.`;
}
