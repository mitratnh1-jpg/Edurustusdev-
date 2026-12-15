import React, { useState } from 'react';
import { bacaDataGrafik } from '../materi/utils/komposisiOtomatis';
import { BATAS_VISUAL, normalisasiVisual, type VisualInstruction } from '../materi/utils/visualRegistry';

/** Isian data grafik. Draf disimpan lokal dan baru diterapkan bila lengkap, agar ketikan setengah jadi tidak hilang. */
export const EditorGrafik: React.FC<{ nomor: number; judul: string; visual?: VisualInstruction; onSimpan: (v: VisualInstruction) => void }> = ({ nomor, judul, visual, onSimpan }) => {
  const [data, setData] = useState((visual?.data ?? []).map((d) => `${d.label} ; ${d.value}`).join('\n'));
  const [satuan, setSatuan] = useState(visual?.unit ?? '');
  const [sumber, setSumber] = useState(visual?.source ?? '');
  const [alt, setAlt] = useState(visual?.altText ?? '');
  const [pesan, setPesan] = useState('');

  const simpan = () => {
    const { data: titik, salah } = bacaDataGrafik(data);
    if (salah.length) return setPesan(`Baris belum terbaca: "${salah[0]}". Tulis seperti: Senin ; 12`);
    if (titik.length < 2 || !satuan.trim() || !sumber.trim()) return setPesan('Isi minimal 2 baris data, satuan, dan sumber.');
    if (titik.length > BATAS_VISUAL.dataChart) return setPesan(`Maksimal ${BATAS_VISUAL.dataChart} baris data.`);
    const hasil = normalisasiVisual({
      purpose: `Membandingkan data ${judul}`, subject: judul, keyElements: [], relationships: [], labels: [], visualEmphasis: '', context: '', layout: '',
      ...visual, type: 'data-chart', data: titik, unit: satuan, source: sumber, altText: alt,
    }).instruksi;
    onSimpan(hasil);
    setPesan('Grafik disimpan.');
  };

  const kolom = { className: 'rt-input', style: { fontSize: 16 } };
  return (
    <div className="space-y-1">
      <label className="block space-y-1"><span className="text-xs font-semibold">Data (satu baris: label ; angka)</span><textarea {...kolom} rows={4} aria-label={`Data grafik slide ${nomor}`} value={data} onChange={(e) => setData(e.target.value)} /></label>
      <input {...kolom} aria-label={`Satuan grafik slide ${nomor}`} placeholder="Satuan, mis. murid" value={satuan} onChange={(e) => setSatuan(e.target.value)} />
      <input {...kolom} aria-label={`Sumber data slide ${nomor}`} placeholder="Sumber data" value={sumber} onChange={(e) => setSumber(e.target.value)} />
      <input {...kolom} aria-label={`Teks alternatif grafik slide ${nomor}`} placeholder="Teks alternatif (isi grafik)" value={alt} onChange={(e) => setAlt(e.target.value)} />
      <button type="button" className="rt-btn rt-btn-sm" onClick={simpan}>Simpan grafik</button>
      <p role="status" className="text-[11px] text-neutral-700">{pesan}</p>
    </div>
  );
};
