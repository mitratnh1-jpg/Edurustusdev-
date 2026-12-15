import React, { Suspense } from 'react';
import { FloatingSheet } from './FloatingSheet';
import { IkonPratinjau } from './IkonPratinjau';

export const PemilihIkonMalas = React.lazy(() => import('./PemilihIkon'));

export const SkeletonPemilihIkon: React.FC<{ onTutup: () => void }> = ({ onTutup }) => (
  <FloatingSheet open title="Pilih ikon" subtitle="Memuat pustaka ikon" onClose={onTutup}>
    <div role="status" aria-busy="true" aria-label="Memuat pustaka ikon" className="space-y-3">
      <div className="h-10 rounded-lg bg-stone-300 animate-pulse" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((n) => <div key={n} className="h-9 w-16 rounded-full bg-stone-300 animate-pulse" />)}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {Array.from({ length: 12 }, (_, n) => <div key={n} className="h-[76px] rounded-lg bg-stone-300 animate-pulse" />)}
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  </FloatingSheet>
);

interface PemilihProps {
  judul?: string;
  nilai?: string;
  onPilih: (nilai: string, nama: string) => void;
  onOtomatis?: () => void;
  onTutup: () => void;
}

export const PemilihIkonMuat: React.FC<PemilihProps> = (p) => (
  <Suspense fallback={<SkeletonPemilihIkon onTutup={p.onTutup} />}>
    <PemilihIkonMalas {...p} />
  </Suspense>
);

interface FieldProps {
  label: string;
  nilai: string | undefined;
  otomatis: string;
  otomatisTeks?: string;
  onUbah: (v: string | undefined) => void;
}

const seg = 'min-h-9 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold text-stone-900 flex items-center gap-1.5';

export const PilihIkonField: React.FC<FieldProps> = ({ label, nilai, otomatis, otomatisTeks, onUbah }) => {
  const [buka, setBuka] = React.useState(false);
  const sendiri = nilai !== undefined && nilai !== '';
  const resolusi = nilai === undefined ? otomatis : nilai;
  return (
    <div className="space-y-1">
      <span className="text-xs font-semibold text-stone-900">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
        <span className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white">
          {resolusi ? <IkonPratinjau nilai={resolusi} ukuran={28} /> : <span className="text-[10px] leading-tight text-center text-stone-800">{nilai === undefined ? otomatisTeks || 'Kosong' : 'Kosong'}</span>}
        </span>
        <button type="button" role="radio" aria-checked={nilai === undefined} className={`${seg} ${nilai === undefined ? 'bg-[#FEF08A]' : 'bg-white'}`} onClick={() => onUbah(undefined)}>Otomatis</button>
        <button type="button" role="radio" aria-checked={nilai === ''} className={`${seg} ${nilai === '' ? 'bg-[#FEF08A]' : 'bg-white'}`} onClick={() => onUbah('')}>Tanpa ikon</button>
        <button type="button" role="radio" aria-checked={sendiri} className={`${seg} ${sendiri ? 'bg-[#FEF08A]' : 'bg-white'}`} onClick={() => setBuka(true)}>{sendiri ? 'Ganti ikon' : 'Pilih ikon'}</button>
      </div>
      {buka && (
        <PemilihIkonMuat
          judul={label}
          nilai={sendiri ? nilai : undefined}
          onPilih={(v) => { onUbah(v); setBuka(false); }}
          onOtomatis={() => { onUbah(undefined); setBuka(false); }}
          onTutup={() => setBuka(false)}
        />
      )}
    </div>
  );
};
