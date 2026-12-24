import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Copy, Download, MessageSquareText, Lightbulb, Monitor, Play, Square, Trash2 } from 'lucide-react';
import type { Slide } from '../materi/utils/materiHtml';
import { ambilKelas, ambilLive, CONTOH_LIVE, MAKS_KELAS, MAKS_LIVE, NAMA_LIVE, namaKelas, type JenisLive, type PertanyaanKelas } from '../materi/utils/interaksiKelas';
import { bacaDeck, deckLayar, deckMurid } from '../materi/utils/deckLangsung';
import { PanelKendali } from './PanelKendali';
import { KARTU_BIRU } from './slideKartu';
import { FloatingSheet } from './FloatingSheet';
import { tglPanjang } from '../../lib/tanggal';
import { PilihKelasHadir } from '../../lib/PilihKelasHadir';
import type { ModulNilai } from '../../lib/sambungHadir';

const KeHadir = lazy(() => import('../../lib/KeHadir').then((m) => ({ default: m.KeHadir })));

type Sesi = { id: string; kode: string; kunci: string; exp: number; gabung: string; ws: string; cap: number; sidik: string };
type Item = { id: string; code: string; title: string; qn: number; cap: number; created_at: number; ended_at: number | null; peak: number; responses: number; aktif: boolean };
type Daftar = { items: Item[]; bulan: number; batas: number; murid: number; boleh: boolean };
type Ringkas = { id: string; judul: string; kode: string; created_at: number; ended_at: number | null; summary: null | { peserta: number; puncak: number; soal?: number; berkunci?: number; nilai?: { n: string; j: number; b: number; c?: string }[]; q: { id: string; t: PertanyaanKelas['t']; s?: 0 | 1; ni?: 0 | 1; m?: 0 | 1; l?: string[]; kj?: string; tepat?: number; x: string; o: string[]; k: number[]; hit?: number[]; tot?: number; pilih?: { n: string; c: number[] }[]; jawab?: { n: string; x: string; h: number; s: number }[] }[] } };

const KUNCI_SESI = 'edu.live.sesi';
const KUNCI_POTRET = 'edu.live.slide';
function simpanPotret(id: string, html: string) { potret.id = id; potret.html = html; try { sessionStorage.setItem(KUNCI_POTRET, JSON.stringify({ id, html })); } catch { try { sessionStorage.removeItem(KUNCI_POTRET); } catch { } } }
function bacaPotret(): { id: string; html: string } { try { const d = JSON.parse(sessionStorage.getItem(KUNCI_POTRET) || 'null') as { id?: unknown; html?: unknown } | null; return d && typeof d.id === 'string' && typeof d.html === 'string' ? { id: d.id, html: d.html } : { id: '', html: '' }; } catch { return { id: '', html: '' }; } }
const potret = bacaPotret();
const sidikTeks = (t: string): string => { let h = 0; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0; return `${t.length}.${h >>> 0}`; };
const ikon: Record<JenisLive, React.ReactNode> = { j: <BarChart3 className="w-4 h-4" aria-hidden />, b: <MessageSquareText className="w-4 h-4" aria-hidden />, c: <Lightbulb className="w-4 h-4" aria-hidden /> };
const MERAH: React.CSSProperties = { background: '#dc2626', borderColor: '#7f1d1d', color: '#fff' };

function api(p: string, i?: RequestInit): Promise<Response> {
  const f = window.EDU_CLOUD?.api;
  if (!f) return Promise.reject(new Error('Layanan cloud belum siap. Muat ulang ruang kerja.'));
  return f(p, i);
}

async function jsonAtauGalat<T>(r: Response): Promise<T> {
  const d = await r.json().catch(() => ({})) as T & { detail?: string; error?: string };
  if (!r.ok) throw new Error(d.detail || 'Permintaan gagal. Coba lagi.');
  return d;
}

