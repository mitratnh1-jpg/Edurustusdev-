import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CloudOff, TriangleAlert } from 'lucide-react';
import { useAntrean } from '../../hooks/useAntrean';
import { DANGER, PRI, SEC } from './btn';

export const PenandaSimpan: React.FC = () => {
  const { antrean, keadaan } = useAntrean();
  const queryClient = useQueryClient();
  const [sibuk, setSibuk] = useState(false);
  const { menunggu, ditolak, tertahan, aman, pesan } = keadaan;
  const belum = tertahan && menunggu > 0;

  const kirim = async () => {
    setSibuk(true);
    try { await antrean?.cobaLagi(); } finally { setSibuk(false); }
  };
  const buang = () => {
    if (!window.confirm(`Buang ${ditolak} perubahan yang ditolak? Isian ini tidak bisa dikembalikan.`)) return;
    antrean?.buang((b) => Boolean(b.tolak));
    void queryClient.invalidateQueries();
  };

  return (
    <div role="status" className={belum || ditolak ? 'sticky bottom-3 z-40 px-3 pb-1 print:hidden' : 'sr-only'}>
      {(belum || ditolak > 0) && (
        <div className="max-w-xl mx-auto bg-[#fef9c3] text-amber-950 border border-amber-300 rounded-2xl shadow-lg px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          {belum ? <CloudOff className="w-5 h-5 shrink-0" aria-hidden="true" /> : <TriangleAlert className="w-5 h-5 shrink-0" aria-hidden="true" />}
          <div className="flex-1 min-w-[180px]">
            <p className="text-sm font-bold">{belum ? `${menunggu} perubahan belum tersimpan` : `${ditolak} perubahan ditolak`}</p>
            <p className="text-xs">
              {belum
                ? aman
                  ? 'Isian aman di perangkat ini dan dikirim lagi otomatis saat tersambung.'
                  : 'Jangan tutup halaman ini sampai isian terkirim.'
                : pesan}
            </p>
          </div>
          <button type="button" onClick={kirim} disabled={sibuk} className={belum ? PRI : SEC}>{sibuk ? 'Mengirim…' : 'Coba kirim lagi'}</button>
          {!belum && <button type="button" onClick={buang} className={DANGER}>Buang</button>}
        </div>
      )}
    </div>
  );
};
