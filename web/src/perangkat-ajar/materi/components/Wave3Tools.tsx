import React, { useEffect, useMemo, useState } from 'react';
import { bacaHandoff, gabungHandoff, KUNCI_HANDOFF, kisiKisiAsesmen, kisiKisiJson, lembarKerjaMarkdown, periksaKeterlacakanRpp } from '../utils/lintasStudio';
import { History, Gauge, Accessibility, RotateCcw, ExternalLink } from 'lucide-react';
import type { PromptFormData } from '../types';
import type { Slide } from '../utils/materiHtml';
import { buatRencanaTindakLanjut, periksaSlide, ringkasPerubahan, type RevisionEntry } from '../utils/wave3';
import { loadStored, saveStored } from '../../rpp/utils/persistence';

interface Props { data: PromptFormData; slides: Slide[]; unitKey: string; unitJudul?: string; /** TP/ATP pada RPP unit ini (hanya dibaca). */ tpRpp?: string[]; jenjang?: string; onRestore: (snapshot: Partial<PromptFormData>) => void; }
type Wave3Store = Record<string, unknown>;
const readPart = <T,>(unitKey: string, part: string): T | null => { const all = loadStored<Wave3Store>('wave3') || {}; return (all[`${part}:${unitKey}`] as T) ?? null; };
const writePart = (unitKey: string, part: string, value: unknown) => { const all = loadStored<Wave3Store>('wave3') || {}; saveStored('wave3', { ...all, [`${part}:${unitKey}`]: value }); };