function bacaSesi(): Sesi | null {
  try { const s = JSON.parse(sessionStorage.getItem(KUNCI_SESI) || 'null') as Sesi | null; return s && s.exp > Date.now() ? s : null; } catch { return null; }
}
function simpanSesi(s: Sesi | null) { try { if (s) sessionStorage.setItem(KUNCI_SESI, JSON.stringify(s)); else sessionStorage.removeItem(KUNCI_SESI); } catch { } }

let qrJanji: Promise<void> | null = null;
function muatQr(): Promise<void> {
  const w = window as unknown as { QSQR?: (t: string) => boolean[][] | null };
  if (w.QSQR) return Promise.resolve();
  if (!qrJanji) qrJanji = new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = '/tools/worksheet-studio/qr.js'; s.onload = () => (w.QSQR ? ok() : gagal(new Error('QR'))); s.onerror = () => { qrJanji = null; gagal(new Error('QR')); }; document.head.appendChild(s); });
  return qrJanji;
}
async function qrSvg(teks: string): Promise<string> {
  await muatQr();
  const m = (window as unknown as { QSQR: (t: string) => boolean[][] | null }).QSQR(teks);
  if (!m) return '';
  const n = m.length + 8;
  let d = '';
  m.forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#102033"/></svg>`);
}

const csvSel = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s; };

function csvDari(r: Ringkas): string {
  const b: string[][] = [['Pertanyaan', 'Jenis', 'Murid', 'Jawaban', 'Status']];
  for (const q of r.summary?.q || []) {
    const nm = namaKelas(q);
    if (q.t === 'p') {
      for (const p of q.pilih || []) p.c.forEach((v, i) => b.push([q.x, nm, p.n || 'Tanpa nama', `${q.l?.[i] ?? ''} = ${q.o[v] ?? ''}`, q.o[v] === q.o[q.k[i]] ? 'benar' : 'belum tepat']));
    } else if (q.t === 'j') {
      (q.o || []).forEach((o, i) => b.push([q.x, nm, '(rekap)', `${String.fromCharCode(65 + i)}. ${o}`, `${q.hit?.[i] ?? 0} suara${q.k?.includes(i) ? ', kunci' : ''}`]));
      for (const p of q.pilih || []) b.push([q.x, nm, p.n || 'Tanpa nama', p.c.map((i) => `${String.fromCharCode(65 + i)}. ${q.o[i] ?? ''}`).join(' | '), q.k?.length ? (q.k.slice().sort().join() === p.c.slice().sort().join() ? 'benar' : 'belum tepat') : '']);
    } else for (const a of q.jawab || []) b.push([q.x, nm, a.n || 'Tanpa nama', a.x, a.h ? 'disembunyikan' : a.s ? 'disorot' : 'tampil']);
  }
  if (r.summary?.nilai?.length) {
    b.push([], ['Rekap per murid', '', 'Murid', 'Soal dijawab', 'Jawaban tepat']);
    for (const n of r.summary.nilai) b.push(['', n.c || '', n.n || 'Tanpa nama', `${n.j} dari ${r.summary.soal ?? 0}`, `${n.b} dari ${r.summary.berkunci ?? 0}`]);
  }
  return '\ufeff' + b.map((r) => r.map(csvSel).join(',')).join('\r\n');
}

const Layar: React.FC<{ html: string; onPesan: (d: { n?: number; selesai?: number; tunda?: number }) => void }> = ({ html, onPesan }) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const terbaru = useRef(html);
  terbaru.current = html;
  const cb = useRef(onPesan);
  cb.current = onPesan;
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return;
      const d = (e.data as { rutusLive?: { n?: number; selesai?: number } } | null)?.rutusLive;
      if (d && typeof d === 'object') cb.current(d);
    };
    window.addEventListener('message', f);
    return () => window.removeEventListener('message', f);
  }, []);
  return (
    <iframe ref={ref} title="Layar presentasi Interaksi Kelas" src="/tools/presentasi-live/" sandbox="allow-scripts allow-forms" allow="fullscreen" allowFullScreen
      className="w-full h-full border-0 bg-white" onLoad={() => ref.current?.contentWindow?.postMessage({ html: terbaru.current }, '*')} />
  );
};

