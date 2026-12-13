import React, { useMemo } from 'react';
import type { PromptFormData } from '../types';

import { auditAlignment, rekomendasiKonteks, type ContextOption } from '../utils/contextEngine';

type Props = {
  data: PromptFormData;
  onChange: <K extends keyof PromptFormData>(field: K, value: PromptFormData[K]) => void;
};

export const ContextAlignmentPanel: React.FC<Props> = ({ data, onChange }) => {
  const options = useMemo(() => rekomendasiKonteks(data), [data.topikMateri, data.mataPelajaran, data.jenjangKelasFase, data.sekolahJurusanKelompok, data.konteksDekatSiswa]);
  const issues = useMemo(() => auditAlignment(data), [data]);
  const apply = (option: ContextOption) => {
    onChange('konteksMasalah', {
      fenomena: option.phenomenon, masalah: option.problem, relevansi: option.relevance,
      produkBelajar: option.product, subtopik: data.topikMateri || '', lingkunganPenerapan: option.environment,
    });
  };
  const current = data.konteksMasalah;
  return (
    <section className="rounded-xl border-2 border-stone-900 bg-white overflow-hidden space-y-0">
      <header className="bg-[#E0F2FE] border-b-2 border-stone-900 px-4 py-3">
        <h3 className="font-bold text-sm text-stone-900">Konteks pembelajaran yang disarankan</h3>
        <p className="text-xs text-stone-700 mt-1">Disusun dari topik, jenjang, jurusan, dan lingkungan yang sudah Anda isi. Pilih lalu sesuaikan.</p>
      </header>
      <div className="p-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-3">
          {options.map((option) => (
            <button key={option.title} type="button" onClick={() => apply(option)}
              className="text-left rounded-lg border-2 border-stone-800 p-3 hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-sky-600">
              <span className="block text-xs font-black">{option.title}</span>
              <span className="block text-xs text-stone-600 mt-1">{option.phenomenon}</span>
              <span className="block text-[11px] font-bold underline mt-2">Gunakan konteks ini</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            ['fenomena', 'Fenomena atau situasi'],
            ['masalah', 'Masalah / pertanyaan utama'],
            ['relevansi', 'Mengapa penting dipelajari'],
            ['produkBelajar', 'Bukti atau produk belajar'],
            ['lingkunganPenerapan', 'Lingkungan penerapan'],
          ] as const).map(([key, label]) => (
            <label key={key} className="block text-xs font-bold text-stone-800">
              {label}
              <textarea rows={2} value={current?.[key] || ''} onChange={(e) => onChange('konteksMasalah', {
                fenomena: '', masalah: '', relevansi: '', produkBelajar: '', subtopik: data.topikMateri || '', lingkunganPenerapan: '',
                ...(current || {}), [key]: e.target.value,
              })} className="mt-1 w-full rounded border-2 border-stone-300 p-2 text-sm font-normal focus:border-stone-900" />
            </label>
          ))}
        </div>
      </div>
      <div className="border-t-2 border-stone-900 p-4 bg-[#FAF7F2]">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-black">Pemeriksaan keterhubungan pembelajaran</h4>
          <span className={`text-[11px] font-bold rounded px-2 py-1 ${issues.length ? 'bg-amber-200' : 'bg-emerald-200'}`}>{issues.length ? `${issues.length} hal perlu ditinjau` : 'Tidak ada peringatan dasar'}</span>
        </div>
        {issues.length ? <ul className="mt-2 space-y-1 list-disc pl-5 text-xs text-stone-700">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> :
          <p className="mt-2 text-xs text-stone-700">Hubungan dasar tujuan, aktivitas, dan asesmen sudah terdeteksi. Tetap tinjau kesesuaian substansi sebelum digunakan.</p>}
      </div>
    </section>
  );
};
