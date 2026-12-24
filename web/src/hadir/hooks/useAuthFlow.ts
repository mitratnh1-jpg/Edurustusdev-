import { useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { queryKeys } from '../lib/queryKeys';
import { useDataSource } from './useDataSource';
import { seedDemoData, cleanupLegacyUserStorage } from '../services/demoStore';
import { TeacherProfile } from '../types';

const KELUAR_MS = 4000;

/** Alur masuk/keluar: login Supabase, mode Demo, dan logout. */
export function useAuthFlow() {
  const { userId, setDemoMode, signOut } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { antrean } = useDataSource();

  // Bersihkan sisa kunci localStorage lama per-pengguna (sekali per pengguna).
  useEffect(() => {
    if (userId) cleanupLegacyUserStorage(userId);
  }, [userId]);

  const handleLoginSuccess = useCallback(
    (user: { id: string; email: string }, profile?: TeacherProfile | null) => {
      // Profil yang sudah dimuat LoginView langsung masuk cache; tidak perlu fetch ulang.
      if (profile) queryClient.setQueryData(queryKeys.profile(user.id), profile);
      showToast('Selamat Datang!', `Berhasil masuk ke Ruang Guru (${user.email})`);
    },
    [queryClient, showToast]
  );

  const handleDemoLogin = useCallback(() => {
    seedDemoData();
    setDemoMode(true);
    showToast('Mode Simulasi', 'Berjalan dengan data contoh lokal; tidak terhubung ke database cloud.');
  }, [setDemoMode, showToast]);

  const handleLogout = useCallback(async () => {
    if (antrean) await Promise.race([antrean.kirim(), new Promise((r) => setTimeout(r, KELUAR_MS))]);
    const sisa = antrean ? antrean.lihat().menunggu + antrean.lihat().ditolak : 0;
    try {
      await signOut();
    } catch (err) {
      console.warn('Logout error:', err);
    }
    showToast('Sesi Berakhir', sisa ? `${sisa} perubahan belum tersimpan. Masuk lagi di perangkat ini untuk mengirimnya.` : 'Anda telah keluar dari akun pendidik secara aman.');
  }, [antrean, signOut, showToast]);

  return { handleLoginSuccess, handleDemoLogin, handleLogout };
}
