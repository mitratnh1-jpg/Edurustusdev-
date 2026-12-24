import React from 'react';
import type { ClassRoom } from '../../types';
import { HARI, hariDari, jadwalHari, rentang, status, type Jadwal } from '../../../lib/jadwal';

interface Props {
  jadwal: Jadwal[];
  classes: ClassRoom[];
  onMulai: (j: Jadwal) => void;
  onLihat: () => void;
}

export const JadwalHariIni: React.FC<Props> = ({ jadwal, classes, onMulai, onLihat }) => {
  const now = new Date();
  const list = jadwalHari(jadwal, hariDari(now));
  if (!list.length) return null;
  const ada = new Set(classes.map((c) => c.id));
  return (
    <section aria-labelledby="jhi-judul" className="mb-4 bg-white rounded-2xl border border-[#e5e0da] p-3 sm:p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="jhi-judul" className="text-sm font-bold text-slate-900">Jadwal hari ini, {HARI[hariDari(now)]}</h2>
        <button type="button" onClick={onLihat} className="text-xs font-bold text-sky-800 underline cursor-pointer">Lihat jadwal mingguan</button>
      </div>
      <ul tabIndex={0} aria-label="Daftar jadwal hari ini" className="mt-2 flex gap-2 overflow-x-auto pb-1 snap-x">
        {list.map((j) => {
          const st = status(j, now), bisa = !!j.classId && ada.has(j.classId) && st !== 'selesai';
          return (
            <li key={j.id} className={`snap-start shrink-0 w-[12.5rem] rounded-2xl border p-2.5 ${st === 'berlangsung' ? 'border-[#0369a1] bg-[#f0f9ff]' : st === 'selesai' ? 'border-[#e5e0da] bg-[#f4f1ee]' : 'border-[#e5e0da] bg-[#fcfbfa]'}`}>
              <p className="font-mono text-xs font-bold text-slate-900">{rentang(j)}</p>
              <p className="text-sm font-bold text-slate-900 truncate" title={j.kelas}>{j.kelas}</p>
              <p className="text-[11px] text-slate-600 truncate" title={j.mapel}>{j.mapel || '-'}{j.ruang ? ` · ${j.ruang}` : ''}</p>
              {bisa ? (
                <button type="button" onClick={() => onMulai(j)} className="mt-2 w-full px-3 py-1.5 rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white text-xs font-bold cursor-pointer">Mulai presensi</button>
              ) : (
                <p className="mt-2 text-xs font-bold text-slate-600">{st === 'selesai' ? 'Selesai' : 'Kelas belum ada di Hadir'}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
