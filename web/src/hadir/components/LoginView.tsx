import React from 'react';
import { ArrowRight, KeyRound, AlertCircle } from 'lucide-react';
import { getStoredSupabaseConfig } from '../services/supabaseService';

interface LoginViewProps {
  onDemoLogin: () => void;
}

const AKUN = '/akun/?next=' + encodeURIComponent('/tools/hadir/') + '&pilih=hadir';

export const LoginView: React.FC<LoginViewProps> = ({ onDemoLogin }) => {
  const cfg = getStoredSupabaseConfig();
  const ready = Boolean(cfg.url?.trim() && cfg.anonKey?.trim());
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#f4f1ee]">
      <div className="w-full max-w-md">
        <div className="bg-white border border-[#e5e0da] rounded-2xl p-6 sm:p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-5">
            <img src="/logo-mark.svg" alt="" width={44} height={44} className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">Rutusdev Edu</p>
              <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight leading-tight">Hadir</h1>
            </div>
          </div>
          <p className="text-sm text-neutral-700 leading-relaxed">
            Presensi, nilai, jurnal mengajar, dan tautan pantau wali murid. Versi Free: maksimal 2 kelas. Versi PRO (paket Hadir, PRO Guru Complete, atau PRO Sekolah): kelas tanpa batas di ruang kerja akun.
          </p>
          <p className="mt-2 text-sm text-neutral-700 leading-relaxed">
            Masuk cukup sekali di Akun Rutusdev Edu. Akun yang sama dipakai untuk paket PRO, cadangan cloud studio, dan SADIRA PRO.
          </p>

          {!ready && (
            <div role="status" className="mt-4 p-3 rounded-2xl bg-[#fef9c3] border border-[#e5e0da] text-xs font-bold text-amber-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>Layanan akun belum terhubung. Coba dulu dengan Data Contoh di bawah.</span>
            </div>
          )}

          {ready && (
            <a href={AKUN} className="mt-5 w-full py-3 px-4 rounded-2xl bg-[#0369A1] hover:bg-[#075985] text-white font-semibold text-sm flex items-center justify-center gap-2">
              Masuk dengan Akun Rutusdev Edu
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[10px] font-bold uppercase text-slate-500 tracking-wider font-mono">Atau coba tanpa akun</p>
            <button
              type="button"
              onClick={onDemoLogin}
              className="w-full p-2.5 rounded-2xl bg-[#e0f2fe] hover:bg-[#bae6fd] border border-[#e5e0da] text-left flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-sky-800 shrink-0" aria-hidden="true" />
                <span>
                  <span className="text-[11px] font-bold text-sky-950 block">Mode simulasi</span>
                  <span className="text-[10px] text-sky-800 font-medium">Data contoh lokal di peramban ini, tidak terhubung ke server</span>
                </span>
              </span>
              <span className="text-[10px] font-extrabold bg-sky-900 text-white px-2 py-0.5 rounded-lg shrink-0">Data Contoh</span>
            </button>
          </div>
        </div>
        <p className="mt-4 text-center text-[11px] text-neutral-600">Data tiap guru terpisah dan hanya bisa dibuka pemiliknya.</p>
      </div>
    </div>
  );
};
