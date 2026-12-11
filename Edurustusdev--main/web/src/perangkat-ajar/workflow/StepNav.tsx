import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface StepNavProps {
  /** Petunjuk satu kalimat: apa yang perlu dilakukan di langkah ini. */
  hint: string;
  backLabel?: string;
  onBack?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  /** Tombol pelengkap (mis. "Lewati Materi"). Sifatnya jalan pintas, bukan aksi utama. */
  altLabel?: string;
  onAlt?: () => void;
  nextDisabled?: boolean;
  /** Ikon tombol utama; bawaan panah. Dipakai langkah terakhir (mis. ikon printer). */
  nextIcon?: React.ReactNode;
}

/**
 * Bilah bawah yang selalu terlihat: satu tombol Kembali dan satu tombol utama per langkah.
 * Tidak ada tombol lain yang memiliki fungsi serupa di halaman.
 */
export const StepNav: React.FC<StepNavProps> = ({ hint, backLabel, onBack, nextLabel, onNext, nextDisabled, nextIcon, altLabel, onAlt }) => (
  <div className="sticky bottom-0 z-40 px-3 sm:px-4 pb-3 pt-6 pointer-events-none no-print">
    <div className="rt-bottom max-w-7xl mx-auto px-3 py-2.5 flex flex-wrap items-center gap-2 sm:gap-3 pointer-events-auto">
      {onBack && backLabel && (
        <button type="button" onClick={onBack} className="rt-btn">
          <ArrowLeft className="w-4 h-4" />
          {backLabel}
        </button>
      )}
      <p className="flex-1 min-w-[10rem] text-xs text-neutral-600 leading-snug">{hint}</p>
      {onAlt && altLabel && (
        <button type="button" onClick={onAlt} className="rt-btn ml-auto">
          {altLabel}
        </button>
      )}
      {onNext && nextLabel && (
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className={`rt-btn rt-btn-primary ${onAlt && altLabel ? '' : 'ml-auto'}`}
        >
          {nextLabel}
          {nextIcon ?? <ArrowRight className="w-4 h-4" />}
        </button>
      )}
    </div>
  </div>
);
