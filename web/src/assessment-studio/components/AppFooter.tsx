import React from 'react';
import { Code2, Heart } from 'lucide-react';
import { isApp } from '../../lib/appMode';

interface AppFooterProps {
  onOpenDonasi: () => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({ onOpenDonasi }) => isApp() ? null : (
  <footer className="print:hidden bg-obsidian text-slate-300 mb-16 md:mb-0">
    <div className="max-w-5xl mx-auto px-4 py-6 text-center space-y-2">
      {(window as Window & { EDU_RUANG?: boolean }).EDU_RUANG ? (
        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-white">
          <Code2 className="w-4 h-4 text-sky" aria-hidden="true" />
          <span>developed by @hndx07</span>
        </span>
      ) : (
        <a
          href="https://rutusdev.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-white hover:text-sky"
        >
          <Code2 className="w-4 h-4 text-sky" aria-hidden="true" />
          <span>developed by @hndx07</span>
        </a>
      )}
      <p className="edu-free text-xs leading-relaxed max-w-xl mx-auto">
        Versi Free mandiri. Dibuat untuk membantu kemudahan administrasi guru Indonesia. Aplikasi open source ini gratis
        digunakan (free to use).
      </p>
      <p className="edu-pro text-xs leading-relaxed max-w-xl mx-auto">Bagian dari Rutusdev Edu PRO: dibuka dari ruang kerja akun, data tersinkron ke cloud.</p>
      <button
        onClick={onOpenDonasi}
        data-donasi=""
        className="inline-flex items-center gap-1.5 text-xs font-bold text-sky hover:text-white underline underline-offset-4 min-h-10 px-2"
      >
        <Heart className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Free to donate</span>
      </button>
    </div>
  </footer>
);
