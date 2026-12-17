import React, { useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Info, Trash2 } from 'lucide-react';
import { ambilIdDrive, buatTagGambar } from '../utils/lampiranHtml';
import { LampiranHtml } from './LampiranHtml';
import { gambarPro, unggahGambarPro } from '../../workflow/TautanMurid';

interface Props {
  id: string;
  /** Judul kecil, mis. "HTML Lampiran 1 (Materi)". */
  label: string;
  value: string;
  onChange: (next: string) => void;
  /** Kelas warna kotak pembungkus. */
  aksen?: string;
}

/**
 * Edit manual HTML lampiran. Gambar ditambahkan dengan menyisipkan tautan Google Drive (atau alamat gambar https),
 * lalu pratinjau di bawahnya sama dengan yang tercetak di lampiran.
 */
export const HtmlLampiranEditor: React.FC<Props> = ({ id, label, value, onChange, aksen = 'bg-amber-50/80 border-amber-400' }) => {
  const area = useRef<HTMLTextAreaElement>(null);
  const [tautan, setTautan] = useState('');
  const [ket, setKet] = useState('');
  const [galat, setGalat] = useState('');

  const pro = gambarPro();
  const [proses, setProses] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const unggah = async (f?: File | null) => {
    if (!f) return;
    setGalat('');
    setProses(true);
    try {
      sisipkan(await unggahGambarPro(f));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Unggah gambar gagal.');
    } finally {
      setProses(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const sisipkan = (src?: string) => {
    const tag = buatTagGambar(src || tautan, ket);
    if (!tag) {
      setGalat('Tautan tidak dikenali. Tempel tautan berbagi Google Drive atau alamat gambar yang diawali https://.');
      return;
    }
    setGalat('');
    const el = area.current;
    const pos = el ? el.selectionStart : value.length;
    const sebelum = value.slice(0, pos);
    const sesudah = value.slice(pos);
    onChange(`${sebelum}${sebelum && !sebelum.endsWith('\n') ? '\n' : ''}${tag}\n${sesudah}`);
    setTautan('');
    setKet('');
  };

  const drive = tautan.trim() && ambilIdDrive(tautan) !== null;

  return (
    <div className={`p-3 border-2 border-dashed rounded-xl space-y-2.5 ${aksen}`}>
      <label htmlFor={id} className="text-xs font-black text-neutral-900 flex items-center gap-1.5">
        <ImagePlus className="w-4 h-4" aria-hidden="true" />
        <span>{label}</span>
      </label>

      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] items-end p-2 bg-white/80 border border-black/30 rounded-lg">
        {pro ? (
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold text-neutral-800 block">Gambar dari perangkat</span>
            <span className="block text-[10px] text-neutral-600">Dikompres maksimal lalu disimpan di cloud akun Anda.</span>
          </div>
        ) : (
        <div className="space-y-0.5">
          <label htmlFor={`${id}-drive`} className="text-[11px] font-bold text-neutral-800 block">Tautan gambar (Google Drive)</label>
          <input
            id={`${id}-drive`}
            type="url"
            inputMode="url"
            value={tautan}
            onChange={(e) => {
              setTautan(e.target.value);
              setGalat('');
            }}
            placeholder="https://drive.google.com/file/d/.../view"
            className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white font-mono"
          />
        </div>
        )}
        <div className="space-y-0.5">
          <label htmlFor={`${id}-ket`} className="text-[11px] font-bold text-neutral-800 block">Keterangan (opsional)</label>
          <input
            id={`${id}-ket`}
            type="text"
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder="Gambar 1. Diagram alur kerja"
            className="w-full px-2.5 py-1.5 border border-black rounded-lg text-xs bg-white"
          />
        </div>
        {pro && <input ref={fileRef} id={`${id}-file`} type="file" accept="image/*" className="sr-only" onChange={(e) => void unggah(e.target.files?.[0])} />}
        <button
          type="button"
          onClick={() => (pro ? fileRef.current?.click() : sisipkan())}
          disabled={pro ? proses : !tautan.trim()}
          className="px-3 py-2 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 border-2 border-black rounded-lg text-xs font-black flex items-center justify-center gap-1.5"
        >
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          {pro ? (proses ? 'Mengunggah…' : 'Unggah & sisipkan') : 'Sisipkan gambar'}
        </button>
        {galat && (
          <p role="alert" className="sm:col-span-3 text-[11px] font-bold text-red-700 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {galat}
          </p>
        )}
        {!galat && drive && <p className="sm:col-span-3 text-[11px] text-emerald-800 font-semibold">Tautan Drive terbaca. Klik Sisipkan gambar.</p>}
      </div>

      <textarea
        id={id}
        ref={area}
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder={'Ketik atau tempel HTML di sini, mis.\n<p>Penjelasan singkat materi</p>\n<img src="https://drive.google.com/file/d/ID_BERKAS/view">'}
        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono leading-relaxed"
      />

      <details className="text-[11px] text-neutral-700">
        <summary className="cursor-pointer font-bold text-neutral-900 flex items-center gap-1 w-fit">
          <Info className="w-3.5 h-3.5" aria-hidden="true" />
          Cara memakai tautan Google Drive
        </summary>
        <ol className="list-decimal pl-5 mt-1 space-y-0.5 leading-relaxed">
          <li>Unggah gambar ke Google Drive.</li>
          <li>Klik kanan gambar, pilih Bagikan, lalu ubah akses umum menjadi <b>Siapa saja yang memiliki link</b> (Pelihat).</li>
          <li>Salin link, tempel di kolom di atas, lalu klik Sisipkan gambar.</li>
          <li>Tag &lt;img&gt; dengan tautan Drive yang Anda tulis sendiri di kotak HTML juga otomatis diubah menjadi gambar.</li>
          <li>Skrip, gaya inline, dan pemutar tersemat (iframe) tidak ikut tercetak; iframe diganti tautan yang bisa diklik.</li>
        </ol>
      </details>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black uppercase tracking-wide text-neutral-600">Pratinjau seperti di cetak</span>
          {value.trim() && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="text-[11px] font-bold text-red-700 flex items-center gap-1 px-2 py-0.5 border border-red-300 rounded-md bg-white"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              Kosongkan
            </button>
          )}
        </div>
        <div className="min-h-12 p-3 bg-white border border-black/40 rounded-lg">
          {value.trim() ? <LampiranHtml html={value} /> : <p className="text-[11px] text-neutral-500 italic">Belum ada isi HTML.</p>}
        </div>
        <p className="text-[10px] text-neutral-600">
          Jika gambar Drive tidak muncul, pastikan aksesnya &quot;Siapa saja yang memiliki link&quot; dan berkas adalah gambar (JPG/PNG).
        </p>
      </div>
    </div>
  );
};
