import React, { useState } from 'react';
import { X, Sliders } from 'lucide-react';
import { ClassRoom } from '../../types';
import { useSimpanForm } from '../../hooks/useSimpanForm';
import { kkmSah } from '../../utils/kkm';

interface GradeSettingsModalProps {
  activeClass: ClassRoom;
  onClose: () => void;
  onSave: (isi: Pick<ClassRoom, 'formatifCount' | 'kkm' | 'tpTitles'>) => unknown;
}

export const GradeSettingsModal: React.FC<GradeSettingsModalProps> = ({ activeClass, onClose, onSave }) => {
  const [formatifColumns, setFormatifColumns] = useState(activeClass.formatifCount || 5);
  const [kkm, setKkm] = useState(String(activeClass.kkm || 75));
  const [tpTitles, setTpTitles] = useState<Record<number, string>>(() => ({ ...activeClass.tpTitles }));
  const { sibuk, simpan } = useSimpanForm(onClose);
  const kkmBenar = kkmSah(kkm);
  const pilihanKolom = [...new Set([3, 4, 5, 6, 8, 10, 12, activeClass.formatifCount || 5])].sort((a, b) => a - b);
  const terapkan = () => {
    if (!kkmBenar) return;
    void simpan(() => onSave({ formatifCount: formatifColumns, kkm: Number(kkm), tpTitles }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-labelledby="atur-nilai-judul">
      <div className="bg-white w-full max-w-xl rounded-2xl border border-[#e5e0da] shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-white border-b border-[#e5e0da] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#e0f2fe] border border-[#e5e0da] shadow-sm flex items-center justify-center text-sky-950 font-bold shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 id="atur-nilai-judul" className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Atur Kolom TP & Bobot Penilaian
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                Sesuaikan jumlah kolom formatif, label capaian per TP, dan standar KKM kelas {activeClass.nama}.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={() => onClose()}
            className="p-2 rounded-2xl bg-red-600 hover:bg-red-700 shadow-sm text-white cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Jumlah Kolom Formatif */}
          <div className="p-3.5 rounded-2xl bg-white border border-[#e5e0da] shadow-sm space-y-2">
            <label className="text-xs font-bold text-slate-800 block">
              Jumlah Kolom Formatif (Tujuan Pembelajaran):
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {pilihanKolom.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setFormatifColumns(num)}
                  aria-pressed={formatifColumns === num}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border border-[#e5e0da] transition-all cursor-pointer ${
                    formatifColumns === num
                      ? 'bg-[#dcfce7] text-slate-950 shadow-sm'
                      : 'bg-white hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {num} Kolom
                </button>
              ))}
            </div>
          </div>

          {/* KKM Setting */}
          <div className="p-3.5 rounded-2xl bg-white border border-[#e5e0da] shadow-sm flex items-center justify-between gap-3">
            <div>
              <label htmlFor="nilai-kkm" className="text-xs font-bold text-slate-800 block">
                KKM / Kriteria Ketercapaian:
              </label>
              <p className="text-[11px] text-slate-500 font-medium">
                Standar ketuntasan minimal untuk mata pelajaran {activeClass.mapel}.
              </p>
              {!kkmBenar && (
                <p role="alert" className="text-[11px] font-bold text-rose-800">Isi angka bulat 1 sampai 100.</p>
              )}
            </div>
            <input
              id="nilai-kkm"
              type="number"
              inputMode="numeric"
              min="1"
              max="100"
              step="1"
              aria-invalid={!kkmBenar}
              value={kkm}
              onChange={(e) => setKkm(e.target.value)}
              className="w-20 px-3 py-1.5 rounded-xl bg-[#f4f1ee] border border-[#e5e0da] text-center text-sm font-bold text-slate-900 font-mono focus:outline-none focus:bg-white"
            />
          </div>

          {/* Custom Titles per TP */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">
                Label & Deskripsi Capaian per TP (Formatif 1 s/d {formatifColumns}):
              </label>
              <span className="text-[10px] text-slate-500 font-mono">Opsional</span>
            </div>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {Array.from({ length: formatifColumns }, (_, i) => {
                const tpNum = i + 1;
                return (
                  <div key={tpNum} className="flex items-center gap-2">
                    <span className="w-14 px-2 py-1.5 rounded-xl bg-[#ede9fe] border border-[#e5e0da] text-center text-xs font-bold font-mono text-indigo-950 shrink-0">
                      TP {tpNum}
                    </span>
                    <input
                      type="text"
                      value={tpTitles[tpNum] || ''}
                      placeholder={`Contoh: Capaian Pembelajaran Materi ${tpNum}`}
                      maxLength={200}
                      onChange={(e) => setTpTitles((lama) => ({ ...lama, [tpNum]: e.target.value }))}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#e5e0da] text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-[#e5e0da] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onClose()}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-[#e5e0da] text-xs font-bold text-slate-800 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={terapkan}
            disabled={sibuk || !kkmBenar}
            className="disabled:opacity-60 px-5 py-2 rounded-xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm text-xs font-bold text-white cursor-pointer"
          >
            {sibuk ? 'Menyimpan...' : 'Simpan & Terapkan'}
          </button>
        </div>
      </div>
    </div>
);
};
