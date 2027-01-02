import React from 'react';
import { BATAS_NAMA, NAMA_DOKUMEN, type PilihanNama } from '../rpp/utils/namaDokumen';

interface Props {
  nilai: PilihanNama;
  onPilih: (p: PilihanNama) => void;
}

export const PilihNamaDokumen: React.FC<Props> = ({ nilai, onPilih }) => (
  <div className="space-y-2 pt-2">
    <span className="rt-label block">Nama dokumen</span>
    <div role="group" aria-label="Nama dokumen" className="flex flex-wrap gap-2">
      {NAMA_DOKUMEN.map((n) => (
        <button key={n.id} type="button" aria-pressed={nilai.id === n.id} onClick={() => onPilih({ ...nilai, id: n.id })} className="rt-tab">
          {n.nama}
        </button>
      ))}
    </div>
    {nilai.id === 'sendiri' && (
      <input
        type="text"
        className="rt-input w-full max-w-md"
        aria-label="Tulis nama dokumen"
        placeholder="Misalnya: Rancangan Ajar"
        maxLength={BATAS_NAMA}
        value={nilai.teks}
        onChange={(e) => onPilih({ ...nilai, teks: e.target.value.slice(0, BATAS_NAMA) })}
      />
    )}
    <p className="text-xs text-neutral-600" aria-live="polite">
      {NAMA_DOKUMEN.find((n) => n.id === nilai.id)?.ket} Yang berganti hanya judul, lembar pengesahan, dan judul lampiran.
    </p>
  </div>
);
