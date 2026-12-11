import React from 'react';

const bar = 'rounded-lg bg-neutral-200/80 animate-pulse';

/** Kerangka satu halaman langkah (dipakai sebagai fallback Suspense saat potongan kode langkah dimuat). */
export const StepSkeleton: React.FC = () => (
  <div role="status" aria-busy="true" aria-label="Memuat" className="flex-1 w-full">
    <div className="bg-[#080B14] px-4 py-10 md:py-14">
      <div className="mx-auto max-w-5xl space-y-3">
        <div className="h-3 w-24 rounded-full bg-white/15 animate-pulse" />
        <div className="h-9 w-3/4 max-w-xl rounded-lg bg-white/15 animate-pulse" />
        <div className="h-4 w-full max-w-2xl rounded-lg bg-white/10 animate-pulse" />
      </div>
    </div>
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
      <div className={`${bar} h-12 w-full`} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={`${bar} h-40`} />
        <div className={`${bar} h-40`} />
      </div>
      <div className={`${bar} h-56 w-full`} />
    </div>
    <span className="sr-only">Memuat…</span>
  </div>
);

/** Kerangka dasar saat aplikasi pertama kali dimuat (sebelum kode utama siap). */
export const AppSkeleton: React.FC = () => (
  <div className="min-h-screen bg-[#fcfbfa] flex flex-col">
    <div className="h-14 bg-[#080B14]" />
    <StepSkeleton />
  </div>
);
