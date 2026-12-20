import React from 'react';
import { Code2, Heart } from 'lucide-react';
import { isApp } from '../../lib/appMode';
import { modePro } from './TautanMurid';

interface AppFooterProps {
  onOpenDonasi: () => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({ onOpenDonasi }) => isApp() ? null : (
  <footer className="no-print mt-10 bg-[#080B14] text-white rounded-t-[28px]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-2">
        {modePro() ? (
          <span className="rt-pill rt-pill-dark">
            <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            developed by @hndx07
          </span>
        ) : (
          <a
            href="https://rutusdev.com"
            target="_blank"
            rel="noopener noreferrer"
            className="rt-pill rt-pill-dark hover:!text-white"
          >
            <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            developed by @hndx07
          </a>
        )}
        <p className="edu-free max-w-xl text-xs leading-relaxed text-neutral-400">
          Versi Free mandiri. Dibuat untuk membantu kemudahan administrasi guru Indonesia. Aplikasi open source ini gratis digunakan (free to use).
        </p>
        <p className="edu-pro max-w-xl text-xs leading-relaxed text-neutral-400">
          Bagian dari Rutusdev Edu PRO: dibuka dari ruang kerja akun, data tersinkron ke cloud.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenDonasi}
        data-donasi=""
        className="rt-btn rt-btn-primary !font-mono !text-xs tracking-wide uppercase shrink-0 self-start md:self-auto"
      >
        <Heart className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        Free to donate <span aria-hidden="true">→</span>
      </button>
    </div>
  </footer>
);
