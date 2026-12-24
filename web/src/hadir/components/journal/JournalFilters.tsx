import React from 'react';
import { Search } from 'lucide-react';
import { ClassRoom } from '../../types';
import { tglPanjang } from '../../../lib/tanggal';

interface JournalFiltersProps {
  classes: ClassRoom[];
  filterClass: string;
  onFilterClassChange: (value: string) => void;
  pilihanBulan: string[];
  pilihanSemester: string[];
  filterMonth: string;
  onFilterMonthChange: (value: string) => void;
  filterSemester: string;
  onFilterSemesterChange: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

const namaBulan = (b: string) => tglPanjang(`${b}-01`).slice(2);

export const JournalFilters: React.FC<JournalFiltersProps> = ({
  classes,
  filterClass,
  onFilterClassChange,
  pilihanBulan,
  pilihanSemester,
  filterMonth,
  onFilterMonthChange,
  filterSemester,
  onFilterSemesterChange,
  searchQuery,
  onSearchChange,
}) => (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-4 text-xs">
      <div>
        <label htmlFor="jurnal-kelas" className="block text-[11px] font-bold text-slate-700 mb-1">
          FILTER KELAS
        </label>
        <select
          id="jurnal-kelas"
          value={filterClass}
          onChange={(e) => onFilterClassChange(e.target.value)}
          className="w-full px-3 py-1.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold text-slate-900 focus:outline-none"
        >
          <option value="Semua">Semua Kelas</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nama}{classes.some((x) => x.id !== c.id && x.nama === c.nama) ? ` (${c.mapel})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="jurnal-bulan" className="block text-[11px] font-bold text-slate-700 mb-1">
          BULAN KEGIATAN
        </label>
        <select
          id="jurnal-bulan"
          value={filterMonth}
          onChange={(e) => onFilterMonthChange(e.target.value)}
          className="w-full px-3 py-1.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold text-slate-900 focus:outline-none"
        >
          <option value="Semua">Semua Bulan</option>
          {pilihanBulan.map((b) => (
            <option key={b} value={b}>{namaBulan(b)}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="jurnal-semester" className="block text-[11px] font-bold text-slate-700 mb-1">
          SEMESTER
        </label>
        <select
          id="jurnal-semester"
          value={filterSemester}
          onChange={(e) => onFilterSemesterChange(e.target.value)}
          className="w-full px-3 py-1.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold text-slate-900 focus:outline-none"
        >
          <option value="Semua">Semua Semester</option>
          {pilihanSemester.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="jurnal-cari" className="block text-[11px] font-bold text-slate-700 mb-1">
          CARI MATERI TP
        </label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="jurnal-cari"
            type="text"
            placeholder="Kata kunci materi..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-slate-900 font-bold focus:outline-none"
          />
        </div>
      </div>
    </div>
);
