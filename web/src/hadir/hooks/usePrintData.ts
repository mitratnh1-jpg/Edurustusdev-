import {
  AttendanceRecord,
  AttendanceSession,
  ClassRoom,
  FinanceTransaction,
  GradeRecord,
  Jalur,
  JournalEntry,
  Student,
} from '../types';
import { useMemo } from 'react';
import { lengkapiHadir, muridJalur, sesiJalur } from '../utils/jalur';
import { useStudents } from './useStudents';
import { useAttendanceRecords, useAttendanceSessions } from './useAttendance';
import { useGrades } from './useGrades';
import { useFinances } from './useFinances';
import { useJournals } from './useJournals';

export interface PrintDocumentData {
  students: Student[];
  sessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  grades: GradeRecord[];
  journals: JournalEntry[];
  finances: FinanceTransaction[];
  isLoading: boolean;
}

/**
 * Data lengkap SATU kelas untuk Pusat Cetak (Profil). Hanya di-fetch saat
 * `enabled` (pratinjau dokumen dibuka), bukan saat tab Profil dibuka.
 * Query memakai cache yang sama dengan tab lain sehingga tidak ada fetch ganda.
 */
export function usePrintDocumentData(cls: ClassRoom | null, enabled: boolean, jalur: Jalur, presensi: boolean): PrintDocumentData {
  const { students: semuaMurid, isLoading: studentsLoading } = useStudents(cls, enabled);
  const { sessions: semuaSesi, isLoading: sessionsLoading } = useAttendanceSessions(cls, enabled);
  const { classRecords, isClassLoading } = useAttendanceRecords({
    activeClass: cls,
    activeSessionId: null,
    sessionEnabled: false,
    classEnabled: enabled && presensi,
    jalur,
  });
  const students = useMemo(() => (presensi ? muridJalur(semuaMurid, cls, jalur) : semuaMurid), [presensi, semuaMurid, cls, jalur]);
  const sessions = useMemo(() => sesiJalur(semuaSesi, jalur), [semuaSesi, jalur]);
  const attendanceRecords = useMemo(() => lengkapiHadir(students, sessions, classRecords, cls), [students, sessions, classRecords, cls]);
  const { grades, isLoading: gradesLoading } = useGrades(cls, enabled);
  const { finances, isLoading: financesLoading } = useFinances(cls, enabled);
  const { journals, isLoading: journalsLoading } = useJournals(enabled);

  return {
    students,
    sessions,
    attendanceRecords,
    grades,
    journals,
    finances,
    isLoading:
      studentsLoading ||
      sessionsLoading ||
      isClassLoading ||
      gradesLoading ||
      financesLoading ||
      journalsLoading,
  };
}
