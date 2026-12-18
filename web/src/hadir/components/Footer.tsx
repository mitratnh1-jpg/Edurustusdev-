import React from 'react';
import { Code2, UserRound } from 'lucide-react';
import { isApp } from '../../lib/appMode';

export const Footer: React.FC = () => isApp() ? null : (
  <footer className="no-print mt-10 bg-[#080B14] text-white rounded-t-[28px]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-2 min-w-0">
        <a href="https://rutusdev.com" target="_blank" rel="noopener noreferrer" className="rt-pill rt-pill-dark hover:!text-white">
          <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
          developed by @hndx07
        </a>
        <p className="max-w-xl text-xs leading-relaxed text-neutral-400">
          Hadir adalah layanan presensi, nilai, dan jurnal guru dalam Akun Rutusdev Edu. <a href="/privacy/" className="underline text-neutral-300 hover:text-white">Kebijakan privasi</a>
        </p>
      </div>
      <a href="/akun/" className="rt-btn rt-btn-primary !text-xs shrink-0 self-start md:self-auto">
        <UserRound className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        Akun dan paket PRO
      </a>
    </div>
  </footer>
);
