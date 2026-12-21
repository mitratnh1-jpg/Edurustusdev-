import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { Slide } from '../materi/utils/materiHtml';
import { BATAS_SLIDE, legacySlideToInstructionalSlide, naikkanSlide, ratakanBlok, type ContentBlock } from '../materi/utils/slideModel';
import { normalisasiVisual, VISUAL_TYPES, type VisualInstruction, type VisualType } from '../materi/utils/visualRegistry';

import { EditorGrafik } from './EditorGrafik';
import { IkonPratinjau } from './IkonPratinjau';
import { PemilihIkonMuat } from './PilihIkonField';
import { cariIkonDariTeks } from '../materi/utils/ikonIlustrasi';

const inp = 'rt-input';
const ikon = 'w-9 h-9 flex items-center justify-center rounded-lg border border-[#d3cdc5] bg-white text-[#0369a1] hover:bg-[#e0f2fe] disabled:opacity-35 disabled:hover:bg-white';
const ikonHapus = 'w-9 h-9 flex items-center justify-center rounded-lg border-2 border-[#9b1c12] bg-white text-[#9b1c12] hover:bg-[#fdecea] disabled:opacity-40';

/** Kolom yang menyimpan ketikan sementara dan baru menyerahkan nilai saat blur (normalisasi tidak memotong spasi saat mengetik). */
const Isian: React.FC<{ nilai: string; onCommit: (v: string) => void; baris?: number; label: string; placeholder?: string }> = ({ nilai, onCommit, baris, label, placeholder }) => {
  const [draf, setDraf] = useState(nilai);
  useEffect(() => setDraf(nilai), [nilai]);
  const props = { className: inp, style: { fontSize: 16 }, value: draf, 'aria-label': label, placeholder, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraf(e.target.value), onBlur: () => { if (draf !== nilai) onCommit(draf); } };
  return baris ? <textarea rows={baris} {...props} /> : <input {...props} />;
};

const NAMA_VISUAL: Record<VisualType, string> = {
  process: 'Alur proses',
  anatomy: 'Bagian-bagian (anatomi)',
  comparison: 'Perbandingan',
  'cause-effect': 'Sebab-akibat',
  timeline: 'Garis waktu',
  'concept-map': 'Peta konsep',
  'worked-example': 'Contoh langkah demi langkah',
  'case-study': 'Studi kasus',
  'data-chart': 'Grafik data',
  'context-scene': 'Adegan konteks',
  'icon-motion': 'Ilustrasi ikon bergerak',
  none: 'Tanpa visual',
};

const uraiElemen = (e: string): { ikon: string; label: string } => {
  const m = /^([^:]{1,30}):\s*(.+)$/.exec(e);
  return m ? { ikon: m[1].trim(), label: m[2] } : { ikon: '', label: e };
};
const susunElemen = (ikon: string, label: string): string => (ikon ? `${ikon}: ${label}` : label);
const MAKS_IKON_TAMPIL = 5;

const baris = (v: string, maks = 40): string[] => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, maks);

export const NAMA_BLOK: Record<ContentBlock['type'], string> = { text: 'Paragraf', reading: 'Bacaan paragraf', audio: 'Audio vocabulary/listening', bullets: 'Poin', steps: 'Langkah bernomor', term: 'Istilah', question: 'Pertanyaan', callout: 'Catatan / K3' };

const blokBaru = (t: ContentBlock['type']): ContentBlock => {
  switch (t) {
    case 'text': return { type: 'text', text: '' };
    case 'reading': return { type: 'reading', heading: 'Bacaan', paragraphs: [''] };
    case 'audio': return { type: 'audio', label: 'Vocabulary / Listening', text: '', kind: 'vocabulary', language: 'en-US' };
    case 'bullets': return { type: 'bullets', items: [''] };
    case 'steps': return { type: 'steps', items: [''] };
    case 'term': return { type: 'term', term: '', definition: '' };
    case 'question': return { type: 'question', prompt: '' };
    default: return { type: 'callout', tone: 'info', text: '' };
  }
};

/** Blok kosong tidak ditulis ke `isi` (tetap tampil di editor sampai diisi). */
const adaIsi = (b: ContentBlock): boolean => {
  switch (b.type) {
    case 'text': case 'callout': return !!b.text.trim();
    case 'reading': return b.paragraphs.some((x) => x.trim());
    case 'audio': return !!b.text.trim();
    case 'bullets': case 'steps': return b.items.some((x) => x.trim());
    case 'term': return !!(b.term.trim() && b.definition.trim());
    case 'question': return !!b.prompt.trim();
  }
};

