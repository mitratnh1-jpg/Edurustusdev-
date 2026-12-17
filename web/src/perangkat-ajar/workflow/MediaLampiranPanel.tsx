import React, { useRef, useState } from 'react';
import { ImagePlus, Play, Trash2, Upload } from 'lucide-react';
import type { LampiranMedia } from '../rpp/types';
import { fileToCompressedDataUrl } from './imageUtils';
import { normalizeUrl } from './bridge';
import { normalisasiSrcGambar } from '../rpp/utils/lampiranHtml';
import { gambarPro } from './TautanMurid';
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

const kb = (dataUrl: string) => (dataUrl.startsWith('data:') ? Math.round((dataUrl.length * 3) / 4 / 1024) : 0);

/**
 * Gambar, thumbnail video, atau tautan web/blog untuk Lampiran RPP. Embed (iframe) tidak ikut tercetak
 * dengan baik, sehingga gambar/thumbnail inilah yang tampil di kertas. Untuk video, tautannya ikut dicetak.
 */
export const MediaLampiranPanel: React.FC<Props> = ({ unit, onSave }) => {
  const daftar: LampiranMedia[] = unit.modul.rppFormat.lampiran.media ?? [];

  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<LampiranMedia['target']>('materi');
  const [jenis, setJenis] = useState<LampiranMedia['jenis']>('gambar');
  const [dataUrl, setDataUrl] = useState('');
  const [sumber, setSumber] = useState<'unggah' | 'drive'>('unggah');
  const [driveUrl, setDriveUrl] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [tautan, setTautan] = useState('');
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const penuh = daftar.length >= MAKS_MEDIA;
  const tautanValid = jenis === 'gambar' || tautan.trim() === '' || normalizeUrl(tautan) !== null;
  const pro = gambarPro();
  const lewatDrive = !pro && jenis === 'gambar' && sumber === 'drive';
  const srcDrive = lewatDrive ? normalisasiSrcGambar(driveUrl) : '';
  const siap = tautanValid && !penuh && (jenis === 'tautan' ? tautan.trim() !== '' : lewatDrive ? srcDrive !== '' : dataUrl !== '');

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
    if (!siap) return;
    const item: LampiranMedia = {
      id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      target,
      jenis,
      dataUrl: jenis === 'tautan' || lewatDrive ? '' : dataUrl,
      ...(lewatDrive ? { url: driveUrl.trim() } : {}),
      keterangan: keterangan.trim(),
      ...(jenis !== 'gambar' && tautan.trim() ? { tautan: normalizeUrl(tautan) as string } : {}),
    };
    onSave(unit.index, [...daftar, item]);
    setDataUrl('');
    setDriveUrl('');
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
            Gambar, video, dan tautan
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
              <div className="grid grid-cols-3 gap-1" role="group" aria-label="Jenis media">
                {(['gambar', 'video', 'tautan'] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={jenis === j}
                    onClick={() => setJenis(j)}
                    className="rt-tab !justify-center !px-2"
                  >
                    {j === 'gambar' ? 'Gambar' : j === 'video' ? 'Video' : 'Web/Blog'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {jenis === 'gambar' && !pro && (
            <div className="grid grid-cols-2 gap-1" role="group" aria-label="Sumber gambar">
              <button type="button" aria-pressed={sumber === 'unggah'} onClick={() => setSumber('unggah')} className="rt-tab !justify-center !px-2">
                Unggah file
              </button>
              <button type="button" aria-pressed={sumber === 'drive'} onClick={() => setSumber('drive')} className="rt-tab !justify-center !px-2">
                Tautan Google Drive
              </button>
            </div>
          )}

          {lewatDrive && (
            <div className="space-y-1">
              <label htmlFor="media-drive" className="rt-label block">Tautan gambar Google Drive</label>
              <input
                id="media-drive"
                type="url"
                inputMode="url"
                className={`rt-input ${driveUrl.trim() === '' || srcDrive ? '' : '!border-red-500 !bg-red-50'}`}
                placeholder="https://drive.google.com/file/d/.../view"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
              />
              <p className="text-[11px] text-neutral-600">Bagikan berkas dengan akses &quot;Siapa saja yang memiliki link&quot; (Pelihat), lalu tempel tautannya.</p>
              {srcDrive && <img src={srcDrive} alt="Pratinjau tautan" referrerPolicy="no-referrer" className="mx-auto max-h-36 rounded-md border border-[#e5e0da]" />}
            </div>
          )}

          {jenis !== 'tautan' && !lewatDrive && (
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
                <span className="block text-xs text-neutral-500 mt-0.5">{pro ? 'JPG, PNG, atau WebP. Dikompres maksimal lalu disimpan di cloud akun Anda.' : 'JPG, PNG, atau WebP. Otomatis dikecilkan agar hemat penyimpanan.'}</span>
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
          )}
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

          {jenis !== 'gambar' && (
            <div className="space-y-1">
              <label htmlFor="media-tautan" className="rt-label block">{jenis === 'video' ? 'Tautan video (dicetak di bawah thumbnail)' : 'Tautan web atau blog'}</label>
              <input
                id="media-tautan"
                type="url"
                inputMode="url"
                className={`rt-input ${tautanValid ? '' : '!border-red-500 !bg-red-50'}`}
                placeholder={jenis === 'video' ? 'https://youtu.be/...' : 'https://namablog.blogspot.com/...'}
                value={tautan}
                onChange={(e) => setTautan(e.target.value)}
                aria-invalid={!tautanValid}
              />
              {!tautanValid && <p className="text-[11px] font-medium text-red-700">Alamat tautan tidak valid.</p>}
            </div>
          )}

          <button
            type="button"
            onClick={tambah}
            disabled={!siap}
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
              Belum ada media. Gambar atau tautan yang ditambahkan akan muncul di bawah lampiran yang dipilih pada dokumen cetak.
            </div>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-3">
              {daftar.map((m) => (
                <li key={m.id} className="rounded-xl border border-[#e5e0da] bg-white p-2 flex flex-col gap-2">
                  <div className="relative bg-[#f8f6f3] rounded-md overflow-hidden">
                    {m.jenis === 'tautan' ? (
                      <span className="flex h-16 items-center justify-center text-sm font-semibold text-[#0369A1]">Tautan web / blog</span>
                    ) : (
                      <img src={m.dataUrl || normalisasiSrcGambar(m.url || '')} alt={m.keterangan || 'Media lampiran'} referrerPolicy="no-referrer" className="w-full h-32 object-contain" />
                    )}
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
                    <span className="rt-pill !py-1">{m.jenis === 'video' ? 'Video' : m.jenis === 'tautan' ? 'Web/Blog' : 'Gambar'}</span>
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
