import { type ReactNode, useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { bisaLayarPenuh, keluarLayarPenuh, masukLayarPenuh, sedangLayarPenuh } from '../layarPenuh';

const TUNGGU_LAYAR_PENUH_MS = 1200;

interface FullscreenGuardProps {
  children: (held: boolean) => ReactNode;
}

export function FullscreenGuard({ children }: FullscreenGuardProps) {
  const didukung = bisaLayarPenuh();
  const [penuh, setPenuh] = useState(true);

  useEffect(() => {
    if (!didukung) return;
    const cek = () => setPenuh(sedangLayarPenuh());
    document.addEventListener('fullscreenchange', cek);
    document.addEventListener('webkitfullscreenchange', cek);
    const tunggu = window.setTimeout(cek, TUNGGU_LAYAR_PENUH_MS);
    return () => {
      window.clearTimeout(tunggu);
      document.removeEventListener('fullscreenchange', cek);
      document.removeEventListener('webkitfullscreenchange', cek);
      keluarLayarPenuh();
    };
  }, [didukung]);

  const tahan = didukung && !penuh;
  return (
    <>
      {children(tahan)}
      {tahan && (
        <div className="fixed inset-0 z-[120] bg-slate-950/90 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="gs-fs-title">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#e5e0da] p-5 text-center space-y-3 shadow-2xl gs-pop">
            <h2 id="gs-fs-title" className="text-lg font-extrabold text-[#080b14]">Layar penuh wajib</h2>
            <p className="text-sm text-zinc-700">Saat mengerjakan, game harus tampil di layar penuh. Permainan dijeda sampai kamu kembali.</p>
            <button type="button" onClick={masukLayarPenuh} className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2">
              <Maximize2 className="w-4 h-4" />
              <span>Lanjutkan di layar penuh</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
