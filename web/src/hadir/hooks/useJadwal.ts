import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage } from './mutationUtils';
import { urut, type Jadwal } from '../../lib/jadwal';

const EMPTY: Jadwal[] = [];
type Baru = Omit<Jadwal, 'id'>;

export function useJadwal(enabled = true) {
  const { scope, repo } = useDataSource();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const key = queryKeys.schedules(scope ?? 'anon');

  const query = useQuery<Jadwal[]>({
    queryKey: key,
    queryFn: () => repo!.schedules.list(),
    enabled: Boolean(scope && repo && enabled),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    meta: { label: 'jadwal mengajar' },
  });

  const set = (fn: (prev: Jadwal[]) => Jadwal[]) => qc.setQueryData<Jadwal[]>(key, (prev) => urut(fn(prev ?? [])));

  const save = useMutation({
    mutationFn: (j: Baru & { id?: string }) => repo!.schedules.save(j),
    onSuccess: (row) => { set((prev) => (prev.some((x) => x.id === row.id) ? prev.map((x) => (x.id === row.id ? row : x)) : [...prev, row])); showToast('Jadwal tersimpan', `${row.kelas || 'Jadwal'} pukul ${row.mulai.replace(':', '.')} tersimpan.`); },
    onError: (e) => showToast('Jadwal belum tersimpan', errorMessage(e, 'Coba lagi beberapa saat lagi.')),
  });

  const addMany = useMutation({
    mutationFn: async ({ rows, ganti }: { rows: Baru[]; ganti: boolean }) => {
      const lama = ganti ? query.data ?? (await repo!.schedules.list()) : [];
      if (ganti && lama.length) await repo!.schedules.remove(lama.map((x) => x.id));
      try {
        return { rows: await repo!.schedules.addMany(rows), ganti };
      } catch (e) {
        if (ganti && lama.length) await repo!.schedules.addMany(lama.map(({ id: _id, ...x }) => x)).catch(() => undefined);
        throw e;
      }
    },
    onSuccess: ({ rows, ganti }) => { set((prev) => (ganti ? rows : [...prev, ...rows])); showToast('Jadwal tersimpan', `${rows.length} baris jadwal masuk ke Hadir.`); },
    onError: (e) => { qc.invalidateQueries({ queryKey: key }); showToast('Jadwal belum tersimpan', errorMessage(e, 'Coba lagi beberapa saat lagi.')); },
  });

  const remove = useMutation({
    mutationFn: async (ids: string[]) => { await repo!.schedules.remove(ids); return ids; },
    onSuccess: (ids) => { const s = new Set(ids); set((prev) => prev.filter((x) => !s.has(x.id))); showToast('Jadwal dihapus', ids.length > 1 ? `${ids.length} baris jadwal dihapus.` : 'Satu baris jadwal dihapus.'); },
    onError: (e) => showToast('Jadwal belum terhapus', errorMessage(e, 'Coba lagi beberapa saat lagi.')),
  });

  return {
    jadwal: query.data ?? EMPTY,
    isLoading: query.isLoading,
    termuat: query.isSuccess,
    error: query.error instanceof Error ? query.error.message : '',
    simpan: useCallback((j: Baru & { id?: string }) => save.mutateAsync(j).then(() => true, () => false), [save.mutateAsync]),
    tambahBanyak: useCallback((rows: Baru[], ganti: boolean) => addMany.mutateAsync({ rows, ganti }).then(() => true, () => false), [addMany.mutateAsync]),
    hapus: useCallback((ids: string[]) => remove.mutateAsync(ids).then(() => true, () => false), [remove.mutateAsync]),
    sibuk: save.isPending || addMany.isPending || remove.isPending,
  };
}
