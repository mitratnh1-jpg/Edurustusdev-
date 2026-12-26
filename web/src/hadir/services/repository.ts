/**
 * Repository: satu antarmuka data untuk dua sumber yang terisolasi.
 *
 *  - Mode Supabase → membungkus service yang sudah ada di `src/services/*`.
 *  - Mode Demo     → membaca/menulis localStorage lewat `demoStore`.
 *
 * Hook (TanStack Query) hanya bicara ke `Repository`, tidak peduli sumbernya.
 * Semua method melempar `Error` bila gagal agar `useMutation`/`useQuery`
 * dapat menangani error secara seragam (toast + rollback).
 */
import {
  AttendanceRecord,
  AttendanceSession,
  ClassRoom,
  FinanceTransaction,
  GradeRecord,
  JournalEntry,
  Student,
  TeacherProfile,
} from '../types';
import { fetchProfile, updateProfile, type HasilSimpanProfil } from './profileService';
import { fetchClasses, createClass, updateClass, updateClassJalur, deleteClassWithNotes, countClassData, type IsiKelas } from './classService';
import {
  fetchStudents,
  createStudent,
  createStudentsBatch,
  countStudents,
  updateStudent,
  updateStudentsBatch,
  deleteStudent,
  deleteStudents,
  countStudentData,
  type IsiMurid,
} from './studentService';
import {
  fetchAttendanceSessions,
  createAttendanceSession,
  updateAttendanceSession,
  deleteAttendanceSession,
  deleteAttendanceRecords,
  fetchAttendanceRecords,
  upsertAttendanceRecordsBatch,
} from './attendanceService';
import { fetchGrades, fetchGradesByStudents, writeGradeColumns } from './gradeService';
import { fetchJournals, createJournal, updateJournal, deleteJournal } from './journalService';
import { fetchFinances, createFinance, deleteFinance } from './financeService';
import * as demo from './demoStore';
import { getSupabase } from '../lib/supabase';
import { hapusJadwal, muatJadwal, simpanJadwal, tambahJadwal, urut, type Jadwal } from '../../lib/jadwal';

export interface FullSnapshot {
  classes: ClassRoom[];
  students: Student[];
  sessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  grades: GradeRecord[];
  journals: JournalEntry[];
  finances: FinanceTransaction[];
  schedules: Jadwal[];
}

export interface Repository {
  profile: {
    get(): Promise<TeacherProfile | null>;
    update(profile: TeacherProfile): Promise<HasilSimpanProfil>;
  };
  classes: {
    list(): Promise<ClassRoom[]>;
    create(cls: ClassRoom): Promise<ClassRoom>;
    update(cls: ClassRoom): Promise<ClassRoom>;
    setJalur(cls: ClassRoom): Promise<ClassRoom>;
    remove(classId: string): Promise<void>;
    countData(classId: string): Promise<IsiKelas>;
  };
  students: {
    listByClass(classId: string): Promise<Student[]>;
    countAll(): Promise<number>;
    create(student: Student): Promise<Student>;
    createBatch(students: Student[]): Promise<Student[]>;
    update(student: Student): Promise<Student>;
    updateBatch(students: Student[]): Promise<void>;
    remove(studentId: string): Promise<void>;
    removeMany(studentIds: string[]): Promise<void>;
    countData(studentIds: string[]): Promise<IsiMurid>;
  };
  sessions: {
    listByClass(classId: string): Promise<AttendanceSession[]>;
    create(session: AttendanceSession, saatUlang?: () => void): Promise<AttendanceSession>;
    update(session: AttendanceSession): Promise<AttendanceSession>;
    remove(sessionId: string): Promise<void>;
  };
  records: {
    listBySessions(sessionIds: string[], ringkas?: boolean): Promise<AttendanceRecord[]>;
    upsertBatch(records: AttendanceRecord[]): Promise<void>;
    removeMany(sessionId: string, studentIds: string[]): Promise<void>;
  };
  grades: {
    listByClass(classId: string): Promise<GradeRecord[]>;
    listByStudents(classId: string, studentIds: string[]): Promise<GradeRecord[]>;
    tulis(grades: GradeRecord[], kolom: string[]): Promise<void>;
  };
  journals: {
    list(): Promise<JournalEntry[]>;
    create(entry: JournalEntry): Promise<JournalEntry>;
    update(entry: JournalEntry): Promise<JournalEntry>;
    remove(id: string): Promise<void>;
  };
  finances: {
    listByClass(classId: string): Promise<FinanceTransaction[]>;
    create(tx: FinanceTransaction): Promise<FinanceTransaction>;
    remove(id: string): Promise<void>;
  };
  schedules: {
    list(): Promise<Jadwal[]>;
    save(j: Omit<Jadwal, 'id'> & { id?: string }): Promise<Jadwal>;
    addMany(list: Omit<Jadwal, 'id'>[]): Promise<Jadwal[]>;
    remove(ids: string[]): Promise<void>;
  };
  /** Seluruh data (dipakai untuk backup JSON; satu-satunya jalur yang memuat semua kelas). */
  snapshot(): Promise<FullSnapshot>;
}

