import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { parseRubrik, type RubrikTabel } from '../../materi/utils/rubrikRefleksi';
import { rubrikBaru, rubrikKeTeks } from '../utils/rubrikEdit';

interface Props {
  /** Teks sel "Rubrik Penilaian" (rppFormat.rubrikPenilaian). */
  value: string;
  onChange: (teks: string) => void;
}

const input = 'w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white';

/**
 * Editor rubrik penilaian (Lampiran 3), tanpa isi bawaan. Isi awal datang dari kolom Excel "Rubrik Penilaian"
 * yang dibuat AI lewat prompt di Langkah 1; di sini rubrik disunting atau ditulis manual. Aspek yang ditulis
 * otomatis menjadi kolom tabel rekap nilai di Lampiran 4.
 */
export const RubrikEditor: React.FC<Props> = ({ value, onChange }) => {
  const [daftar, setDaftar] = useState<RubrikTabel[]>(() => parseRubrik(value));
  const terakhir = useRef(rubrikKeTeks(parseRubrik(value)));

  // Perubahan dari luar (mis. berkas Excel baru) menggantikan isi editor; ketikan sendiri tidak memicu ini.
  useEffect(() => {
    if (value !== terakhir.current && rubrikKeTeks(parseRubrik(value)) !== terakhir.current) {
      terakhir.current = rubrikKeTeks(parseRubrik(value));
      setDaftar(parseRubrik(value));
    }
  }, [value]);

  const terapkan = (next: RubrikTabel[]) => {
    setDaftar(next);
    const teks = rubrikKeTeks(next);
    terakhir.current = teks;
    onChange(teks);
  };
  const ubah = (i: number, fn: (r: RubrikTabel) => RubrikTabel) => terapkan(daftar.map((r, j) => (j === i ? fn(r) : r)));

  const tambahTingkat = (i: number) =>
    ubah(i, (r) =>
      r.level.length >= 6 ? r : { ...r, level: [...r.level, `Tingkat ${r.level.length + 1}`], baris: r.baris.map((b) => ({ ...b, skor: [...b.skor, ''] })) }
    );
  const hapusTingkat = (i: number, t: number) =>
    ubah(i, (r) =>
      r.level.length <= 2 ? r : { ...r, level: r.level.filter((_, x) => x !== t), baris: r.baris.map((b) => ({ ...b, skor: b.skor.filter((_, x) => x !== t) })) }
    );

  return (
    <div className="space-y-3">
      <div className="p-3 bg-purple-50/80 border-2 border-purple-300 rounded-xl space-y-2">
        <p className="text-xs text-purple-950 leading-relaxed">
          <strong>Tidak ada rubrik bawaan.</strong> Isi otomatis datang dari kolom Excel &quot;Rubrik Penilaian&quot; (dibuat AI lewat prompt di Langkah 1).
          Di sini Anda bisa menyunting atau menulisnya manual. Aspek yang ditulis menjadi kolom rekap nilai di Lampiran 4 dan tampil di Lampiran 3.
        </p>
        <button
          type="button"
          onClick={() => terapkan([...daftar, rubrikBaru()])}
          className="px-3 py-1.5 bg-white border-2 border-black text-xs font-black rounded-lg flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {daftar.length === 0 ? 'Tulis rubrik manual' : 'Tambah rubrik'}
        </button>
      </div>

      {daftar.map((r, i) => (
        <div key={i} className="space-y-3 p-3 border-2 border-black rounded-xl bg-white">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto] items-end">
            <div>
              <label htmlFor={`rubrik-nama-${i}`} className="text-xs font-bold text-neutral-800 block mb-1">Nama rubrik {daftar.length > 1 ? i + 1 : ''}</label>
              <input id={`rubrik-nama-${i}`} type="text" value={r.nama} onChange={(e) => ubah(i, (x) => ({ ...x, nama: e.target.value }))} className={`${input} font-bold`} />
            </div>
            <button
              type="button"
              onClick={() => terapkan(daftar.filter((_, j) => j !== i))}
              className="px-3 py-1.5 text-xs font-bold text-red-700 border border-red-300 rounded-lg bg-white flex items-center gap-1 justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Hapus rubrik
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-neutral-800 block">Tingkat penilaian (dari tertinggi; tulis skor dalam kurung, mis. Baik (3))</span>
            <div className="flex flex-wrap gap-2">
              {r.level.map((lv, t) => (
                <div key={t} className="flex items-center gap-1 p-1.5 border border-black/40 rounded-lg bg-neutral-50">
                  <input
                    aria-label={`Nama tingkat ${t + 1}`}
                    type="text"
                    value={lv}
                    onChange={(e) => ubah(i, (x) => ({ ...x, level: x.level.map((l, y) => (y === t ? e.target.value : l)) }))}
                    className="w-40 px-2 py-1 border border-black rounded text-xs bg-white"
                  />
                  {r.level.length > 2 && (
                    <button type="button" onClick={() => hapusTingkat(i, t)} aria-label={`Hapus tingkat ${t + 1}`} className="p-1 text-red-700">
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {r.level.length < 6 && (
                <button type="button" onClick={() => tambahTingkat(i)} className="px-2.5 py-1.5 border border-dashed border-black rounded-lg text-xs font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Tingkat
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {r.baris.map((b, k) => (
              <div key={k} className="p-2.5 border border-black/40 rounded-lg bg-neutral-50 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-xs w-5 text-center">{k + 1}</span>
                  <input
                    aria-label={`Aspek ${k + 1}`}
                    type="text"
                    value={b.aspek}
                    onChange={(e) => ubah(i, (x) => ({ ...x, baris: x.baris.map((y, z) => (z === k ? { ...y, aspek: e.target.value } : y)) }))}
                    placeholder="Aspek yang dinilai, mis. Ketepatan analisis data"
                    className={`${input} font-bold flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => ubah(i, (x) => ({ ...x, baris: x.baris.filter((_, z) => z !== k) }))}
                    aria-label={`Hapus aspek ${k + 1}`}
                    className="p-1.5 text-red-700 border border-red-300 rounded-lg bg-white"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {r.level.map((lv, t) => (
                    <div key={t} className="space-y-0.5">
                      <label htmlFor={`rub-${i}-${k}-${t}`} className="text-[10px] font-black uppercase text-neutral-600 block">
                        {lv || `Tingkat ${t + 1}`}
                      </label>
                      <textarea
                        id={`rub-${i}-${k}-${t}`}
                        rows={3}
                        value={b.skor[t] ?? ''}
                        onChange={(e) =>
                          ubah(i, (x) => ({
                            ...x,
                            baris: x.baris.map((y, z) => (z === k ? { ...y, skor: x.level.map((_, w) => (w === t ? e.target.value : y.skor[w] ?? '')) } : y)),
                          }))
                        }
                        className={`${input} leading-snug`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => ubah(i, (x) => ({ ...x, baris: [...x.baris, { aspek: '', skor: x.level.map(() => '') }] }))}
              className="px-3 py-1.5 bg-white border-2 border-black rounded-lg text-xs font-black flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tambah aspek
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
