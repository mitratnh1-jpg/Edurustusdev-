import React from 'react';
import { LogOut } from 'lucide-react';

export const LogoutCard: React.FC<{ onRequestLogout: () => void }> = ({ onRequestLogout }) => (
      <div className="bg-[#fff1f2] border border-[#e5e0da] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#fee2e2] border border-[#e5e0da] shadow-sm flex items-center justify-center shrink-0">
              <LogOut className="w-6 h-6 text-rose-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Sesi Pendidik Aktif
                </h3>
                <span className="bg-rose-900 text-white text-[10px] font-mono px-2 py-0.2 rounded-full font-bold">
                  LOG OUT
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-lg font-medium leading-relaxed">
                Keluar akan mengakhiri sesi login pengajar di peramban ini. Seluruh database nilai, presensi, dan jurnal tetap tersimpan aman di database cloud Rutusdev Edu.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onRequestLogout()}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#fb7185] hover:bg-[#f43f5e] border border-[#e5e0da] shadow-sm font-bold text-white text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Akun (Log Out)</span>
            </button>
          </div>
        </div>
      </div>
);