function ensure<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) throw new Error(message);
  return value;
}

function ensureOk(ok: boolean, message: string): void {
  if (!ok) throw new Error(message);
}

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */

async function pastikanLengkap(userId: string, isi: Record<string, unknown[]>): Promise<void> {
  const kurang = await Promise.all(
    Object.entries(isi).map(async ([tabel, baris]) => {
      const { count, error } = await getSupabase()
        .from(tabel)
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
      if (error) throw new Error('Jumlah data belum bisa diperiksa. Coba lagi sebentar.');
      return (count ?? 0) > baris.length;
    })
  );
  if (kurang.some(Boolean)) {
    throw new Error('Data yang terunduh belum lengkap, jadi berkas cadangan tidak dibuat. Coba lagi sebentar.');
  }
}

function createSupabaseRepository(userId: string): Repository {
  return {
    profile: {
      get: () => fetchProfile(userId),
      update: (profile) => updateProfile(userId, profile),
    },
    classes: {
      list: () => fetchClasses(userId),
      create: async (cls) => ensure(await createClass(userId, cls), 'Gagal menyimpan kelas.'),
      update: async (cls) => {
        ensureOk(await updateClass(cls), 'Gagal memperbarui kelas.');
        return cls;
      },
      setJalur: async (cls) => {
        await updateClassJalur(cls);
        return cls;
      },
      remove: async (classId) => {
        ensureOk(await deleteClassWithNotes(classId), 'Kelas belum terhapus seluruhnya. Periksa sambungan, lalu coba lagi.');
      },
      countData: (classId) => countClassData(classId),
    },
    students: {
      listByClass: (classId) => fetchStudents(userId, classId),
      countAll: () => countStudents(userId),
      create: async (student) =>
        ensure(await createStudent(userId, student), 'Gagal menyimpan murid.'),
      createBatch: async (students) => {
        const created = await createStudentsBatch(userId, students);
        if (created.length === 0) throw new Error('Gagal menyimpan batch murid.');
        return created;
      },
      update: async (student) => {
        ensureOk(await updateStudent(student), 'Gagal memperbarui murid.');
        return student;
      },
      updateBatch: async (students) => {
        ensureOk(await updateStudentsBatch(students, userId), 'Gagal memperbarui nomor absen.');
      },
      remove: async (studentId) => {
        ensureOk(await deleteStudent(studentId), 'Gagal menghapus murid.');
      },
      removeMany: async (studentIds) => {
        ensureOk(await deleteStudents(studentIds), 'Sebagian murid lama gagal dihapus.');
      },
      countData: (studentIds) => countStudentData(studentIds),
    },
    sessions: {
      listByClass: (classId) => fetchAttendanceSessions(userId, classId),
      create: async (session, saatUlang) =>
        ensure(await createAttendanceSession(userId, session, saatUlang), 'Gagal menyimpan sesi presensi.'),
      update: async (session) => {
        ensureOk(await updateAttendanceSession(session), 'Gagal memperbarui sesi presensi.');
        return session;
      },
      remove: async (sessionId) => {
        ensureOk(await deleteAttendanceSession(sessionId), 'Gagal menghapus sesi presensi.');
      },
    },
    records: {
      listBySessions: (sessionIds, ringkas) => fetchAttendanceRecords(sessionIds, ringkas),
      upsertBatch: (records) => upsertAttendanceRecordsBatch(records),
      removeMany: (sessionId, studentIds) => deleteAttendanceRecords(sessionId, studentIds),
    },
    grades: {
      listByClass: (classId) => fetchGrades(userId, classId),
      listByStudents: (classId, studentIds) => fetchGradesByStudents(userId, classId, studentIds),
      tulis: (grades, kolom) => writeGradeColumns(userId, grades, kolom),
    },
    journals: {
      list: () => fetchJournals(userId),
      create: async (entry) => ensure(await createJournal(userId, entry), 'Gagal menyimpan agenda.'),
      update: async (entry) => {
        ensureOk(await updateJournal(entry), 'Gagal memperbarui agenda.');
        return entry;
      },
      remove: async (id) => {
        ensureOk(await deleteJournal(id), 'Gagal menghapus agenda.');
      },
    },
    finances: {
      listByClass: (classId) => fetchFinances(userId, classId),
      create: async (tx) => ensure(await createFinance(userId, tx), 'Gagal menyimpan transaksi.'),
      remove: async (id) => {
        ensureOk(await deleteFinance(id), 'Gagal menghapus transaksi.');
      },
    },
    schedules: {
      list: () => muatJadwal(getSupabase()),
      save: (j) => simpanJadwal(getSupabase(), j),
      addMany: (list) => tambahJadwal(getSupabase(), list),
      remove: (ids) => hapusJadwal(getSupabase(), ids),
    },
    snapshot: async () => {
      const [classes, students, sessions, grades, journals, finances, schedules] = await Promise.all([
        fetchClasses(userId),
        fetchStudents(userId),
        fetchAttendanceSessions(userId),
        fetchGrades(userId),
        fetchJournals(userId),
        fetchFinances(userId),
        muatJadwal(getSupabase()).catch(() => [] as Jadwal[]),
      ]);
      const attendanceRecords = await fetchAttendanceRecords(sessions.map((s) => s.id));
      await pastikanLengkap(userId, { classes, students, attendance_sessions: sessions, grades, journals, finances });
      return { classes, students, sessions, attendanceRecords, grades, journals, finances, schedules };
    },
  };
}

