import React from 'react';
import { PRI } from './btn';

export const GagalMuat: React.FC<{ judul: string; isi: string; onCoba: () => void; label?: string }> = ({ judul, isi, onCoba, label = 'Coba lagi' }) => (
  <section role="alert" className="mx-auto my-6 w-full max-w-md rounded-2xl border border-[#e5e0da] bg-white p-5 sm:p-6">
    <h2 className="text-lg font-bold text-slate-900">{judul}</h2>
    <p className="mt-1 text-sm text-slate-700">{isi}</p>
    <button type="button" onClick={onCoba} className={`${PRI} mt-4 min-h-11`}>{label}</button>
  </section>
);
