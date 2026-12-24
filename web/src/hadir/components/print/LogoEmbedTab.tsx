import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import { PrintConfig } from '../../types';
import { APP_LOGO_URL, GARUDA_LOGO_URL, parseLogoEmbed, SMK_LOGO_URL, TUT_WURI_LOGO_URL } from '../../utils/printConfig';
import { modePro, unggahLogo } from '../../utils/logoUpload';

type FieldChange = (field: keyof PrintConfig, value: PrintConfig[keyof PrintConfig]) => void;

export type LogoPreset = 'tutwuri' | 'garuda' | 'smk' | 'applogo' | 'empty';

interface LogoEmbedTabProps {
  formData: PrintConfig;
  parsedLogo: ReturnType<typeof parseLogoEmbed>;
  onChange: FieldChange;
  onPreset: (type: LogoPreset) => void;
}

const LogoPreviewBox: React.FC<{ url: string }> = ({ url }) => {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className="text-center p-2 text-slate-400">
        <ImageIcon className="w-8 h-8 mx-auto mb-1 stroke-1" aria-hidden="true" />
        <span className="text-[10px]">{url ? 'Gambar gagal dimuat' : 'Belum ada logo'}</span>
      </div>
    );
  }
  return <img src={url} alt="Pratinjau logo sekolah" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
};

const PRESETS: [LogoPreset, string, string][] = [['tutwuri', 'Tut Wuri Handayani', TUT_WURI_LOGO_URL], ['garuda', 'Garuda Pancasila', GARUDA_LOGO_URL], ['smk', 'SMK Bermutu', SMK_LOGO_URL], ['applogo', 'Logo Hadir', APP_LOGO_URL]];

export const LogoEmbedTab: React.FC<LogoEmbedTabProps> = ({ formData, parsedLogo, onChange, onPreset }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const url = parsedLogo.type === 'img' ? parsedLogo.content : '';
  const lama = /^https?:\/\//i.test(url) && !url.startsWith(location.origin + '/media/edu/');
  const pilih = async (f?: File) => {
    if (!f) return;
    setBusy(true); setMsg('');
    try { onChange('logoEmbedCode', await unggahLogo(f)); setMsg('Logo siap. Tekan Simpan untuk memakainya di semua dokumen.'); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Unggah logo gagal.'); }
    finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[8rem_minmax(0,1fr)] gap-4 items-start">
      <div className="w-32 h-32 rounded-2xl bg-white border border-[#e5e0da] flex items-center justify-center p-2 overflow-hidden mx-auto sm:mx-0">
        <LogoPreviewBox key={url} url={url} />
      </div>
      <div className="space-y-3 min-w-0">
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => pilih(e.target.files?.[0])} />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="px-3.5 py-2 rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />{busy ? 'Mengunggah…' : url ? 'Ganti logo' : 'Unggah logo'}
          </button>
          {url && (
            <button type="button" onClick={() => { if (window.confirm('Lepas logo sekolah dari kop dokumen?')) onPreset('empty'); }} className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
              Lepas logo
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-600">JPG, PNG, atau WebP. Gambar dikompres otomatis{modePro() ? ' dan disimpan di cloud akun Anda' : ' dan disimpan di peramban ini'}.</p>
        {msg && <p role="status" className="text-[11px] font-bold text-slate-800">{msg}</p>}
        {lama && <p className="text-[11px] text-amber-900">Logo ini masih dari tautan lama. Unggah gambar agar logo tidak hilang bila tautannya berubah.</p>}
        <div>
          <span className="text-[11px] font-bold text-slate-700 block mb-1.5">Atau pakai lambang bawaan</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(([k, t, src]) => (
              <button key={k} type="button" onClick={() => onPreset(k)} className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-[#e5e0da] text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                <img src={src} alt="" className="h-4 w-auto max-w-[2rem] object-contain" />{t}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-slate-800">
            Posisi logo
            <select value={formData.logoPosition} onChange={e => onChange('logoPosition', e.target.value as 'left' | 'right' | 'both')} className="mt-1 w-full px-3 py-2 rounded-xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-bold text-slate-900">
              <option value="right">Kanan kop</option>
              <option value="left">Kiri kop</option>
              <option value="both">Kiri dan kanan</option>
            </select>
          </label>
          <label className="flex items-center gap-2 sm:pt-5 text-xs font-bold text-slate-800">
            <input type="checkbox" checked={formData.showTutWuriLogo} onChange={e => onChange('showTutWuriLogo', e.target.checked)} className="w-4 h-4" />
            Tut Wuri di sisi kiri
          </label>
        </div>
      </div>
    </div>
  );
};
