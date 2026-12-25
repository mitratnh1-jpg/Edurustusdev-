import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { idLive, NAMA_LIVE, susunBarisLive, type PertanyaanLive } from '../materi/utils/interaksiKelas';

const MIN = 2, MAKS = 8;

export const EditorLive: React.FC<{ q: PertanyaanLive; lain: string[]; onSimpan: (baris: string) => void; onBatal: () => void }> = ({ q, lain, onSimpan, onBatal }) => {
  const [x, setX] = useState(q.x);
  const [opsi, setOpsi] = useState(() => q.o.map((teks, i) => ({ teks, benar: q.k.includes(i) })));
  const [banyak, setBanyak] = useState(!!q.m);
  const [grafik, setGrafik] = useState(q.g);
  const [salah, setSalah] = useState('');
  const jajak = q.t === 'j';
  const ubah = (i: number, d: Partial<{ teks: string; benar: boolean }>) =>
    setOpsi((o) => o.map((v, n) => (n === i ? { ...v, ...d } : d.benar && !banyak ? { ...v, benar: false } : v)));
  const simpan = () => {
    if (!x.trim()) { setSalah('Tulis dulu pertanyaannya.'); return; }
    const isi = opsi.filter((o) => o.teks.trim());
    if (jajak && isi.length < MIN) { setSalah('Isi minimal dua pilihan.'); return; }
    if (new Set(isi.map((o) => o.teks.trim().toLowerCase())).size < isi.length) { setSalah('Ada pilihan yang sama. Bedakan tulisannya.'); return; }
    const o = isi.map((v) => v.teks.trim()), k = isi.flatMap((v, i) => (v.benar ? [i] : []));
    if (lain.includes(idLive(q.t, x.trim(), o))) { setSalah('Pertanyaan ini sudah ada di daftar.'); return; }
    onSimpan(susunBarisLive({ t: q.t, x, o, m: banyak ? 1 : 0, k, g: grafik }));
  };
  return (
    <div role="group" aria-label={`Edit ${NAMA_LIVE[q.t]}`} className="mt-2 border-t border-stone-300 pt-2 space-y-2">
      <label className="block space-y-1"><span className="text-xs font-semibold">Pertanyaan</span>
        <textarea className="rt-input" style={{ fontSize: 16 }} rows={2} maxLength={300} value={x} onChange={(e) => setX(e.target.value)} /></label>
      {jajak && (
        <fieldset className="space-y-1.5 min-w-0">
          <legend className="text-xs font-semibold pb-1">Pilihan jawaban (centang bila ada jawaban benar)</legend>
          {opsi.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" className="w-5 h-5 shrink-0" aria-label={`Pilihan ${i + 1} benar`} checked={o.benar} onChange={(e) => ubah(i, { benar: e.target.checked })} />
              <input className="rt-input min-w-0 flex-1" style={{ fontSize: 16 }} maxLength={100} aria-label={`Pilihan ${i + 1}`} value={o.teks} onChange={(e) => ubah(i, { teks: e.target.value })} />
              <button type="button" className="rt-btn rt-btn-sm shrink-0" aria-label={`Hapus pilihan ${i + 1}`} disabled={opsi.length <= MIN} onClick={() => setOpsi(opsi.filter((_, n) => n !== i))}><X className="w-4 h-4" aria-hidden /></button>
            </div>
          ))}
          <button type="button" className="rt-btn rt-btn-sm" disabled={opsi.length >= MAKS} onClick={() => setOpsi([...opsi, { teks: '', benar: false }])}><Plus className="w-4 h-4" aria-hidden />Tambah pilihan</button>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs pt-1">
            <label className="flex items-center gap-2"><input type="checkbox" className="w-4 h-4" checked={banyak} onChange={(e) => { setBanyak(e.target.checked); if (!e.target.checked) { const n = opsi.findIndex((o) => o.benar); setOpsi(opsi.map((o, i) => ({ ...o, benar: i === n }))); } }} />Murid boleh memilih lebih dari satu</label>
            <label className="flex items-center gap-2">Grafik
              <select className="rt-input" style={{ fontSize: 14, width: 'auto' }} value={grafik} onChange={(e) => setGrafik(e.target.value === 'l' ? 'l' : 'b')}><option value="b">Batang</option><option value="l">Lingkaran</option></select></label>
          </div>
        </fieldset>
      )}
      {salah && <p role="alert" className="text-xs font-semibold text-red-700">{salah}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={simpan}>Simpan perubahan</button>
        <button type="button" className="rt-btn rt-btn-sm" onClick={onBatal}>Batal</button>
      </div>
    </div>
  );
};
