import React from 'react';
import { Settings2 } from 'lucide-react';
import type { ClassRoom, Jalur } from '../../types';
import { JALUR, punyaJalur, ringkas } from '../../utils/jalur';

interface Props {
  classes: ClassRoom[];
  activeClass: ClassRoom | null;
  jalur: Jalur;
  onPilih: (j: Jalur) => void;
  onPilihKelas: (cls: ClassRoom) => void;
  onAtur: () => void;
}

export const PilihJalur: React.FC<Props> = ({ classes, activeClass, jalur, onPilih, onPilihKelas, onAtur }) => {
  const dipegang = JALUR.map((j) => ({ ...j, kelas: classes.filter((c) => punyaJalur(c, j.id)) })).filter((j) => j.kelas.length);
  const kelas = ringkas(jalur) ? dipegang.find((j) => j.id === jalur)?.kelas ?? [] : [];
  return (
    <section aria-label="Peran absen" className="mb-4 bg-white rounded-2xl border border-[#e5e0da] p-3 sm:p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Absen sebagai</h2>
        <button type="button" onClick={onAtur} className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-bold text-sky-800 underline cursor-pointer">
          <Settings2 className="w-4 h-4" aria-hidden="true" />Atur peran
        </button>
      </div>
      <div role="group" aria-label="Pilih peran absen" className="mt-2 flex gap-2">
        {dipegang.map((j) => (
          <button
            key={j.id}
            type="button"
            aria-pressed={jalur === j.id}
            onClick={() => onPilih(j.id)}
            className={`flex-1 min-w-0 rounded-2xl border px-2 sm:px-3 py-2 text-left cursor-pointer ${jalur === j.id ? 'border-[#0369a1] bg-[#0369a1] text-white' : 'border-[#e5e0da] bg-white text-slate-900 hover:bg-[#f4f1ee]'}`}
          >
            <span className="block text-xs sm:text-sm font-bold">{j.nama}</span>
            <span className={`block text-[11px] truncate ${jalur === j.id ? 'text-sky-50' : 'text-slate-600'}`}>
              {j.kelas.length === 1 ? j.kelas[0].nama : `${j.kelas.length} kelas`}
            </span>
          </button>
        ))}
      </div>
      {kelas.length > 1 && (
        <ul aria-label="Kelas pada peran ini" className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {kelas.map((c) => (
            <li key={c.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={c.id === activeClass?.id}
                onClick={() => onPilihKelas(c)}
                className={`px-3 min-h-[36px] rounded-xl border text-xs font-bold cursor-pointer ${c.id === activeClass?.id ? 'border-[#0369a1] bg-[#f0f9ff] text-sky-950' : 'border-[#e5e0da] bg-white text-slate-700'}`}
              >
                {c.nama}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
