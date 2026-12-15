import React, { useMemo, useState } from 'react';
import { FloatingSheet } from './FloatingSheet';
import { IkonPratinjau } from './IkonPratinjau';
import { cariIkon } from '../materi/utils/ikonIlustrasi';
import { cariKatalogIkon, DAFTAR_JENJANG_IKON, KATEGORI_IKON, namaIkonKatalog, type JenjangIkon, type KategoriIkon } from '../materi/utils/ikonKatalog';

interface Props {
  judul?: string;
  nilai?: string;
  onPilih: (nilai: string, nama: string) => void;
  onOtomatis?: () => void;
  onTutup: () => void;
}

const HALAMAN = 72;
const chip = 'h-9 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold whitespace-nowrap';

const PemilihIkon: React.FC<Props> = ({ judul = 'Pilih ikon', nilai, onPilih, onOtomatis, onTutup }) => {
  const [kata, setKata] = useState('');
  const [jenjang, setJenjang] = useState<JenjangIkon | ''>('');
  const [kategori, setKategori] = useState<KategoriIkon | ''>('');
  const [batas, setBatas] = useState(HALAMAN);
  const [sendiri, setSendiri] = useState('');
  const [galat, setGalat] = useState('');

  const hasil = useMemo(() => cariKatalogIkon({ kata, jenjang, kategori }), [kata, jenjang, kategori]);
  const tampil = hasil.slice(0, batas);

  const pakaiSendiri = () => {
    const v = sendiri.trim();
    if (!v) return;
    if (cariIkon(v).jenis === 'teks') {
      setGalat('Tidak dikenali. Ketik satu emoji atau nama benda umum, misalnya sepeda, atom, atau 🚲.');
      return;
    }
    setGalat('');
    onPilih(v.slice(0, 24), namaIkonKatalog(v));
  };

  return (
    <FloatingSheet open title={judul} subtitle="Pilih dari pustaka sesuai jenjang, atau ketik ikon sendiri" onClose={onTutup}>
      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-stone-900">Cari ikon</span>
          <input
            type="search"
            className="rt-input w-full"
            style={{ fontSize: 16 }}
            placeholder="Contoh: sel, peta, laptop, tari"
            value={kata}
            onChange={(e) => { setKata(e.target.value); setBatas(HALAMAN); }}
          />
        </label>
        <div role="radiogroup" aria-label="Jenjang" className="flex flex-wrap gap-2">
          <button type="button" role="radio" aria-checked={jenjang === ''} className={`${chip} ${jenjang === '' ? 'bg-[#FEF08A]' : 'bg-white'}`} onClick={() => { setJenjang(''); setBatas(HALAMAN); }}>Semua jenjang</button>
          {DAFTAR_JENJANG_IKON.map((j) => (
            <button key={j} type="button" role="radio" aria-checked={jenjang === j} className={`${chip} ${jenjang === j ? 'bg-[#FEF08A]' : 'bg-white'}`} onClick={() => { setJenjang(j); setBatas(HALAMAN); }}>{j}</button>
          ))}
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-stone-900">Kategori</span>
          <select className="rt-input w-full" style={{ fontSize: 16 }} value={kategori} onChange={(e) => { setKategori(e.target.value as KategoriIkon | ''); setBatas(HALAMAN); }}>
            <option value="">Semua kategori</option>
            {KATEGORI_IKON.map((k) => <option key={k.kode} value={k.kode}>{k.nama}</option>)}
          </select>
        </label>
        <p role="status" className="text-[11px] text-stone-700">{hasil.length} ikon ditemukan</p>
        {tampil.length === 0 ? (
          <p className="text-xs text-stone-800 rounded-lg border border-stone-300 bg-white p-3">Tidak ada ikon yang cocok. Ubah kata kunci atau pilih semua jenjang, atau ketik ikon sendiri di bawah.</p>
        ) : (
          <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {tampil.map((e) => {
              const aktif = nilai === e.nilai;
              return (
                <li key={`${e.nilai}-${e.kategori}`} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => onPilih(e.nilai, e.nama)}
                    className={`w-full min-h-[76px] p-1.5 flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-stone-900 text-stone-900 ${aktif ? 'bg-[#FEF08A]' : 'bg-white hover:bg-stone-50'}`}
                  >
                    <IkonPratinjau nilai={e.nilai} ukuran={34} />
                    <span className="w-full text-center text-[11px] leading-tight break-words">{e.nama}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {hasil.length > batas && (
          <div className="flex justify-center">
            <button type="button" className="rt-btn" onClick={() => setBatas((b) => b + HALAMAN)}>Tampilkan lebih banyak</button>
          </div>
        )}
        <div className="rounded-lg border border-stone-300 bg-white p-3 space-y-2">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-stone-900">Ikon sendiri (emoji atau nama benda)</span>
            <input className="rt-input w-full" style={{ fontSize: 16 }} maxLength={24} value={sendiri} onChange={(e) => { setSendiri(e.target.value); setGalat(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); pakaiSendiri(); } }} placeholder="Contoh: 🚲 atau mikroskop" />
          </label>
          {galat && <p role="alert" className="text-[11px] font-bold text-red-700">{galat}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rt-btn rt-btn-primary" onClick={pakaiSendiri} disabled={!sendiri.trim()}>Pakai ikon ini</button>
            {onOtomatis && <button type="button" className="rt-btn" onClick={onOtomatis}>Pakai ikon otomatis dari teks</button>}
          </div>
        </div>
      </div>
    </FloatingSheet>
  );
};

export default PemilihIkon;
