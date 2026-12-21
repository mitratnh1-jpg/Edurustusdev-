import { useEffect } from 'react';

let aktif = 0;

export function useHideAssistant() {
  useEffect(() => {
    aktif += 1;
    document.documentElement.classList.add('gs-playing');
    return () => {
      aktif = Math.max(0, aktif - 1);
      if (aktif === 0) document.documentElement.classList.remove('gs-playing');
    };
  }, []);
}