interface Props { slide: Slide; nomor: number; onPatch: (patch: Partial<Slide>) => void }

/** Editor blok konten (tambah, hapus, urutkan, ubah) dan editor elemen visual. `isi` selalu diperbarui sebagai cadangan renderer/editor lama. */
export const SlideBlokEditor: React.FC<Props> = ({ slide, nomor, onPatch }) => {
  const soal = slide.kind === 'soal';
  const blok = slide.content ?? [];
  const simpanBlok = (next: ContentBlock[]) => {
    const dasar = naikkanSlide({ ...slide });
    onPatch({ schemaVersion: 2, role: dasar.role, layout: dasar.layout, content: next, isi: ratakanBlok(next.filter(adaIsi)) });
  };
  const ubah = (i: number, b: ContentBlock) => simpanBlok(blok.map((x, j) => (j === i ? b : x)));
  const pindah = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= blok.length) return; const n = [...blok]; [n[i], n[j]] = [n[j], n[i]]; simpanBlok(n); };

  return (
    <details open={blok.length > 0} className="rounded-lg border border-stone-300 bg-white p-2">
      <summary className="text-xs font-semibold cursor-pointer">Isi slide murid: bacaan, audio, aktivitas, dan visual{blok.length ? ` · ${blok.length} blok` : ''}</summary>
      <div className="mt-2 space-y-3">
        {soal ? (
          <p className="text-[11px] text-neutral-600">Slide soal memakai format baris khusus; sunting lewat kolom isi di atas.</p>
        ) : (
          <>
            {blok.length === 0 && (
              <div className="space-y-1">
                <p className="text-[11px] text-neutral-600">Slide ini belum memakai blok terstruktur. Mengubahnya tidak mengubah tampilan: isi yang ada dipecah menjadi blok.</p>
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => simpanBlok(legacySlideToInstructionalSlide(slide).content)}>Ubah isi menjadi blok</button>
              </div>
            )}
            {blok.map((b, i) => (
              <div key={i} className="rounded-lg border border-stone-300 p-2 space-y-1 bg-stone-50">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold flex-1">{i + 1}. {NAMA_BLOK[b.type]}</span>
                  <button type="button" className={ikon} aria-label={`Naikkan blok ${i + 1}`} disabled={i === 0} onClick={() => pindah(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" className={ikon} aria-label={`Turunkan blok ${i + 1}`} disabled={i === blok.length - 1} onClick={() => pindah(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" className={ikonHapus} aria-label={`Hapus blok ${i + 1}`} onClick={() => simpanBlok(blok.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></button>
                </div>
                {b.type === 'reading' && (<><Isian label={`Judul bacaan blok ${i + 1}`} nilai={b.heading || ''} onCommit={(v) => ubah(i, { ...b, heading: v.slice(0, 120) })} placeholder="Judul bacaan (opsional)" /><Isian label={`Paragraf bacaan blok ${i + 1}`} baris={6} nilai={b.paragraphs.join('\n\n')} onCommit={(v) => ubah(i, { ...b, paragraphs: v.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean).slice(0, 8) })} placeholder="Tulis bacaan dalam paragraf. Pisahkan paragraf dengan satu baris kosong." /><Isian label={`Sumber bacaan blok ${i + 1}`} nilai={b.source || ''} onCommit={(v) => ubah(i, { ...b, source: v.slice(0, 160) })} placeholder="Sumber (opsional)" /></>)}
                {b.type === 'audio' && (<>
                  <Isian label={`Label audio blok ${i + 1}`} nilai={b.label} onCommit={(v) => ubah(i, { ...b, label: v.slice(0, 80) })} placeholder="Vocabulary / Listening" />
                  <select className={inp} style={{ fontSize: 16 }} aria-label={`Jenis audio blok ${i + 1}`} value={b.kind || 'listening'} onChange={(e) => ubah(i, { ...b, kind: e.target.value as 'vocabulary' | 'listening' })}><option value="vocabulary">Vocabulary</option><option value="listening">Listening</option></select>
                  {b.kind === 'vocabulary' && <><Isian label={`Fonetik audio blok ${i + 1}`} nilai={b.phonetic || ''} onCommit={(v) => ubah(i, { ...b, phonetic: v.slice(0, 80) })} placeholder="Fonetik, misalnya /həˈləʊ/" /><Isian label={`Arti vocabulary blok ${i + 1}`} nilai={b.meaning || ''} onCommit={(v) => ubah(i, { ...b, meaning: v.slice(0, 160) })} placeholder="Arti dalam bahasa Indonesia" /></>}
                  <Isian label={`Teks yang dibacakan blok ${i + 1}`} baris={3} nilai={b.text} onCommit={(v) => ubah(i, { ...b, text: v.slice(0, BATAS_SLIDE.teks) })} placeholder="Ketik kata atau kalimat yang akan dibacakan" />
                  <input className={inp} style={{ fontSize: 16 }} aria-label={`Bahasa audio blok ${i + 1}`} value={b.language || 'en-US'} onChange={(e) => ubah(i, { ...b, language: e.target.value.slice(0, 20) })} placeholder="en-US / id-ID" />
                </>)}
                {(b.type === 'text') && <Isian label={`Teks blok ${i + 1} slide ${nomor}`} baris={3} nilai={b.text} onCommit={(v) => ubah(i, { type: 'text', text: v.slice(0, BATAS_SLIDE.teks) })} />}
                {(b.type === 'bullets' || b.type === 'steps') && <Isian label={`Butir blok ${i + 1} slide ${nomor} (satu baris satu butir)`} baris={4} nilai={b.items.join('\n')} onCommit={(v) => ubah(i, { type: b.type, items: baris(v).map((x) => x.slice(0, BATAS_SLIDE.teks)) } as ContentBlock)} />}
                {b.type === 'term' && (<>
                  <Isian label={`Istilah blok ${i + 1}`} placeholder="Istilah" nilai={b.term} onCommit={(v) => ubah(i, { ...b, term: v.slice(0, 80) })} />
                  <Isian label={`Definisi blok ${i + 1}`} baris={2} placeholder="Definisi" nilai={b.definition} onCommit={(v) => ubah(i, { ...b, definition: v.slice(0, BATAS_SLIDE.teks) })} />
                </>)}
                {b.type === 'question' && (<>
                  <Isian label={`Pertanyaan blok ${i + 1}`} baris={2} nilai={b.prompt} onCommit={(v) => ubah(i, { ...b, prompt: v.slice(0, BATAS_SLIDE.teks) })} />
                  <Isian label={`Pilihan jawaban blok ${i + 1} (satu baris satu pilihan, opsional)`} baris={3} placeholder="Pilihan (opsional), satu per baris" nilai={(b.options ?? []).join('\n')} onCommit={(v) => ubah(i, { ...b, options: baris(v, 6).map((x) => x.slice(0, 200)) })} />
                </>)}
                {b.type === 'callout' && (<>
                  <select className={inp} style={{ fontSize: 16 }} aria-label={`Jenis catatan blok ${i + 1}`} value={b.tone} onChange={(e) => ubah(i, { ...b, tone: e.target.value as 'info' | 'warning' | 'safety' })}>
                    <option value="info">Catatan</option><option value="warning">Perhatian</option><option value="safety">K3 / keselamatan</option>
                  </select>
                  <Isian label={`Teks catatan blok ${i + 1}`} baris={2} nilai={b.text} onCommit={(v) => ubah(i, { ...b, text: v.slice(0, BATAS_SLIDE.teks) })} />
                </>)}
              </div>
            ))}
            {blok.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <Plus className="w-4 h-4" aria-hidden />
                {(Object.keys(NAMA_BLOK) as ContentBlock['type'][]).map((t) => (
                  <button key={t} type="button" className="rt-btn rt-btn-sm" disabled={blok.length >= BATAS_SLIDE.blok} onClick={() => simpanBlok([...blok, blokBaru(t)])}>{NAMA_BLOK[t]}</button>
                ))}
                {blok.length >= BATAS_SLIDE.blok && <span className="text-[11px] text-amber-800">Maks. {BATAS_SLIDE.blok} blok per slide; pecah menjadi dua slide.</span>}
              </div>
            )}
          </>
        )}
        <EditorVisual slide={slide} nomor={nomor} onPatch={onPatch} />
      </div>
    </details>
  );
};