const TUNDA = 'Sesi selesai. Ringkasannya sedang disimpan dan muncul di Riwayat dalam beberapa menit.';

export const InteraksiKelasPanel: React.FC<{ slides: Slide[]; judul: string; htmlGuru: string; onTambah: (s: Slide) => void; lihatSaja: boolean; onLihatSaja: (v: boolean) => void }> = ({ slides, judul, htmlGuru, onTambah, lihatSaja, onLihatSaja }) => {
  const qs = useMemo(() => ambilLive(slides), [slides]);
  const semua = useMemo(() => ambilKelas(slides, bacaDeck(htmlGuru).refleksi), [slides, htmlGuru]);
  const latihan = semua.filter((q) => q.s).length;
  const [sesi, setSesi] = useState<Sesi | null>(() => bacaSesi());
  const [daftar, setDaftar] = useState<Daftar | null>(null);
  const [info, setInfo] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [anon, setAnon] = useState(false);
  const [cara, setCara] = useState<'langsung' | 'standar'>(() => 'langsung');
  const [kelas, setKelas] = useState<string[]>([]);
  const [mulaiLihat, setMulaiLihat] = useState(false);
  const [layar, setLayar] = useState(false);
  const [diSini, setDiSini] = useState(false);
  const jendela = useRef<Window | null>(null);
  const [qr, setQr] = useState('');
  const [peserta, setPeserta] = useState<number | null>(null);
  const [lihat, setLihat] = useState<Ringkas | null>(null);
  const [yakinAkhiri, setYakinAkhiri] = useState(false);

  const muat = useCallback(async () => {
    try {
      const d = await jsonAtauGalat<Daftar>(await api('live'));
      setDaftar(d);
      setSesi((s) => { if (s && !d.items.some((x) => x.id === s.id && x.aktif)) { simpanSesi(null); return null; } return s; });
    } catch (e) { setInfo(e instanceof Error ? e.message : 'Riwayat belum bisa dimuat.'); }
  }, []);
  useEffect(() => { void muat(); }, [muat]);
  useEffect(() => { if (!sesi) { setQr(''); return; } let hidup = true; qrSvg(sesi.gabung).then((u) => { if (hidup) setQr(u); }).catch(() => setQr('')); return () => { hidup = false; }; }, [sesi]);
  const pesanLayar = useCallback((d: { n?: number; selesai?: number; tunda?: number }) => {
    if (typeof d.n === 'number') setPeserta(d.n);
    if (d.selesai) { simpanSesi(null); setSesi(null); setPeserta(null); setLayar(false); setInfo(d.tunda ? TUNDA : 'Sesi selesai. Ringkasan tersimpan di Riwayat.'); void muat(); }
  }, [muat]);

  const selesaiPanel = useCallback((tunda?: boolean) => pesanLayar({ selesai: 1, tunda: tunda ? 1 : 0 }), [pesanLayar]);

  const htmlSesi = !sesi ? '' : potret.id === sesi.id ? potret.html : htmlGuru;
  const slideKelas = useMemo(() => (htmlSesi ? bacaDeck(htmlSesi).slide : []), [htmlSesi]);
  const [layarBersih, layarPenuh] = useMemo(() => {
    if (!sesi || !htmlSesi) return ['', ''];
    const cfg = { ws: sesi.ws, k: sesi.kunci, kode: sesi.kode, host: new URL(sesi.gabung).host, qr };
    return [deckLayar(htmlSesi, { ...cfg, bersih: 1 }), deckLayar(htmlSesi, cfg)];
  }, [sesi, qr, htmlSesi]);
  const isiJendela = useRef('');
  isiJendela.current = layarBersih;
  useEffect(() => {
    const f = (e: MessageEvent) => { if (jendela.current && e.source === jendela.current && (e.data as { rutusSiap?: number } | null)?.rutusSiap && isiJendela.current) jendela.current.postMessage({ html: isiJendela.current }, '*'); };
    window.addEventListener('message', f);
    return () => window.removeEventListener('message', f);
  }, []);
  const bukaJendela = () => {
    const w = window.open('/tools/presentasi-live/', 'layar-kelas', 'popup,width=1280,height=720');
    jendela.current = w;
    setInfo(w ? 'Layar kelas dibuka. Geser jendelanya ke proyektor, lalu tekan F11 untuk layar penuh.' : 'Jendela baru diblokir peramban. Izinkan pop-up untuk situs ini, atau tekan Tampilkan di sini.');
  };

  const berubah = !!sesi && sesi.sidik !== sidikTeks(htmlGuru);

  const mulai = async () => {
    setSibuk(true); setInfo('');
    try {
      const daftarMurid = anon || !kelas.length ? [] : await (await import('../../lib/sambungHadir')).daftarDariHadir(kelas);
      const d = await jsonAtauGalat<{ id: string; kode: string; kunci: string; exp: number; gabung: string; ws: string; cap: number; lama: number }>(
        await api('live', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ judul: judul.slice(0, 120), qs: semua, deck: deckMurid(htmlGuru), anon, lihat: mulaiLihat, daftar: daftarMurid }) }));
      const s: Sesi = { id: d.id, kode: d.kode, kunci: d.kunci, exp: d.exp, gabung: d.gabung, ws: d.ws, cap: d.cap, sidik: sidikTeks(htmlGuru) };
      simpanPotret(d.id, htmlGuru);
      setDiSini(false); simpanSesi(s); setSesi(s); setLayar(true); setPeserta(0);
      if (d.lama) setInfo('Sesi sebelumnya diakhiri otomatis dan ringkasannya tersimpan di Riwayat.');
      void muat();
    } catch (e) { setInfo(e instanceof Error ? e.message : 'Sesi belum bisa dimulai.'); }
    setSibuk(false);
  };

  const akhiri = async () => {
    if (!sesi) return;
    if (!yakinAkhiri) { setYakinAkhiri(true); window.setTimeout(() => setYakinAkhiri(false), 4000); return; }
    setSibuk(true); setYakinAkhiri(false);
    try { const r = await jsonAtauGalat<{ tunda?: number }>(await api(`live/${sesi.id}/akhiri`, { method: 'POST' })); setInfo(r.tunda ? TUNDA : 'Sesi diakhiri. Ringkasan tersimpan di Riwayat.'); }
    catch (e) { setInfo(e instanceof Error ? e.message : 'Sesi belum bisa diakhiri.'); }
    simpanSesi(null); setSesi(null); setLayar(false); setPeserta(null); setSibuk(false); void muat();
  };

  const susunNilai = useCallback((nh: ModulNilai) => (lihat?.summary?.berkunci ? nh.kirimanKelas(lihat.id, lihat.created_at, lihat.summary.berkunci, lihat.summary.nilai || []) : []), [lihat]);

  const buka = async (id: string) => {
    try { setLihat(await jsonAtauGalat<Ringkas>(await api(`live/${id}`))); } catch (e) { setInfo(e instanceof Error ? e.message : 'Ringkasan belum bisa dibuka.'); }
  };
  const unduhCsv = async (id: string) => {
    try {
      const r = await jsonAtauGalat<Ringkas>(await api(`live/${id}`));
      const u = URL.createObjectURL(new Blob([csvDari(r)], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = u; a.download = `interaksi-kelas-${r.kode}.csv`; a.click(); URL.revokeObjectURL(u);
    } catch (e) { setInfo(e instanceof Error ? e.message : 'CSV belum bisa dibuat.'); }
  };
  const hapus = async (id: string) => {
    if (!window.confirm('Hapus riwayat sesi ini? Ringkasan dan jawaban murid ikut terhapus permanen.')) return;
    try { await jsonAtauGalat(await api(`live/${id}`, { method: 'DELETE' })); setLihat(null); void muat(); } catch (e) { setInfo(e instanceof Error ? e.message : 'Riwayat belum bisa dihapus.'); }
  };
  const salin = async (t: string) => { try { await navigator.clipboard.writeText(t); setInfo('Tautan gabung tersalin.'); } catch { setInfo('Gagal menyalin. Salin tautannya secara manual.'); } };
  const tambah = (t: JenisLive) => onTambah({ id: `n${Date.now().toString(36)}`, judul: CONTOH_LIVE[t].judul, isi: CONTOH_LIVE[t].isi });

  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-3" aria-label="Interaksi Kelas">
      <div>
        <h3 className="font-semibold text-sm text-neutral-900">Interaksi Kelas</h3>
        <p className="text-[11px] text-neutral-700 leading-relaxed">Belajar bukan hanya mendengarkan. Pilih caranya: langsung di kelas (guru mengendalikan slide di semua ponsel murid dan melihat jawaban tiap murid seketika) atau cara standar (murid membuka dan menjawab slide yang dibagikan sendiri).</p>
      </div>
      {info && <p role="status" className="text-xs font-semibold text-neutral-900 bg-white border-2 border-stone-900 rounded-lg p-2">{info}</p>}

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-neutral-900">1. Slide interaktif ({qs.length}/{MAKS_LIVE})</h4>
        <div className="flex flex-wrap gap-2">
          {(['j', 'b', 'c'] as JenisLive[]).map((t) => (
            <button key={t} type="button" className="rt-btn rt-btn-sm" onClick={() => tambah(t)} disabled={qs.length >= MAKS_LIVE}>{ikon[t]}+ {NAMA_LIVE[t]}</button>
          ))}
        </div>
        {qs.length ? (
          <ul className="space-y-1">{qs.map((q) => (
            <li key={q.id} className="flex items-start gap-2 text-sm bg-white border border-stone-300 rounded-lg px-2 py-1.5">
              <span className="shrink-0 mt-0.5">{ikon[q.t]}</span>
              <span className="min-w-0 break-words"><b className="text-xs">{NAMA_LIVE[q.t]}:</b> {q.x}{q.o.length ? <span className="text-neutral-600"> ({q.o.length} pilihan{q.m ? ', boleh lebih dari satu' : ''})</span> : null}</span>
            </li>))}
          </ul>
        ) : <p className="text-xs text-neutral-700">Belum ada slide interaktif. Tekan tombol di atas, atau tulis baris <code>[Jajak]</code>, <code>[Terbuka]</code>, <code>[Curah]</code> di isi slide mana pun.</p>}
        <details className="text-xs">
          <summary className="cursor-pointer font-semibold">Format baris</summary>
          <ul className="list-disc pl-5 mt-1 space-y-0.5 text-neutral-700">
            <li><code>[Jajak] Pertanyaan | pilihan A | pilihan B | Pilih: banyak | Kunci: B | Grafik: lingkaran</code></li>
            <li>Tanpa pilihan: <code>| Jenis: setuju</code>, <code>benar-salah</code>, <code>ya-tidak</code>, <code>skala</code>, atau <code>paham</code>. Tanpa <code>Kunci</code>, jajak tidak punya jawaban benar.</li>
            <li><code>[Terbuka] Pertanyaan</code>: jawaban singkat, pendapat, refleksi, atau analisis kasus (maks. 280 karakter, 2 jawaban per murid).</li>
            <li><code>[Curah] Pertanyaan</code>: curah pendapat, sampai 5 ide per murid, tampil sebagai awan kata.</li>
          </ul>
        </details>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-neutral-900">2. Pilih cara</h4>
        <div role="radiogroup" aria-label="Cara memakai slide interaktif" className="grid gap-2 sm:grid-cols-2">
          {([['langsung', 'Langsung di kelas', 'Slide tampil di ponsel murid dan berpindah mengikuti guru. Latihan, Ayo Cocokkan, dan jajak dijawab langsung; jawabannya masuk ke panel kontrol guru. Memakai jatah sesi bulanan.'], ['standar', 'Cara standar', 'Tanpa kendali guru dan tanpa jatah. Bagikan slide seperti biasa; murid menjawab di slide masing-masing dan jawabannya ikut terkirim bersama hasil latihan.']] as const).map(([k, n, d]) => (
            <button key={k} type="button" role="radio" aria-checked={cara === k} onClick={() => setCara(k)} className={`text-left rounded-xl border-2 p-2.5 ${cara === k ? 'border-[#0369a1] bg-[#e0f2fe]' : 'border-stone-300 bg-white'}`}>
              <span className="block text-sm font-bold text-neutral-900">{n}</span>
              <span className="block text-[11px] text-neutral-700 leading-relaxed">{d}</span>
            </button>
          ))}
        </div>
      </div>

      {cara === 'standar' && <div className="space-y-2 bg-white border-2 border-stone-900 rounded-xl p-3">
        <label className="flex items-start gap-2 text-xs text-neutral-800"><input type="checkbox" className="mt-0.5" checked={lihatSaja} onChange={(e) => onLihatSaja(e.target.checked)} /> Murid hanya melihat: slide interaktif tampil sebagai bahan diskusi, tanpa kolom jawaban.</label>
        <p className="text-[11px] text-neutral-700 leading-relaxed">{lihatSaja ? 'Murid melihat pertanyaan dan pilihannya saja. Cocok untuk ditampilkan di layar kelas lalu didiskusikan bersama.' : 'Murid memilih jawaban atau menulis pendapat langsung di slide. Bila slide punya kunci, murid bisa menekan Lihat kunci. Jawaban ikut terkirim saat murid menekan Kirim nilai.'} Bagikan dari tab Bagikan atau Ekspor.</p>
      </div>}

      {cara === 'langsung' && <div className="space-y-2">
        {daftar && <p className="text-[11px] text-neutral-700">Jatah bulan ini: {daftar.bulan} dari {daftar.batas} sesi. Maksimal {daftar.murid} murid per sesi, sesi berakhir otomatis setelah 90 menit.</p>}
        {daftar && !daftar.boleh && <p className="text-xs font-semibold text-red-800">Hak akses Anda belum mencakup Learning Media Studio atau Lesson Planner PRO.</p>}
        {sesi ? (
          <div className="bg-white border-2 border-stone-900 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              {qr && <img src={qr} width={96} height={96} alt={`QR untuk bergabung dengan kode ${sesi.kode}`} className="border-2 border-stone-900 rounded-lg" />}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-neutral-700">Kode untuk murid</p>
                <p className="font-black text-3xl tracking-[0.2em] text-neutral-900">{sesi.kode}</p>
                <p className="text-xs text-neutral-700 break-all">{sesi.gabung.replace(/^https?:\/\//, '')}</p>
                <p className="text-xs text-neutral-700">{peserta === null ? 'Buka panel kontrol untuk melihat jumlah murid.' : `${peserta} murid tergabung`} · berakhir pukul {new Date(sesi.exp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
            {berubah && <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-400 rounded p-2">Slide berubah sejak sesi dimulai. Kelas masih memakai slide saat sesi dimulai. Akhiri lalu mulai sesi baru agar perubahan masuk.</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={() => setLayar(true)}><Monitor className="w-4 h-4" aria-hidden />Buka panel kontrol</button>
              <button type="button" className="rt-btn rt-btn-sm" onClick={() => salin(sesi.gabung)}><Copy className="w-4 h-4" aria-hidden />Salin tautan gabung</button>
              <button type="button" className="rt-btn rt-btn-sm" style={MERAH} disabled={sibuk} onClick={akhiri}><Square className="w-4 h-4" aria-hidden />{yakinAkhiri ? 'Tekan lagi untuk mengakhiri' : 'Akhiri sesi'}</button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-neutral-800">{semua.length ? `${semua.length} pertanyaan ikut: ${semua.length - latihan} slide interaktif, ${latihan} soal latihan dan refleksi.` : 'Slide ini belum punya soal. Murid tetap bisa mengikuti slide.'}{semua.length >= MAKS_KELAS ? ` Paling banyak ${MAKS_KELAS} pertanyaan per sesi; sisanya hanya bisa dilihat.` : ''}</p>
            <label className="flex items-start gap-2 text-xs text-neutral-800"><input type="checkbox" className="mt-0.5" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Anonim penuh: nama murid tidak dicatat sama sekali (cocok untuk refleksi dan pendapat jujur).</label>
            <label className="flex items-start gap-2 text-xs text-neutral-800"><input type="checkbox" className="mt-0.5" checked={mulaiLihat} onChange={(e) => setMulaiLihat(e.target.checked)} /> Murid hanya melihat: murid melihat slide, pertanyaan, dan hasil di ponsel tanpa bisa menjawab. Bisa diubah kapan saja dari panel kontrol.</label>
            {!anon && <PilihKelasHadir kunci="live" dipilih={kelas} onUbah={setKelas} />}
            <button type="button" className="rt-btn rt-btn-primary" disabled={sibuk || (daftar ? !daftar.boleh || daftar.bulan >= daftar.batas : false)} onClick={mulai}><Play className="w-4 h-4" aria-hidden />{sibuk ? 'Menyiapkan…' : 'Mulai sesi dan buka panel kontrol'}</button>
          </div>
        )}
      </div>}

      <details className="space-y-2">
        <summary className="cursor-pointer text-xs font-bold text-neutral-900">3. Riwayat sesi langsung{daftar ? ` (${daftar.items.length})` : ''}</summary>
        {!daftar ? <div className="h-16 rounded-lg bg-stone-200 animate-pulse" aria-label="Memuat riwayat" /> : daftar.items.length === 0 ? <p className="text-xs text-neutral-700">Belum ada sesi.</p> : (
          <ul className="space-y-1.5 mt-2">{daftar.items.map((x) => (
            <li key={x.id} className="bg-white border border-stone-300 rounded-lg p-2 flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-neutral-900 break-words">{x.title} <span className="font-mono text-xs text-neutral-600">{x.code}</span></p>
                <p className="text-[11px] text-neutral-700">{tglPanjang(new Date(x.created_at).toISOString())} · {x.aktif ? 'sedang berjalan' : `${x.peak} murid · ${x.responses} respons`}</p>
              </div>
              {!x.aktif && <>
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => buka(x.id)}>Lihat</button>
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => unduhCsv(x.id)}><Download className="w-4 h-4" aria-hidden />CSV</button>
                <button type="button" className="rt-btn rt-btn-sm" style={MERAH} onClick={() => hapus(x.id)} aria-label={`Hapus riwayat ${x.title}`}><Trash2 className="w-4 h-4" aria-hidden /></button>
              </>}
            </li>))}
          </ul>
        )}
      </details>

      <FloatingSheet open={layar && !!sesi} fullscreen title={diSini ? `Layar kelas · kode ${sesi?.kode ?? ''}` : `Panel kontrol guru · kode ${sesi?.kode ?? ''}`} subtitle={diSini ? 'Tampilan ini aman untuk proyektor. Kembali ke panel untuk melihat jawaban tiap murid.' : 'Pindah slide di sini, semua ponsel murid ikut berpindah. Menutup panel tidak mengakhiri sesi.'} onClose={() => (diSini ? setDiSini(false) : setLayar(false))}
        footer={diSini ? <button type="button" className="rt-btn rt-btn-sm" onClick={() => setDiSini(false)}>Kembali ke panel kontrol</button> : undefined}>
        {sesi && layarBersih && (diSini
          ? <div className="h-full min-h-[60dvh]"><Layar key={`penuh${sesi.id}${qr ? 'q' : ''}`} html={layarPenuh} onPesan={pesanLayar} /></div>
          : <PanelKendali sesi={sesi} slide={slideKelas} info={info} layar={<Layar key={`${sesi.id}${qr ? 'q' : ''}`} html={layarBersih} onPesan={pesanLayar} />}
              onBukaJendela={bukaJendela} onDiSini={() => setDiSini(true)} onAkhiri={akhiri} yakinAkhiri={yakinAkhiri} onSelesai={selesaiPanel} onPeserta={setPeserta} />)}
      </FloatingSheet>

      <FloatingSheet open={!!lihat} title={`Ringkasan: ${lihat?.judul ?? ''}`} subtitle={lihat ? `${tglPanjang(new Date(lihat.created_at).toISOString())} · kode ${lihat.kode} · ${lihat.summary?.peserta ?? 0} murid` : ''} onClose={() => setLihat(null)}>
        <div className="p-4 space-y-3">
          {!!lihat?.summary?.nilai?.length && !!lihat.summary.soal && (
            <article className="rt-card p-3 space-y-2">
              <h4 className="font-semibold text-neutral-900">Rekap per murid</h4>
              <ul className="grid gap-1 sm:grid-cols-2">{lihat.summary.nilai.map((n, i) => <li key={i} className="text-sm break-words"><b>{n.n || `Murid ${i + 1}`}</b>{n.c ? ` (${n.c})` : ''}: {n.j} dari {lihat.summary?.soal} dijawab{lihat.summary?.berkunci ? `, ${n.b} dari ${lihat.summary.berkunci} tepat` : ''}</li>)}</ul>
            </article>)}
          {!!lihat?.summary?.nilai?.some((n) => n.n) && (lihat.summary.berkunci
            ? <Suspense fallback={<div className="h-24 rounded-xl bg-stone-200 animate-pulse" aria-label="Memuat sambungan Hadir" />}><KeHadir key={lihat.id} jenis="live" refId={lihat.id} title={lihat.judul} susun={susunNilai} gaya="rt" /></Suspense>
            : <p className="text-xs text-neutral-700">Sesi ini tidak punya soal berkunci, jadi tidak ada nilai untuk Hadir.</p>)}
          {!lihat?.summary ? <p className="text-sm">Ringkasan tidak tersedia untuk sesi ini.</p> : lihat.summary.q.map((q) => (
            <article key={q.id} className="rt-card p-3 space-y-2">
              <p className="text-xs font-bold text-neutral-700">{namaKelas(q)}{q.tepat !== undefined && q.k?.length ? ` · ${q.tepat} dari ${q.tot ?? 0} tepat` : ''}</p>
              <h4 className="font-semibold text-neutral-900 break-words">{q.x}</h4>
              {q.t === 'p' ? (
                <ul className="space-y-1">{(q.l || []).map((l, i) => <li key={i} className="text-sm break-words">{l} → <b>{q.o[q.k[i]]}</b> <span className="text-neutral-700">({q.hit?.[i] ?? 0} dari {q.tot ?? 0} tepat)</span></li>)}</ul>
              ) : q.t === 'j' ? (
                <ul className="space-y-1">{q.o.map((o, i) => { const v = q.hit?.[i] ?? 0, p = q.tot ? Math.round((v / q.tot) * 100) : 0; return (
                  <li key={i} className="text-sm"><div className="flex justify-between gap-2"><span className="break-words">{String.fromCharCode(65 + i)}. {o}{q.k?.includes(i) ? ' ✓' : ''}</span><b className="shrink-0">{v} · {p}%</b></div>
                    <div className="h-2 rounded-full bg-stone-200 overflow-hidden"><div className="h-full bg-[#1d4ed8]" style={{ width: `${p}%` }} /></div></li>); })}
                </ul>
              ) : (
                <ul className="space-y-1">{(q.jawab || []).filter((a) => !a.h).map((a, i) => <li key={i} className={`text-sm rounded border p-2 break-words ${a.s ? 'bg-yellow-50 border-yellow-500' : 'bg-white border-stone-300'}`}>{a.x}{a.n ? <span className="text-xs text-neutral-600"> · {a.n}</span> : null}</li>)}
                  {!(q.jawab || []).some((a) => !a.h) && <li className="text-sm text-neutral-600">Tidak ada jawaban yang ditampilkan.</li>}
                </ul>
              )}
            </article>
          ))}
        </div>
      </FloatingSheet>
    </section>
  );
};
