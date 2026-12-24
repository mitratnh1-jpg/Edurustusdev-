import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { createRepository, Repository } from '../services/repository';
import { ambilAntrean, denganAntrean, type Antrean } from '../services/antrean';

export interface DataSource {
  /** userId (Supabase) atau 'demo'; `null` bila belum login. Dipakai sebagai bagian query key. */
  scope: string | null;
  repo: Repository | null;
  antrean: Antrean | null;
  isDemo: boolean;
  userId: string | null;
}

/** Menentukan sumber data aktif (Demo/localStorage atau Supabase) untuk seluruh hook domain. */
export function useDataSource(): DataSource {
  const { userId, isDemoMode } = useAuth();
  return useMemo(() => {
    const scope = isDemoMode ? 'demo' : userId;
    const asli = createRepository({ isDemo: isDemoMode, userId });
    const antrean = scope && asli ? ambilAntrean(scope, asli) : null;
    return {
      scope,
      repo: asli && antrean ? denganAntrean(asli, antrean) : asli,
      antrean,
      isDemo: isDemoMode,
      userId,
    };
  }, [userId, isDemoMode]);
}
