import React from 'react';
import { X } from 'lucide-react';
import { PencilLine } from 'lucide-react';
import { APP_NAME } from './brand';

interface WelcomeModalProps {
  isOpen: boolean;
  /** Pilih isi manual: tutup sambutan dan buka isian identitas. */
  onManual: () => void;
  onSkip: () => void;
}

/** Layar pertama saat aplikasi masih kosong: guru memilih cara mengisi identitas. */
export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onManual, onSkip }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="rt-card bg-white max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
      >
        <div className="keluar-lekat">
          <button type="button" onClick={onSkip} aria-label="Tutup" className="tombol-keluar">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div>
          <span className="rt-label">{APP_NAME}</span>
          <h2 id="welcome-title" className="font-semibold text-xl text-neutral-900 leading-tight mt-1">
            Mulai dari mana?
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Aplikasi ini kosong dan bisa dipakai guru SD/MI, SMP/MTs, SMA/MA, maupun SMK/MAK. Mulai dengan mengisi
            identitas sekolah dan guru.
          </p>
        </div>

        <div className="grid gap-3">
          <button
            type="button"
            onClick={onManual}
            className="text-left rounded-xl border-2 border-neutral-300 bg-white hover:bg-neutral-50 p-4 flex flex-col gap-2 transition-colors"
          >
            <span className="w-14 h-14 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center">
              <PencilLine className="w-6 h-6 text-amber-800" aria-hidden="true" />
            </span>
            <span className="font-semibold text-sm text-neutral-900">Isi manual</span>
            <span className="text-xs text-neutral-600 leading-snug">
              Untuk sekolah mana pun. Pilih jenjang, isi identitas, dan unggah logo sendiri bila ada.
            </span>
          </button>
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={onSkip} className="rt-btn rt-btn-sm">
            Lewati dulu
          </button>
        </div>
      </div>
    </div>
  );
};
