import { useCallback, useMemo, useState } from 'react';
import { ActiveTab, AttendanceSession, ClassRoom, Jalur } from '../types';
import { useClasses } from './useClasses';
import { useStudents } from './useStudents';
import { useAttendanceRecords, useAttendanceSessions } from './useAttendance';
import { useGrades } from './useGrades';
import { useFinances } from './useFinances';
import { useJournals } from './useJournals';
import { sesiBawaan } from '../utils/periodeRekap';
import { bacaJalur, jalurEfektif, jalurSiap, lengkapiHadir, muridJalur, punyaJalur, ringkas, sesiJalur, simpanJalurTerakhir } from '../utils/jalur';
import { hariIniIso } from '../../lib/tanggal';

/** Jenis data yang bisa dimuat lazy. `profile` dan `classes` selalu dimuat dan tidak termasuk di sini. */
export type DataNeed =
  | 'students'
  | 'sessions'
  | 'sessionRecords'
  | 'classRecords'
  | 'grades'
  | 'finances'
  | 'journals';

/**
 * Peta tab → data yang dibutuhkan. Hanya data di sini yang di-fetch untuk tab aktif
 * (dan hanya untuk kelas aktif), bukan seluruh database saat login.
 */
export const TAB_DATA_NEEDS: Record<ActiveTab, readonly DataNeed[]> = {
  presensi: ['students', 'sessions', 'sessionRecords'],
  rekap: ['students', 'sessions', 'classRecords'],
  penilaian: ['students', 'grades'],
  murid: ['students'],
  jurnal: ['journals'],
  keuangan: ['students', 'finances'],
  statistik: ['students', 'sessions', 'classRecords', 'grades', 'finances'],
  risiko: ['students', 'classRecords', 'grades'],
  // Profil hanya butuh profil + kelas (+ jumlah murid). Pusat Cetak memuat data kelas saat pratinjau dibuka.
  profil: [],
  jadwal: [],
  supabase: [],
};

const TAB_BERJALUR: readonly ActiveTab[] = ['presensi', 'rekap'];

const WHATSAPP_NEEDS: readonly DataNeed[] = ['students', 'sessions', 'sessionRecords'];

interface WorkspaceOptions {
  activeTab: ActiveTab;
  whatsAppOpen: boolean;
}

/**
 * Menyatukan pemilihan kelas/sesi aktif dengan data domain yang dimuat lazy.
 * Pemilihan disimpan sebagai ID; objek kelas/sesi aktif diturunkan dari data
 * terbaru sehingga tidak pernah basi setelah edit/hapus.
 */
export function useWorkspace({ activeTab, whatsAppOpen }: WorkspaceOptions) {
  const classesApi = useClasses();
  const { classes } = classesApi;

  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [pilihanJalur, setPilihanJalur] = useState<Jalur>(bacaJalur);
  const [tanggalAbsen, setTanggalAbsen] = useState<string | null>(null);

  const activeClass: ClassRoom | null = useMemo(
    () => classes.find((c) => c.id === activeClassId) ?? classes[0] ?? null,
    [classes, activeClassId]
  );

  const berjalur = TAB_BERJALUR.includes(activeTab);
  const jalur = jalurEfektif(activeClass, berjalur ? pilihanJalur : 'mapel');
  const tanggal = tanggalAbsen ?? hariIniIso();

  const needs = useMemo(() => {
    const set = new Set<DataNeed>(TAB_DATA_NEEDS[activeTab]);
    if (whatsAppOpen) WHATSAPP_NEEDS.forEach((n) => set.add(n));
    return set;
  }, [activeTab, whatsAppOpen]);

  const studentsApi = useStudents(activeClass, needs.has('students'));
  const sessionsApi = useAttendanceSessions(activeClass, needs.has('sessions'));
  const { sessions: semuaSesi } = sessionsApi;
  const sessions = useMemo(() => sesiJalur(semuaSesi, jalur), [semuaSesi, jalur]);
  const students = useMemo(() => muridJalur(studentsApi.students, activeClass, jalur), [studentsApi.students, activeClass, jalur]);

  const activeSession: AttendanceSession | null = useMemo(
    () =>
      ringkas(jalur)
        ? sessions.find((s) => s.tanggal.slice(0, 10) === tanggal) ?? null
        : sessions.find((s) => s.id === activeSessionId) ?? sesiBawaan(sessions),
    [sessions, activeSessionId, jalur, tanggal]
  );

  const recordsApi = useAttendanceRecords({
    activeClass,
    activeSessionId: activeSession?.id ?? null,
    sessionEnabled: needs.has('sessionRecords'),
    classEnabled: needs.has('classRecords'),
    jalur,
  });
  const { sessionRecords, classRecords } = recordsApi;
  const presensiSesi = useMemo(
    () => (activeSession ? lengkapiHadir(students, [activeSession], sessionRecords, activeClass) : sessionRecords),
    [students, activeSession, sessionRecords, activeClass]
  );
  const presensiKelas = useMemo(
    () => (needs.has('classRecords') ? lengkapiHadir(students, sessions, classRecords, activeClass) : classRecords),
    [needs, students, sessions, classRecords, activeClass]
  );
  const gradesApi = useGrades(activeClass, needs.has('grades'));
  const financesApi = useFinances(activeClass, needs.has('finances'));
  const journalsApi = useJournals(needs.has('journals'));

  const selectClass = useCallback((cls: ClassRoom) => {
    setActiveClassId(cls.id);
    setActiveSessionId(null);
  }, []);

  const selectSession = useCallback((session: AttendanceSession) => {
    setActiveSessionId(session.id);
  }, []);

  const pilihJalur = useCallback(
    (j: Jalur, daftar: ClassRoom[] = classes): boolean => {
      setPilihanJalur(j);
      simpanJalurTerakhir(j);
      if (punyaJalur(daftar.find((c) => c.id === activeClass?.id), j)) return true;
      const tujuan = daftar.find((c) => punyaJalur(c, j));
      if (tujuan) selectClass(tujuan);
      return Boolean(tujuan);
    },
    [classes, activeClass?.id, selectClass]
  );

  return {
    // pemilihan
    jalur,
    jalurSiap: jalurSiap(classes),
    pilihJalur,
    tanggalAbsen: tanggal,
    setTanggalAbsen,
    students,
    sessions,
    presensiSesi,
    presensiKelas,
    classes,
    activeClass,
    activeSession,
    selectClass,
    selectSession,
    // domain API (query + mutation)
    classesApi,
    studentsApi,
    sessionsApi,
    recordsApi,
    gradesApi,
    financesApi,
    journalsApi,
    isInitialLoading: classesApi.isLoading,
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;
