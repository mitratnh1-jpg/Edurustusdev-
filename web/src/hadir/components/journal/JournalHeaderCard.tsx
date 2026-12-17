import React from 'react';
import { FileSpreadsheet, Plus, Printer, RefreshCw } from 'lucide-react';
import { PRI, SEC } from '../common/btn';

interface JournalHeaderCardProps {
  schoolName: string;
  filterClass: string;
  onSaveToCloud?: () => void;
  onSyncAttendance?: () => void;
  onCreate: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  children?: React.ReactNode;
}

export const JournalHeaderCard: React.FC<JournalHeaderCardProps> = ({ schoolName, filterClass, onSyncAttendance, onCreate, onExportCsv, onPrint, children }) => (
  <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm relative overflow-hidden">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-600 mb-1">{filterClass === 'Semua' ? 'Semua kelas' : filterClass}</p>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Jurnal mengajar</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Materi, kegiatan, dan catatan kelas {schoolName}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onCreate()} className={PRI}><Plus className="w-4 h-4" aria-hidden="true" />Catat agenda</button>
        {onSyncAttendance && <button type="button" onClick={onSyncAttendance} className={SEC} title="Ambil agenda dari pertemuan presensi"><RefreshCw className="w-4 h-4" aria-hidden="true" />Ambil dari presensi</button>}
        <button type="button" onClick={onExportCsv} className={SEC}><FileSpreadsheet className="w-4 h-4" aria-hidden="true" />Excel</button>
        <button type="button" onClick={() => onPrint()} className={SEC}><Printer className="w-4 h-4" aria-hidden="true" />Cetak</button>
      </div>
    </div>
    {children}
  </div>
);
