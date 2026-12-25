import React from 'react';
import { TEMPLAT_CETAK, type TemplatCetak } from '../rpp/utils/templatCetak';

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

const GAMBAR: Record<TemplatCetak, React.ReactNode> = {
  standar: (
    <>
      <path d="M10 10.5H70M10 12.5H70" stroke="#111" strokeWidth={0.8} />
      <rect x={10} y={16} width={60} height={10} rx={2} fill="#fef3c7" stroke="#111" strokeWidth={1.2} />
      <rect x={24} y={20} width={32} height={2.6} fill="#111" />
      <Baris y={29.5} w={26} warna="#111" />
      <Tabel garis="#111" kepala="#fde68a" label="#f5f5f5" />
    </>
  ),
  dinas: (
    <>
      <path d="M10 10H70M10 12.2H70" stroke="#111" strokeWidth={1} />
      <rect x={20} y={17} width={40} height={3} fill="#111" />
      <path d="M20 22.2H60" stroke="#111" strokeWidth={0.8} />
      <Baris y={29.5} w={26} warna="#111" />
      <Tabel garis="#111" kepala="#e5e5e5" />
    </>
  ),
  bingkai: (
    <>
      <rect x={3} y={3} width={74} height={54} fill="none" stroke="#0A1F5C" strokeWidth={1.8} />
      <rect x={5.5} y={5.5} width={69} height={49} fill="none" stroke="#0A1F5C" strokeWidth={0.6} />
      <path d="M22 14H58M22 23H58" stroke="#0A1F5C" strokeWidth={0.8} />
      <rect x={26} y={17} width={28} height={3} fill="#0A1F5C" />
      <path d="M10 30.7H27M53 30.7H70" stroke="#0A1F5C" strokeWidth={0.8} />
      <rect x={30} y={29.5} width={20} height={2.4} fill="#0A1F5C" />
      <Tabel garis="#0A1F5C" kepala="#C5DDFB" label="#EAF0FF" />
    </>
  ),
  pita: (
    <>
      <rect x={10} y={8} width={60} height={14} fill="#1D4ED8" />
      <rect x={10} y={8} width={3} height={14} fill="#FFC400" />
      <rect x={17} y={13.5} width={34} height={3} fill="#fff" />
      <path d="M10 26.5H38L42 30L38 33.5H10Z" fill="#0A1F5C" />
      <rect x={13} y={29} width={20} height={2} fill="#fff" />
      <Tabel garis="#1D4ED8" kepala="#1D4ED8" label="#EAF0FF" />
    </>
  ),
  ringkas: (
    <>
      <rect x={10} y={11} width={38} height={4} fill="#111" />
      <Baris y={18} w={24} />
      <path d="M10 24H70" stroke="#111" strokeWidth={0.6} />
      <Baris y={29.5} w={20} warna="#111" />
      <Tabel garis="#9ca3af" kepala="none" polos />
    </>
  ),
  nusantara: (
    <>
      <rect x={10} y={8} width={60} height={6} fill="#78350F" />
      {[14, 22, 30, 38, 46, 54, 62].map((x) => (
        <path key={x} d={`M${x} 11l2 -2l2 2l-2 2z`} fill="#FFE48A" />
      ))}
      <rect x={22} y={18} width={36} height={3} fill="#78350F" />
      <Baris y={23} w={0} />
      <path d="M10 30.7l2.4 -2.4l2.4 2.4l-2.4 2.4z" fill="#78350F" />
      <rect x={17} y={29.5} width={24} height={2.4} fill="#78350F" />
      <Tabel garis="#A16207" kepala="#78350F" label="#FEF3C7" />
    </>
  ),
};

interface Props {
  nilai: TemplatCetak;
  onPilih: (id: TemplatCetak) => void;
}

export const PilihTemplatCetak: React.FC<Props> = ({ nilai, onPilih }) => (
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
            {GAMBAR[t.id]}
          </svg>
          <span>{t.nama}</span>
        </button>
      ))}
    </div>
    <p className="text-xs text-neutral-600" aria-live="polite">
      {TEMPLAT_CETAK.find((t) => t.id === nilai)?.ket} Berlaku untuk ATP, RPP, dan lampirannya. Isi dokumen tidak berubah.
    </p>
  </div>
);
