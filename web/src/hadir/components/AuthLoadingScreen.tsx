import React from 'react';

export const AuthLoadingScreen: React.FC<{ title?: string; subtitle?: string }> = ({
  title = 'Memeriksa Sesi Masuk...',
  subtitle = 'Menghubungkan ke database cloud',
}) => (
  <div className="min-h-screen flex items-center justify-center p-4 bg-[#f4f1ee]">
    <div className="bg-white border border-[#e5e0da] rounded-2xl p-8 shadow-xl flex flex-col items-center gap-4 text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#0369a1] border border-[#e5e0da] flex items-center justify-center shadow-sm text-white">
        <div className="w-6 h-6 border border-[#e5e0da] border-t-transparent rounded-full animate-spin" />
      </div>
      <div>
        <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
        <p className="text-xs text-slate-500 mt-1 font-medium">{subtitle}</p>
      </div>
    </div>
  </div>
);
