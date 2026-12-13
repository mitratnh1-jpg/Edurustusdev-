import React from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Slide } from '../materi/utils/materiHtml';

interface SlideEditorProps {
  slides: Slide[];
  onChange: (next: Slide[]) => void;
  onReset: () => void;
}

/** Penyunting slide manual: ubah judul/isi, pindah urutan, hapus, atau tambah slide. Satu baris isi = satu kartu. */
export const SlideEditor: React.FC<SlideEditorProps> = ({ slides, onChange, onReset }) => {
  const set = (i: number, patch: Partial<Slide>) => onChange(slides.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const icon = 'w-10 h-10 flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-stone-100 disabled:opacity-40';

  return (
    <div className="space-y-3">
      <p className="text-xs text-neutral-700 leading-relaxed">
        Satu baris isi = satu kartu. Awali dengan <b>Judul: </b> agar judul tebal. Baris berformat <b>kolom A | kolom B</b> menjadi tabel.
        Slide sampul dibuat otomatis dari judul unit.
      </p>
      {slides.map((s, i) => (
        <div key={s.id} className="rt-card p-3 space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-black w-6 text-center shrink-0">{i + 2}</span>
            <input className="rt-input flex-1 min-w-0" value={s.judul} onChange={(e) => set(i, { judul: e.target.value })} aria-label={`Judul slide ${i + 2}`} />
            <button type="button" className={icon} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naikkan"><ArrowUp className="w-4 h-4" /></button>
            <button type="button" className={icon} onClick={() => move(i, 1)} disabled={i === slides.length - 1} aria-label="Turunkan"><ArrowDown className="w-4 h-4" /></button>
            <button type="button" className={icon} onClick={() => onChange(slides.filter((_, j) => j !== i))} aria-label="Hapus slide"><Trash2 className="w-4 h-4" /></button>
          </div>
          {s.kind === 'soal' && (
            <p className="text-[11px] text-neutral-600">
              Satu baris = satu soal. Pilihan ganda: <code>Soal | A. opsi | B. opsi | Kunci: B</code> (kompleks: <code>Kunci: A, C</code>). Benar/salah: <code>Pernyataan | Kunci: Benar</code>. Menjodohkan: <code>Instruksi | kiri = kanan | kiri = kanan</code>. Isian: <code>Soal | Isian: jawaban</code>. Uraian: <code>Soal =&gt; pedoman</code>.
            </p>
          )}
          <textarea
            className="rt-input"
            style={{ fontSize: 16 }}
            rows={Math.min(8, Math.max(3, s.isi.split('\n').length + 1))}
            value={s.isi}
            onChange={(e) => set(i, { isi: e.target.value })}
            aria-label={`Isi slide ${i + 2}`}
          />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rt-btn rt-btn-primary" onClick={() => onChange([...slides, { id: `n${Date.now().toString(36)}`, judul: 'Slide baru', isi: '' }])}>
          <Plus className="w-4 h-4" />
          Tambah slide
        </button>
        <button type="button" className="rt-btn" onClick={onReset}>
          <RotateCcw className="w-4 h-4" />
          Kembalikan otomatis
        </button>
      </div>
    </div>
  );
};
