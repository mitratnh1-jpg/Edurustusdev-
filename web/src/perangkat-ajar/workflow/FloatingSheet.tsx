import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface FloatingSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Bilah aksi yang menempel di bawah lembar (navigasi langkah, tombol salin, dll.). */
  footer?: React.ReactNode;
  /** Pakai seluruh viewport untuk editor yang membutuhkan ruang kerja lebar. */
  fullscreen?: boolean;
}

/**
 * Lembar mengambang: bottom sheet di ponsel, dialog tengah di tablet/PC.
 * Isi digulir di dalam lembar sehingga halaman utama tidak memanjang ke bawah.
 */
export const FloatingSheet: React.FC<FloatingSheetProps> = ({ open, title, subtitle, onClose, children, footer, fullscreen = false }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-[#FAF7F2] border-2 border-stone-900 w-full flex flex-col overflow-hidden neo-shadow ${fullscreen ? 'h-[100dvh] max-w-none rounded-none' : 'h-[92dvh] md:max-w-3xl md:h-auto md:max-h-[88dvh] rounded-t-2xl md:rounded-xl'}`}
      >
        <div className="flex items-start gap-3 bg-[#FEF08A] border-b-2 border-stone-900 px-4 py-3 shrink-0">
          <div className="flex-1 min-w-0">
            <h2 className="font-display font-black text-base leading-tight text-stone-900">{title}</h2>
            {subtitle && <p className="text-[11px] text-stone-700 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-10 h-10 -m-1 flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-stone-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-4">{children}</div>
        {footer && (
          <div className="shrink-0 border-t-2 border-stone-900 bg-white px-3 py-2.5" style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
