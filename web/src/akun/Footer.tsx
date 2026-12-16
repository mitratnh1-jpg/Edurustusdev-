import React from 'react';
import { Code2, Heart } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="no-print mt-10 bg-[#080B14] text-white rounded-t-[28px]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-2 min-w-0">
        <a href="https://rutusdev.com" target="_blank" rel="noopener noreferrer" className="rt-pill rt-pill-dark hover:!text-white">
          <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          developed by @hndx07
        </a>
        <p className="max-w-xl text-xs leading-relaxed text-neutral-400">
          Rutusdev Edu: perangkat ajar, kuis, lembar kerja, dan presensi untuk guru Indonesia. <a href="/privacy/" className="underline text-neutral-300 hover:text-white">Kebijakan privasi</a>
        </p>
      </div>
      <a href="/donasi/" className="rt-btn rt-btn-primary !font-mono !text-xs tracking-wide uppercase shrink-0 self-start md:self-auto">
        <Heart className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        Free to donate <span aria-hidden="true">→</span>
      </a>
    </div>
  </footer>
);
