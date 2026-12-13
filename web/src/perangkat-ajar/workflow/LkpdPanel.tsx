import React, { useState } from 'react';
import { Check, Copy, Save } from 'lucide-react';
import type { SchoolIdentity } from '../rpp/types';
import type { WorkflowUnit } from './types';
import { barisSoal } from '../materi/utils/soalLatihan';
import { parseMateriLampiran } from '../materi/utils/apersepsiMateri';
import {
  adaIsiLkpd,
  CONTOH_LKPD,
  normalisasiLkpd,
  parseLkpd,
  ringkasLkpd,
  susunPromptLkpd,
} from '../materi/utils/lkpd';

interface Props {
  unit: WorkflowUnit;
  identity: SchoolIdentity;
  onSave: (index: number, lkpd: string) => void;
}

const bermakna = (v?: string): string => {
  const t = (v || '').replace(/\s+/g, ' ').trim();
  return t === '-' ? '' : t;
};

/**
 * Isian LKPD per unit. Alur: salin prompt AI, tempel balasan AI di kotak, simpan.
 * Hasil langsung dicetak di Lampiran 2 RPP (Langkah 4) dan ikut unduhan Excel (kolom "Isi LKPD").
 */
export const LkpdPanel: React.FC<Props> = ({ unit, identity, onSave }) => {
  const tersimpan = unit.modul.rppFormat.lkpdIsi || '';
  const [teks, setTeks] = useState(tersimpan);
  const [tersalin, setTersalin] = useState(false);

  const terbaca = parseLkpd(teks);
  const ringkas = ringkasLkpd(terbaca);
  const adaTeks = teks.trim().length > 0;
  const berubah = teks.trim() !== tersimpan.trim();

  const salinPrompt = async () => {
    const rpp = unit.modul.rppFormat;
    const jenjangKelas = [
      bermakna(identity.kelas) && `Kelas ${bermakna(identity.kelas)}`,
      bermakna(identity.fase) && `Fase ${bermakna(identity.fase)}`,
    ]
      .filter(Boolean)
      .join(', ');
    const prompt = susunPromptLkpd({
      mapel: bermakna(identity.mataPelajaran),
      jenjangKelas,
      judulMateri: unit.judul,
      jp: bermakna(unit.jp),
      tujuan: unit.atpItems.map((a) => bermakna(a.tujuanPembelajaran)).filter(Boolean),
      materi: parseMateriLampiran(rpp.materiLampiran),
      soalLatihan: barisSoal(rpp.soalLatihan),
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2500);
    } catch {
      // Clipboard bisa ditolak di peramban tertentu; tampilkan prompt agar bisa disalin manual.
      window.prompt('Salin prompt ini ke AI:', prompt);
    }
  };

  const simpan = () => {
    // Rapikan hasil tempel AI (tebal, ##, bullet) ke format baku sebelum disimpan.
    const baku = normalisasiLkpd(teks);
    setTeks(baku);
    onSave(unit.index, baku);
  };

  return (
    <section aria-labelledby="isi-lkpd" className="rt-card no-print overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e5e0da] flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rt-label">Unit {unit.nomor}</span>
          <h3 id="isi-lkpd" className="font-semibold text-lg text-neutral-900 leading-tight">Isi LKPD (Lampiran 2)</h3>
          <p className="text-xs text-neutral-600">
            Salin prompt ke AI, tempel balasannya di sini, lalu simpan. LKPD langsung tercetak di Lampiran 2 RPP.
          </p>
        </div>
        <span className="rt-pill">{adaIsiLkpd(terbaca) ? ringkas : 'belum ada isi'}</span>
      </div>
      <div className="p-4 space-y-3">
        <button type="button" onClick={salinPrompt} className="rt-btn rt-btn-dark w-full">
          {tersalin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {tersalin ? 'Prompt tersalin' : 'Salin prompt AI untuk LKPD'}
        </button>

        <label className="block space-y-1">
          <span className="text-sm font-semibold text-neutral-900">Hasil LKPD dari AI</span>
          <span className="block text-[11px] text-neutral-600">
            Judul bagian: Judul, Tujuan, Petunjuk, Alat dan Bahan, Langkah Kerja, Tabel Pengamatan, Tugas, Refleksi. Pedoman
            jawaban setelah "=&gt;" tidak ikut dicetak.
          </span>
          <textarea
            className="rt-input"
            style={{ fontSize: 16 }}
            rows={10}
            value={teks}
            placeholder={CONTOH_LKPD}
            onChange={(e) => setTeks(e.target.value)}
          />
        </label>

        {adaTeks && !adaIsiLkpd(terbaca) && (
          <p className="text-xs text-amber-800" role="status">
            Belum ada bagian yang terbaca. Awali tiap bagian dengan judulnya, mis. "Langkah Kerja:" lalu butir bernomor.
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button type="button" onClick={simpan} disabled={!berubah} className="rt-btn rt-btn-primary flex-1 disabled:opacity-50">
            <Save className="w-4 h-4" />
            Simpan ke Lampiran 2
          </button>
          {adaTeks && (
            <button type="button" onClick={() => setTeks('')} className="rt-btn">
              Kosongkan
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
