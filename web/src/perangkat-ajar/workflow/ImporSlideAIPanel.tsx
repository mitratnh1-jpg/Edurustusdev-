import React, { useMemo, useState } from 'react';
import type { PetaKonsep } from '../materi/types';
import type { Slide } from '../materi/utils/materiHtml';
import { parseKeluaranSlideAI } from '../materi/utils/slideModel';
import { CONTOH_JSON_SLIDE, terapkanImporSlide, type ModeImpor } from '../materi/utils/slideImpor';

interface Props {
  slides: Slide[];
  peta?: PetaKonsep;
  onChange: (next: Slide[]) => void;
  /** Dipanggil tepat sebelum slide diganti, agar pemanggil dapat menyimpan titik revisi. */
  sebelumTerapkan?: (label: string) => void;
}

/** Impor keluaran JSON AI: periksa dulu (tanpa mengubah apa pun), tampilkan setiap perbaikan/ID tak dikenal, baru terapkan atas pilihan guru. */
export const ImporSlideAIPanel: React.FC<Props> = ({ slides, peta, onChange, sebelumTerapkan }) => {
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState('');
  const [mode, setMode] = useState<ModeImpor>('tambah');
  const [diperiksa, setDiperiksa] = useState<ReturnType<typeof parseKeluaranSlideAI> | null>(null);
  const [pesan, setPesan] = useState('');
  const ctx = useMemo(() => ({ objectiveIds: peta?.tujuan.map((t) => t.id) ?? [], conceptIds: peta?.konsep.map((k) => k.id) ?? [] }), [peta]);

  const periksa = () => { setPesan(''); setDiperiksa(parseKeluaranSlideAI(teks, ctx)); };
  const terapkan = () => {
    if (!diperiksa?.ok) return;
    const jumlah = diperiksa.hasil.slides.length;
    if (jumlah === 0) { setPesan('Tidak ada slide yang dapat dimuat.'); return; }
    if (mode === 'ganti' && !window.confirm(`Ganti seluruh ${slides.length} slide dengan ${jumlah} slide dari AI? Titik revisi disimpan lebih dulu.`)) return;
    sebelumTerapkan?.('Sebelum impor JSON AI');
    const r = terapkanImporSlide(slides, diperiksa.hasil.slides, mode);
    onChange(r.slides);
    setPesan(`Selesai: ${r.baru} slide baru, ${r.diperbarui} diperbarui. Tinjau tiap slide di bawah.`);
    setDiperiksa(null); setTeks('');
  };

  return (
    <section className="rt-card p-3 space-y-2" aria-label="Impor slide dari JSON AI">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm text-neutral-900">Impor slide dari JSON AI</h3>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Tutup' : 'Buka'}</button>
      </div>
      {buka && (
        <div className="space-y-2">
          <p className="text-xs text-neutral-700">Tempel keluaran JSON dari AI. Data diperiksa dulu; tidak ada yang berubah sebelum Anda menekan Terapkan. HTML/CSS/skrip dari AI tidak pernah dijalankan.</p>
          <details className="text-xs"><summary className="cursor-pointer font-semibold">Contoh bentuk JSON</summary><pre className="whitespace-pre-wrap break-words bg-stone-100 p-2 rounded text-[11px] max-h-60 overflow-auto">{CONTOH_JSON_SLIDE}</pre></details>
          <textarea className="rt-input" style={{ fontSize: 16 }} rows={6} value={teks} onChange={(e) => { setTeks(e.target.value); setDiperiksa(null); }} aria-label="Keluaran JSON dari AI" placeholder='[{"id":"s1","role":"concept", ...}] atau {"slides":[...]}' />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" disabled={!teks.trim()} onClick={periksa}>Periksa</button>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'tambah'} onChange={() => setMode('tambah')} /> Tambahkan / perbarui slide ber-ID sama</label>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'ganti'} onChange={() => setMode('ganti')} /> Ganti semua slide</label>
          </div>
          {diperiksa && !diperiksa.ok && <p className="text-xs font-bold text-red-700" role="alert">{diperiksa.alasan}</p>}
          {diperiksa?.ok && (
            <div className="space-y-1" role="status">
              <p className="text-xs font-semibold">{diperiksa.hasil.slides.length} slide siap dimuat. {diperiksa.hasil.temuan.length + diperiksa.hasil.visual.reduce((n, v) => n + v.temuan.length, 0)} catatan perbaikan.</p>
              {(diperiksa.hasil.temuan.length > 0 || diperiksa.hasil.visual.length > 0) && (
                <ul className="text-[11px] list-disc pl-4 space-y-0.5 max-h-40 overflow-auto">
                  {diperiksa.hasil.temuan.map((t, i) => <li key={`t${i}`}>{t.slideId ? `${t.slideId}: ` : ''}{t.pesan}</li>)}
                  {diperiksa.hasil.visual.flatMap((v) => v.temuan.map((t, i) => <li key={`${v.slideId}${i}`}>{v.slideId} (visual): {t.pesan}</li>))}
                </ul>
              )}
              <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={terapkan}>Terapkan ke slide</button>
            </div>
          )}
          {pesan && <p className="text-xs font-semibold text-emerald-800" role="status">{pesan}</p>}
        </div>
      )}
    </section>
  );
};
