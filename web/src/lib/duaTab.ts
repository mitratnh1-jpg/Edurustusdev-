export interface DuaTab {
  buka: (kunci: string, isi: string, simpan: () => void) => void;
  ditahan: (kunci: string) => boolean;
  tersimpan: (kunci: string, isi: string) => void;
}

export const duaTab = (): DuaTab | undefined =>
  typeof window === 'undefined' ? undefined : (window as Window & { EDU_TAB?: DuaTab }).EDU_TAB;
