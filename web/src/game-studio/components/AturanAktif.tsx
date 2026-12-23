import { useEffect, type ReactNode } from 'react';
import { pasangAturan } from '../aturanGuru';
import type { GameConfig } from '../types';

export function AturanAktif({ aturan, children }: { aturan: GameConfig['aturan']; children: ReactNode }) {
  const a = pasangAturan(aturan);
  useEffect(() => {
    const kelas = document.documentElement.classList;
    kelas.toggle('gs-teks-besar', a.teksBesar);
    kelas.toggle('gs-kurangi-gerak', a.kurangiGerak);
    return () => kelas.remove('gs-teks-besar', 'gs-kurangi-gerak');
  }, [a.teksBesar, a.kurangiGerak]);
  useEffect(() => {
    pasangAturan(aturan);
    return () => {
      pasangAturan(null);
    };
  }, [aturan]);
  return <>{children}</>;
}