/* ------------------------------------------------------------------ */
/* Demo (localStorage)                                                 */
/* ------------------------------------------------------------------ */

function createDemoRepository(): Repository {
  return {
    profile: {
      get: async () => demo.readTeacher(),
      update: async (profile) => {
        demo.writeTeacher(profile);
        return { profil: profile, belumTersimpan: [] };
      },
    },
    classes: {
      list: async () => demo.readCollection('classes').map((c) => ({ ...c, jalur: c.jalur === undefined ? ['mapel'] : c.jalur })),
      create: async (cls) => {
        const baru: ClassRoom = { jalur: null, bkMurid: null, ...cls };
        demo.updateCollection('classes', (list) => [...list, baru]);
        return baru;
      },
      setJalur: async (cls) => {
        demo.updateCollection('classes', (list) => list.map((c) => (c.id === cls.id ? cls : c)));
        return cls;
      },
      update: async (cls) => {
        demo.updateCollection('classes', (list) => list.map((c) => (c.id === cls.id ? cls : c)));
        return cls;
      },
      remove: async (classId) => {
        // Meniru ON DELETE CASCADE di database.
        const sessionIds = new Set(
          demo.readCollection('sessions').filter((s) => s.classId === classId).map((s) => s.id)
        );
        const studentIds = new Set(
          demo.readCollection('students').filter((s) => s.classId === classId).map((s) => s.id)
        );
        demo.updateCollection('classes', (list) => list.filter((c) => c.id !== classId));
        demo.updateCollection('students', (list) => list.filter((s) => s.classId !== classId));
        demo.updateCollection('sessions', (list) => list.filter((s) => s.classId !== classId));
        demo.updateCollection('attendance', (list) =>
          list.filter((r) => !sessionIds.has(r.sessionId) && !studentIds.has(r.studentId))
        );
        demo.updateCollection('grades', (list) => list.filter((g) => g.classId !== classId));
        demo.updateCollection('journals', (list) => list.filter((j) => j.classId !== classId));
        demo.updateCollection('finances', (list) => list.filter((t) => t.classId !== classId));
        demo.updateCollection('schedules', (list) => list.filter((j) => j.classId !== classId));
      },
      countData: async (classId) => {
        const isi = demo.readDemoSnapshot();
        const sesi = new Set(isi.sessions.filter((x) => x.classId === classId).map((x) => x.id));
        const milik = (list: { classId?: string | null }[]) => list.filter((x) => x.classId === classId).length;
        return {
          murid: milik(isi.students),
          pertemuan: sesi.size,
          presensi: isi.attendance.filter((r) => sesi.has(r.sessionId)).length,
          nilai: milik(isi.grades),
          kas: milik(isi.finances),
          jurnal: milik(isi.journals),
          jadwal: milik(isi.schedules),
        };
      },
    },
    students: {
      listByClass: async (classId) =>
        demo.readCollection('students').filter((s) => s.classId === classId),
      countAll: async () => demo.readCollection('students').length,
      create: async (student) => {
        demo.updateCollection('students', (list) => [...list, student]);
        return student;
      },
      createBatch: async (students) => {
        demo.updateCollection('students', (list) => [...list, ...students]);
        return students;
      },
      update: async (student) => {
        demo.updateCollection('students', (list) =>
          list.map((s) => (s.id === student.id ? student : s))
        );
        return student;
      },
      updateBatch: async (students) => {
        const byId = new Map(students.map((s) => [s.id, s]));
        demo.updateCollection('students', (list) => list.map((s) => byId.get(s.id) ?? s));
      },
      remove: async (studentId) => {
        demo.updateCollection('students', (list) => list.filter((s) => s.id !== studentId));
        demo.updateCollection('attendance', (list) => list.filter((r) => r.studentId !== studentId));
        demo.updateCollection('grades', (list) => list.filter((g) => g.studentId !== studentId));
      },
      removeMany: async (studentIds) => {
        const ids = new Set(studentIds);
        demo.updateCollection('students', (list) => list.filter((s) => !ids.has(s.id)));
        demo.updateCollection('attendance', (list) => list.filter((r) => !ids.has(r.studentId)));
        demo.updateCollection('grades', (list) => list.filter((g) => !ids.has(g.studentId)));
      },
      countData: async (studentIds) => {
        const ids = new Set(studentIds);
        const isi = demo.readDemoSnapshot();
        return {
          presensi: isi.attendance.filter((r) => ids.has(r.studentId)).length,
          nilai: isi.grades.filter((g) => ids.has(g.studentId)).length,
          tabungan: isi.finances.filter((t) => t.studentId && ids.has(t.studentId)).length,
        };
      },
    },
    sessions: {
      listByClass: async (classId) =>
        demo.readCollection('sessions').filter((s) => s.classId === classId),
      create: async (session) => {
        demo.updateCollection('sessions', (list) => [session, ...list]);
        return session;
      },
      update: async (session) => {
        demo.updateCollection('sessions', (list) =>
          list.map((s) => (s.id === session.id ? session : s))
        );
        return session;
      },
      remove: async (sessionId) => {
        demo.updateCollection('sessions', (list) => list.filter((s) => s.id !== sessionId));
        demo.updateCollection('attendance', (list) => list.filter((r) => r.sessionId !== sessionId));
      },
    },
    records: {
      listBySessions: async (sessionIds) => {
        const ids = new Set(sessionIds);
        return demo.readCollection('attendance').filter((r) => ids.has(r.sessionId));
      },
      upsertBatch: async (records) => {
        demo.updateCollection('attendance', (list) => upsertRecords(list, records));
      },
      removeMany: async (sessionId, studentIds) => {
        const ids = new Set(studentIds);
        demo.updateCollection('attendance', (list) => list.filter((r) => r.sessionId !== sessionId || !ids.has(r.studentId)));
      },
    },
    grades: {
      listByClass: async (classId) =>
        demo.readCollection('grades').filter((g) => g.classId === classId),
      listByStudents: async (classId, studentIds) => {
        const ids = new Set(studentIds);
        return demo.readCollection('grades').filter((g) => g.classId === classId && ids.has(g.studentId));
      },
      tulis: async (grades) => {
        demo.updateCollection('grades', (list) => upsertGrades(list, grades));
      },
    },
    journals: {
      list: async () => demo.readCollection('journals'),
      create: async (entry) => {
        demo.updateCollection('journals', (list) => [entry, ...list]);
        return entry;
      },
      update: async (entry) => {
        demo.updateCollection('journals', (list) => list.map((j) => (j.id === entry.id ? entry : j)));
        return entry;
      },
      remove: async (id) => {
        demo.updateCollection('journals', (list) => list.filter((j) => j.id !== id));
      },
    },
    finances: {
      listByClass: async (classId) =>
        demo.readCollection('finances').filter((t) => t.classId === classId),
      create: async (tx) => {
        demo.updateCollection('finances', (list) => [tx, ...list]);
        return tx;
      },
      remove: async (id) => {
        demo.updateCollection('finances', (list) => list.filter((t) => t.id !== id));
      },
    },
    schedules: {
      list: async () => urut(demo.readCollection('schedules')),
      save: async (j) => {
        const row: Jadwal = { ...j, id: j.id || crypto.randomUUID() };
        demo.updateCollection('schedules', (list) => (list.some((x) => x.id === row.id) ? list.map((x) => (x.id === row.id ? row : x)) : [...list, row]));
        return row;
      },
      addMany: async (list) => {
        const rows = list.map((j) => ({ ...j, id: crypto.randomUUID() }));
        const cur = demo.readCollection('schedules');
        if (cur.length + rows.length > 100) throw new Error('Jadwal mengajar maksimal 100 baris per guru.');
        demo.writeCollection('schedules', [...cur, ...rows]);
        return rows;
      },
      remove: async (ids) => {
        const set = new Set(ids);
        demo.updateCollection('schedules', (list) => list.filter((x) => !set.has(x.id)));
      },
    },
    snapshot: async () => {
      const data = demo.readDemoSnapshot();
      return {
        classes: data.classes,
        students: data.students,
        sessions: data.sessions,
        attendanceRecords: data.attendance,
        grades: data.grades,
        journals: data.journals,
        finances: data.finances,
        schedules: data.schedules,
      };
    },
  };
}

function upsertRecords(list: AttendanceRecord[], incoming: AttendanceRecord[]): AttendanceRecord[] {
  const next = [...list];
  incoming.forEach((rec) => {
    const idx = next.findIndex(
      (r) => r.id === rec.id || (r.sessionId === rec.sessionId && r.studentId === rec.studentId)
    );
    if (idx >= 0) next[idx] = rec;
    else next.push(rec);
  });
  return next;
}

function upsertGrades(list: GradeRecord[], incoming: GradeRecord[]): GradeRecord[] {
  const next = [...list];
  incoming.forEach((grade) => {
    const idx = next.findIndex(
      (g) => g.id === grade.id || (g.classId === grade.classId && g.studentId === grade.studentId)
    );
    if (idx >= 0) next[idx] = grade;
    else next.push(grade);
  });
  return next;
}

export interface RepositoryContext {
  isDemo: boolean;
  userId: string | null;
}

/** Pilih sumber data. Mode Demo tidak pernah menyentuh Supabase, dan sebaliknya. */
export function createRepository({ isDemo, userId }: RepositoryContext): Repository | null {
  if (isDemo) return createDemoRepository();
  if (userId) return createSupabaseRepository(userId);
  return null;
}
