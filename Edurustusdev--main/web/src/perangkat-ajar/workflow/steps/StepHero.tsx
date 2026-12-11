import React from 'react';

interface StepHeroProps {
  /** Mis. "Langkah 1 dari 4". */
  langkah: string;
  judul: string;
  children?: React.ReactNode;
  /** Aksi pendukung di kanan banner (bukan aksi utama; aksi utama ada di bilah bawah). */
  aksi?: React.ReactNode;
}

/** Banner pembuka tiap langkah dengan gaya hero RUtusdev. */
export const StepHero: React.FC<StepHeroProps> = ({ langkah, judul, children, aksi }) => (
  <section className="rt-hero no-print flex flex-col md:flex-row md:items-end justify-between gap-4">
    <div className="relative">
      <span className="rt-pill rt-pill-dark">
        <span className="rt-dot" />
        {langkah}
      </span>
      <h2>{judul}</h2>
      {children && <p>{children}</p>}
    </div>
    {aksi && <div className="relative flex flex-wrap items-center gap-2 shrink-0">{aksi}</div>}
  </section>
);

/** Tombol sekunder di atas latar gelap banner. */
export const heroBtn =
  'inline-flex items-center gap-2 text-[13px] font-medium px-3 py-2 rounded-[7px] border border-[#3a3a42] text-white hover:bg-white/10 transition-colors';
