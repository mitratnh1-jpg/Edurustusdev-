import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';

const kotak = 'w-full px-2.5 py-2 border border-black rounded-lg text-xs bg-white font-medium';

interface PilihTunggalProps {
  id: string;
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  /** Pasangan nilai dan label yang tampil di daftar. */
  opsi: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}

/** Daftar turun satu pilihan (memakai select bawaan peramban agar nyaman di HP dan tablet). */
export const PilihTunggal: React.FC<PilihTunggalProps> = ({ id, label, value, onChange, opsi, placeholder = 'Pilih', className }) => (
  <div className={className}>
    <label htmlFor={id} className="font-bold text-neutral-700 block mb-0.5 text-[11px]">{label}</label>
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${kotak} appearance-none pr-8 ${value ? 'text-neutral-900' : 'text-neutral-500'}`}
      >
        <option value="">{placeholder}</option>
        {opsi.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-700" aria-hidden="true" />
    </div>
  </div>
);

interface PilihBanyakProps {
  id: string;
  label: string;
  opsi: string[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  /** Izinkan guru mengetik pilihan sendiri di dalam daftar. */
  bolehKetik?: boolean;
  bantuan?: string;
}

/**
 * Daftar turun pilihan ganda: daftar disembunyikan sampai dibuka, pilihan terlihat sebagai label
 * yang bisa dihapus satu per satu, dan guru boleh menambah pilihan sendiri.
 */
export const PilihBanyak: React.FC<PilihBanyakProps> = ({
  id,
  label,
  opsi,
  value,
  onChange,
  placeholder = 'Pilih dari daftar',
  bolehKetik = true,
  bantuan,
}) => {
  const [buka, setBuka] = useState(false);
  const [ketik, setKetik] = useState('');
  const wadah = useRef<HTMLDivElement>(null);

  // Tutup bila mengetuk di luar daftar
  useEffect(() => {
    if (!buka) return;
    const luar = (e: MouseEvent | TouchEvent) => {
      if (wadah.current && !wadah.current.contains(e.target as Node)) setBuka(false);
    };
    document.addEventListener('mousedown', luar);
    document.addEventListener('touchstart', luar);
    return () => {
      document.removeEventListener('mousedown', luar);
      document.removeEventListener('touchstart', luar);
    };
  }, [buka]);

  const ada = (o: string) => value.includes(o);
  const toggle = (o: string) => onChange(ada(o) ? value.filter((v) => v !== o) : [...value, o]);
  const tambah = () => {
    const t = ketik.trim();
    if (!t) return;
    if (!ada(t)) onChange([...value, t]);
    setKetik('');
  };

  return (
    <div ref={wadah} onKeyDown={(e) => e.key === 'Escape' && setBuka(false)}>
      <label htmlFor={id} className="font-bold text-neutral-700 block mb-0.5 text-[11px]">{label}</label>
      <button
        id={id}
        type="button"
        aria-expanded={buka}
        aria-controls={`${id}-daftar`}
        onClick={() => setBuka(!buka)}
        className={`${kotak} flex items-center justify-between gap-2 text-left`}
      >
        <span className={value.length ? 'text-neutral-900 font-bold' : 'text-neutral-500'}>
          {value.length ? `${value.length} dipilih` : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${buka ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border border-black bg-neutral-900 text-white text-[11px] font-bold">
              {v}
              <button type="button" onClick={() => toggle(v)} aria-label={`Hapus ${v}`} className="rounded-full p-0.5 hover:bg-white/20">
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {buka && (
        <div id={`${id}-daftar`} className="mt-1.5 border-2 border-black rounded-lg bg-white shadow-[3px_3px_0px_#000] overflow-hidden">
          <div className="max-h-60 overflow-y-auto divide-y divide-neutral-200" role="group" aria-label={label}>
            {opsi.map((o) => (
              <label key={o} className={`flex items-start gap-2.5 px-2.5 py-2 text-xs cursor-pointer hover:bg-amber-50 ${ada(o) ? 'bg-amber-100/70 font-bold' : 'font-medium'}`}>
                <input type="checkbox" checked={ada(o)} onChange={() => toggle(o)} className="mt-0.5 w-4 h-4 accent-black shrink-0" />
                <span>{o}</span>
              </label>
            ))}
          </div>
          {bolehKetik && (
            <div className="flex gap-1.5 p-2 border-t-2 border-black bg-neutral-50">
              <input
                type="text"
                value={ketik}
                onChange={(e) => setKetik(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    tambah();
                  }
                }}
                placeholder="Tidak ada di daftar? Ketik sendiri"
                aria-label={`Tambah pilihan sendiri untuk ${label}`}
                className="flex-1 min-w-0 px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-medium"
              />
              <button type="button" onClick={tambah} className="px-2.5 py-1.5 rounded-lg border border-black bg-emerald-300 text-black text-xs font-black flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah
              </button>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-t border-black/30 bg-neutral-100">
            <button type="button" onClick={() => onChange([])} disabled={value.length === 0} className="text-[11px] font-bold text-rose-700 disabled:text-neutral-400">
              Hapus semua
            </button>
            <button type="button" onClick={() => setBuka(false)} className="px-3 py-1 rounded-lg border border-black bg-neutral-900 text-white text-[11px] font-black">
              Selesai
            </button>
          </div>
        </div>
      )}
      {bantuan && <p className="text-[10px] text-neutral-500 mt-1 leading-snug">{bantuan}</p>}
    </div>
  );
};
