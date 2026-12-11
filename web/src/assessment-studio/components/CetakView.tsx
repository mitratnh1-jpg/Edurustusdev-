import React, { useEffect, useState } from 'react';
import { CetakTab, IdentitasSekolahGuru, DataMasterItem, DataSoalItem, KartuSoalValidation } from '../types';
import { NaskahSoalCetakView } from './NaskahSoalCetakView';
import { KartuSoalView } from './KartuSoalView';
import { KisiKisiView } from './KisiKisiView';
import { LampiranKisiKisiView } from './LampiranKisiKisiView';

interface CetakViewProps {
  tab: CetakTab;
  onChangeTab: (t: CetakTab) => void;
  identitas: IdentitasSekolahGuru;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
  currentSoalNo: number;
  onSelectSoalNo: (no: number) => void;
  validationData: KartuSoalValidation;
  onUpdateValidation: (no: number, val: Partial<KartuSoalValidation[number]>) => void;
}

const TABS: { id: CetakTab; label: string }[] = [
  { id: 'naskah', label: 'Naskah Soal' },
  { id: 'kartu', label: 'Kartu Soal' },
  { id: 'kisi', label: 'Kisi-Kisi' },
  { id: 'lampiran', label: 'Lampiran' },
];

type PilihanArah = 'otomatis' | 'portrait' | 'landscape';

// Tanpa pilihan manual: naskah & kartu soal portrait, kisi-kisi & lampiran landscape (tabel lebar)
const ARAH_OTOMATIS: Record<CetakTab, 'portrait' | 'landscape'> = {
  naskah: 'portrait',
  kartu: 'portrait',
  kisi: 'landscape',
  lampiran: 'landscape',
};

// Area cetak A4 dikurangi margin @page (10 mm atas-bawah, 12 mm kiri-kanan)
const UKURAN_AREA = {
  portrait: { w: 186, h: 274 },
  landscape: { w: 273, h: 187 },
};

/**
 * Arah kertas untuk jendela cetak. Aturan @page dipasang lewat CSSOM (adoptedStyleSheets), bukan elemen <style>,
 * karena kebijakan keamanan situs (CSP) tidak mengizinkan <style> inline.
 */
function pasangArahKertas(arah: 'portrait' | 'landscape'): () => void {
  const aturan = `@page { size: A4 ${arah}; margin: 10mm 12mm; }`;
  try {
    const lembar = new CSSStyleSheet();
    lembar.replaceSync(aturan);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, lembar];
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== lembar);
    };
  } catch {
    // Peramban lama: sisipkan ke lembar gaya situs (satu file yang sama asal)
    const lembar = document.styleSheets[0];
    try {
      const i = lembar.insertRule(aturan, lembar.cssRules.length);
      return () => lembar.deleteRule(i);
    } catch {
      return () => undefined;
    }
  }
}

export const CetakView: React.FC<CetakViewProps> = ({
  tab,
  onChangeTab,
  identitas,
  masterList,
  soalList,
  currentSoalNo,
  onSelectSoalNo,
  validationData,
  onUpdateValidation,
}) => {
  const [arah, setArah] = useState<PilihanArah>('otomatis');
  const arahAktif = arah === 'otomatis' ? ARAH_OTOMATIS[tab] : arah;
  const area = UKURAN_AREA[arahAktif];

  useEffect(() => pasangArahKertas(arahAktif), [arahAktif]);

  return (
    <div
      className="space-y-4"
      data-orientasi={arahAktif}
      style={{ ['--page-w' as string]: `${area.w}mm`, ['--page-h' as string]: `${area.h}mm` }}
    >
      <div className="print:hidden">
        <h1 className="text-lg font-black text-slate-900">Cetak</h1>
        <p className="text-sm text-slate-600 mb-3">Pilih dokumen, periksa tampilannya, lalu tekan tombol Cetak.</p>
        <div role="tablist" className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-200/70 p-1.5 rounded-xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => onChangeTab(t.id)}
              className={`py-2.5 rounded-lg text-sm font-bold transition-colors min-h-11 ${
                tab === t.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-white/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm font-semibold text-slate-700">Arah kertas A4:</span>
          <div role="radiogroup" aria-label="Arah kertas" className="flex bg-slate-200/70 p-1 rounded-lg">
            {([
              ['otomatis', 'Otomatis'],
              ['portrait', 'Portrait (tegak)'],
              ['landscape', 'Landscape (mendatar)'],
            ] as [PilihanArah, string][]).map(([id, label]) => (
              <button
                key={id}
                role="radio"
                aria-checked={arah === id}
                onClick={() => setArah(id)}
                className={`px-3 py-1.5 rounded-md text-sm font-bold min-h-10 ${
                  arah === id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-white/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500">
            Dicetak: <strong className="text-slate-700">{arahAktif === 'portrait' ? 'Portrait' : 'Landscape'}</strong>.
            Di jendela cetak, matikan "Header dan footer" agar rapi.
          </span>
        </div>
      </div>

      {tab === 'naskah' && <NaskahSoalCetakView identitas={identitas} soalList={soalList} />}
      {tab === 'kartu' && (
        <KartuSoalView
          orientasi={arahAktif}
          identitas={identitas}
          masterList={masterList}
          soalList={soalList}
          currentSoalNo={currentSoalNo}
          onSelectSoalNo={onSelectSoalNo}
          validationData={validationData}
          onUpdateValidation={onUpdateValidation}
        />
      )}
      {tab === 'kisi' && <KisiKisiView identitas={identitas} masterList={masterList} soalList={soalList} />}
      {tab === 'lampiran' && <LampiranKisiKisiView identitas={identitas} soalList={soalList} />}
    </div>
  );
};
