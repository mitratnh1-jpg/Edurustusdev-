import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClassRoom } from '../types';
import { belumTermuat } from '../lib/statusMuat';
import { queryKeys, recordsPrefix } from '../lib/queryKeys';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage, newId, settle } from './mutationUtils';

const EMPTY_CLASSES: ClassRoom[] = [];

export function useClasses() {
  const { scope, repo, antrean } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const s = scope ?? 'anon';
  const listKey = queryKeys.classes(s);

  // Data awal yang selalu dimuat: hanya `classes` (bersama profil).
  const query = useQuery<ClassRoom[]>({
    queryKey: listKey,
    queryFn: () => repo!.classes.list(),
    enabled: Boolean(scope && repo),
    meta: { label: 'daftar kelas' },
  });

  const addMutation = useMutation({
    mutationFn: (input: Omit<ClassRoom, 'id'>) =>
      repo!.classes.create({ ...input, id: newId(), tpTitles: input.tpTitles || {} }),
    onSuccess: (created) => {
      queryClient.setQueryData<ClassRoom[]>(listKey, (prev) => [...(prev ?? []), created]);
      showToast(
        'Rombel Berhasil Ditambahkan',
        `Kelas ${created.nama} siap digunakan. Kelas masih kosong (belum ada murid dan sesi presensi).`
      );
    },
    onError: (err) =>
      showToast('Gagal Menambahkan Rombel', errorMessage(err, 'Tidak dapat menyimpan kelas ke database cloud.')),
  });

  const editMutation = useMutation({
    mutationFn: (cls: ClassRoom) => repo!.classes.update(cls),
    onSuccess: (updated) => {
      queryClient.setQueryData<ClassRoom[]>(listKey, (prev) =>
        (prev ?? []).map((c) => (c.id === updated.id ? updated : c))
      );
      showToast('Rombel Diperbarui', `Informasi kelas ${updated.nama} berhasil disimpan.`);
    },
    onError: (err) =>
      showToast('Gagal Memperbarui Rombel', errorMessage(err, 'Tidak dapat memperbarui data kelas di database cloud.')),
  });

  const deleteMutation = useMutation({
    mutationFn: async (classId: string) => {
      await repo!.classes.remove(classId);
      return classId;
    },
    onSuccess: (classId) => {
      const target = queryClient.getQueryData<ClassRoom[]>(listKey)?.find((c) => c.id === classId);
      queryClient.setQueryData<ClassRoom[]>(listKey, (prev) =>
        (prev ?? []).filter((c) => c.id !== classId)
      );
      antrean?.buang((b) => b.classId === classId);
      // Data turunan kelas ini sudah terhapus (cascade) → buang cache-nya.
      queryClient.removeQueries({ queryKey: queryKeys.students(s, classId) });
      queryClient.removeQueries({ queryKey: queryKeys.sessions(s, classId) });
      queryClient.removeQueries({ queryKey: queryKeys.grades(s, classId) });
      queryClient.removeQueries({ queryKey: queryKeys.finances(s, classId) });
      queryClient.removeQueries({ queryKey: queryKeys.semuaClassRecords(s, classId) });
      queryClient.invalidateQueries({ queryKey: recordsPrefix(s) });
      queryClient.invalidateQueries({ queryKey: queryKeys.journals(s) });
      queryClient.invalidateQueries({ queryKey: queryKeys.schedules(s) });
      queryClient.invalidateQueries({ queryKey: queryKeys.studentCount(s) });
      showToast('Rombel Dihapus', `Kelas ${target?.nama || ''} telah dihapus.`);
    },
    onError: (err) => {
      void queryClient.invalidateQueries();
      showToast('Gagal Menghapus Rombel', errorMessage(err, 'Tidak dapat menghapus kelas dari database cloud.'));
    },
  });

  const addClass = useCallback(
    (input: Omit<ClassRoom, 'id'>) => settle(addMutation.mutateAsync(input)),
    [addMutation.mutateAsync]
  );
  const editClass = useCallback(
    (cls: ClassRoom) => settle(editMutation.mutateAsync(cls)),
    [editMutation.mutateAsync]
  );
  const deleteClassById = useCallback(
    (classId: string) => settle(deleteMutation.mutateAsync(classId)),
    [deleteMutation.mutateAsync]
  );

  const simpanJalur = useCallback(
    async (daftar: ClassRoom[]): Promise<boolean> => {
      try {
        for (const cls of daftar) {
          await repo!.classes.setJalur(cls);
          queryClient.setQueryData<ClassRoom[]>(listKey, (prev) =>
            (prev ?? []).map((c) => (c.id === cls.id ? { ...c, jalur: cls.jalur, bkMurid: cls.bkMurid } : c))
          );
        }
        return true;
      } catch (err) {
        showToast('Jalur absen belum tersimpan', errorMessage(err, 'Periksa sambungan, lalu coba lagi.'));
        return false;
      }
    },
    [repo, queryClient, s, showToast]
  );

  const hitungIsi = useCallback((classId: string) => repo!.classes.countData(classId), [repo]);

  return {
    classes: query.data ?? EMPTY_CLASSES,
    hitungIsi,
    isLoading: query.isLoading,
    gagal: belumTermuat(query),
    addClass,
    editClass,
    simpanJalur,
    deleteClass: deleteClassById,
  };
}
