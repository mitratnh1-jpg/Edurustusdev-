import React, { useState } from 'react';
import {
  ChevronDown,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { ClassRoom } from '../types';


interface NavbarProps {
  onOpenDrawer: () => void;
  classes: ClassRoom[];
  activeClass?: ClassRoom | null;
  onSelectClass: (cls: ClassRoom) => void;
  onOpenClassManagement?: () => void;
  siap?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenDrawer,
  classes,
  activeClass,
  onSelectClass,
  onOpenClassManagement,
  siap = true,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="eh-top">
      <div className="eh-nav">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <span className="eh-app"><b>Hadir</b><small>Presensi dan nilai</small></span>
          <a className="eh-tier eh-free" href="/akun/?next=%2Ftools%2Fhadir%2F" title="Versi Free mandiri. Lihat paket PRO terintegrasi" aria-label="Versi Free. Lihat paket PRO">FREE</a>
          <span className="eh-sp" aria-hidden="true" />
        <div className="eh-acts">
        <div className="relative shrink-0">
          <button
            onClick={() => {
              if (classes.length === 0 && onOpenClassManagement) {
                onOpenClassManagement();
              } else {
                setDropdownOpen(!dropdownOpen);
              }
            }}
            className="eh-btn"
            disabled={!siap}
            title="Ganti kelas"
            aria-haspopup="menu"
            aria-expanded={dropdownOpen}
          >
            <GraduationCap aria-hidden="true" className="text-[#0369A1] hidden sm:block" />
            <span className="max-w-[84px] min-[360px]:max-w-[110px] sm:max-w-[200px] truncate">
              {activeClass?.nama || (!siap ? 'Kelas' : classes.length > 0 ? 'Pilih kelas' : '+ Buat kelas')}
            </span>
            <ChevronDown aria-hidden="true" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white text-slate-900 rounded-2xl shadow-xl border border-[#e5e0da] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3.5 py-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 flex items-center justify-between">
                <span>Pilih kelas</span>
                <span className="text-[10px] font-mono bg-[#fef9c3] border border-[#e5e0da] px-1.5 py-0.2 rounded font-bold">
                  {classes.length} kelas
                </span>
              </div>
              <div className="p-1.5 space-y-1">
                {classes.length === 0 ? (
                  <div className="py-4 px-3 text-center text-xs text-slate-500 font-medium">
                    Belum ada kelas.
                  </div>
                ) : (
                  classes.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        onSelectClass(c);
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                        c.id === activeClass?.id
                          ? 'bg-[#dcfce7] border border-[#e5e0da] text-slate-950 font-bold shadow-sm'
                          : 'hover:bg-[#f4f1ee] text-slate-800 font-bold border border-transparent'
                      }`}
                    >
                      <div>
                        <p className="leading-tight">{c.nama}</p>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">{c.mapel}</p>
                      </div>
                      {c.id === activeClass?.id && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
              {onOpenClassManagement && (
                <div className="pt-1.5 mt-1 border-t border-slate-100 px-1.5">
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenClassManagement();
                    }}
                    className="w-full py-1.5 px-3 rounded-xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <span>Kelola atau tambah kelas</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="eh-btn eh-menu"
            aria-label="Buka menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M5 8h14M5 16h9" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
};
