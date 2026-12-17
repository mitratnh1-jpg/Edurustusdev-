import React from 'react';
import { Send } from 'lucide-react';
import { AttendanceSession, Student } from '../../types';
import { AttendanceMetrics } from './attendanceMetrics';

interface AttendanceSummaryCardsProps {
  activeSession: AttendanceSession;
  classStudents: Student[];
  metrics: AttendanceMetrics;
  copyFeedback: boolean;
  onEditSession?: () => void;
  onCopyReport: () => void;
  onSetAllHadir?: () => void;
}

/** Banner sesi aktif + distribusi kehadiran. */
export const AttendanceSummaryCards: React.FC<AttendanceSummaryCardsProps> = ({
  activeSession,
  classStudents,
  metrics,
  onCopyReport,
}) => (
  <div>
    <div className="bg-white border border-[#e5e0da] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-mono font-bold text-slate-700 uppercase tracking-wider">
          DISTRIBUSI KEHADIRAN
        </span>
        <span className="text-xs font-bold text-slate-600 font-mono">
          Total: {classStudents.length} murid
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 my-3">
        <div className="bg-[#dcfce7] border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-emerald-900">HADIR</span>
          <p className="text-xl font-bold text-slate-900 font-mono">{metrics.hadir}</p>
        </div>
        <div className="bg-[#fef9c3] border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-amber-900">SAKIT</span>
          <p className="text-xl font-bold text-amber-950 font-mono">{metrics.sakit}</p>
        </div>
        <div className="bg-[#ffedd5] border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-orange-900">IZIN</span>
          <p className="text-xl font-bold text-orange-950 font-mono">{metrics.izin}</p>
        </div>
        <div className="bg-[#fee2e2] border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-rose-900">ALPA</span>
          <p className="text-xl font-bold text-rose-950 font-mono">{metrics.alpa}</p>
        </div>
        <div className="bg-[#ede9fe] border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-indigo-900">DISPEN</span>
          <p className="text-xl font-bold text-indigo-950 font-mono">{metrics.dispen}</p>
        </div>
        <div className="bg-slate-100 border border-[#e5e0da] rounded-2xl p-2 text-center shadow-sm">
          <span className="text-[10px] font-bold text-slate-700">KOSONG</span>
          <p className="text-xl font-bold text-slate-900 font-mono">{metrics.belumDiisi}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
        <span className="font-bold text-slate-700">
          Persentase Hadir: <span className="font-bold text-emerald-700 font-mono">{metrics.percentage}%</span>
        </span>
        <button
          type="button"
          onClick={onCopyReport}
          className="px-3 py-1.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          title="Kirim rekap presensi pertemuan ini lewat WhatsApp"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kirim WA</span>
        </button>
      </div>
    </div>
  </div>
);
