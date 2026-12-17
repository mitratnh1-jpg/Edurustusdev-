import React from 'react';
import { FileSpreadsheet, Printer, Sliders, Sparkles } from 'lucide-react';
import { ClassRoom } from '../../types';
import { PRI, SEC } from '../common/btn';

interface GradebookHeaderProps {
  activeClass: ClassRoom;
  formatifColumns: number;
  onFormatifColumnsChange: (count: number) => void;
  computedStats: {
    classAverage: string;
    tuntasCount: number;
    studentsWithScores: number;
    tuntasPercent: number;
  };
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onGenerateAllDescriptions: () => void;
  onSaveToCloud?: () => void;
  onOpenParentLink?: () => void;
  onPrint: () => void;
  onExport: () => void;
}

export const GradebookHeader: React.FC<GradebookHeaderProps> = ({ activeClass, formatifColumns, computedStats, onToggleSettings, onGenerateAllDescriptions, onPrint, onExport }) => (
  <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm relative overflow-hidden">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-600 mb-1">{activeClass.nama} · KKM {activeClass.kkm} · {formatifColumns} kolom TP</p>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Nilai</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Formatif, STS, SAS, dan deskripsi rapor. Nilai kuis dan lembar kerja masuk otomatis.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onGenerateAllDescriptions} className={PRI}><Sparkles className="w-4 h-4" aria-hidden="true" />Buat deskripsi</button>
        <button type="button" onClick={() => onToggleSettings()} className={SEC}><Sliders className="w-4 h-4" aria-hidden="true" />Atur kolom</button>
        <button type="button" onClick={onExport} className={SEC}><FileSpreadsheet className="w-4 h-4" aria-hidden="true" />Excel</button>
        <button type="button" onClick={() => onPrint()} className={SEC}><Printer className="w-4 h-4" aria-hidden="true" />Cetak</button>
      </div>
    </div>
    <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-3 flex-wrap text-xs">
      <span className="px-3 py-1.5 rounded-2xl bg-[#fef9c3] border border-[#e5e0da] font-bold text-slate-900">Rata-rata <span className="font-mono">{computedStats.classAverage}</span></span>
      <span className="px-3 py-1.5 rounded-2xl bg-[#dcfce7] border border-[#e5e0da] font-bold text-slate-900">Tuntas <span className="font-mono">{computedStats.tuntasCount}/{computedStats.studentsWithScores} ({computedStats.tuntasPercent}%)</span></span>
    </div>
  </div>
);
