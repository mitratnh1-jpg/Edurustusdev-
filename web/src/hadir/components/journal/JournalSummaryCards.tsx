import React from 'react';
import { JournalEntry } from '../../types';
import { materiKosong } from '../../services/journalSync';

interface JournalSummaryCardsProps {
  filteredJournals: JournalEntry[];
}

export const JournalSummaryCards: React.FC<JournalSummaryCardsProps> = ({ filteredJournals }) => {
  const kelas = new Set(filteredJournals.map((j) => j.classId || j.className)).size;
  const catatan = filteredJournals.filter((j) => (j.absensiCatatan || '').trim()).length;
  const materi = filteredJournals.filter((j) => !materiKosong(j.materiKegiatan)).length;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100">
      <div className="bg-[#f4f1ee] rounded-2xl p-3 border border-[#e5e0da] shadow-sm">
        <span className="text-[10px] font-mono font-bold text-slate-700 uppercase tracking-wider">
          TOTAL AGENDA
        </span>
        <p className="text-2xl font-bold text-slate-950 font-mono mt-0.5">
          {filteredJournals.length}
        </p>
        <span className="text-[10px] font-bold text-slate-500">pertemuan KBM</span>
      </div>

      <div className="bg-[#e0f2fe] rounded-2xl p-3 border border-[#e5e0da] shadow-sm">
        <span className="text-[10px] font-mono font-bold text-sky-950 uppercase tracking-wider">
          KELAS TERCATAT
        </span>
        <p className="text-2xl font-bold text-slate-950 font-mono mt-0.5">
          {kelas}
        </p>
        <span className="text-[10px] font-bold text-sky-800">punya agenda</span>
      </div>

      <div className="bg-[#dcfce7] rounded-2xl p-3 border border-[#e5e0da] shadow-sm">
        <span className="text-[10px] font-mono font-bold text-slate-900 uppercase tracking-wider">
          CATATAN PRESENSI
        </span>
        <p className="text-2xl font-bold text-slate-900 font-mono mt-0.5">
          {catatan}/{filteredJournals.length}
        </p>
        <span className="text-[10px] font-bold text-emerald-800">agenda sudah berisi catatan</span>
      </div>

      <div className="bg-[#ffedd5] rounded-2xl p-3 border border-[#e5e0da] shadow-sm">
        <span className="text-[10px] font-mono font-bold text-orange-950 uppercase tracking-wider">
          MATERI TERISI
        </span>
        <p className="text-2xl font-bold text-slate-950 font-mono mt-0.5">
          {materi}/{filteredJournals.length}
        </p>
        <span className="text-[10px] font-bold text-orange-800">sisanya masih teks bawaan</span>
      </div>
    </div>
  );
};
