import { useCallback, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AttendanceRecord,
  AttendanceSession,
  ClassRoom,
  JournalEntry,
  Student,
} from '../types';
import { belumTermuat } from '../lib/statusMuat';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage, newId, settle } from './mutationUtils';
import {
  buildAttendanceNote,
  createJournalFromSession,
  findJournalForSession,
  jurnalOtomatisMurni,
  jurnalSama,
  mergeSessionIntoJournal,
} from '../services/journalSync';
import { jalurSesi, sesiJalur } from '../utils/jalur';

const EMPTY_JOURNALS: JournalEntry[] = [];

const JOURNAL_SYNC_DELAY_MS = 1500;

/** Agenda mengajar (lintas kelas, difilter di UI). Lazy: dimuat saat tab Jurnal/Profil dibuka. */
export function useJournals(enabled = true) {
  const { scope, repo } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';
  const key = queryKeys.journals(s);

  const query = useQuery<JournalEntry[]>({
    queryKey: key,
    queryFn: () => repo!.journals.list(),
    enabled: Boolean(scope && repo && enabled),
    meta: { label: 'agenda mengajar' },
  });

  const addMutation = useMutation({
    mutationFn: (entry: Omit<JournalEntry, 'id'>) => repo!.journals.create({ ...entry, id: newId() }),
    onSuccess: (created) => {
      queryClient.setQueryData<JournalEntry[]>(key, (prev) => [created, ...(prev ?? [])]);
      showToast(
        'Agenda Mengajar Ditambahkan',
        `Pertemuan Ke-${created.pertemuanKe} kelas ${created.className} tersimpan.`
      );
    },
    onError: (err) =>
      showToast('Gagal Menambahkan Agenda', errorMessage(err, 'Tidak dapat menyimpan agenda mengajar ke database cloud.')),
  });

  const updateMutation = useMutation({
    mutationFn: (entry: JournalEntry) => repo!.journals.update(entry),
    onSuccess: (updated) => {
      queryClient.setQueryData<JournalEntry[]>(key, (prev) =>
        (prev ?? []).map((j) => (j.id === updated.id ? updated : j))
      );
      showToast(
        'Agenda Mengajar Diperbarui',
        `Catatan pertemuan Ke-${updated.pertemuanKe} (${updated.className}) berhasil disimpan.`
      );
    },
    onError: (err) =>
      showToast('Gagal Memperbarui Agenda', errorMessage(err, 'Tidak dapat memperbarui catatan agenda di database cloud.')),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await repo!.journals.remove(id);
      return id;
    },
    onSuccess: (id) => {
      queryClient.setQueryData<JournalEntry[]>(key, (prev) => (prev ?? []).filter((j) => j.id !== id));
      showToast('Agenda Mengajar Dihapus', 'Catatan agenda telah dihapus dari buku jurnal.');
    },
    onError: (err) =>
      showToast('Gagal Menghapus Agenda', errorMessage(err, 'Tidak dapat menghapus agenda dari database cloud.')),
  });

  return {
    journals: query.data ?? EMPTY_JOURNALS,
    isLoading: query.isLoading,
    gagal: belumTermuat(query),
    addJournal: useCallback(
      (entry: Omit<JournalEntry, 'id'>) => settle(addMutation.mutateAsync(entry)),
      [addMutation.mutateAsync]
    ),
    updateJournal: useCallback(
      (entry: JournalEntry) => settle(updateMutation.mutateAsync(entry)),
      [updateMutation.mutateAsync]
    ),
    deleteJournal: useCallback(
      (id: string) => settle(deleteMutation.mutateAsync(id)),
      [deleteMutation.mutateAsync]
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Sinkronisasi Presensi → Agenda Mengajar                             */
/* ------------------------------------------------------------------ */

export interface JournalSyncRequest {
  session: AttendanceSession;
  /** Catatan presensi (boleh berisi sesi lain; difilter per sesi). */
  records: AttendanceRecord[];
  /** Murid kelas yang bersangkutan. */
  students: Student[];
  asal?: AttendanceSession;
}

/**
 * Sinkronisasi dijalankan BERURUTAN (antrian) dan digabung per sesi: ketukan
 * beruntun hanya menulis kondisi terbaru, dan tidak bisa membuat agenda ganda
 * walaupun cache jurnal belum pernah dimuat.
 */
export function useJournalSync(teacherName: string, classes: ClassRoom[]) {
  const { scope, repo } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';

  const latest = useRef({ teacherName, classes, scope: s, repo });
  useEffect(() => {
    latest.current = { teacherName, classes, scope: s, repo };
  }, [teacherName, classes, s, repo]);

  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(new Map<string, JournalSyncRequest>());
  const asalTertunda = useRef(new Map<string, AttendanceSession>());
  const gagal = useRef(0);

  const run = useCallback(
    async (req: JournalSyncRequest) => {
      const { teacherName: teacher, classes: classList, scope: sc, repo: r } = latest.current;
      if (!r) return;
      const key = queryKeys.journals(sc);
      const { session } = req;
      const asal = asalTertunda.current.get(session.id) ?? req.asal;
      if (asal) asalTertunda.current.set(session.id, asal);

      const journals = await queryClient.ensureQueryData({
        queryKey: key,
        queryFn: () => r.journals.list(),
      });

      const note = buildAttendanceNote(
        req.students.filter((st) => st.classId === session.classId),
        req.records.filter((rec) => rec.sessionId === session.id)
      );
      const sesiKelas = sesiJalur(queryClient.getQueryData<AttendanceSession[]>(queryKeys.sessions(sc, session.classId)) ?? [], 'mapel');
      const existing = findJournalForSession(journals, session, asal, sesiKelas);

      if (existing) {
        const updated = mergeSessionIntoJournal(existing, session, note, asal);
        if (jurnalSama(existing, updated)) {
          asalTertunda.current.delete(session.id);
          return;
        }
        queryClient.setQueryData<JournalEntry[]>(key, (prev) =>
          (prev ?? []).map((j) => (j.id === updated.id ? updated : j))
        );
        try {
          await r.journals.update(updated);
          asalTertunda.current.delete(session.id);
        } catch (err) {
          gagal.current++;
          console.warn('[useJournalSync] Gagal memperbarui agenda:', err);
          queryClient.invalidateQueries({ queryKey: key });
          if (asal) showToast('Agenda belum ikut berubah', 'Pertemuan sudah tersimpan, tetapi agendanya belum. Tekan "Ambil dari presensi" di menu Jurnal saat sambungan pulih.');
        }
        return;
      }

      const cls = classList.find((c) => c.id === session.classId);
      const entry = createJournalFromSession(session.id, session, cls, teacher, note);
      // Masuk cache lebih dulu agar sinkronisasi berikutnya menemukan agenda ini.
      queryClient.setQueryData<JournalEntry[]>(key, (prev) => [entry, ...(prev ?? [])]);
      try {
        const created = await r.journals.create(entry);
        queryClient.setQueryData<JournalEntry[]>(key, (prev) =>
          (prev ?? []).map((j) => (j.id === entry.id ? created : j))
        );
        asalTertunda.current.delete(session.id);
      } catch (err) {
        gagal.current++;
        console.warn('[useJournalSync] Gagal membuat agenda:', err);
        queryClient.setQueryData<JournalEntry[]>(key, (prev) =>
          (prev ?? []).filter((j) => j.id !== entry.id)
        );
        queryClient.invalidateQueries({ queryKey: key });
        showToast('Agenda Belum Tersinkron', 'Agenda mengajar otomatis tidak tersimpan ke database cloud.');
      }
    },
    [queryClient, showToast]
  );

  const enqueue = useCallback(
    (req: JournalSyncRequest): Promise<void> => {
      pending.current.set(req.session.id, { ...req, asal: pending.current.get(req.session.id)?.asal ?? req.asal });
      queue.current = queue.current.then(async () => {
        const next = pending.current.get(req.session.id);
        if (!next) return;
        pending.current.delete(req.session.id);
        try {
          await run(next);
        } catch (err) {
          gagal.current++;
          console.warn('[useJournalSync] Sinkronisasi gagal:', err);
        }
      });
      return queue.current;
    },
    [run]
  );

  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const waiting = useRef(new Map<string, JournalSyncRequest>());
  const resolvers = useRef(new Map<string, (() => void)[]>());

  const release = useCallback(
    (sessionId: string): Promise<void> => {
      const timer = timers.current.get(sessionId);
      if (timer !== undefined) {
        clearTimeout(timer);
        timers.current.delete(sessionId);
      }
      const req = waiting.current.get(sessionId);
      waiting.current.delete(sessionId);
      const done = resolvers.current.get(sessionId) ?? [];
      resolvers.current.delete(sessionId);
      const finish = () => done.forEach((fn) => fn());
      if (!req) {
        finish();
        return Promise.resolve();
      }
      const promise = enqueue(req);
      promise.then(finish, finish);
      return promise;
    },
    [enqueue]
  );

  const syncSession = useCallback(
    (req: JournalSyncRequest, options?: { immediate?: boolean }): Promise<void> => {
      if (jalurSesi(req.session) !== 'mapel') return Promise.resolve();
      const sessionId = req.session.id;
      waiting.current.set(sessionId, { ...req, asal: waiting.current.get(sessionId)?.asal ?? req.asal });
      if (options?.immediate) return release(sessionId);

      const existing = timers.current.get(sessionId);
      if (existing !== undefined) clearTimeout(existing);
      return new Promise<void>((resolve) => {
        const list = resolvers.current.get(sessionId) ?? [];
        list.push(resolve);
        resolvers.current.set(sessionId, list);
        timers.current.set(
          sessionId,
          setTimeout(() => {
            void release(sessionId);
          }, JOURNAL_SYNC_DELAY_MS)
        );
      });
    },
    [release]
  );

  const releaseRef = useRef(release);
  useEffect(() => {
    releaseRef.current = release;
  }, [release]);

  useEffect(() => {
    const flushAll = () => {
      Array.from(waiting.current.keys()).forEach((id) => {
        void releaseRef.current(id);
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushAll();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushAll);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushAll);
      flushAll();
    };
  }, []);

  /** Sinkronkan seluruh sesi di SEMUA kelas (aksi manual dari tab Jurnal). */
  const syncAllClasses = useCallback(async () => {
    const { classes: classList, scope: sc, repo: r } = latest.current;
    if (!r) return 0;
    gagal.current = 0;
    for (const cls of classList) {
      const [students, semuaSesi] = await Promise.all([
        queryClient.ensureQueryData({
          queryKey: queryKeys.students(sc, cls.id),
          queryFn: () => r.students.listByClass(cls.id),
        }),
        queryClient.ensureQueryData({
          queryKey: queryKeys.sessions(sc, cls.id),
          queryFn: () => r.sessions.listByClass(cls.id),
        }),
      ]);
      const sessions = sesiJalur(semuaSesi, 'mapel');
      if (!sessions.length) continue;
      const records = await queryClient.ensureQueryData({
        queryKey: queryKeys.classRecords(sc, cls.id, 'mapel'),
        queryFn: () => r.records.listBySessions(sessions.map((x) => x.id)),
      });
      sessions.forEach((session) => {
        void syncSession({ session, records, students }, { immediate: true });
      });
    }
    await queue.current;
    return gagal.current;
  }, [queryClient, syncSession]);

  const hapusAgendaSesi = useCallback(
    async (session: AttendanceSession, sesiKelas: AttendanceSession[]): Promise<'dihapus' | 'disimpan' | 'tidak-ada' | 'gagal'> => {
      if (jalurSesi(session) !== 'mapel') return 'tidak-ada';
      const id = session.id;
      const timer = timers.current.get(id);
      if (timer !== undefined) clearTimeout(timer);
      timers.current.delete(id);
      waiting.current.delete(id);
      pending.current.delete(id);
      asalTertunda.current.delete(id);
      (resolvers.current.get(id) ?? []).forEach((fn) => fn());
      resolvers.current.delete(id);
      await queue.current;
      const { scope: sc, repo: r } = latest.current;
      if (!r) return 'tidak-ada';
      const key = queryKeys.journals(sc);
      try {
        const journals = await queryClient.ensureQueryData({ queryKey: key, queryFn: () => r.journals.list() });
        const agenda = findJournalForSession(journals, session, undefined, sesiJalur(sesiKelas, 'mapel'));
        if (!agenda) return 'tidak-ada';
        if (!jurnalOtomatisMurni(agenda, session)) return 'disimpan';
        await r.journals.remove(agenda.id);
        queryClient.setQueryData<JournalEntry[]>(key, (prev) => (prev ?? []).filter((j) => j.id !== agenda.id));
        return 'dihapus';
      } catch (err) {
        console.warn('[useJournalSync] Gagal menghapus agenda:', err);
        return 'gagal';
      }
    },
    [queryClient]
  );

  const syncSessionId = useCallback(async (classId: string, sessionId: string) => {
    const { scope: sc, repo: r } = latest.current;
    if (!r || waiting.current.has(sessionId)) return;
    const [students, sessions, records] = await Promise.all([
      queryClient.ensureQueryData({ queryKey: queryKeys.students(sc, classId), queryFn: () => r.students.listByClass(classId) }),
      queryClient.ensureQueryData({ queryKey: queryKeys.sessions(sc, classId), queryFn: () => r.sessions.listByClass(classId) }),
      r.records.listBySessions([sessionId]),
    ]);
    const session = sessions.find((x) => x.id === sessionId);
    if (session && !waiting.current.has(sessionId)) await syncSession({ session, records, students }, { immediate: true });
  }, [queryClient, syncSession]);

  return { syncSession, syncAllClasses, syncSessionId, hapusAgendaSesi };
}
