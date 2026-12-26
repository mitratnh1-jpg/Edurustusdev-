import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AttendanceRecord, AttendanceSession, ClassRoom, Jalur } from '../types';
import { belumTermuat } from '../lib/statusMuat';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage, settle } from './mutationUtils';
import { jalurSesi, ringkas, sesiJalur } from '../utils/jalur';

const EMPTY_SESSIONS: AttendanceSession[] = [];
const EMPTY_RECORDS: AttendanceRecord[] = [];

/** Sisipkan/ganti catatan berdasarkan pasangan (sesi, murid). */
export function upsertRecordInList(
  list: AttendanceRecord[],
  rec: AttendanceRecord
): AttendanceRecord[] {
  const idx = list.findIndex((r) => r.sessionId === rec.sessionId && r.studentId === rec.studentId);
  if (idx < 0) return [...list, rec];
  const next = [...list];
  next[idx] = rec;
  return next;
}

/* ------------------------------------------------------------------ */
/* Sesi pertemuan (per kelas)                                          */
/* ------------------------------------------------------------------ */

export function useAttendanceSessions(activeClass: ClassRoom | null, enabled = true) {
  const { scope, repo, antrean } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';
  const classId = activeClass?.id ?? '';

  const query = useQuery<AttendanceSession[]>({
    queryKey: queryKeys.sessions(s, classId),
    queryFn: () => repo!.sessions.listByClass(classId),
    enabled: Boolean(scope && repo && classId && enabled),
    meta: { label: 'sesi presensi' },
  });

  const createMutation = useMutation({
    mutationFn: (session: AttendanceSession) =>
      repo!.sessions.create(session, () => showToast('Server sedang sibuk', 'Pembuatan sesi dicoba lagi otomatis. Biarkan halaman ini terbuka.')),
    onSuccess: (created) => {
      queryClient.setQueryData<AttendanceSession[]>(
        queryKeys.sessions(s, created.classId),
        (prev) => [created, ...(prev ?? [])]
      );
      // Rekap gabungan kelas perlu memuat ulang daftar sesinya.
      queryClient.invalidateQueries({ queryKey: queryKeys.semuaClassRecords(s, created.classId) });
    },
    onError: (err, session) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions(s, session.classId) });
      showToast('Gagal Membuat Sesi', errorMessage(err, 'Tidak dapat menyimpan sesi presensi ke database cloud.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: (session: AttendanceSession) => repo!.sessions.update(session),
    onSuccess: (updated) => {
      queryClient.setQueryData<AttendanceSession[]>(
        queryKeys.sessions(s, updated.classId),
        (prev) => (prev ?? []).map((x) => (x.id === updated.id ? updated : x))
      );
    },
    onError: (err) =>
      showToast('Gagal Memperbarui Sesi', errorMessage(err, 'Tidak dapat memperbarui sesi presensi di database cloud.')),
  });

  const deleteMutation = useMutation({
    mutationFn: async (session: AttendanceSession) => {
      await repo!.sessions.remove(session.id);
      return session;
    },
    onSuccess: (session) => {
      queryClient.setQueryData<AttendanceSession[]>(
        queryKeys.sessions(s, session.classId),
        (prev) => (prev ?? []).filter((x) => x.id !== session.id)
      );
      antrean?.buang((b) => b.jenis === 'presensi' && b.sessionId === session.id);
      queryClient.removeQueries({ queryKey: queryKeys.sessionRecords(s, session.id) });
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.classRecords(s, session.classId, jalurSesi(session)),
        (old) => (old ? old.filter((r) => r.sessionId !== session.id) : old)
      );
    },
    onError: (err) =>
      showToast('Gagal Menghapus Sesi', errorMessage(err, 'Tidak dapat menghapus sesi pertemuan dari database cloud.')),
  });

  return {
    sessions: query.data ?? EMPTY_SESSIONS,
    isLoading: query.isLoading,
    gagal: belumTermuat(query),
    createSession: useCallback(
      (session: AttendanceSession) => settle(createMutation.mutateAsync(session)),
      [createMutation.mutateAsync]
    ),
    updateSession: useCallback(
      (session: AttendanceSession) => settle(updateMutation.mutateAsync(session)),
      [updateMutation.mutateAsync]
    ),
    deleteSession: useCallback(
      (session: AttendanceSession) => settle(deleteMutation.mutateAsync(session)),
      [deleteMutation.mutateAsync]
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Catatan presensi                                                    */
/* ------------------------------------------------------------------ */

interface UseAttendanceRecordsOptions {
  activeClass: ClassRoom | null;
  /** Sesi yang sedang dibuka di tab Presensi: hanya catatan sesi ini yang di-fetch. */
  activeSessionId: string | null;
  sessionEnabled: boolean;
  /** Catatan seluruh sesi satu kelas (rekap, statistik, risk scoring, cetak, portal wali). */
  classEnabled: boolean;
  jalur: Jalur;
}

export function useAttendanceRecords({
  activeClass,
  activeSessionId,
  sessionEnabled,
  classEnabled,
  jalur,
}: UseAttendanceRecordsOptions) {
  const { scope, repo, antrean } = useDataSource();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';
  const classId = activeClass?.id ?? '';
  const sessionId = activeSessionId ?? '';

  const sessionQuery = useQuery<AttendanceRecord[]>({
    queryKey: queryKeys.sessionRecords(s, sessionId),
    queryFn: () => repo!.records.listBySessions([sessionId]),
    enabled: Boolean(scope && repo && sessionId && sessionEnabled),
    meta: { label: 'data presensi' },
  });

  const classQuery = useQuery<AttendanceRecord[]>({
    queryKey: queryKeys.classRecords(s, classId, jalur),
    queryFn: async () => {
      // ID sesi dibaca saat query dijalankan, bukan dari closure render lama.
      const sessions = await queryClient.ensureQueryData({
        queryKey: queryKeys.sessions(s, classId),
        queryFn: () => repo!.sessions.listByClass(classId),
      });
      return repo!.records.listBySessions(sesiJalur(sessions, jalur).map((x) => x.id), ringkas(jalur));
    },
    enabled: Boolean(scope && repo && classId && classEnabled),
    meta: { label: 'rekap presensi' },
  });

  /** Terapkan perubahan ke cache sesi & cache kelas (bila sedang dimuat) agar tetap konsisten. */
  const patchCaches = useCallback(
    (targetClassId: string, targetSessionId: string, fn: (list: AttendanceRecord[]) => AttendanceRecord[]) => {
      const sesi = queryClient
        .getQueryData<AttendanceSession[]>(queryKeys.sessions(s, targetClassId))
        ?.find((x) => x.id === targetSessionId);
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.sessionRecords(s, targetSessionId),
        (old) => (old ? fn(old) : old)
      );
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.classRecords(s, targetClassId, jalurSesi(sesi)),
        (old) => (old ? fn(old) : old)
      );
    },
    [queryClient, s]
  );

  const saveRecord = useCallback(
    (targetClassId: string, record: AttendanceRecord): void => {
      antrean?.presensi(targetClassId, record.sessionId, [{ studentId: record.studentId, record }]);
      patchCaches(targetClassId, record.sessionId, (list) => upsertRecordInList(list, record));
    },
    [antrean, patchCaches]
  );

  const saveRecordsBatch = useCallback(
    (targetClassId: string, targetSessionId: string, records: AttendanceRecord[]): void => {
      antrean?.presensi(targetClassId, targetSessionId, records.map((record) => ({ studentId: record.studentId, record })), true);
      patchCaches(targetClassId, targetSessionId, (list) => records.reduce(upsertRecordInList, list));
    },
    [antrean, patchCaches]
  );

  const hapusRecords = useCallback(
    (targetClassId: string, targetSessionId: string, studentIds: string[]): void => {
      const ids = new Set(studentIds);
      antrean?.presensi(targetClassId, targetSessionId, studentIds.map((studentId) => ({ studentId, record: null })), true);
      patchCaches(targetClassId, targetSessionId, (list) => list.filter((r) => r.sessionId !== targetSessionId || !ids.has(r.studentId)));
    },
    [antrean, patchCaches]
  );

  /** Sesi baru: isi cache sesi langsung (mis. "semua hadir") tanpa fetch tambahan. */
  const seedSessionRecords = useCallback(
    (targetSessionId: string, records: AttendanceRecord[]) => {
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.sessionRecords(s, targetSessionId),
        records
      );
    },
    [queryClient, s]
  );

  /** Catatan sebuah sesi dari cache; di-fetch bila belum ada (mis. sesi selain yang sedang dibuka). */
  const loadSessionRecords = useCallback(
    (targetSessionId: string) =>
      queryClient.ensureQueryData({
        queryKey: queryKeys.sessionRecords(s, targetSessionId),
        queryFn: () => repo!.records.listBySessions([targetSessionId]),
      }),
    [queryClient, s, repo]
  );

  return {
    sessionRecords: sessionQuery.data ?? EMPTY_RECORDS,
    classRecords: classQuery.data ?? EMPTY_RECORDS,
    isSessionLoading: sessionQuery.isLoading,
    isClassLoading: classQuery.isLoading,
    gagalSesi: belumTermuat(sessionQuery),
    gagalKelas: belumTermuat(classQuery),
    saveRecord,
    saveRecordsBatch,
    hapusRecords,
    seedSessionRecords,
    loadSessionRecords,
  };
}
