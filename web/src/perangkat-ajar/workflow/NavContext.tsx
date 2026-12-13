import { createContext, useContext } from 'react';
import type { Workspace } from './useWorkspace';

export interface NavCtx {
  ws: Workspace;
  /** Dipanggil sebelum pindah langkah (mis. menutup halaman donasi). */
  onBeforeNavigate?: () => void;
}

/** Konteks navigasi: StepNav (bilah bawah) memakainya untuk menampilkan pill langkah tanpa prop tambahan di tiap halaman. */
export const NavContext = createContext<NavCtx | null>(null);
export const useNavCtx = (): NavCtx | null => useContext(NavContext);
