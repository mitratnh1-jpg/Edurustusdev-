import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tglPanjang } from '../../../lib/tanggal';
import { geserHari, pekanDari } from '../../utils/jalur';

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const PANAH = 'w-10 h-10 shrink-0 rounded-xl border border-[#e5e0da] bg-white text-slate-800 hover:bg-[#f4f1ee] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

interface Props {
  tanggal: string;
  hariIni: string;
  terisi: Set<string>;
  onPilih: (tanggal: string) => void;
}

export const PekanAbsen: React.FC<Props> = ({ tanggal, hariIni, terisi, onPilih }) => {
  const pekan = pekanDari(tanggal);
  const maju = geserHari(tanggal, 7);
  return (
    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onPilih(geserHari(tanggal, -7))} aria-label="Pekan sebelumnya" className={PANAH}><ChevronLeft className="w-4 h-4" aria-hidden="true" /></button>
        <input
          type="date"
          aria-label="Tanggal absen"
          value={tanggal}
          max={hariIni}
          onChange={(e) => { if (e.target.value && e.target.value <= hariIni) onPilih(e.target.value); }}
          className="flex-1 min-w-0 max-w-[12rem] px-3 h-10 rounded-xl border border-[#e5e0da] bg-[#f4f1ee] text-[16px] sm:text-xs font-bold text-slate-900"
        />
        <button type="button" onClick={() => onPilih(maju > hariIni ? hariIni : maju)} disabled={pekan[6] >= hariIni} aria-label="Pekan berikutnya" className={PANAH}><ChevronRight className="w-4 h-4" aria-hidden="true" /></button>
        {tanggal !== hariIni && <button type="button" onClick={() => onPilih(hariIni)} className="min-h-[40px] px-2 text-xs font-bold text-sky-800 underline cursor-pointer">Hari ini</button>}
      </div>
      <ul className="grid grid-cols-7 gap-1 sm:gap-2">
        {pekan.map((t, i) => {
          const sudah = terisi.has(t);
          return (
            <li key={t}>
              <button
                type="button"
                disabled={t > hariIni}
                aria-pressed={t === tanggal}
                aria-label={`${tglPanjang(t, true)}, ${sudah ? 'sudah diabsen' : 'belum diabsen'}`}
                onClick={() => onPilih(t)}
                className={`w-full rounded-xl border py-1.5 text-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${t === tanggal ? 'border-[#0369a1] bg-[#0369a1] text-white' : sudah ? 'border-emerald-300 bg-[#dcfce7] text-slate-900' : 'border-[#e5e0da] bg-white text-slate-800'}`}
              >
                <span className="block text-[11px] font-bold">{HARI[i]}</span>
                <span className="block text-sm font-mono font-bold">{Number(t.slice(8))}</span>
                <span aria-hidden="true" className="block text-[11px] leading-none h-3">{sudah ? '✓' : ''}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
