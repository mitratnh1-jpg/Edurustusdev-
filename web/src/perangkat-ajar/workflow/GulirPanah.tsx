import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  /** Kelas untuk elemen yang bisa digeser (isi bilah). */
  className?: string;
  /** Kelas untuk pembungkus luar (mis. batas lebar). */
  kelasLuar?: string;
  /** Tag elemen yang digeser; `ol` dipakai untuk daftar langkah. */
  tag?: 'div' | 'ol';
  /** Warna tombol panah: `biru` untuk bilah biru, `netral` untuk latar terang. */
  varian?: 'biru' | 'netral' | 'lembut';
  label?: string;
  role?: string;
  ariaLabel?: string;
}

/**
 * Bilah yang bisa digeser ke samping dengan tombol panah kiri dan kanan agar nyaman dipakai dengan mouse di desktop.
 * Panah hanya muncul bila isi melebihi lebar; bilah gulir bawaan disembunyikan.
 */
export const GulirPanah: React.FC<Props> = ({ children, className = '', kelasLuar = '', tag = 'div', varian = 'netral', label = 'bilah', role, ariaLabel }) => {
  const ref = useRef<HTMLElement | null>(null);
  const [st, setSt] = useState({ lebih: false, kiri: false, kanan: false });
  const hitung = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const lebih = el.scrollWidth > el.clientWidth + 2;
    const kiri = el.scrollLeft > 2;
    const kanan = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setSt((p) => (p.lebih === lebih && p.kiri === kiri && p.kanan === kanan ? p : { lebih, kiri, kanan }));
  }, []);
  useEffect(() => {
    hitung();
    const el = ref.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(hitung) : null;
    ro?.observe(el);
    window.addEventListener('resize', hitung);
    return () => { ro?.disconnect(); window.removeEventListener('resize', hitung); };
  }, [hitung]);
  useEffect(() => { hitung(); });

  const geser = (arah: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: arah * Math.max(160, Math.round(el.clientWidth * 0.7)), behavior: 'smooth' });
  };
  const tombol = varian === 'biru'
    ? 'bg-white/20 text-white hover:bg-white/35 disabled:opacity-30 disabled:hover:bg-white/20'
    : varian === 'lembut'
      ? 'bg-white text-[#0369a1] border border-[#e5e0da] shadow-sm hover:bg-[#e0f2fe] disabled:opacity-30 disabled:hover:bg-white'
      : 'bg-white text-stone-900 border-2 border-stone-900 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-white';
  const dasar = `shrink-0 w-8 h-9 inline-flex items-center justify-center rounded-lg transition-colors ${tombol}`;
  const Tag = tag as React.ElementType;
  return (
    <div className={`flex items-center gap-1 min-w-0 ${kelasLuar}`}>
      {st.lebih && (
        <button type="button" className={dasar} aria-label={`Geser ${label} ke kiri`} title="Geser ke kiri" disabled={!st.kiri} onClick={() => geser(-1)}>
          <ChevronLeft className="w-5 h-5" aria-hidden />
        </button>
      )}
      <Tag ref={ref} role={role} aria-label={ariaLabel} onScroll={hitung} className={`flex-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
        {children}
      </Tag>
      {st.lebih && (
        <button type="button" className={dasar} aria-label={`Geser ${label} ke kanan`} title="Geser ke kanan" disabled={!st.kanan} onClick={() => geser(1)}>
          <ChevronRight className="w-5 h-5" aria-hidden />
        </button>
      )}
    </div>
  );
};
