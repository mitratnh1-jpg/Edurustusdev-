import React from 'react';
import { FileSpreadsheet, Plus, Printer } from 'lucide-react';
import { ClassRoom } from '../../types';
import { PRI, SEC } from '../common/btn';

interface AttendanceHeaderCardProps {
  activeClass: ClassRoom;
  schoolName: string;
  onSaveToCloud?: () => void;
  onOpenParentLink?: () => void;
  onCreateSession: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  children?: React.ReactNode;
}

export const AttendanceHeaderCard: React.FC<AttendanceHeaderCardProps> = ({ activeClass, schoolName, onCreateSession, onExportCsv, onPrint, children }) => (
  <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm relative overflow-visible z-20">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-600 mb-1">{activeClass.nama} · {activeClass.tahunAjaran} ({activeClass.semester})</p>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Presensi</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{schoolName} · tersimpan otomatis dan tercatat di jurnal mengajar</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onCreateSession} className={PRI}><Plus className="w-4 h-4" aria-hidden="true" />Pertemuan baru</button>
        <button type="button" onClick={onExportCsv} className={SEC}><FileSpreadsheet className="w-4 h-4" aria-hidden="true" />Excel</button>
        <button type="button" onClick={() => onPrint()} className={SEC}><Printer className="w-4 h-4" aria-hidden="true" />Cetak</button>
      </div>
    </div>
    {children}
  </div>
);
