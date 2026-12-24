import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Monitor, Square, Star } from 'lucide-react';
import type { SlideKelas } from '../materi/utils/deckLangsung';
import { namaKelas, type PertanyaanKelas } from '../materi/utils/interaksiKelas';

interface Jawab { i: number; u?: number; n: string; x: string; h: 0 | 1; s: 0 | 1 }
interface Kendali { o: 0 | 1; r: 0 | 1; kk: 0 | 1; l?: 0 | 1; sr?: 0 | 1; sisa: number; bt?: number; h?: number[]; b?: number[]; n?: number; mr?: number; tepat?: number }
interface Keadaan {
  n: number; cap: number; exp: number; anon: 0 | 1; mod: 0 | 1; ro: 0 | 1; sn: 0 | 1; pos: number; bebas: 0 | 1; jeda: 0 | 1; qr: 0 | 1; ku?: 0 | 1; akt: string[];
  q: Record<string, Kendali>; qs: PertanyaanKelas[]; nm: string[]; on: number[];
  a: Record<string, Record<number, Jawab>>; v: Record<string, Record<number, number[]>>;
}
type Paket = Omit<Keadaan, 'a' | 'v' | 'qs' | 'nm'> & { t: string; tunda?: 1; full: 0 | 1; qs?: PertanyaanKelas[]; nm?: string[]; a: Record<string, Jawab[]>; v: Record<string, Record<number, number[]>> };
type Pesan = Record<string, unknown>;
export interface SesiKendali { ws: string; kunci: string; kode: string; gabung: string }

const MERAH: React.CSSProperties = { background: '#dc2626', borderColor: '#7f1d1d', color: '#fff' };
const huruf = (i: number) => String.fromCharCode(65 + i);
const rapi = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const teksIsi = (s: string, i: number) => (s.startsWith('https://') ? `Gambar ${i + 1}` : s);

function gabungPaket(lama: Keadaan | null, d: Paket): Keadaan {
  const dasar = d.full || !lama ? { a: {}, v: {}, qs: [], nm: [] } : lama;
  const a = { ...dasar.a } as Keadaan['a'], v = { ...dasar.v } as Keadaan['v'], q: Keadaan['q'] = {}, kini = Date.now();
  for (const [k, l] of Object.entries(d.a)) { a[k] = { ...a[k] }; l.forEach((y) => { a[k][y.i] = y; }); }
  for (const [k, w] of Object.entries(d.v)) v[k] = { ...v[k], ...w };
  for (const [k, w] of Object.entries(d.q)) q[k] = { ...w, bt: w.sisa ? kini + w.sisa : 0 };
  return { ...d, q, a, v, qs: d.qs ?? dasar.qs, nm: d.nm ?? dasar.nm };
}

function useKendali(sesi: SesiKendali, onSelesai: (tunda?: boolean) => void) {
  const [st, setSt] = useState<Keadaan | null>(null);
  const [kon, setKon] = useState('Menyambung…');
  const ws = useRef<WebSocket | null>(null);
  const selesai = useRef(onSelesai);
  selesai.current = onSelesai;
  useEffect(() => {
    let hidup = true, tunda = 1000, jam = 0, ping = 0;
    const sambung = () => {
      const w = new WebSocket(`${sesi.ws}?peran=guru`);
      ws.current = w;
      w.onopen = () => { tunda = 1000; w.send(JSON.stringify({ t: 'h', k: sesi.kunci })); window.clearInterval(ping); ping = window.setInterval(() => { if (w.readyState === 1) w.send('ping'); }, 40000); };
      w.onmessage = (e) => {
        if (e.data === 'pong') return;
        let d: Paket;
        try { d = JSON.parse(String(e.data)) as Paket; } catch { return; }
        if (d.t === 'sg') { setKon(''); setSt((l) => gabungPaket(l, d)); } else if (d.t === 'end') { hidup = false; selesai.current(!!d.tunda); }
      };
      w.onclose = (e) => {
        window.clearInterval(ping);
        if (!hidup) return;
        if (e.code === 4003 || e.code === 4004) { hidup = false; selesai.current(); return; }
        setKon('Menyambung ulang…');
        jam = window.setTimeout(sambung, tunda);
        tunda = Math.min(tunda * 2, 15000);
      };
    };
    sambung();
    return () => { hidup = false; window.clearTimeout(jam); window.clearInterval(ping); ws.current?.close(); };
  }, [sesi.ws, sesi.kunci]);
  const kirim = useCallback((o: Pesan) => { if (ws.current?.readyState === 1) ws.current.send(JSON.stringify(o)); else setKon('Belum tersambung. Tunggu sebentar.'); }, []);
  return { st, kon, kirim };
}

