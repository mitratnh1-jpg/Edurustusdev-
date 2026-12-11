import React, { useRef, useState } from 'react';
import { ImagePlus, Play, Trash2, Upload } from 'lucide-react';
import type { LampiranMedia } from '../rpp/types';
import { fileToCompressedDataUrl } from './imageUtils';
import type { WorkflowUnit } from './types';

interface Props {
  unit: WorkflowUnit;
  onSave: (index: number, media: LampiranMedia[]) => void;
}

const MAKS_MEDIA = 12;

const TARGET_LABEL: Record<LampiranMedia['target'], string> = {
  materi: 'Lampiran 1 · Materi',
  lkpd: 'Lampiran 2 · LKPD',
  rubrik: 'Lampiran 3 · Rubrik',
};

const kb = (dataUrl: string) => Math.round((dataUrl.length * 3) / 4 / 1024);

/**
 * Unggah manual gambar atau thumbnail video untuk Lampiran RPP. Embed (iframe) tidak ikut tercetak
 * dengan baik, sehingga gambar/thumbnail inilah yang tampil di kertas. Untuk video, tautannya ikut dicetak.
 */
export const MediaLampiranPanel: React.FC<Props> = ({ unit, onSave }) => {
  const daftar: LampiranMedia[] = unit.modul.rppFormat.lampiran.media ?? [];

  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<LampiranMedia['target']>('materi');
  const [jenis, setJenis] = useState<LampiranMedia['jenis']>('gambar');
  const [dataUrl, setDataUrl] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [tautan, setTautan] = useState('');
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const penuh = daftar.length >= MAKS_MEDIA;
  const tautanVideoValid = jenis !== 'video' || tautan.trim() === '' || /^https?:\/\//i.test(tautan.trim());

  const terimaFile = async (file?: File | null) => {
    if (!file) return;
    setError('');
    setMemproses(true);
    try {
      setDataUrl(await fileToCompressedDataUrl(file));
    } catch (e) {
      setDataUrl('');
      setError(e instanceof Error ? e.message : 'Gambar gagal diproses.');
    } finally {
      setMemproses(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const tambah = () => {
    if (!dataUrl || penuh || !tautanVideoValid) return;
    const item: LampiranMedia = {
      id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      target,
      jenis,
      dataUrl,
      keterangan: keterangan.trim(),
      ...(jenis === 'video' && tautan.trim() ? { tautan: tautan.trim() } : {}),
    };
    onSave(unit.index, [...daftar, item]);
    setDataUrl('');
    setKeterangan('');
    setTautan('');
  };

  const hapus = (id: string) => onSave(unit.index, daftar.filter((m) => m.id !== id));
  const ubahKeterangan = (id: string, teks: string) =>
    onSave(unit.index, daftar.map((m) => (m.id === id ? { ...m, keterangan: teks } : m)));

  const totalKb = daftar.reduce((n, m) => n + kb(m.dataUrl), 0);

  return (
    <section aria-labelledby="media-lampiran" className="rt-card no-print overflow-hidden">
      <div className="px-4 py-3 border-b border-[#e5e0da] flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rt-label">Lampiran RPP · Unit {unit.nomor}</span>
          <h3 id="media-lampiran" className="font-semibold text-lg text-neutral-900 leading-tight">
            Gambar &amp; thumbnail video
          </h3>
        </div>
        <span className="rt-pill">
          {daftar.length}/{MAKS_MEDIA} media · {totalKb} KB
        </span>
      </div>

      <div className="p-4 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Form unggah */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="media-target" className="rt-label block">Tampil di</label>
              <select
                id="media-target"
                className="rt-input"
                value={target}
                onChange={(e) => setTarget(e.target.value as LampiranMedia['target'])}
              >
                {(Object.keys(TARGET_LABEL) as LampiranMedia['target'][]).map((k) => (
                  <option key={k} value={k}>{TARGET_LABEL[k]}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <span className="rt-label block">Jenis</span>
              <div className="grid grid-cols-2 gap-1" role="group" aria-label="Jenis media">
                {(['gambar', 'video'] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={jenis === j}
                    onClick={() => setJenis(j)}
                    className="rt-tab !justify-center !px-2"
                  >
                    {j === 'gambar' ? 'Gambar' : 'Video'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label
            htmlFor="media-file"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void terimaFile(e.dataTransfer.files?.[0]);
            }}
            className={`block cursor-pointer rounded-xl border border-dashed text-center p-4 transition-colors ${
              dragOver ? 'border-[#0369A1] bg-[#e6f4fb]' : 'border-[#d3cdc5] bg-[#fcfbfa] hover:bg-[#f4f1ee]'
            }`}
          >
            {dataUrl ? (
              <span className="relative block">
                <img src={dataUrl} alt="Pratinjau unggahan" className="mx-auto max-h-44 rounded-md" />
                {jenis === 'video' && (
                  <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                    <span className="w-11 h-11 rounded-full bg-black/70 text-white flex items-center justify-center">
                      <Play className="w-5 h-5" />
                    </span>
                  </span>
                )}
              </span>
            ) : (
              <span className="block py-3">
                <Upload className="w-6 h-6 mx-auto text-[#0369A1]" />
                <span className="block mt-2 text-sm font-medium text-neutral-900">
                  {memproses ? 'Memproses gambar…' : jenis === 'video' ? 'Pilih gambar thumbnail video' : 'Pilih atau seret gambar ke sini'}
                </span>
                <span className="block text-xs text-neutral-500 mt-0.5">JPG, PNG, atau WebP. Otomatis dikecilkan agar hemat penyimpanan.</span>
              </span>
            )}
            <input
              id="media-file"
              ref={inputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void terimaFile(e.target.files?.[0])}
            />
          </label>
          {error && <p role="alert" className="text-xs font-medium text-red-700">{error}</p>}

          <div className="space-y-1">
            <label htmlFor="media-ket" className="rt-label block">Keterangan (opsional)</label>
            <input
              id="media-ket"
              className="rt-input"
              placeholder="Mis. Gambar 1. Diagram alur kerja"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
            />
          </div>

          {jenis === 'video' && (
            <div className="space-y-1">
              <label htmlFor="media-tautan" className="rt-label block">Tautan video (dicetak di bawah thumbnail)</label>
              <input
                id="media-tautan"
                type="url"
                inputMode="url"
                className={`rt-input ${tautanVideoValid ? '' : '!border-red-500 !bg-red-50'}`}
                placeholder="https://youtu.be/..."
                value={tautan}
                onChange={(e) => setTautan(e.target.value)}
                aria-invalid={!tautanVideoValid}
              />
              {!tautanVideoValid && <p className="text-[11px] font-medium text-red-700">Gunakan alamat yang diawali http:// atau https://.</p>}
            </div>
          )}

          <button
            type="button"
            onClick={tambah}
            disabled={!dataUrl || penuh || !tautanVideoValid}
            className="rt-btn rt-btn-primary w-full"
          >
            <ImagePlus className="w-4 h-4" />
            {penuh ? `Maksimal ${MAKS_MEDIA} media per unit` : 'Tambahkan ke lampiran'}
          </button>
        </div>

        {/* Daftar tersimpan */}
        <div>
          {daftar.length === 0 ? (
            <div className="h-full min-h-[10rem] rounded-xl border border-[#e5e0da] bg-[#f8f6f3] flex items-center justify-center text-center p-6 text-sm text-neutral-500">
              Belum ada media. Gambar yang ditambahkan akan muncul di bawah lampiran yang dipilih pada dokumen cetak.
            </div>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-3">
              {daftar.map((m) => (
                <li key={m.id} className="rounded-xl border border-[#e5e0da] bg-white p-2 flex flex-col gap-2">
                  <div className="relative bg-[#f8f6f3] rounded-md overflow-hidden">
                    <img src={m.dataUrl} alt={m.keterangan || 'Media lampiran'} className="w-full h-32 object-contain" />
                    {m.jenis === 'video' && (
                      <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                        <span className="w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center">
                          <Play className="w-4 h-4" />
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rt-pill !py-1">{TARGET_LABEL[m.target]}</span>
                    <span className="rt-pill !py-1">{m.jenis === 'video' ? 'Video' : 'Gambar'}</span>
                  </div>
                  <input
                    aria-label="Keterangan media"
                    className="rt-input !py-1.5 !text-xs"
                    defaultValue={m.keterangan}
                    placeholder="Keterangan"
                    onBlur={(e) => e.target.value !== m.keterangan && ubahKeterangan(m.id, e.target.value)}
                  />
                  {m.tautan && <p className="text-[10px] font-mono text-[#0369A1] break-all">{m.tautan}</p>}
                  <button type="button" onClick={() => hapus(m.id)} className="rt-btn rt-btn-sm rt-btn-danger">
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