const EditorVisual: React.FC<Props> = ({ slide, nomor, onPatch }) => {
  const v = slide.visualIntent;
  const [grafikBaru, setGrafikBaru] = useState(false);
  const [pemilih, setPemilih] = useState<{ index: number } | 'tambah' | null>(null);
  const simpanGrafik = (visualIntent: VisualInstruction) => {
    const dasar = naikkanSlide({ ...slide });
    onPatch({ schemaVersion: 2, role: dasar.role, layout: dasar.layout, visualIntent });
  };
  const set = (patch: Partial<VisualInstruction>) => {
    const dasar = naikkanSlide({ ...slide });
    onPatch({ schemaVersion: 2, role: dasar.role, layout: dasar.layout, visualIntent: normalisasiVisual({ ...(v as VisualInstruction), ...patch }).instruksi });
  };
  if (!v || v.type === 'none') {
    return (
      <div className="rounded-lg border border-stone-300 p-2 space-y-1">
        <p className="text-xs font-bold">Visual</p>
        <p className="text-[11px] text-neutral-600">Tanpa visual. Tambahkan hanya bila diagram menjelaskan hubungan, proses, atau perbandingan (bukan dekorasi).</p>
        <select className={inp} style={{ fontSize: 16 }} aria-label={`Tambah visual slide ${nomor}`} value="" onChange={(e) => {
          const t = e.target.value as VisualType; if (!t) return;
          if (t === 'data-chart') return setGrafikBaru(true);
          const dasar = naikkanSlide({ ...slide });
          onPatch({ schemaVersion: 2, role: dasar.role, layout: dasar.layout, visualIntent: normalisasiVisual({ type: t, purpose: slide.judul, subject: slide.judul, keyElements: t === 'icon-motion' ? [slide.judul || 'Konsep utama', 'Contoh'] : [], motionScene: 'flow', relationships: [], labels: [], visualEmphasis: '', context: '', layout: '', altText: `Ilustrasi ${slide.judul}` }).instruksi });
        }}>
          <option value="">Pilih jenis visual…</option>
          {VISUAL_TYPES.filter((t) => t !== 'none').map((t) => <option key={t} value={t}>{NAMA_VISUAL[t]}</option>)}
        </select>
        {grafikBaru && <EditorGrafik nomor={nomor} judul={slide.judul} onSimpan={simpanGrafik} />}
      </div>
    );
  }
  const urut = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= v.keyElements.length) return; const n = [...v.keyElements]; [n[i], n[j]] = [n[j], n[i]]; set({ keyElements: n }); };
  return (
    <div className="rounded-lg border border-stone-300 p-2 space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-xs font-bold flex-1">Visual: {NAMA_VISUAL[v.type]}</p>
        <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => onPatch({ visualIntent: undefined })}>Hapus visual</button>
      </div>
      {v.type === 'icon-motion' && <label className="block space-y-1"><span className="text-xs font-semibold">Gaya ilustrasi bergerak</span><select className={inp} style={{ fontSize: 16 }} value={v.motionScene || 'flow'} onChange={(e) => set({ motionScene: e.target.value as VisualInstruction['motionScene'] })}><option value="flow">Alur</option><option value="cycle">Siklus</option><option value="wave">Gelombang suara</option><option value="dialog">Dialog</option><option value="compare">Perbandingan</option><option value="eco">Alam / ekosistem</option><option value="science">Sains</option><option value="growth">Pertumbuhan</option></select></label>}
      <label className="block space-y-1"><span className="text-xs font-semibold">Tujuan belajar visual</span><Isian label={`Tujuan visual slide ${nomor}`} nilai={v.purpose} onCommit={(x) => set({ purpose: x })} /></label>
      <label className="block space-y-1"><span className="text-xs font-semibold">Teks alternatif (wajib: jelaskan isi diagram)</span><Isian label={`Teks alternatif visual slide ${nomor}`} baris={2} nilai={v.altText} onCommit={(x) => set({ altText: x })} /></label>
      {v.type === 'icon-motion' ? (
        <div className="space-y-2">
          <span className="text-xs font-semibold">Ikon dan teks (maksimal {MAKS_IKON_TAMPIL} tampil, urutan dari atas)</span>
          {v.keyElements.map((e, i) => {
            const { ikon: kodeIkon, label } = uraiElemen(e);
            const tampilIkon = kodeIkon || (cariIkonDariTeks(label).jenis !== 'teks' ? label : '');
            return (
              <div key={i} className="flex flex-wrap items-center gap-1.5">
                <span className="w-6 text-center text-[11px] font-mono font-black">{i + 1}</span>
                <button type="button" className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-stone-100" aria-label={`Pilih ikon elemen ${i + 1}${kodeIkon ? '' : ' (saat ini otomatis)'}`} onClick={() => setPemilih({ index: i })}>
                  {tampilIkon ? <IkonPratinjau nilai={tampilIkon} ukuran={28} dariTeks={!kodeIkon} /> : <span className="text-[10px] text-stone-800">Pilih</span>}
                </button>
                <div className="flex-1 min-w-[7rem]"><Isian label={`Teks elemen ${i + 1} visual slide ${nomor}`} nilai={label} onCommit={(x) => set({ keyElements: v.keyElements.map((y, j) => (j === i ? susunElemen(kodeIkon, x) : y)) })} /></div>
                <button type="button" className={ikon} aria-label={`Naikkan elemen ${i + 1}`} disabled={i === 0} onClick={() => urut(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                <button type="button" className={ikon} aria-label={`Turunkan elemen ${i + 1}`} disabled={i === v.keyElements.length - 1} onClick={() => urut(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                <button type="button" className={ikonHapus} aria-label={`Hapus elemen ${i + 1}`} onClick={() => set({ keyElements: v.keyElements.filter((_, j) => j !== i) })}><Trash2 className="w-4 h-4" /></button>
              </div>
            );
          })}
          <button type="button" className="rt-btn rt-btn-sm" disabled={v.keyElements.length >= MAKS_IKON_TAMPIL} onClick={() => setPemilih('tambah')}>Tambah ikon dari pustaka</button>
          {pemilih !== null && (
            <PemilihIkonMuat
              judul={pemilih === 'tambah' ? 'Tambah ikon ilustrasi' : `Ikon elemen ${pemilih.index + 1}`}
              nilai={pemilih === 'tambah' ? undefined : uraiElemen(v.keyElements[pemilih.index] ?? '').ikon || undefined}
              onPilih={(nilai, nama) => {
                if (pemilih === 'tambah') set({ keyElements: [...v.keyElements, susunElemen(nilai, nama)].slice(0, MAKS_IKON_TAMPIL) });
                else set({ keyElements: v.keyElements.map((y, j) => (j === pemilih.index ? susunElemen(nilai, uraiElemen(y).label) : y)) });
                setPemilih(null);
              }}
              onOtomatis={pemilih === 'tambah' ? undefined : () => { set({ keyElements: v.keyElements.map((y, j) => (j === pemilih.index ? uraiElemen(y).label : y)) }); setPemilih(null); }}
              onTutup={() => setPemilih(null)}
            />
          )}
        </div>
      ) : (
      <div className="space-y-1">
        <span className="text-xs font-semibold">Elemen / urutan proses</span>
        {v.keyElements.map((e, i) => (
          <div key={`${i}-${e}`} className="flex items-center gap-1">
            <span className="w-6 text-center text-[11px] font-mono font-black">{i + 1}</span>
            <div className="flex-1 min-w-0"><Isian label={`Elemen ${i + 1} visual slide ${nomor}`} nilai={e} onCommit={(x) => set({ keyElements: v.keyElements.map((y, j) => (j === i ? x : y)) })} /></div>
            <button type="button" className={ikon} aria-label={`Naikkan elemen ${i + 1}`} disabled={i === 0} onClick={() => urut(i, -1)}><ArrowUp className="w-4 h-4" /></button>
            <button type="button" className={ikon} aria-label={`Turunkan elemen ${i + 1}`} disabled={i === v.keyElements.length - 1} onClick={() => urut(i, 1)}><ArrowDown className="w-4 h-4" /></button>
            <button type="button" className={ikonHapus} aria-label={`Hapus elemen ${i + 1}`} onClick={() => set({ keyElements: v.keyElements.filter((_, j) => j !== i) })}><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        <button type="button" className="rt-btn rt-btn-sm" onClick={() => set({ keyElements: [...v.keyElements, 'Elemen baru'] })}>Tambah elemen</button>
      </div>
      )}
      <label className="block space-y-1"><span className="text-xs font-semibold">Relasi (satu baris: Elemen A -&gt; Elemen B : keterangan)</span><Isian label={`Relasi visual slide ${nomor}`} baris={3} nilai={v.relationships.join('\n')} onCommit={(x) => set({ relationships: baris(x, 12) })} /></label>
      <label className="block space-y-1"><span className="text-xs font-semibold">Label (satu baris satu label)</span><Isian label={`Label visual slide ${nomor}`} baris={2} nilai={v.labels.join('\n')} onCommit={(x) => set({ labels: baris(x, 12) })} /></label>
      <label className="block space-y-1"><span className="text-xs font-semibold">Catatan akurasi (untuk diagram teknis)</span><Isian label={`Catatan akurasi visual slide ${nomor}`} baris={2} nilai={(v.accuracyNotes ?? []).join('\n')} onCommit={(x) => set({ accuracyNotes: baris(x, 5) })} /></label>
      {v.type === 'data-chart' && <EditorGrafik nomor={nomor} judul={slide.judul} visual={v} onSimpan={simpanGrafik} />}
    </div>
  );
};
