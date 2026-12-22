import React, { useMemo, useState } from 'react';
import { KARTU_BIRU } from './slideKartu';
import type { PetaKonsep } from '../materi/types';
import type { Slide } from '../materi/utils/materiHtml';
import { inspeksiSlide, ringkasInspeksi, terapkanAutoFix, urutkanInspeksi, type QualityFinding } from '../materi/utils/qualityInspector';
import { NAMA_LAYOUT, NAMA_ROLE, SLIDE_ROLES, layoutSah, layoutUntukRole, pilihLayout, roleDariLegacy, type SlideLayout, type SlideRole } from '../materi/utils/slideModel';

const NAMA_SEVERITAS: Record<QualityFinding['severity'], string> = { critical: 'Kritis', warning: 'Perlu ditinjau', suggestion: 'Saran' };
const KELAS_SEVERITAS: Record<QualityFinding['severity'], string> = { critical: 'bg-red-100 border-red-700', warning: 'bg-amber-100 border-amber-700', suggestion: 'bg-sky-50 border-sky-700' };

interface PanelProps {
  slides: Slide[];
  onChange: (next: Slide[]) => void;
  peta?: PetaKonsep;
  /** Kata konteks kelas (mis. lingkungan murid) untuk memeriksa konteks muncul di sepanjang rangkaian. */
  kataKonteks?: string[];
}

