import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage } from './mutationUtils';
import { urut, type Jadwal } from '../../lib/jadwal';

const EMPTY: Jadwal[] = [];
const BATAS_JADWAL = 100;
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
      if (!ganti) return { rows: await repo!.schedules.addMany(rows), ganti };
      const lama = await repo!.schedules.list();
      const idLama = lama.map((x) => x.id);
      if (lama.length + rows.length <= BATAS_JADWAL) {
        const baru = await repo!.schedules.addMany(rows);
        if (!lama.length) return { rows: baru, ganti };
        try {
          await repo!.schedules.remove(idLama);
        } catch {
          const batal = await repo!.schedules.remove(baru.map((x) => x.id)).then(() => true, () => false);
          throw new Error(batal
            ? 'Jadwal lama belum bisa diganti dan tetap utuh. Coba lagi beberapa saat lagi.'
            : 'Jadwal baru sudah masuk, tetapi jadwal lama belum terhapus. Hapus baris yang tidak dipakai, atau coba ganti lagi.');
        }
        return { rows: baru, ganti };
      }
      await repo!.schedules.remove(idLama);
      try {
        return { rows: await repo!.schedules.addMany(rows), ganti };
      } catch (e) {
        const pulih = await repo!.schedules.addMany(lama.map(({ id: _id, ...x }) => x)).then(() => true, () => false);
        if (!pulih) throw new Error('Jadwal baru belum tersimpan dan jadwal lama belum bisa dikembalikan. Tempel ulang jadwal setelah sambungan stabil.');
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
