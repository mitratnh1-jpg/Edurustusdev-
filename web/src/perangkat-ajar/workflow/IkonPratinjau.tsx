import React from 'react';
import { cariIkon, cariIkonDariTeks, htmlIkon, htmlIkonDariTeks } from '../materi/utils/ikonIlustrasi';

const TEMA_IKON = {
  '--k': '#1d1b2f',
  '--p': '#ff8fab',
  '--y': '#ffd23f',
  '--t': '#4ecdc4',
  '--v': '#b69cff',
  '--o': '#ff9f5a',
  '--g': '#9be564',
} as React.CSSProperties;

interface Props {
  nilai: string;
  ukuran?: number;
  dariTeks?: boolean;
}

export const IkonPratinjau: React.FC<Props> = ({ nilai, ukuran = 28, dariTeks = false }) => {
  const ikon = dariTeks ? cariIkonDariTeks(nilai) : cariIkon(nilai);
  const kotak: React.CSSProperties = { width: ukuran, height: ukuran };
  if (ikon.jenis === 'emoji') {
    return (
      <span aria-hidden className="inline-flex items-center justify-center shrink-0 leading-none" style={{ ...kotak, fontSize: Math.round(ukuran * 0.78) }}>
        {ikon.emoji}
      </span>
    );
  }
  if (ikon.jenis === 'svg') {
    return <span aria-hidden className="inline-flex items-center justify-center shrink-0" style={{ ...TEMA_IKON, ...kotak }} dangerouslySetInnerHTML={{ __html: dariTeks ? htmlIkonDariTeks(nilai, ukuran) : htmlIkon(nilai, ukuran) }} />;
  }
  return (
    <span aria-hidden className="inline-flex items-center justify-center shrink-0 rounded border border-dashed border-stone-500 text-[10px] text-stone-700" style={kotak}>
      -
    </span>
  );
};
