import React from 'react';
import { X, CalendarClock, CalendarCheck, FileSpreadsheet, Users, BookOpen, Wallet, BarChart3, RefreshCw, Download, LogOut, User, Award, AlertTriangle, QrCode } from 'lucide-react';
import { ActiveTab, ClassRoom, TeacherProfile } from '../types';
import { modePro } from '../utils/logoUpload';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  activeClass?: ClassRoom | null;
  onSwitchClass?: () => void;
  onOpenClassManagement?: () => void;
  onOpenParentLink?: () => void;
  onRefreshData: () => void;
  onDownloadBackup: () => void;
  teacher: TeacherProfile;
  schoolName: string;
  onLogout?: () => void;
}

const MENU: { id: ActiveTab; label: string; sub: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'presensi', label: 'Presensi', sub: 'Kehadiran harian', Icon: CalendarCheck },
  { id: 'jadwal', label: 'Jadwal mengajar', sub: 'Isi manual atau tempel', Icon: CalendarClock },
  { id: 'penilaian', label: 'Nilai', sub: 'Formatif, STS, SAS, deskripsi', Icon: Award },
  { id: 'jurnal', label: 'Jurnal mengajar', sub: 'Agenda tiap pertemuan', Icon: BookOpen },
  { id: 'murid', label: 'Murid', sub: 'Daftar murid kelas', Icon: Users },
  { id: 'rekap', label: 'Rekap presensi', sub: 'Bulanan dan semester', Icon: FileSpreadsheet },
  { id: 'keuangan', label: 'Kas dan tabungan', sub: 'Buku kas kelas', Icon: Wallet },
  { id: 'statistik', label: 'Statistik', sub: 'Ringkasan kelas', Icon: BarChart3 },
  { id: 'risiko', label: 'Murid perlu perhatian', sub: 'Kehadiran dan nilai rendah', Icon: AlertTriangle },
];

export const Drawer: React.FC<DrawerProps> = ({ isOpen, onClose, activeTab, onSelectTab, activeClass, onOpenParentLink, onRefreshData, onDownloadBackup, teacher, onLogout }) => {
  if (!isOpen) return null;
  const go = (t: ActiveTab) => { onSelectTab(t); onClose(); };
  const act = (f?: () => void) => () => { onClose(); f?.(); };
  const row = 'w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 cursor-pointer transition-colors';
  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu Hadir">
      <div className="fixed inset-0 bg-slate-950/50" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-xs sm:max-w-sm bg-white text-slate-900 h-full flex flex-col z-10 shadow-xl">
        <div className="px-4 py-3 border-b border-[#e5e0da] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-[15px] leading-tight">Hadir</p>
            <p className="text-[11px] text-slate-500 truncate">{activeClass ? `${activeClass.nama} · ${activeClass.mapel}` : 'Belum ada kelas'}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer" aria-label="Tutup menu">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-2" aria-label="Halaman Hadir">
          {MENU.map(({ id, label, sub, Icon }) => {
            const on = activeTab === id;
            return (
              <button key={id} type="button" onClick={() => go(id)} aria-current={on ? 'page' : undefined} className={`${row} ${on ? 'bg-[#e0f2fe] text-sky-950' : 'hover:bg-[#f4f1ee]'}`}>
                <Icon className={`w-5 h-5 shrink-0 ${on ? 'text-[#0369a1]' : 'text-slate-500'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-tight">{label}</span>
                  <span className="block text-[11px] text-slate-500 truncate">{sub}</span>
                </span>
              </button>
            );
          })}
          <div className="mt-2 pt-2 border-t border-[#e5e0da]">
            {onOpenParentLink && <button type="button" onClick={act(onOpenParentLink)} className={`${row} hover:bg-[#f4f1ee]`}><QrCode className="w-5 h-5 text-slate-500 shrink-0" /><span className="text-sm font-bold">Tautan wali murid</span></button>}
            <button type="button" onClick={() => go('profil')} aria-current={activeTab === 'profil' ? 'page' : undefined} className={`${row} ${activeTab === 'profil' ? 'bg-[#e0f2fe]' : 'hover:bg-[#f4f1ee]'}`}><User className="w-5 h-5 text-slate-500 shrink-0" /><span className="min-w-0"><span className="block text-sm font-bold leading-tight">Profil dan kop cetak</span><span className="block text-[11px] text-slate-500 truncate">{teacher.name}</span></span></button>
            <button type="button" onClick={act(onRefreshData)} className={`${row} hover:bg-[#f4f1ee]`}><RefreshCw className="w-5 h-5 text-slate-500 shrink-0" /><span className="text-sm font-bold">Muat ulang data</span></button>
            <button type="button" onClick={act(onDownloadBackup)} className={`${row} hover:bg-[#f4f1ee]`}><Download className="w-5 h-5 text-slate-500 shrink-0" /><span className="text-sm font-bold">Unduh cadangan (JSON)</span></button>
          </div>
        </nav>
        {onLogout && !modePro() && (
          <div className="p-3 border-t border-[#e5e0da]">
            <button type="button" onClick={() => { if (window.confirm('Keluar dari Hadir di perangkat ini? Data tetap tersimpan di cloud.')) act(onLogout)(); }} className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer">
              <LogOut className="w-4 h-4" aria-hidden="true" />Keluar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