export const Wave3Tools: React.FC<Props> = ({ data, slides, unitKey, unitJudul, tpRpp, jenjang, onRestore }) => {
  const [nilai, setNilai] = useState<Record<string, number>>(() => readPart<Record<string, number>>(unitKey, 'mastery') || {});
  const [history, setHistory] = useState<RevisionEntry[]>(() => readPart<RevisionEntry[]>(unitKey, 'history') || []);
  const [tab, setTab] = useState<'followup'|'quality'|'history'>('followup');
  const [lastSnapshot, setLastSnapshot] = useState('');
  const issues = useMemo(() => periksaSlide(slides), [slides]);
  const plans = useMemo(() => buatRencanaTindakLanjut(data, nilai), [data, nilai]);
  const temuanRpp = useMemo(() => periksaKeterlacakanRpp(tpRpp ?? [], data), [tpRpp, data]);
  const kisi = useMemo(() => kisiKisiAsesmen(data), [data]);

  // Handoff ke Worksheet Studio (satu asal, localStorage origin yang sama). Hanya menulis bila isi berubah.
  useEffect(() => {
    try {
      const lama = bacaHandoff(localStorage.getItem(KUNCI_HANDOFF));
      const baru = gabungHandoff(lama, unitKey, unitJudul || data.topikMateri || 'Unit', data);
      if (baru !== lama) localStorage.setItem(KUNCI_HANDOFF, JSON.stringify(baru));
    } catch { /* penyimpanan diblokir: unduhan manual tetap tersedia */ }
  }, [data, unitKey, unitJudul]);

  useEffect(() => { writePart(unitKey, 'mastery', nilai); }, [nilai, unitKey]);
  useEffect(() => {
    const snapshot = JSON.stringify(data);
    if (!lastSnapshot) { setLastSnapshot(snapshot); return; }
    if (snapshot === lastSnapshot) return;
    const entry: RevisionEntry = { id: `${Date.now()}`, at: new Date().toISOString(), label: ringkasPerubahan(data), snapshot };
    setHistory((prev) => { const next = [entry, ...prev].slice(0, 30); writePart(unitKey, 'history', next); return next; });
    setLastSnapshot(snapshot);
  }, [data, lastSnapshot, unitKey]);

  const download = (filename: string, content: string, type = 'text/plain') => {
    const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  };

  return <section className="rt-card overflow-hidden no-print" aria-label="Studio praktik dan tindak lanjut pembelajaran">
    <div className="px-4 py-3 bg-[#10213f] text-white"><h3 className="font-bold">Studio Praktik & Tindak Lanjut</h3><p className="text-xs text-blue-100">Tindak lanjut asesmen, pemeriksaan slide, dan riwayat lokal per unit. Job sheet dibuat di Worksheet Studio.</p></div>
    <div className="px-3 pt-3 flex flex-wrap items-center gap-2">
      {(['lkpd', 'jobsheet'] as const).map((jenis) => (
        <button key={jenis} type="button" className="rt-btn rt-btn-sm" disabled={!lembarKerjaMarkdown(data, jenis)} onClick={() => download(`${jenis}-worksheet-studio.md`, lembarKerjaMarkdown(data, jenis), 'text/markdown')}>
          Unduh {jenis === 'lkpd' ? 'LKPD' : 'job sheet'} (.md)
        </button>
      ))}
      <span className="text-[11px] text-neutral-600">Dari tujuan di peta konsep. Worksheet Studio di peramban ini juga menawarkan versi terbaru otomatis (tanpa menimpa lembar yang sudah kamu edit).</span>
    </div>
    <div className="px-3 pt-2 flex flex-wrap items-center gap-2">
      <button type="button" className="rt-btn rt-btn-sm" disabled={!kisi.masterList.length} onClick={() => download('kisi-kisi-assessment-studio.json', kisiKisiJson(data), 'application/json')}>Unduh kisi-kisi (.json)</button>
      <span className="text-[11px] text-neutral-600">Impor di Assessment Studio (Impor/Ekspor). Hanya mengisi data master; soal tidak diubah.</span>
      {kisi.peringatan.length > 0 && kisi.masterList.length > 0 && <ul className="w-full text-[11px] text-amber-900 list-disc pl-5">{kisi.peringatan.slice(0, 4).map((p) => <li key={p}>{p}</li>)}</ul>}
    </div>
    {temuanRpp.length > 0 && <div className="mx-3 mt-2 border rounded-lg p-2 text-xs space-y-1" role="status"><b>Keterlacakan ke RPP: {temuanRpp.length} temuan</b>{temuanRpp.slice(0, 6).map((t, n) => <p key={n}><b>{t.jenis === 'tp-rpp-tanpa-tujuan' ? 'TP RPP belum ada di materi' : 'Tujuan materi belum ada di TP RPP'}:</b> {t.teks}<br/><span className="text-neutral-600">{t.dampak} {t.tindakan}</span></p>)}<p className="text-[11px] text-neutral-500">Hanya pemeriksaan; RPP tidak diubah.</p></div>}
    <div className="p-3 flex flex-wrap gap-2 border-b border-stone-200" role="tablist" aria-label="Fitur gelombang tiga">
      {([['followup','Remedial & Pengayaan',Gauge],['quality','Kualitas & Aksesibilitas',Accessibility],['history','Riwayat Revisi',History]] as const).map(([id,label,Icon]) => <button key={id} type="button" role="tab" aria-selected={tab===id} onClick={()=>setTab(id)} className={`rt-btn rt-btn-sm ${tab===id?'rt-btn-primary':''}`}><Icon className="w-3.5 h-3.5"/>{label}</button>)}
    </div>
    <nav className="px-3 py-2 flex flex-wrap items-center gap-2 border-b border-stone-200 bg-stone-50" aria-label="Aplikasi terkait">
      <span className="text-xs font-semibold text-neutral-600 w-full sm:w-auto">Aplikasi terkait</span>
      {([['Worksheet Studio','/apps/worksheet-studio/'],['Assessment Studio','/apps/assessment-studio/'],['Quiz Studio','/apps/quiz-studio/'],['Beranda Rutusdev Edu','/']] as const).map(([label,href]) => <a key={href} href={href} target="_blank" rel="noopener" className="rt-btn rt-btn-sm">{label}<ExternalLink className="w-3.5 h-3.5" aria-hidden="true"/></a>)}
    </nav>
    <div className="p-4 space-y-3 text-sm">
      {tab==='followup' && <>
        <p className="text-xs text-neutral-600">Masukkan persentase ketuntasan per tujuan berdasarkan rekap guru. Ini bukan integrasi nilai otomatis; rekomendasi diturunkan dari data agregat yang Anda masukkan.</p>
        {(data.petaKonsep?.tujuan || []).length===0 ? <p className="text-amber-800">Tambahkan tujuan terukur di Peta Konsep untuk membuat rekomendasi.</p> : plans.map(p=><div key={p.objectiveId} className="border rounded-lg p-3 space-y-2"><div className="font-semibold">{p.objective}</div><label className="text-xs">Ketuntasan (%)<input type="number" min={0} max={100} className="border border-stone-300 rounded-lg px-2 py-1 ml-2 w-24 bg-white" value={nilai[p.objectiveId] ?? 0} onChange={e=>setNilai(v=>({...v,[p.objectiveId]:Math.max(0,Math.min(100,Number(e.target.value)||0))}))}/></label><div className="text-xs"><b>{p.mastery<60?'Remedial intensif':p.mastery<80?'Penguatan':'Pengayaan'}</b><p>{p.action}</p><p className="mt-1">{p.evidence}</p></div></div>)}
      </>}
      {tab==='quality' && <>
        <div className="flex gap-2 items-center"><b>{issues.length===0?'Tidak ada temuan otomatis':`${issues.length} temuan`}</b><span className="text-xs text-neutral-500">· {slides.length} slide diperiksa</span></div>
        <p className="text-xs text-neutral-600">Pemeriksaan heuristik, bukan audit aksesibilitas penuh. Pemeriksaan kontras warna, urutan fokus, teks alternatif gambar, dan pembaca layar tetap perlu diuji pada hasil terbit.</p>
        {issues.map((i,n)=><div key={`${i.slideId}-${n}`} className="text-xs border rounded-lg p-2"><b className={i.severity==='error'?'text-red-700':i.severity==='warning'?'text-amber-800':'text-blue-800'}>{i.severity.toUpperCase()} · {i.slideTitle}</b><p>{i.message}</p></div>)}
        <div className="border rounded-lg p-3 text-xs space-y-1"><b>Checklist aksesibilitas guru</b><p>□ Teks gambar memiliki deskripsi alternatif yang bermakna.</p><p>□ Informasi tidak disampaikan melalui warna saja.</p><p>□ Kontras teks dan latar mudah dibaca.</p><p>□ Navigasi dapat digunakan dengan keyboard.</p><p>□ Video memiliki caption atau transkrip.</p><p>□ Bahasa, ukuran teks, dan instruksi sesuai usia/jenjang.</p></div>
      </>}
      {tab==='history' && <>
        <div className="flex justify-between items-center"><p className="text-xs text-neutral-600">Snapshot otomatis disimpan di browser ini, maksimal 30 revisi per unit. Tidak tersinkron ke perangkat lain.</p><button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={()=>{setHistory([]);writePart(unitKey,'history',[]);}}><RotateCcw className="w-3.5 h-3.5"/>Hapus riwayat</button></div>
        {history.length===0?<p className="text-neutral-500">Belum ada perubahan setelah sesi ini dibuka.</p>:history.map(h=><div key={h.id} className="border rounded-lg p-2"><b className="text-xs">{h.label}</b><p className="text-[11px] text-neutral-500">{new Date(h.at).toLocaleString('id-ID')}</p><div className="flex flex-wrap gap-3"><button type="button" className="text-xs underline" onClick={()=>download(`revisi-${h.id}.json`,h.snapshot,'application/json')}>Unduh snapshot JSON</button><button type="button" className="text-xs underline font-semibold" onClick={()=>{ if(window.confirm('Pulihkan revisi ini? Isian unit saat ini akan diganti oleh snapshot terpilih.')) { try { const parsed = JSON.parse(h.snapshot) as Partial<PromptFormData>; onRestore(parsed); } catch { window.alert('Snapshot tidak dapat dibaca.'); } } }}>Pulihkan revisi ini</button></div></div>)}
      </>}
    </div>
  </section>;
};
