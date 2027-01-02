import React from 'react';
import type { ModulAjarData, SchoolIdentity } from '../types';
import { DASAR_STANDAR, teksOtomatis, type KunciStandar } from '../utils/standarProses';

interface Bidang { kunci: KunciStandar; judul: string; cara: string; baris: number }

const BIDANG: Bidang[] = [
  { kunci: 'salingMemuliakan', judul: 'Saling Memuliakan', cara: 'Olah Pikir, Olah Hati, Olah Rasa, Olah Raga. Satu per baris.', baris: 4 },
  { kunci: 'suasanaBelajar', judul: 'Suasana Belajar', cara: 'Aman dan Nyaman, Inklusif, Bakat dan Minat. Satu per baris.', baris: 4 },
  { kunci: 'peranGuru', judul: 'Peran Guru', cara: 'Keteladanan, Pendampingan, Fasilitasi. Satu per baris.', baris: 4 },
  { kunci: 'pemanfaatanNondigital', judul: 'Pemanfaatan Nondigital', cara: 'Satu alat atau bahan per baris.', baris: 4 },
  { kunci: 'kaitanPkl', judul: 'Kaitan dengan PKL (khusus SMK)', cara: 'Hubungan materi dengan praktik kerja lapangan.', baris: 3 },
  { kunci: 'keselarasanAsesmen', judul: 'Keselarasan Tujuan dan Asesmen', cara: 'Format: TP 1 | teknik | instrumen. Satu TP per baris.', baris: 4 },
];

export const StandarProsesEditor: React.FC<{
  modul: ModulAjarData;
  identity: SchoolIdentity;
  hanya: KunciStandar[];
  onUbah: (path: string, nilai: string) => void;
}> = ({ modul, identity, hanya, onUbah }) => (
  <div className="border border-black rounded-lg p-3 bg-neutral-50/60 space-y-3">
    <div>
      <h4 className="text-xs font-bold text-neutral-800">Standar Proses ({DASAR_STANDAR})</h4>
      <p className="text-[11px] text-neutral-700">Kotak kosong disusun otomatis seperti contoh abu-abu di dalamnya.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {BIDANG.filter((b) => hanya.includes(b.kunci)).map((b) => {
        const contoh = teksOtomatis(b.kunci, modul, identity), nilai = modul.rppFormat[b.kunci] || '';
        return (
          <div key={b.kunci}>
            <label htmlFor={`sp-${b.kunci}`} className="text-xs font-bold text-neutral-800 block">{b.judul}</label>
            <p className="text-[11px] text-neutral-700 mb-1">{b.cara}</p>
            <textarea
              id={`sp-${b.kunci}`}
              rows={b.baris}
              value={nilai}
              placeholder={contoh || 'Tidak dicetak bila kosong.'}
              onChange={(e) => onUbah(`rppFormat.${b.kunci}`, e.target.value)}
              className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
            />
            {!nilai.trim() && contoh && (
              <button type="button" onClick={() => onUbah(`rppFormat.${b.kunci}`, contoh)} className="neo-btn px-2.5 py-1 min-h-[32px] bg-white hover:bg-neutral-100 text-black text-[11px] font-bold rounded border border-black">
                Ubah dari teks otomatis
              </button>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
