import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { GradeRecord } from '../types';
import type { KeadaanAntrean } from '../services/antrean';
import { queryKeys, recordsPrefix } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { replaceGrades } from './useGrades';

const TANPA: KeadaanAntrean = { menunggu: 0, ditolak: 0, tertahan: false, aman: true, pesan: '' };
const diam = () => () => undefined;
const tanpa = () => TANPA;

export function useAntrean() {
  const { antrean } = useDataSource();
  const keadaan = useSyncExternalStore(antrean?.dengar ?? diam, antrean?.lihat ?? tanpa);
  return { antrean, keadaan };
}

export function usePengirimAntrean(syncSessionId: (classId: string, sessionId: string) => Promise<void>) {
  const { antrean, scope, isDemo } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const sinkron = useRef(syncSessionId);
  useEffect(() => { sinkron.current = syncSessionId; }, [syncSessionId]);

  useEffect(() => {
    if (!antrean || !scope) return;
    const lepas = antrean.terima((p) => {
      p.nilai.forEach((g) =>
        queryClient.setQueryData<GradeRecord[]>(queryKeys.grades(scope, g.classId), (lama) =>
          lama ? antrean.tindihNilai(replaceGrades(lama, [g]), g.classId) : lama
        )
      );
      p.sesiLama.forEach((x) => void sinkron.current(x.classId, x.sessionId).catch(() => undefined));
      if (p.dilewati) {
        void queryClient.invalidateQueries({ queryKey: recordsPrefix(scope) });
        void queryClient.invalidateQueries({ queryKey: ['grades', scope] });
        showToast('Isian terbaru dipakai', `${p.dilewati} isian lama tidak dikirim karena sudah diubah dari perangkat lain.`);
      }
    });
    const kirim = () => void antrean.kirim();
    const tutup = (e: BeforeUnloadEvent) => {
      if (isDemo || !antrean.lihat().menunggu) return;
      kirim();
      e.preventDefault();
    };
    antrean.mulai();
    window.addEventListener('online', kirim);
    window.addEventListener('pagehide', kirim);
    window.addEventListener('beforeunload', tutup);
    document.addEventListener('visibilitychange', kirim);
    return () => {
      window.removeEventListener('online', kirim);
      window.removeEventListener('pagehide', kirim);
      window.removeEventListener('beforeunload', tutup);
      document.removeEventListener('visibilitychange', kirim);
      antrean.berhenti();
      lepas();
    };
  }, [antrean, scope, isDemo, queryClient, showToast]);
}