const punyaKunci = (q: PertanyaanKelas) => q.t === 'p' || (q.t === 'j' && q.k.length > 0) || !!(q.ni && q.kj);
function tepatPilihan(q: PertanyaanKelas, c: number[]): boolean {
  if (q.t === 'p') return c.every((v, i) => q.o[v] === q.o[q.k[i]]);
  return [...c].sort((x, y) => x - y).join() === [...q.k].sort((x, y) => x - y).join();
}
function jawabanMurid(st: Keadaan, q: PertanyaanKelas, u: number): { ada: boolean; teks: string[]; tepat: boolean | null } {
  const c = st.v[q.id]?.[u];
  if (c) {
    const teks = q.t === 'p' ? c.map((v, i) => `${teksIsi(q.l?.[i] ?? '', i)} → ${teksIsi(q.o[v] ?? '', v)}`) : c.map((v) => `${huruf(v)}. ${q.o[v] ?? ''}`);
    return { ada: true, teks, tepat: punyaKunci(q) ? tepatPilihan(q, c) : null };
  }
  const l = Object.values(st.a[q.id] || {}).filter((y) => y.u === u).sort((x, y) => x.i - y.i);
  if (!l.length) return { ada: false, teks: [], tepat: null };
  return { ada: true, teks: l.map((y) => y.x), tepat: q.ni && q.kj ? q.kj.split(';').some((k) => rapi(k) && rapi(k) === rapi(l[l.length - 1].x)) : null };
}

const Saklar: React.FC<{ aktif: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }> = ({ aktif, onClick, children, disabled }) => (
  <button type="button" aria-pressed={aktif} disabled={disabled} onClick={onClick} className={`min-h-10 px-3 py-1.5 rounded-lg border-2 text-xs font-bold text-left disabled:opacity-50 ${aktif ? 'bg-[#0369a1] border-[#0c4a6e] text-white' : 'bg-white border-stone-400 text-neutral-900 hover:bg-stone-50'}`}>{children}</button>
);

const Nilai: React.FC<{ tepat: boolean | null }> = ({ tepat }) => tepat === null ? null
  : <span className={`shrink-0 text-xs font-bold ${tepat ? 'text-green-800' : 'text-red-800'}`}>{tepat ? '✓ Tepat' : '✗ Belum tepat'}</span>;

