import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { DAFTAR_GERAK, MAKS_IKON_ILUSTRASI, susunBarisIlustrasi, uraiBarisIlustrasi, type DataIlustrasi, type ItemIlustrasi, type UkuranIlustrasi } from '../materi/utils/slideKaya';
import { cariIkon } from '../materi/utils/ikonIlustrasi';
import { IkonPratinjau } from './IkonPratinjau';
import { PemilihIkonMuat } from './PilihIkonField';
import { KARTU_BIRU } from './slideKartu';

interface Props { isi: string; nomor: number; onUbah: (isi: string) => void }

const inp = 'rt-input';
const ikonBtn = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border border-[#d3cdc5] bg-white text-[#0369a1] hover:bg-[#e0f2fe] disabled:opacity-35 disabled:hover:bg-white';
const ikonBtnHapus = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border-2 border-[#9b1c12] bg-white text-[#9b1c12] hover:bg-[#fdecea] disabled:opacity-40';
const NAMA_GERAK: Record<string, string> = { melayang: 'Melayang', berdenyut: 'Berdenyut', goyang: 'Goyang', putar: 'Berputar', lompat: 'Melompat', gelombang: 'Gelombang', tanpa: 'Diam' };

const Isian: React.FC<{ nilai: string; onCommit: (v: string) => void; label: string; placeholder?: string }> = ({ nilai, onCommit, label, placeholder }) => {
  const [draf, setDraf] = useState(nilai);
  useEffect(() => setDraf(nilai), [nilai]);
  return <input className={inp} style={{ fontSize: 16 }} value={draf} aria-label={label} placeholder={placeholder} onChange={(e) => setDraf(e.target.value)} onBlur={() => { if (draf !== nilai) onCommit(draf); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />;
};

const tampilan = (it: ItemIlustrasi): { ikon: string; label: string } => {
  if (!it.label && cariIkon(it.nama).jenis === 'teks') return { ikon: '', label: it.nama };
  return { ikon: it.nama, label: it.label };
};

const KartuIlustrasi: React.FC<{ data: DataIlustrasi; ke: number; nomor: number; terbuka: boolean; onBuka: () => void; onSimpan: (d: DataIlustrasi) => void; onHapus: () => void }> = ({ data, ke, nomor, terbuka, onBuka, onSimpan, onHapus }) => {
  const [pemilih, setPemilih] = useState<number | 'tambah' | null>(null);
  const set = (patch: Partial<DataIlustrasi>) => onSimpan({ ...data, ...patch });
  const setItem = (i: number, it: ItemIlustrasi) => set({ item: data.item.map((x, j) => (j === i ? it : x)) });
  const urut = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= data.item.length) return; const n = [...data.item]; [n[i], n[j]] = [n[j], n[i]]; set({ item: n }); };
  const judul = `Ilustrasi ${ke + 1}`;
  return (
    <div className="rounded-lg border border-stone-300 bg-white p-2 space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden" aria-hidden>
          {data.item.map((it, i) => { const t = tampilan(it); return <IkonPratinjau key={i} nilai={t.ikon || t.label} ukuran={24} dariTeks={!t.ikon} />; })}
        </div>
        <span className="text-xs font-bold shrink-0">{judul}</span>
        <button type="button" className="rt-btn rt-btn-sm shrink-0" aria-expanded={terbuka} onClick={onBuka}>
          {terbuka ? <ChevronUp className="w-4 h-4" aria-hidden /> : <ChevronDown className="w-4 h-4" aria-hidden />}{terbuka ? 'Tutup' : 'Edit'}
        </button>
      </div>
      {terbuka && (
        <div className="space-y-2">
          <span className="block text-xs font-semibold">Ikon dan teks (maksimal {MAKS_IKON_ILUSTRASI}, urutan dari kiri)</span>
          {data.item.map((it, i) => {
            const t = tampilan(it);
            return (
              <div key={i} className="flex flex-wrap items-center gap-1.5">
                <span className="w-6 text-center text-[11px] font-mono font-black">{i + 1}</span>
                <button type="button" className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-stone-100" aria-label={`Pilih ikon ${i + 1} ${judul.toLowerCase()} slide ${nomor}${t.ikon ? '' : ' (saat ini otomatis)'}`} onClick={() => setPemilih(i)}>
                  {t.ikon || t.label ? <IkonPratinjau nilai={t.ikon || t.label} ukuran={28} dariTeks={!t.ikon} /> : <span className="text-[10px] text-stone-800">Pilih</span>}
                </button>
                <div className="flex-1 min-w-[7rem]"><Isian label={`Teks ikon ${i + 1} ${judul.toLowerCase()} slide ${nomor}`} nilai={t.label} placeholder="Teks di bawah ikon" onCommit={(x) => setItem(i, t.ikon ? { nama: t.ikon, label: x } : { nama: x, label: '' })} /></div>
                <button type="button" className={ikonBtn} aria-label={`Geser ikon ${i + 1} ke kiri`} disabled={i === 0} onClick={() => urut(i, -1)}><ArrowLeft className="w-4 h-4" /></button>
                <button type="button" className={ikonBtn} aria-label={`Geser ikon ${i + 1} ke kanan`} disabled={i === data.item.length - 1} onClick={() => urut(i, 1)}><ArrowRight className="w-4 h-4" /></button>
                <button type="button" className={ikonBtnHapus} aria-label={`Hapus ikon ${i + 1}`} disabled={data.item.length <= 1} onClick={() => set({ item: data.item.filter((_, j) => j !== i) })}><Trash2 className="w-4 h-4" /></button>
              </div>
            );
          })}
          <button type="button" className="rt-btn rt-btn-sm" disabled={data.item.length >= MAKS_IKON_ILUSTRASI} onClick={() => setPemilih('tambah')}>Tambah ikon dari pustaka</button>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="block space-y-1"><span className="text-xs font-semibold">Susunan</span>
              <select className={inp} style={{ fontSize: 16 }} value={data.alur ? 'alur' : 'kumpulan'} onChange={(e) => set({ alur: e.target.value === 'alur' })}>
                <option value="alur">Alur berpanah</option><option value="kumpulan">Kumpulan tanpa panah</option>
              </select>
            </label>
            <label className="block space-y-1"><span className="text-xs font-semibold">Gerak</span>
              <select className={inp} style={{ fontSize: 16 }} value={data.gerak} onChange={(e) => set({ gerak: e.target.value })}>
                {DAFTAR_GERAK.map((g) => <option key={g} value={g}>{NAMA_GERAK[g] || g}</option>)}
              </select>
            </label>
            <label className="block space-y-1"><span className="text-xs font-semibold">Ukuran ikon</span>
              <select className={inp} style={{ fontSize: 16 }} value={data.ukuran} onChange={(e) => set({ ukuran: e.target.value as UkuranIlustrasi })}>
                <option value="">Otomatis</option><option value="kecil">Kecil</option><option value="sedang">Sedang</option><option value="besar">Besar</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1"><span className="text-xs font-semibold">Keterangan di bawah gambar</span><Isian label={`Keterangan ${judul.toLowerCase()} slide ${nomor}`} nilai={data.teks} onCommit={(x) => set({ teks: x })} /></label>
          <label className="block space-y-1"><span className="text-xs font-semibold">Teks alternatif (untuk pembaca layar, opsional)</span><Isian label={`Teks alternatif ${judul.toLowerCase()} slide ${nomor}`} nilai={data.alt} onCommit={(x) => set({ alt: x })} /></label>
          <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={onHapus}><Trash2 className="w-4 h-4" aria-hidden />Hapus ilustrasi</button>
        </div>
      )}
      {pemilih !== null && (
        <PemilihIkonMuat
          judul={pemilih === 'tambah' ? 'Tambah ikon ilustrasi' : `Ikon ${pemilih + 1}`}
          nilai={pemilih === 'tambah' ? undefined : tampilan(data.item[pemilih] ?? { nama: '', label: '' }).ikon || undefined}
          onPilih={(nilai, nama) => {
            if (pemilih === 'tambah') set({ item: [...data.item, { nama: nilai, label: nama }].slice(0, MAKS_IKON_ILUSTRASI) });
            else { const t = tampilan(data.item[pemilih]); setItem(pemilih, { nama: nilai, label: t.label }); }
            setPemilih(null);
          }}
          onOtomatis={pemilih === 'tambah' ? undefined : () => { const t = tampilan(data.item[pemilih]); setItem(pemilih, { nama: t.label || t.ikon, label: '' }); setPemilih(null); }}
          onTutup={() => setPemilih(null)}
        />
      )}
    </div>
  );
};

export const EditorIlustrasiKaya: React.FC<Props> = ({ isi, nomor, onUbah }) => {
  const baris = isi.split('\n');
  const daftar = baris.map((b, i) => ({ i, data: uraiBarisIlustrasi(b) })).filter((x): x is { i: number; data: DataIlustrasi } => !!x.data);
  const [terbuka, setTerbuka] = useState<number | null>(null);
  const jumlahLalu = useRef(daftar.length);
  useEffect(() => {
    if (daftar.length > jumlahLalu.current) setTerbuka(daftar.length - 1);
    jumlahLalu.current = daftar.length;
  }, [daftar.length]);
  if (!daftar.length) return null;
  const ganti = (i: number, teks: string | null) => onUbah(baris.flatMap((b, j) => (j === i ? (teks === null ? [] : [teks]) : [b])).join('\n'));
  return (
    <section className="rt-card p-3 space-y-2" style={KARTU_BIRU} aria-label={`Editor ilustrasi slide ${nomor}`}>
      <h3 className="font-semibold text-sm text-neutral-900">Editor ilustrasi</h3>
      <p className="text-[11px] text-neutral-700">Pilih ikon dari pustaka, ubah teks, urutan, gerak, dan ukuran tanpa menulis kode. Perubahan langsung masuk ke isi slide.</p>
      {daftar.map(({ i, data }, ke) => (
        <KartuIlustrasi
          key={i}
          data={data}
          ke={ke}
          nomor={nomor}
          terbuka={terbuka === ke}
          onBuka={() => setTerbuka(terbuka === ke ? null : ke)}
          onSimpan={(d) => ganti(i, susunBarisIlustrasi(d))}
          onHapus={() => { if (window.confirm(`Hapus ilustrasi ${ke + 1}?`)) { ganti(i, null); setTerbuka(null); } }}
        />
      ))}
    </section>
  );
};
