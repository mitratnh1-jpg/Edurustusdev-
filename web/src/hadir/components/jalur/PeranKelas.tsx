import React from 'react';
import { Check } from 'lucide-react';
import type { Jalur } from '../../types';
import { JALUR } from '../../utils/jalur';

interface KartuPeranProps {
  nilai: Jalur[];
  onUbah: (nilai: Jalur[]) => void;
}

export const tukar = (nilai: Jalur[], j: Jalur): Jalur[] =>
  JALUR.map((x) => x.id).filter((x) => (x === j ? !nilai.includes(x) : nilai.includes(x)));

export const KartuPeran: React.FC<KartuPeranProps> = ({ nilai, onUbah }) => (
  <div role="group" aria-label="Peran Anda" className="grid gap-3 sm:grid-cols-3">
    {JALUR.map((j) => {
      const aktif = nilai.includes(j.id);
      return (
        <button
          key={j.id}
          type="button"
          aria-pressed={aktif}
          onClick={() => onUbah(tukar(nilai, j.id))}
          className={`text-left rounded-2xl border p-4 min-h-[44px] cursor-pointer ${aktif ? 'border-[#0369a1] bg-[#f0f9ff]' : 'border-[#e5e0da] bg-white hover:border-[#0369a1]'}`}
        >
          <span className="flex items-center justify-between gap-2">
            <b className="text-sm text-slate-900">{j.nama}</b>
            <span aria-hidden="true" className={`w-6 h-6 shrink-0 rounded-lg border flex items-center justify-center ${aktif ? 'bg-[#0369a1] border-[#0369a1] text-white' : 'bg-white border-slate-400'}`}>
              {aktif && <Check className="w-4 h-4" />}
            </span>
          </span>
          <span className="block text-xs text-slate-600 mt-1">{j.tugas}</span>
        </button>
      );
    })}
  </div>
);

interface PeranKelasProps extends KartuPeranProps {
  nama: string;
  children?: React.ReactNode;
}

export const PeranKelas: React.FC<PeranKelasProps> = ({ nama, nilai, onUbah, children }) => (
  <li className="rounded-2xl border border-[#e5e0da] bg-[#fcfbfa] p-3">
    <p className="text-sm font-bold text-slate-900 break-words">{nama}</p>
    <div role="group" aria-label={`Peran di ${nama}`} className="mt-2 flex flex-wrap gap-2">
      {JALUR.map((j) => {
        const aktif = nilai.includes(j.id);
        return (
          <button
            key={j.id}
            type="button"
            aria-pressed={aktif}
            onClick={() => onUbah(tukar(nilai, j.id))}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer ${aktif ? 'border-[#0369a1] bg-[#0369a1] text-white' : 'border-[#e5e0da] bg-white text-slate-700 hover:bg-[#f4f1ee]'}`}
          >
            {aktif && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
            {j.nama}
          </button>
        );
      })}
    </div>
    {children}
  </li>
);
