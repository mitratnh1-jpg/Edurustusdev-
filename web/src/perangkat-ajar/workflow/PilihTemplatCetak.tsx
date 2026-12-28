import React from 'react';
import { TEMPLAT_CETAK, WARNA_CETAK, paletWarna, type PaletCetak, type TemplatCetak, type WarnaCetak } from '../rpp/utils/templatCetak';

const Baris: React.FC<{ y: number; w?: number; warna?: string }> = ({ y, w = 60, warna = '#c4c8d4' }) => (
  <rect x={10} y={y} width={w} height={2.4} rx={1} fill={warna} />
);

const Tabel: React.FC<{ garis: string; kepala: string; label?: string; polos?: boolean }> = ({ garis, kepala, label = 'none', polos }) => (
  <g>
    <rect x={10} y={35} width={60} height={5} fill={kepala} />
    <rect x={10} y={40} width={16} height={12} fill={label} />
    <path d="M10 35H70M10 40H70M10 46H70M10 52H70" stroke={garis} strokeWidth={0.9} fill="none" />
    {!polos && <path d="M10 35V52M26 35V52M70 35V52" stroke={garis} strokeWidth={0.9} fill="none" />}
  </g>
);

type Gambar = (w: PaletCetak | null) => React.ReactNode;

const GAMBAR: Record<TemplatCetak, Gambar> = {
  standar: (w) => (
    <>
      <path d="M10 10.5H70M10 12.5H70" stroke="#111" strokeWidth={0.8} />
      <rect x={10} y={16} width={60} height={10} rx={2} fill={w?.muda ?? '#fef3c7'} stroke={w?.tegas ?? '#111'} strokeWidth={1.2} />
      <rect x={24} y={20} width={32} height={2.6} fill={w?.tegas ?? '#111'} />
      <Baris y={29.5} w={26} warna={w?.tegas ?? '#111'} />
      <Tabel garis="#111" kepala={w?.muda ?? '#fde68a'} label={w?.lembut ?? '#f5f5f5'} />
    </>
  ),
  dinas: (w) => (
    <>
      <path d="M10 10H70M10 12.2H70" stroke="#111" strokeWidth={1} />
      <rect x={20} y={17} width={40} height={3} fill={w?.tegas ?? '#111'} />
      <path d="M20 22.2H60" stroke={w?.tegas ?? '#111'} strokeWidth={0.8} />
      <Baris y={29.5} w={26} warna={w?.tegas ?? '#111'} />
      <Tabel garis="#111" kepala={w?.muda ?? '#e5e5e5'} />
    </>
  ),
  bingkai: (w) => {
    const garis = w?.tegas ?? '#0A1F5C';
    return (
      <>
        <rect x={3} y={3} width={74} height={54} fill="none" stroke={garis} strokeWidth={1.8} />
        <rect x={5.5} y={5.5} width={69} height={49} fill="none" stroke={garis} strokeWidth={0.6} />
        <path d="M22 14H58M22 23H58" stroke={garis} strokeWidth={0.8} />
        <rect x={26} y={17} width={28} height={3} fill={garis} />
        <path d="M10 30.7H27M53 30.7H70" stroke={garis} strokeWidth={0.8} />
        <rect x={30} y={29.5} width={20} height={2.4} fill={garis} />
        <Tabel garis={garis} kepala={w?.muda ?? '#C5DDFB'} label={w?.lembut ?? '#EAF0FF'} />
      </>
    );
  },
  pita: (w) => {
    const utama = w?.utama ?? '#1D4ED8';
    return (
      <>
        <rect x={10} y={8} width={60} height={14} fill={utama} />
        <rect x={10} y={8} width={3} height={14} fill={w?.aksen ?? '#FFC400'} />
        <rect x={17} y={13.5} width={34} height={3} fill="#fff" />
        <path d="M10 26.5H38L42 30L38 33.5H10Z" fill={w?.tegas ?? '#0A1F5C'} />
        <rect x={13} y={29} width={20} height={2} fill="#fff" />
        <Tabel garis={utama} kepala={utama} label={w?.lembut ?? '#EAF0FF'} />
      </>
    );
  },
  ringkas: (w) => (
    <>
      <rect x={10} y={11} width={38} height={4} fill={w?.tegas ?? '#111'} />
      <Baris y={18} w={24} />
      <path d="M10 24H70" stroke={w?.tegas ?? '#111'} strokeWidth={0.6} />
      <Baris y={29.5} w={20} warna={w?.tegas ?? '#111'} />
      <Tabel garis="#9ca3af" kepala="none" polos />
    </>
  ),
  nusantara: (w) => {
    const tegas = w?.tegas ?? '#78350F';
    return (
      <>
        <rect x={10} y={8} width={60} height={6} fill={tegas} />
        {[14, 22, 30, 38, 46, 54, 62].map((x) => (
          <path key={x} d={`M${x} 11l2 -2l2 2l-2 2z`} fill={w?.muda ?? '#FFE48A'} />
        ))}
        <rect x={22} y={18} width={36} height={3} fill={tegas} />
        <path d="M10 30.7l2.4 -2.4l2.4 2.4l-2.4 2.4z" fill={tegas} />
        <rect x={17} y={29.5} width={24} height={2.4} fill={tegas} />
        <Tabel garis={w?.utama ?? '#A16207'} kepala={tegas} label={w?.lembut ?? '#FEF3C7'} />
      </>
    );
  },
};