const Waktu: React.FC<{ sampai: number }> = ({ sampai }) => {
  const [kini, setKini] = useState(Date.now());
  useEffect(() => { if (!sampai) return; const t = window.setInterval(() => setKini(Date.now()), 500); return () => window.clearInterval(t); }, [sampai]);
  if (!sampai) return null;
  const s = Math.max(0, Math.ceil((sampai - kini) / 1000));
  return <span className="text-xs font-bold rounded-full border-2 border-[#1d4ed8] bg-[#dbeafe] text-neutral-900 px-2 tabular-nums">{s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Waktu habis'}</span>;
};

const KartuJawaban: React.FC<{ q: PertanyaanKelas; st: Keadaan; nama: (u: number) => string; kirim: (o: Pesan) => void }> = ({ q, st, nama, kirim }) => {
  const c = st.q[q.id];
  if (!c) return null;
  const buka = !!c.o && !(c.bt && c.bt <= Date.now());
  const id = q.id, suara = Object.entries(st.v[id] || {}).map(([u, p]) => ({ u: Number(u), p }));
  const jawab = Object.values(st.a[id] || {}).sort((x, y) => y.i - x.i);
  const n = c.mr ?? c.n ?? 0;
  const belum = st.anon ? [] : st.nm.map((_, u) => u).filter((u) => !jawabanMurid(st, q, u).ada);
  return (
    <article className="bg-white border-2 border-stone-900 rounded-xl p-3 space-y-2.5" data-soal={id}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold rounded-full bg-[#e0f2fe] text-[#0c4a6e] px-2 py-0.5">{namaKelas(q)}</span>
        <b className="text-xs text-neutral-900">{n} dari {st.anon ? st.n : st.nm.length} menjawab{punyaKunci(q) && c.tepat !== undefined ? ` · ${c.tepat} tepat` : ''}</b>
        <Waktu sampai={c.bt || 0} />
      </div>
      <h4 className="font-semibold text-sm text-neutral-900 break-words">{q.x}</h4>
      <div className="flex flex-wrap gap-1.5">
        <Saklar aktif={!buka} onClick={() => kirim({ t: 'o', q: id, v: !buka })}>{buka ? 'Tutup jawaban' : 'Buka jawaban'}</Saklar>
        {[30, 60, 120].map((s) => <button key={s} type="button" className="min-h-10 px-3 rounded-lg border-2 border-stone-400 bg-white text-xs font-bold text-neutral-900 hover:bg-stone-50" onClick={() => kirim({ t: 'w', q: id, s })}>{s < 120 ? `${s} detik` : '2 menit'}</button>)}
        <Saklar aktif={!!c.l} onClick={() => kirim({ t: 'l', q: id, v: !c.l })}>Hasil di layar kelas</Saklar>
        {q.t === 'j' && <Saklar aktif={!!c.r} onClick={() => kirim({ t: 'r', q: id, v: !c.r })}>Hasil di ponsel murid</Saklar>}
        {(q.kj || q.k.length > 0) && <Saklar aktif={!!c.kk} onClick={() => kirim({ t: 'kk', q: id, v: !c.kk })}>Tampilkan kunci</Saklar>}
        {(q.t === 'b' || q.t === 'c') && <Saklar aktif={!!c.sr} onClick={() => kirim({ t: 'sr', q: id, v: !c.sr })}>Hanya yang disorot</Saklar>}
      </div>
      {q.t === 'j' && (
        <ul className="space-y-1.5">{q.o.map((o, i) => {
          const v = c.h?.[i] ?? 0, p = c.n ? Math.round((v / c.n) * 100) : 0, benar = q.k.includes(i), siapa = suara.filter((x) => x.p.includes(i));
          return (
            <li key={i} className={`rounded-lg border-2 p-2 ${benar ? 'border-green-700 bg-green-50' : 'border-stone-300 bg-white'}`}>
              <div className="flex justify-between gap-2 text-sm"><span className="break-words min-w-0"><b>{huruf(i)}.</b> {o}{benar ? <b className="text-green-800"> ✓ kunci</b> : null}</span><b className="shrink-0 tabular-nums">{v} · {p}%</b></div>
              <div className="h-2 mt-1 rounded-full bg-stone-200 overflow-hidden"><div className="h-full bg-[#1d4ed8]" style={{ width: `${p}%` }} /></div>
              {siapa.length > 0 && <p className="text-xs text-neutral-700 mt-1 break-words">{siapa.map((x) => nama(x.u)).join(', ')}</p>}
            </li>);
        })}</ul>
      )}
      {q.t === 'p' && <>
        <ul className="grid gap-1 sm:grid-cols-2">{(q.l || []).map((l, i) => (
          <li key={i} className="text-xs rounded border border-stone-300 p-1.5 break-words">{teksIsi(l, i)} → <b>{teksIsi(q.o[q.k[i]], q.k[i])}</b> <span className="text-neutral-700">({c.b?.[i] ?? 0} tepat)</span></li>))}
        </ul>
        <ul className="space-y-1">{suara.map(({ u, p }) => {
          const t = p.filter((v, i) => q.o[v] === q.o[q.k[i]]).length;
          return <li key={u} className="text-sm"><details className="rounded border border-stone-300 px-2 py-1"><summary className="cursor-pointer"><b>{nama(u)}</b>: {t} dari {q.k.length} tepat</summary><ul className="text-xs text-neutral-800 mt-1 space-y-0.5">{jawabanMurid(st, q, u).teks.map((x, i) => <li key={i} className="break-words">{q.o[p[i]] === q.o[q.k[i]] ? '✓' : '✗'} {x}</li>)}</ul></details></li>;
        })}</ul>
      </>}
      {(q.t === 'b' || q.t === 'c') && <>
        {q.kj && <p className="text-xs text-neutral-800 break-words"><b>{q.ni ? 'Jawaban' : 'Pedoman'}:</b> {q.ni ? q.kj.split(';').join(' atau ') : q.kj}</p>}
        <ul className="space-y-1.5">{jawab.slice(0, 200).map((y) => (
          <li key={y.i} className={`rounded-lg border-2 p-2 ${y.h ? 'border-dashed border-stone-500 bg-stone-100' : y.s ? 'border-yellow-600 bg-yellow-50' : 'border-stone-300 bg-white'}`}>
            <p className="text-sm text-neutral-900 break-words">{y.x}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-neutral-700 flex-1 min-w-0 break-words">{st.anon ? 'Anonim' : y.n || nama(y.u ?? 0)}{y.h ? ' · tersembunyi' : ''}</span>
              {q.ni && q.kj && <Nilai tepat={q.kj.split(';').some((k) => rapi(k) && rapi(k) === rapi(y.x))} />}
              <button type="button" className="min-h-9 px-2 rounded border border-stone-400 bg-white text-xs font-semibold inline-flex items-center gap-1" aria-pressed={!!y.s} onClick={() => kirim({ t: 's', q: id, a: y.i, v: !y.s })}><Star className="w-3.5 h-3.5" fill={y.s ? 'currentColor' : 'none'} aria-hidden />{y.s ? 'Batal sorot' : 'Sorot'}</button>
              <button type="button" className="min-h-9 px-2 rounded border border-stone-400 bg-white text-xs font-semibold" onClick={() => kirim({ t: 'x', q: id, a: y.i, v: !y.h })}>{y.h ? 'Tampilkan' : 'Sembunyikan'}</button>
            </div>
          </li>))}
        </ul>
      </>}
      {n === 0 && <p className="text-xs text-neutral-700">Belum ada jawaban. Jawaban murid muncul di sini begitu dikirim.</p>}
      {n > 0 && belum.length > 0 && <details className="text-xs text-neutral-800"><summary className="cursor-pointer font-semibold">Belum menjawab ({belum.length})</summary><p className="mt-1 break-words">{belum.map(nama).join(', ')}</p></details>}
    </article>
  );
};

const DaftarMurid: React.FC<{ st: Keadaan; nama: (u: number) => string; kirim: (o: Pesan) => void }> = ({ st, nama, kirim }) => {
  const keluarkan = (u: number) => {
    if (window.confirm(`Keluarkan ${nama(u)} dari kelas ini? Jawabannya ikut terhapus dan perangkatnya tidak bisa masuk lagi ke sesi ini.`)) kirim({ t: 'kick', u, n: st.nm[u] });
  };
  const berkunci = st.qs.filter(punyaKunci).length;
  if (st.anon) return <p className="text-sm text-neutral-800">Sesi ini anonim penuh. Jawaban hanya bisa dilihat per soal, tidak per murid.</p>;
  if (!st.nm.length) return <p className="text-sm text-neutral-800">Belum ada murid yang bergabung.</p>;
  return (
    <ul className="space-y-1.5">{st.nm.map((_, u) => {
      const r = st.qs.map((q) => ({ q, j: jawabanMurid(st, q, u) })), ada = r.filter((x) => x.j.ada), hadir = st.on.includes(u);
      return (
        <li key={u}>
          <details className="bg-white border-2 border-stone-300 rounded-lg px-3 py-2" data-murid={u}>
            <summary className="cursor-pointer text-sm">
              <b className="break-words">{nama(u)}</b>
              <span className={`ml-2 text-xs font-semibold ${hadir ? 'text-green-800' : 'text-neutral-600'}`}>{hadir ? 'tersambung' : 'keluar'}</span>
              <span className="block text-xs text-neutral-700">{ada.length} dari {st.qs.length} dijawab{berkunci ? ` · ${ada.filter((x) => x.j.tepat).length} dari ${berkunci} tepat` : ''}</span>
            </summary>
            <ul className="mt-2 space-y-1.5 border-t border-stone-300 pt-2">{r.map(({ q, j }) => (
              <li key={q.id} className="text-xs text-neutral-900">
                <div className="flex justify-between gap-2"><b className="min-w-0 break-words">{q.x}</b><Nilai tepat={j.tepat} /></div>
                {j.ada ? j.teks.map((t, i) => <p key={i} className="break-words">{t}</p>) : <p className="text-neutral-600">Belum menjawab</p>}
              </li>))}
            </ul>
            <button type="button" className="rt-btn rt-btn-sm rt-btn-danger mt-2" onClick={() => keluarkan(u)}>Keluarkan {nama(u)}</button>
          </details>
        </li>);
    })}</ul>
  );
};

const Cermin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [skala, setSkala] = useState(0.3);
  useEffect(() => {
    const e = ref.current;
    if (!e) return;
    const o = new ResizeObserver(() => setSkala(e.clientWidth / 1280));
    o.observe(e);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative w-full aspect-video overflow-hidden rounded-xl border-2 border-stone-900 bg-stone-200" aria-hidden>
      <div className="absolute top-0 left-0 origin-top-left pointer-events-none" style={{ width: 1280, height: 720, transform: `scale(${skala})` }}>{children}</div>
    </div>
  );
};

export const PanelKendali: React.FC<{
  sesi: SesiKendali; slide: SlideKelas[]; layar: React.ReactNode; info: string;
  onBukaJendela: () => void; onDiSini: () => void; onAkhiri: () => void; yakinAkhiri: boolean; onSelesai: (tunda?: boolean) => void; onPeserta: (n: number) => void;
}> = ({ sesi, slide, layar, info, onBukaJendela, onDiSini, onAkhiri, yakinAkhiri, onSelesai, onPeserta }) => {
  const { st, kon, kirim } = useKendali(sesi, onSelesai);
  const [tab, setTab] = useState<'slide' | 'semua' | 'murid'>('slide');
  const [lokal, setLokal] = useState<number | null>(null);
  const peserta = st?.n;
  useEffect(() => { if (peserta !== undefined) onPeserta(peserta); }, [peserta, onPeserta]);
  useEffect(() => { if (lokal === null) return; if (st?.pos === lokal) { setLokal(null); return; } const t = window.setTimeout(() => setLokal(null), 2000); return () => window.clearTimeout(t); }, [lokal, st?.pos]);
  const pos = Math.min(lokal ?? st?.pos ?? 0, Math.max(0, slide.length - 1));
  const pindah = useCallback((k: number) => {
    if (k < 0 || k >= slide.length) return;
    setLokal(k);
    kirim({ t: 'g', q: slide[k].ids.slice(0, 20), p: k });
  }, [slide, kirim]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') pindah(pos + 1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') pindah(pos - 1);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [pindah, pos]);
  const nama = useCallback((u: number) => st?.nm[u] || `Murid ${u + 1}`, [st?.nm]);
  const soal = useMemo(() => {
    if (!st) return [];
    const ids = slide[pos]?.ids ?? [];
    return tab === 'semua' ? st.qs : st.qs.filter((q) => ids.includes(q.id));
  }, [st, slide, pos, tab]);
  if (!st) return <div className="p-4 space-y-3" role="status"><p className="text-sm font-semibold text-neutral-900">{kon}</p><div className="h-40 rounded-xl bg-stone-200 animate-pulse" /><div className="h-24 rounded-xl bg-stone-200 animate-pulse" /></div>;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start" data-panel-kendali>
      <div className="space-y-3 lg:sticky lg:top-0">
        <div className="flex flex-wrap items-center gap-2">
          <b className="font-black text-xl tracking-[0.18em] text-neutral-900">{sesi.kode}</b>
          <span className="text-xs font-bold text-neutral-900">{st.n} murid tersambung</span>
          {kon && <span role="status" className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-500 rounded px-2 py-0.5">{kon}</span>}
        </div>
        {info && <p role="status" className="text-xs font-semibold text-neutral-900 bg-white border-2 border-stone-900 rounded-lg p-2">{info}</p>}
        <Cermin>{layar}</Cermin>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <button type="button" className="rt-btn min-h-12" onClick={() => pindah(pos - 1)} disabled={pos === 0} aria-label="Slide sebelumnya"><ChevronLeft className="w-5 h-5" aria-hidden /></button>
          <label className="min-w-0">
            <span className="block text-center text-xs font-bold text-neutral-900">Slide {pos + 1} dari {slide.length}</span>
            <select className="rt-input w-full" aria-label="Pilih slide" value={pos} onChange={(e) => pindah(Number(e.target.value))}>
              {slide.map((s, i) => <option key={i} value={i}>{i + 1}. {s.judul.slice(0, 70)}{s.ids.length ? ` (${s.ids.length} soal)` : ''}</option>)}
            </select>
          </label>
          <button type="button" className="rt-btn rt-btn-primary min-h-12" onClick={() => pindah(pos + 1)} disabled={pos >= slide.length - 1} aria-label="Slide berikutnya"><ChevronRight className="w-5 h-5" aria-hidden /></button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rt-btn rt-btn-sm" onClick={onBukaJendela}><ExternalLink className="w-4 h-4" aria-hidden />Buka layar kelas</button>
          <button type="button" className="rt-btn rt-btn-sm" onClick={onDiSini}><Monitor className="w-4 h-4" aria-hidden />Tampilkan di sini</button>
          <button type="button" className="rt-btn rt-btn-sm" style={MERAH} onClick={onAkhiri}><Square className="w-4 h-4" aria-hidden />{yakinAkhiri ? 'Tekan lagi untuk mengakhiri' : 'Akhiri sesi'}</button>
        </div>
        <p className="text-[11px] text-neutral-700">Layar kelas untuk proyektor. Panel ini hanya untuk Anda: nama dan jawaban murid tidak ikut tampil di layar kelas kecuali Anda menampilkannya.</p>
        <div className="space-y-1.5" role="group" aria-label="Kendali ponsel murid">
          <p className="text-xs font-bold text-neutral-900">Ponsel murid</p>
          <div className="flex flex-wrap gap-1.5">
            <Saklar aktif={!!st.jeda} onClick={() => kirim({ t: 'z', v: !st.jeda })}>Jeda layar murid</Saklar>
            <Saklar aktif={!!st.bebas} onClick={() => kirim({ t: 'b', v: !st.bebas })}>Boleh buka slide sebelumnya</Saklar>
            <Saklar aktif={!!st.ro} onClick={() => kirim({ t: 'ro', v: !st.ro })}>Murid hanya melihat</Saklar>
            <Saklar aktif={!!st.ku} onClick={() => kirim({ t: 'ku', v: !st.ku })}>Kunci kelas</Saklar>
          </div>
          {!!st.ku && <p className="text-[11px] text-neutral-700">Kelas dikunci: perangkat baru tidak bisa masuk. Murid yang sudah bergabung tetap bisa menyambung lagi.</p>}
          <p className="text-xs font-bold text-neutral-900 pt-1">Layar kelas</p>
          <div className="flex flex-wrap gap-1.5">
            <Saklar aktif={!!st.qr} onClick={() => kirim({ t: 'qr', v: !st.qr })}>Tampilkan QR dan kode</Saklar>
            {!st.anon && <Saklar aktif={!!st.sn} onClick={() => kirim({ t: 'n', v: !st.sn })}>Sembunyikan nama</Saklar>}
            <Saklar aktif={!!st.mod} onClick={() => kirim({ t: 'm', v: !st.mod })}>Periksa jawaban dulu</Saklar>
          </div>
        </div>
      </div>

      <div className="space-y-3 min-w-0">
        <div role="tablist" aria-label="Jawaban murid" className="grid grid-cols-3 gap-1 bg-white border-2 border-stone-900 rounded-xl p-1">
          {([['slide', 'Slide ini'], ['semua', 'Semua soal'], ['murid', 'Per murid']] as const).map(([k, n]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 rounded-lg text-xs font-bold ${tab === k ? 'bg-[#0369a1] text-white' : 'text-neutral-900 hover:bg-stone-100'}`}>{n}</button>))}
        </div>
        {tab === 'murid' ? <DaftarMurid st={st} nama={nama} kirim={kirim} />
          : soal.length ? soal.map((q) => <KartuJawaban key={q.id} q={q} st={st} nama={nama} kirim={kirim} />)
            : <p className="text-sm text-neutral-800 bg-white border-2 border-dashed border-stone-400 rounded-xl p-4">{tab === 'semua' ? 'Sesi ini tidak memiliki soal.' : 'Slide ini tidak memiliki soal. Murid melihat slide yang sama di ponselnya.'}</p>}
      </div>
    </div>
  );
};
