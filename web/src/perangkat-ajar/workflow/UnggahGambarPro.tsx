import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { unggahGambarPro } from './TautanMurid';

export const UnggahGambarPro: React.FC<{ value: string; onChange: (url: string) => void; label: string; alt?: string }> = ({ value, onChange, label, alt }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState('');
  const pilih = async (f?: File | null) => {
    if (!f) return;
    setGalat('');
    setProses(true);
    try {
      onChange(await unggahGambarPro(f));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Unggah gambar gagal.');
    } finally {
      setProses(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div className="space-y-1.5 min-w-0">
      <input ref={ref} type="file" accept="image/*" className="sr-only" aria-label={label} onChange={(e) => void pilih(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="rt-btn rt-btn-sm" disabled={proses} onClick={() => ref.current?.click()}>
          <ImagePlus className="w-3.5 h-3.5" aria-hidden />
          {proses ? 'Mengunggah…' : value ? 'Ganti gambar' : 'Unggah gambar'}
        </button>
        {value && !proses && (
          <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => { if (window.confirm('Lepas gambar ini?')) onChange(''); }}>
            <Trash2 className="w-3.5 h-3.5" aria-hidden />
            Lepas gambar
          </button>
        )}
      </div>
      <span className="block text-[11px] text-neutral-600">JPG, PNG, atau WebP. Dikompres maksimal di perangkat ini lalu disimpan di cloud akun Anda.</span>
      {galat && <span role="alert" className="block text-[11px] font-bold text-red-700">{galat}</span>}
      {value && <img src={value} alt={alt || ''} className="max-h-28 max-w-full border border-stone-300 rounded" referrerPolicy="no-referrer" />}
    </div>
  );
};
