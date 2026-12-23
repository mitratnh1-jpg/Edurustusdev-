import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AttendanceRecord, AttendanceSession, ClassRoom } from '../types';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage, settle } from './mutationUtils';

const EMPTY_SESSIONS: AttendanceSession[] = [];
const EMPTY_RECORDS: AttendanceRecord[] = [];

const FLUSH_DELAY_MS = 800;
const FLUSH_MAX_WAIT_MS = 3000;

interface PendingWrite {
  classId: string;
  record: AttendanceRecord;
}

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
  const { scope, repo } = useDataSource();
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
    mutationFn: (session: AttendanceSession) => repo!.sessions.create(session),
    onSuccess: (created) => {
      queryClient.setQueryData<AttendanceSession[]>(
        queryKeys.sessions(s, created.classId),
        (prev) => [created, ...(prev ?? [])]
      );
      // Rekap gabungan kelas perlu memuat ulang daftar sesinya.
      queryClient.invalidateQueries({ queryKey: queryKeys.classRecords(s, created.classId) });
    },
    onError: (err) =>
      showToast('Gagal Membuat Sesi', errorMessage(err, 'Tidak dapat menyimpan sesi presensi ke database cloud.')),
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
      queryClient.removeQueries({ queryKey: queryKeys.sessionRecords(s, session.id) });
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.classRecords(s, session.classId),
        (old) => (old ? old.filter((r) => r.sessionId !== session.id) : old)
      );
    },
    onError: (err) =>
      showToast('Gagal Menghapus Sesi', errorMessage(err, 'Tidak dapat menghapus sesi pertemuan dari database cloud.')),
  });

  return {
    sessions: query.data ?? EMPTY_SESSIONS,
    isLoading: query.isLoading,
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
}

