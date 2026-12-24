import { useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { User } from '@supabase/supabase-js';
import { TeacherProfile } from '../types';
import { queryKeys } from '../lib/queryKeys';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { errorMessage, settle } from './mutationUtils';

/** Profil bawaan bila akun Supabase belum punya baris di tabel `profiles`. */
export function buildDefaultTeacher(user: User | null): TeacherProfile {
  return {
    name: user?.user_metadata?.full_name || '',
    email: user?.email || '',
    nip: '',
    nuptk: '',
    school: '',
    handle: `@${(user?.email?.split('@')[0] || 'guru').toLowerCase()}`,
    phone: '',
    mapelUtama: '',
    bio: '',
  };
}

export function useTeacherProfile() {
  const { user } = useAuth();
  const { scope, repo, isDemo } = useDataSource();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const key = queryKeys.profile(scope ?? 'anon');

  const query = useQuery<TeacherProfile | null>({
    queryKey: key,
    queryFn: () => repo!.profile.get(),
    enabled: Boolean(scope && repo),
    meta: { label: 'profil pendidik' },
  });

  const fallback = useMemo(() => buildDefaultTeacher(user), [user]);
  const teacher: TeacherProfile = query.data ?? fallback;

  const mutation = useMutation({
    mutationFn: (updated: TeacherProfile) => repo!.profile.update(updated),
    onSuccess: ({ profil, belumTersimpan }) => {
      queryClient.setQueryData(key, profil);
      if (belumTersimpan.length) {
        showToast('Profil tersimpan sebagian', `Belum bisa disimpan: ${belumTersimpan.join(', ')}. Database cloud perlu diperbarui admin dulu.`);
      } else {
        showToast('Profil tersimpan', 'Data guru sudah diperbarui.');
      }
    },
    onError: (err) =>
      showToast('Gagal Memperbarui Profil', errorMessage(err, 'Tidak dapat menyimpan profil ke database cloud.')),
  });

  const updateTeacher = useCallback(
    async (updated: TeacherProfile): Promise<TeacherProfile | null> => {
      if (!query.isSuccess) {
        showToast('Profil belum termuat', 'Isian belum disimpan agar data lama tidak tertimpa. Tunggu sebentar, lalu simpan lagi.');
        void query.refetch();
        return null;
      }
      const hasil = await settle(mutation.mutateAsync(updated));
      return hasil && hasil.profil;
    },
    [mutation.mutateAsync, query.isSuccess, query.refetch, showToast]
  );

  return {
    teacher,
    /** Nama sekolah dari database (hanya mode Supabase); dipakai menyinkronkan `schoolName`. */
    remoteSchool: !isDemo ? query.data?.school || null : null,
    isLoading: query.isLoading,
    updateTeacher,
  };
}
