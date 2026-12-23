import React, { useState } from 'react';
import { bacaNilai } from '../../utils/nilaiAkhir';

interface KolomNilaiProps {
  nilai: number | null | undefined;
  label: string;
  className: string;
  onSimpan: (nilai: number | null) => void;
}

export function KolomNilai({ nilai, label, className, onSimpan }: KolomNilaiProps) {
  const [draf, setDraf] = useState<string | null>(null);
  return (
    <input
      type="number"
      inputMode="decimal"
      min="0"
      max="100"
      step="any"
      placeholder="-"
      aria-label={label}
      value={draf ?? nilai ?? ''}
      onChange={(e) => {
        const teks = e.target.value;
        setDraf(teks);
        if (teks === '' && e.target.validity.badInput) return;
        const hasil = bacaNilai(teks);
        if (hasil !== undefined) onSimpan(hasil);
      }}
      onBlur={() => setDraf(null)}
      className={className}
    />
  );
}

interface KolomDeskripsiProps {
  nilai: string;
  label: string;
  className: string;
  onSimpan: (nilai: string) => void;
}

export function KolomDeskripsi({ nilai, label, className, onSimpan }: KolomDeskripsiProps) {
  const [draf, setDraf] = useState<string | null>(null);
  return (
    <textarea
      rows={2}
      maxLength={4000}
      placeholder="Deskripsi pencapaian kompetensi murid..."
      aria-label={label}
      value={draf ?? nilai}
      onChange={(e) => {
        setDraf(e.target.value);
        onSimpan(e.target.value);
      }}
      onBlur={() => setDraf(null)}
      className={className}
    />
  );
}
