import { normalisasiSrcGambar } from '../rpp/utils/lampiranHtml';
import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import type { LampiranMedia } from '../rpp/types';
import { fileToCompressedDataUrl } from './imageUtils';
import { gambarPro } from './TautanMurid';

interface Props {
  target: LampiranMedia['target'];
  media: LampiranMedia[] | undefined;
  onChange: (next: LampiranMedia[]) => void;
  /** Batas total foto per unit (sama dengan panel Media Lampiran). */
  maks?: number;
}

/**
 * Unggah foto dari perangkat untuk satu lampiran. Foto dikompres di peramban dan disimpan di localStorage
 * (tidak dikirim ke server). Daftar yang sama dipakai panel Media Lampiran di Langkah 2 dan dicetak di bawah lampiran.
 */
export const FotoLampiranField: React.FC<Props> = ({ target, media, onChange, maks = 12 }) => {
  const daftar = media ?? [];
  const milikTarget = daftar.filter((m) => m.target === target && m.jenis !== 'tautan');
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);
  const penuh = daftar.length >= maks;

  const terima = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    setMemproses(true);
    try {
      let next = [...daftar];
      for (const file of Array.from(files)) {
        if (next.length >= maks) {
          setError(`Maksimal ${maks} foto per unit.`);
          break;
        }
        const dataUrl = await fileToCompressedDataUrl(file);
        next = [
          ...next,
          {
            id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            target,
            jenis: 'gambar',
            dataUrl,
            keterangan: '',
          },
        ];
      }
      onChange(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gambar gagal diproses.');
    } finally {
      setMemproses(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          id={`foto-${target}`}
          onChange={(e) => terima(e.target.files)}
          disabled={penuh || memproses}
        />
        <label
          htmlFor={`foto-${target}`}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-black rounded-lg bg-white cursor-pointer ${penuh || memproses ? 'opacity-50 cursor-not-allowed' : 'hover:bg-neutral-50'}`}
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          {memproses ? 'Memproses...' : 'Unggah foto'}
        </label>
        <span className="text-[10px] text-neutral-600">
          {gambarPro() ? 'JPG, PNG, atau WebP. Dikompres maksimal lalu disimpan di cloud akun Anda.' : 'JPG, PNG, atau WebP. Dikompres dan disimpan di peramban ini, tidak dikirim ke server.'}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-[11px] font-bold text-red-700">
          {error}
        </p>
      )}
      {milikTarget.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {milikTarget.map((m) => (
            <li key={m.id} className="relative border border-black/40 rounded-lg bg-white overflow-hidden">
              <img src={m.dataUrl || normalisasiSrcGambar(m.url || '')} alt={m.keterangan || 'Foto lampiran'} referrerPolicy="no-referrer" className="w-full h-24 object-cover" />
              <button
                type="button"
                onClick={() => onChange(daftar.filter((x) => x.id !== m.id))}
                className="absolute top-1 right-1 p-1 rounded bg-white/90 border border-black text-red-700"
                aria-label="Hapus foto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
