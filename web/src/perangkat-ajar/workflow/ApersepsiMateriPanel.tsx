import React, { useState } from 'react';
import { Save } from 'lucide-react';
import type { WorkflowUnit } from './types';
import { parseApersepsi, parseMateriLampiran } from '../materi/utils/apersepsiMateri';
import { samakanSlideTersimpan } from '../materi/utils/materiHtml';

interface Props {
  unit: WorkflowUnit;
  onSave: (index: number, apersepsi: string, materi: string) => void;
}

/** Isian apersepsi/pemantik dan materi lampiran per unit. Tersimpan ke RPP (Kegiatan Awal, Lampiran 1) dan HTML materi sekaligus. */
export const ApersepsiMateriPanel: React.FC<Props> = ({ unit, onSave }) => {
  const [apersepsi, setApersepsi] = useState(unit.modul.rppFormat.apersepsiPemantik || '');
  const [materi, setMateri] = useState(unit.modul.rppFormat.materiLampiran || '');
  const berubah =
    apersepsi.trim() !== (unit.modul.rppFormat.apersepsiPemantik || '').trim() ||
    materi.trim() !== (unit.modul.rppFormat.materiLampiran || '').trim();

  const simpan = () => {
    const a = parseApersepsi(apersepsi).join('\n');
    const m = parseMateriLampiran(materi).join('\n');
    samakanSlideTersimpan(
      { ...unit, modul: { ...unit.modul, rppFormat: { ...unit.modul.rppFormat, apersepsiPemantik: a || undefined, materiLampiran: m || undefined } } },
      ['apersepsi', 'materi']
    );
    onSave(unit.index, a, m);
  };

  return (
    <section aria-labelledby="apersepsi-materi" className="rt-card no-print overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e5e0da] flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rt-label">Unit {unit.nomor}</span>
          <h3 id="apersepsi-materi" className="font-semibold text-lg text-neutral-900 leading-tight">Apersepsi dan materi</h3>
          <p className="text-xs text-neutral-600">
            Terisi dari kolom Excel. Langsung masuk Kegiatan Awal dan Lampiran 1 RPP, serta HTML materi.
          </p>
        </div>
        <span className="rt-pill">
          {parseApersepsi(apersepsi).length} apersepsi, {parseMateriLampiran(materi).length} materi
        </span>
      </div>
      <div className="p-4 space-y-3">
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-neutral-900">Apersepsi dan pemantik</span>
          <span className="block text-[11px] text-neutral-600">Satu butir per baris, mis. "Apersepsi: ..." atau "Pemantik: ...".</span>
          <textarea className="rt-input" style={{ fontSize: 16 }} rows={4} value={apersepsi} onChange={(e) => setApersepsi(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-neutral-900">Materi lampiran</span>
          <span className="block text-[11px] text-neutral-600">Satu butir per baris, format "Judul: uraian". Untuk slide bacaan, kosakata bersuara, listening, dialog, atau ilustrasi bergerak, awali baris dengan [Slide] Judul, [Bacaan], [Kosakata], [Dengar], [Dialog], atau [Ilustrasi] (panduan: Atur slide, Buat slide dengan AI).</span>
          <textarea className="rt-input" style={{ fontSize: 16 }} rows={6} value={materi} onChange={(e) => setMateri(e.target.value)} />
        </label>
        <button type="button" onClick={simpan} disabled={!berubah} className="rt-btn rt-btn-primary w-full disabled:opacity-50">
          <Save className="w-4 h-4" />
          Simpan apersepsi dan materi
        </button>
      </div>
    </section>
  );
};