interface Props {
  nilai: TemplatCetak;
  onPilih: (id: TemplatCetak) => void;
  warna?: WarnaCetak;
  onWarna?: (id: WarnaCetak) => void;
}

const Contoh: React.FC<{ palet: PaletCetak | null }> = ({ palet }) => (
  <svg viewBox="0 0 18 18" className="w-[18px] h-[18px] shrink-0 rounded-full border border-white" aria-hidden="true">
    <rect width={18} height={18} fill={palet?.tegas ?? '#111111'} />
    <rect x={6} width={12} height={18} fill={palet?.utama ?? '#fde68a'} />
    <rect x={12} width={6} height={18} fill={palet?.muda ?? '#ffffff'} />
  </svg>
);

export const PilihTemplatCetak: React.FC<Props> = ({ nilai, onPilih, warna = 'bawaan', onWarna }) => {
  const palet = paletWarna(warna);
  return (
    <div className="space-y-2">
      <div role="group" aria-label="Templat cetak" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {TEMPLAT_CETAK.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={nilai === t.id}
            onClick={() => onPilih(t.id)}
            className="rt-templat"
          >
            <svg viewBox="0 0 80 60" className="w-full h-auto block bg-white rounded" aria-hidden="true">
              {GAMBAR[t.id](palet)}
            </svg>
            <span>{t.nama}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-neutral-600" aria-live="polite">
        {TEMPLAT_CETAK.find((t) => t.id === nilai)?.ket} Berlaku untuk ATP, RPP, dan lampirannya. Isi dokumen tidak berubah.
      </p>
      {onWarna && (
        <div className="space-y-2 pt-2">
          <span className="rt-label block">Warna templat</span>
          <div role="group" aria-label="Warna templat" className="flex flex-wrap gap-2">
            {WARNA_CETAK.map((w) => (
              <button key={w.id} type="button" aria-pressed={warna === w.id} onClick={() => onWarna(w.id)} className="rt-tab">
                <Contoh palet={w.palet} />
                {w.nama}
              </button>
            ))}
          </div>
          <p className="text-xs text-neutral-600" aria-live="polite">
            {WARNA_CETAK.find((w) => w.id === warna)?.ket}{palet && ' Bisa dipasang di semua templat.'}
          </p>
        </div>
      )}
    </div>
  );
};
