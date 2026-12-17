import React from 'react';
import type { SampulOpsi } from '../materi/utils/materiHtml';
import { PilihIkonField } from './PilihIkonField';
import { SlideHalamanPratinjau } from './SlidePratinjauPanel';

interface Props {
  sampul: SampulOpsi;
  judulOtomatis: string;
  adaLogo: boolean;
  htmlPratinjau?: string;
  onUbah: (next: SampulOpsi | undefined) => void;
}

const rapikan = (s: SampulOpsi): SampulOpsi | undefined => {
  const out: SampulOpsi = {};
  if (s.judul) out.judul = s.judul;
  if (s.subjudul) out.subjudul = s.subjudul;
  if (s.ikon !== undefined) out.ikon = s.ikon;
  if (s.sembunyikanLogo) out.sembunyikanLogo = true;
  if (s.sembunyikanChip) out.sembunyikanChip = true;
  if (s.sembunyikanSekolah) out.sembunyikanSekolah = true;
  return Object.keys(out).length ? out : undefined;
};

export const SlideSampulEditor: React.FC<Props> = ({ sampul, judulOtomatis, adaLogo, htmlPratinjau, onUbah }) => {
  const set = (patch: Partial<SampulOpsi>) => onUbah(rapikan({ ...sampul, ...patch }));
  const kosong = rapikan(sampul) === undefined;
  return (
    <div className="space-y-3">
      <label className="block space-y-1">
        <span className="text-xs font-semibold text-stone-900">Judul sampul</span>
        <input className="rt-input w-full" style={{ fontSize: 16 }} maxLength={160} placeholder={judulOtomatis} value={sampul.judul || ''} onChange={(e) => set({ judul: e.target.value })} />
        <span className="block text-[11px] text-neutral-700">Kosongkan untuk memakai judul secara otomatis.</span>
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-semibold text-stone-900">Teks tambahan di bawah judul (opsional)</span>
        <input className="rt-input w-full" style={{ fontSize: 16 }} maxLength={200} value={sampul.subjudul || ''} onChange={(e) => set({ subjudul: e.target.value })} />
      </label>
      <PilihIkonField label="Ikon sampul" nilai={sampul.ikon} otomatis={adaLogo && !sampul.sembunyikanLogo ? '' : '\u{1F393}'} otomatisTeks="Logo" onUbah={(v) => set({ ikon: v })} />
      <p className="text-[11px] text-neutral-700">Otomatis memakai logo sekolah bila ada, jika tidak memakai topi wisuda. Ikon pilihan menggantikan logo.</p>
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-semibold text-stone-900">Bagian yang ditampilkan</legend>
        {adaLogo && (
          <label className="flex items-start gap-2 text-xs text-stone-900"><input type="checkbox" className="mt-0.5" checked={!sampul.sembunyikanLogo} onChange={(e) => set({ sembunyikanLogo: !e.target.checked })} /><span>Logo sekolah</span></label>
        )}
        <label className="flex items-start gap-2 text-xs text-stone-900"><input type="checkbox" className="mt-0.5" checked={!sampul.sembunyikanChip} onChange={(e) => set({ sembunyikanChip: !e.target.checked })} /><span>Label mata pelajaran, kelas, alokasi waktu, dan elemen</span></label>
        <label className="flex items-start gap-2 text-xs text-stone-900"><input type="checkbox" className="mt-0.5" checked={!sampul.sembunyikanSekolah} onChange={(e) => set({ sembunyikanSekolah: !e.target.checked })} /><span>Nama sekolah</span></label>
      </fieldset>
      <div>
        <button type="button" className="rt-btn rt-btn-danger" disabled={kosong} onClick={() => onUbah(undefined)}>Kembalikan sampul otomatis</button>
      </div>
      {htmlPratinjau && <SlideHalamanPratinjau html={htmlPratinjau} nomor={1} />}
    </div>
  );
};
