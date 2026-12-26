import React from 'react';

const blok = 'rounded-2xl bg-neutral-200/70 animate-pulse motion-reduce:animate-none';

export const KerangkaIsi: React.FC = () => (
  <div role="status" aria-busy="true" aria-label="Memuat data kelas" className="space-y-4">
    <div className="rounded-2xl border border-[#e5e0da] bg-white p-4 sm:p-6 space-y-3">
      <div className={`${blok} h-3 w-32`} />
      <div className={`${blok} h-7 w-48 max-w-full`} />
      <div className="flex flex-wrap gap-2 pt-1">
        <div className={`${blok} h-10 w-32`} />
        <div className={`${blok} h-10 w-24`} />
      </div>
    </div>
    <div className="rounded-2xl border border-[#e5e0da] bg-white p-4 sm:p-6 space-y-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className={`${blok} h-10 w-10 shrink-0`} />
          <div className={`${blok} h-10 min-w-0 flex-1`} />
        </div>
      ))}
    </div>
    <span className="sr-only">Memuat…</span>
  </div>
);

export const KerangkaAplikasi: React.FC = () => (
  <div className="min-h-screen bg-[#fcfbfa]">
    <div className="mx-auto w-full max-w-[1240px] px-2 pt-2 sm:px-3">
      <div className="flex h-[54px] items-center justify-between rounded-xl border border-[#e5e0da] bg-white px-3">
        <div className={`${blok} h-9 w-9`} />
        <div className={`${blok} h-9 w-24`} />
      </div>
    </div>
    <div className="mx-auto w-full max-w-7xl p-3 sm:p-6">
      <KerangkaIsi />
    </div>
  </div>
);