export function useAttendanceRecords({
  activeClass,
  activeSessionId,
  sessionEnabled,
  classEnabled,
}: UseAttendanceRecordsOptions) {
  const { scope, repo } = useDataSource();
  const { showToast } = useToast();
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
    queryKey: queryKeys.classRecords(s, classId),
    queryFn: async () => {
      // ID sesi dibaca saat query dijalankan, bukan dari closure render lama.
      const sessions = await queryClient.ensureQueryData({
        queryKey: queryKeys.sessions(s, classId),
        queryFn: () => repo!.sessions.listByClass(classId),
      });
      return repo!.records.listBySessions(sessions.map((x) => x.id));
    },
    enabled: Boolean(scope && repo && classId && classEnabled),
    meta: { label: 'rekap presensi' },
  });

  /** Terapkan perubahan ke cache sesi & cache kelas (bila sedang dimuat) agar tetap konsisten. */
  const patchCaches = useCallback(
    (targetClassId: string, targetSessionId: string, fn: (list: AttendanceRecord[]) => AttendanceRecord[]) => {
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.sessionRecords(s, targetSessionId),
        (old) => (old ? fn(old) : old)
      );
      queryClient.setQueryData<AttendanceRecord[]>(
        queryKeys.classRecords(s, targetClassId),
        (old) => (old ? fn(old) : old)
      );
    },
    [queryClient, s]
  );

  const invalidateRecords = useCallback(
    (targetClassId: string, targetSessionId: string) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessionRecords(s, targetSessionId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.classRecords(s, targetClassId) });
    },
    [queryClient, s]
  );

  const pending = useRef(new Map<string, PendingWrite>());
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstPendingAt = useRef<number | null>(null);
  const writeChain = useRef<Promise<unknown>>(Promise.resolve());

  const saveBatchMutation = useMutation({
    mutationFn: (input: {
      classId: string;
      sessionId: string;
      records: AttendanceRecord[];
      alreadyPatched?: boolean;
    }) => {
      const run = () => repo!.records.upsertBatch(input.records);
      const next = writeChain.current.then(run, run);
      writeChain.current = next.catch(() => undefined);
      return next;
    },
    onMutate: ({ classId: cid, sessionId: sid, records, alreadyPatched }) => {
      if (alreadyPatched) return;
      patchCaches(cid, sid, (list) => records.reduce(upsertRecordInList, list));
    },
    onError: (err, { classId: cid, sessionId: sid }) => {
      invalidateRecords(cid, sid);
      showToast('Gagal Menyimpan Presensi', errorMessage(err, 'Perubahan presensi tidak tersimpan ke database cloud.'));
    },
  });

  const flushPending = useCallback(() => {
    if (flushTimer.current !== null) {
      clearTimeout(flushTimer.current);
      flushTimer.current = null;
    }
    firstPendingAt.current = null;
    if (pending.current.size === 0) return;

    const groups = new Map<string, { classId: string; sessionId: string; records: AttendanceRecord[] }>();
    pending.current.forEach(({ classId: cid, record }) => {
      const group = groups.get(record.sessionId);
      if (group) group.records.push(record);
      else groups.set(record.sessionId, { classId: cid, sessionId: record.sessionId, records: [record] });
    });
    pending.current.clear();

    groups.forEach((group) => {
      void settle(saveBatchMutation.mutateAsync({ ...group, alreadyPatched: true }));
    });
  }, [saveBatchMutation.mutateAsync]);

  const flushRef = useRef(flushPending);
  useEffect(() => {
    flushRef.current = flushPending;
  }, [flushPending]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushRef.current();
    };
    const onPageHide = () => flushRef.current();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushRef.current();
    };
  }, []);

  const saveRecord = useCallback(
    async (targetClassId: string, record: AttendanceRecord): Promise<void> => {
      await queryClient.cancelQueries({ queryKey: queryKeys.sessionRecords(s, record.sessionId) });
      patchCaches(targetClassId, record.sessionId, (list) => upsertRecordInList(list, record));
      pending.current.set(`${record.sessionId}:${record.studentId}`, {
        classId: targetClassId,
        record,
      });

      const now = Date.now();
      if (firstPendingAt.current === null) firstPendingAt.current = now;
      const remaining = FLUSH_MAX_WAIT_MS - (now - firstPendingAt.current);
      const delay = Math.max(0, Math.min(FLUSH_DELAY_MS, remaining));
      if (flushTimer.current !== null) clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(() => flushRef.current(), delay);
    },
    [queryClient, s, patchCaches]
  );

  const saveRecordsBatch = useCallback(
    (targetClassId: string, targetSessionId: string, records: AttendanceRecord[]) => {
      records.forEach((rec) => pending.current.delete(`${rec.sessionId}:${rec.studentId}`));
      return settle(
        saveBatchMutation.mutateAsync({ classId: targetClassId, sessionId: targetSessionId, records })
      );
    },
    [saveBatchMutation.mutateAsync]
  );

  const hapusRecords = useCallback(
    (targetClassId: string, targetSessionId: string, studentIds: string[]) => {
      const ids = new Set(studentIds);
      ids.forEach((id) => pending.current.delete(`${targetSessionId}:${id}`));
      patchCaches(targetClassId, targetSessionId, (list) => list.filter((r) => r.sessionId !== targetSessionId || !ids.has(r.studentId)));
      const run = () => repo!.records.removeMany(targetSessionId, studentIds);
      const next = writeChain.current.then(run, run);
      writeChain.current = next.catch(() => undefined);
      return next.then(
        () => true,
        (err) => {
          invalidateRecords(targetClassId, targetSessionId);
          showToast('Presensi belum dikembalikan', errorMessage(err, 'Periksa sambungan, lalu ubah status murid satu per satu.'));
          return false;
        }
      );
    },
    [repo, patchCaches, invalidateRecords, showToast]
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
    saveRecord,
    saveRecordsBatch,
    hapusRecords,
    seedSessionRecords,
    loadSessionRecords,
  };
}
