import React from 'react';
import { Code2, Heart } from 'lucide-react';

interface AppFooterProps {
  onOpenDonasi: () => void;
}

/** Footer layar (tidak ikut tercetak): kredit pengembang, keterangan gratis/open source, dan tautan donasi. */
export const AppFooter: React.FC<AppFooterProps> = ({ onOpenDonasi }) => (
  <footer className="no-print mt-10 bg-[#080B14] text-white rounded-t-[28px]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-2">
        <a
          href="https://rutusdev.com"
          target="_blank"
          rel="noopener noreferrer"
          className="rt-pill rt-pill-dark hover:!text-white"
        >
          <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          developed by @hndx07
        </a>
        <p className="max-w-xl text-xs leading-relaxed text-neutral-400">
          Dibuat untuk membantu kemudahan administrasi guru Indonesia. Aplikasi open source ini gratis digunakan (free to use).
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenDonasi}
        className="rt-btn rt-btn-primary !font-mono !text-xs tracking-wide uppercase shrink-0 self-start md:self-auto"
      >
        <Heart className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        Free to donate <span aria-hidden="true">→</span>
      </button>
    </div>
  </footer>
);
