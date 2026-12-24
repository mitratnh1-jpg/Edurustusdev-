import React from 'react';
import { AttendanceSession } from '../../types';
import { tglPanjang } from '../../../lib/tanggal';

interface NomorKembarProps {
  sessions: AttendanceSession[];
  pertemuanKe: number;
  mapel: string;
  kecuali?: string;
}

export const NomorKembar: React.FC<NomorKembarProps> = ({ sessions, pertemuanKe, mapel, kecuali }) => {
  const kunci = mapel.trim().toLowerCase();
  const kembar = sessions.find(
    (s) => s.id !== kecuali && Number(s.pertemuanKe) === Number(pertemuanKe) && (s.mapel || '').trim().toLowerCase() === kunci
  );
  if (!kembar) return null;
  return (
    <p role="status" className="text-[11px] font-bold text-amber-950 bg-[#fef9c3] border border-[#e5e0da] rounded-xl px-3 py-1.5">
      Pertemuan ke-{pertemuanKe} sudah ada pada {tglPanjang(kembar.tanggal)}. Ganti nomornya bila ini pertemuan yang berbeda.
    </p>
  );
};
