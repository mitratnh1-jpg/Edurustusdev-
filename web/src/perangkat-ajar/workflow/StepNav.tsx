import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { StepPills } from './Stepper';
import { useNavCtx } from './NavContext';
import { isApp } from '../../lib/appMode';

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
 * Bilah bawah yang selalu terlihat: pill empat langkah di atas, lalu tombol Kembali dan tombol utama.
 * Seluruh navigasi utama ada di sini; bilah atas hanya memuat logo, status simpan, dan Identitas.
 */
export const StepNav: React.FC<StepNavProps> = ({ hint, backLabel, onBack, nextLabel, onNext, nextDisabled, nextIcon, altLabel, onAlt }) => {
  const nav = useNavCtx();
  if (isApp()) {
    const aksi = (onAlt && altLabel) || (onNext && nextLabel && nextIcon);
    return (
      <>
        {nav && (
          <div className="edu-top-steps no-print">
            <StepPills ws={nav.ws} onBeforeNavigate={nav.onBeforeNavigate} />
          </div>
        )}
        {aksi && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-4 pb-6 flex flex-wrap gap-2 no-print">
            {onAlt && altLabel && <button type="button" onClick={onAlt} className="rt-btn">{altLabel}</button>}
            {onNext && nextLabel && nextIcon && (
              <button type="button" onClick={onNext} disabled={nextDisabled} className="rt-btn rt-btn-primary">
                {nextLabel}
                {nextIcon}
              </button>
            )}
          </div>
        )}
      </>
    );
  }
  return (
    <div className="edu-sticky-b sticky bottom-0 z-40 px-3 sm:px-4 pb-3 pt-6 pointer-events-none no-print">
      <div className="rt-bottom max-w-7xl mx-auto px-3 py-2.5 flex flex-col gap-2 pointer-events-auto">
        {nav && (
          <div className="flex justify-center">
            <StepPills ws={nav.ws} onBeforeNavigate={nav.onBeforeNavigate} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {onBack && backLabel && (
            <button type="button" onClick={onBack} className="rt-btn">
              <ArrowLeft className="w-4 h-4" />
              {backLabel}
            </button>
          )}
          <p className="hidden md:block flex-1 min-w-[10rem] text-xs text-neutral-600 leading-snug">{hint}</p>
          <span className="flex-1 md:hidden" aria-hidden="true" />
          {onAlt && altLabel && (
            <button type="button" onClick={onAlt} className="rt-btn">
              {altLabel}
            </button>
          )}
          {onNext && nextLabel && (
            <button type="button" onClick={onNext} disabled={nextDisabled} className="rt-btn rt-btn-primary">
              {nextLabel}
              {nextIcon ?? <ArrowRight className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