/** Quality Inspector: temuan per slide dengan bukti, dampak, rekomendasi. Perbaikan otomatis opt-in dan dapat diurungkan. */
export const SlideInspectorPanel: React.FC<PanelProps> = ({ slides, onChange, peta, kataKonteks }) => {
  const [riwayat, setRiwayat] = useState<Slide[][]>([]);
  const [buka, setBuka] = useState(false);
  const temuan = useMemo(
    () => urutkanInspeksi(inspeksiSlide(slides, { objectiveIds: peta?.tujuan.map((t) => t.id), conceptIds: peta?.konsep.map((k) => k.id), kataKonteks, refleksiOtomatis: true })),
    [slides, peta, kataKonteks]
  );
  const r = ringkasInspeksi(temuan);
  const nomor = (id?: string) => { const i = slides.findIndex((s) => s.id === id); return i >= 0 ? `Slide ${i + 2}` : 'Seluruh deck'; };
  const perbaiki = (f: QualityFinding) => {
    setRiwayat((h) => [...h.slice(-9), slides]);
    onChange(slides.map((s) => terapkanAutoFix(s, f)));
  };
  const urungkan = () => {
    const last = riwayat[riwayat.length - 1];
    if (!last) return;
    setRiwayat((h) => h.slice(0, -1));
    onChange(last);
  };
  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Pemeriksa kualitas slide">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm text-neutral-900">Pemeriksa kualitas slide</h3>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Sembunyikan' : 'Tampilkan'}</button>
      </div>
      <p className="text-xs text-neutral-700" role="status">
        {temuan.length === 0
          ? 'Tidak ada temuan otomatis. Ini bukan jaminan mutu; tetap tinjau ketepatan materi dan visual.'
          : `${r.critical} kritis · ${r.warning} perlu ditinjau · ${r.suggestion} saran.${r.critical ? ' Perbaiki temuan kritis sebelum membagikan HTML.' : ''}`}
      </p>
      {riwayat.length > 0 && <button type="button" className="rt-btn rt-btn-sm" onClick={urungkan}>Urungkan perbaikan terakhir</button>}
      {buka && (
        <ul className="space-y-2">
          {temuan.map((f) => (
            <li key={f.id} className={`border-2 rounded-lg p-2 text-xs ${KELAS_SEVERITAS[f.severity]}`}>
              <p className="font-bold">{NAMA_SEVERITAS[f.severity]} · {nomor(f.slideId)} · {f.title}</p>
              <p><b>Bukti:</b> {f.evidence}</p>
              <p><b>Dampak:</b> {f.impact}</p>
              <p><b>Saran:</b> {f.recommendation}</p>
              {f.autoFixAvailable && <button type="button" className="rt-btn rt-btn-sm mt-1" onClick={() => perbaiki(f)}>Terapkan perbaikan otomatis</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

interface FungsiProps {
  slide: Slide;
  nomor: number;
  peta?: PetaKonsep;
  onPatch: (patch: Partial<Slide>) => void;
}

/** Pilihan fungsi (role), tata letak, pesan utama, dan tujuan slide. Opsional; slide lama tetap berjalan tanpa ini. */
export const FungsiSlide: React.FC<FungsiProps> = ({ slide, nomor, peta, onPatch }) => {
  const role: SlideRole = slide.role ?? roleDariLegacy(slide);
  const opsiLayout = layoutUntukRole(role);
  const layout: SlideLayout = slide.layout && layoutSah(role, slide.layout) ? slide.layout : pilihLayout(role, slide.visualIntent, slide.content || []);
  const tujuan = peta?.tujuan ?? [];
  return (
    <details className="rounded-lg border border-stone-300 bg-white p-2">
      <summary className="text-xs font-semibold cursor-pointer">Fungsi dan tata letak slide (opsional){slide.role ? ` · ${NAMA_ROLE[slide.role]}` : ''}</summary>
      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-xs font-semibold">Fungsi slide</span>
          <select className="rt-input" style={{ fontSize: 16 }} value={slide.role ?? ''} aria-label={`Fungsi slide ${nomor}`}
            onChange={(e) => {
              const r = e.target.value as SlideRole | '';
              if (!r) { onPatch({ role: undefined, layout: undefined }); return; }
              onPatch({ role: r, layout: layoutSah(r, layout) ? layout : pilihLayout(r, slide.visualIntent, slide.content || []) });
            }}>
            <option value="">Otomatis ({NAMA_ROLE[role]})</option>
            {SLIDE_ROLES.map((r) => <option key={r} value={r}>{NAMA_ROLE[r]}</option>)}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold">Tata letak</span>
          <select className="rt-input" style={{ fontSize: 16 }} value={slide.layout ?? ''} aria-label={`Tata letak slide ${nomor}`}
            onChange={(e) => onPatch({ role: slide.role ?? role, layout: (e.target.value || undefined) as SlideLayout | undefined })}>
            <option value="">Otomatis ({NAMA_LAYOUT[layout]})</option>
            {opsiLayout.map((l) => <option key={l} value={l}>{NAMA_LAYOUT[l]}</option>)}
          </select>
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-xs font-semibold">Pesan utama (satu kalimat)</span>
          <input className="rt-input" style={{ fontSize: 16 }} maxLength={200} value={slide.keyMessage ?? ''} onChange={(e) => onPatch({ keyMessage: e.target.value })} />
        </label>
        {tujuan.length > 0 && (
          <fieldset className="sm:col-span-2 space-y-1">
            <legend className="text-xs font-semibold">Tujuan yang dilayani slide ini</legend>
            {tujuan.map((t) => {
              const ids = slide.objectiveIds ?? [];
              return (
                <label key={t.id} className="flex items-start gap-2 text-xs py-0.5">
                  <input type="checkbox" checked={ids.includes(t.id)} onChange={(e) => onPatch({ objectiveIds: e.target.checked ? [...ids, t.id] : ids.filter((x) => x !== t.id) })} />
                  <span>{t.pernyataan || '(tujuan tanpa pernyataan)'}</span>
                </label>
              );
            })}
          </fieldset>
        )}
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-xs font-semibold">Catatan guru (tidak tampil di HTML murid)</span>
          <textarea className="rt-input" style={{ fontSize: 16 }} rows={2} maxLength={1200} value={slide.speakerNotes ?? ''} onChange={(e) => onPatch({ speakerNotes: e.target.value })} />
        </label>
      </div>
    </details>
  );
};
