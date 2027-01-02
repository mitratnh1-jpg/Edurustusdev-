import { useCallback, useEffect, useRef, useState } from 'react';
import { addToCart, appStatus, APPS, BRAND, canOpen, db, gameTierLabel, rp, tgl, type AppDef, type Me } from './lib';
import { PlanInfo } from './Plans';
import { APP_NOTE, isApp } from '../lib/appMode';
import { JadwalBeranda } from './JadwalBeranda';
import { AsalSekolah } from './AsalSekolah';
import { pasangJembatanTemplate, punyaTemplateEditor } from './templateJembatan';

function Waiting({ me, toCart, reload }: { me: Me; toCart: () => void; reload: () => Promise<void> }) {
  const [msg, setMsg] = useState('');
  const bundles = me.plans.filter(p => p.kind === 'bundle'), apps = me.plans.filter(p => p.kind === 'app'), app = isApp(), isi = !!me.entitlement.minta_sekolah;
  return (
    <div className={`grid gap-5 lg:items-start ${app ? '' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]'}`}>
      <div className="space-y-5 min-w-0">
      {isi && <AsalSekolah reload={reload} />}
      <section aria-labelledby="ruang-judul" className="rt-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="ruang-judul" className="text-lg font-semibold">Beranda {BRAND}</h2>
          <span className="text-xs border rounded px-2 py-0.5 bg-sky-50 text-sky-900 border-sky-200">{isi ? 'Menunggu data sekolah' : 'Menunggu persetujuan'}</span>
        </div>
        <p className="mt-1 text-sm text-neutral-700">Beranda Anda masih kosong. {isi ? 'Isi nama sekolah di atas; setelah itu' : 'Admin sedang memeriksa akun ini; setelah disetujui,'} Hadir dan kelima modul mengajar terbuka di sini sebagai PRO Gratis dengan kuota terbatas, tanpa perlu masuk ulang.</p>
        <ol className="mt-3 space-y-1 text-sm text-neutral-700 list-decimal pl-5">
          <li>Akun dibuat <span className="text-emerald-800 font-semibold">selesai</span></li>
          <li>{isi ? 'Nama sekolah tempat mengajar' : 'Persetujuan admin PRO Gratis'} <span className="text-sky-900 font-semibold">{isi ? 'belum diisi' : 'sedang diproses'}</span></li>
          <li>Beranda terbuka otomatis di halaman ini</li>
        </ol>
        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Aplikasi yang terbuka setelah akun aktif">
          {APPS.filter(a => !app || a.slug !== 'sadira').map((a, n) => (
            <li key={a.slug} className="rounded-lg border border-dashed border-[#d9d2c9] bg-neutral-50 p-4">
              <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-neutral-800">{a.slug === 'sadira' ? 'Modul terpisah: ' : `${n + 1}. `}{a.name}</h3><span className="text-xs border rounded px-2 py-0.5 shrink-0 bg-neutral-100 text-neutral-700 border-neutral-200">Terkunci</span></div>
              <p className="mt-1 text-xs text-neutral-600">{a.desc}</p>
            </li>
          ))}
        </ul>
        {!app && !isi && <p className="mt-4 text-sm text-neutral-700">Sambil menunggu, aplikasi versi Free di bawah tetap bisa dipakai. Butuh sekarang? Pilih paket berbayar di samping; akses terbuka setelah pembayaran diverifikasi.</p>}
      </section>
      </div>
      {!app && <aside aria-labelledby="harga-judul" className="rt-card p-5 lg:sticky lg:top-4">
        <h2 id="harga-judul" className="text-lg font-semibold">Harga paket</h2>
        <p className="text-sm text-neutral-700">Harga per bulan, dibeli 3, 6, atau 12 bulan.</p>
        {msg && <p role="status" className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{msg} <button type="button" className="underline font-semibold" onClick={toCart}>Buka keranjang</button></p>}
        <ul className="mt-3 space-y-3">
          {bundles.map(p => (
            <li key={p.code} className="rt-card-sand p-4">
              <PlanInfo p={p} />
              <button type="button" className="rt-btn rt-btn-primary w-full mt-3" onClick={() => setMsg(addToCart(me.plans, p.code))}>Tambah ke keranjang</button>
            </li>
          ))}
        </ul>
        {apps.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold">Lisensi PRO per Aplikasi</summary>
            <ul className="mt-2 divide-y divide-[#e5e0da] text-sm">
              {apps.map(p => <li key={p.code} className="py-2 flex flex-wrap items-center justify-between gap-2"><span>{p.name} · {rp(p.monthly_price)}/bulan</span><button type="button" className="rt-btn rt-btn-sm" onClick={() => setMsg(addToCart(me.plans, p.code))}>Tambah</button></li>)}
            </ul>
          </details>
        )}
        <p className="mt-3 text-xs text-neutral-600">SADIRA PRO {rp(me.sadira?.price || 20000)}/sesi; sesi pertama tiap guru gratis.</p>
      </aside>}
    </div>
  );
}

const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

function useHadir(on: boolean) {
  const [st, setSt] = useState<{ kelas: number; hari: number } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    const sb = db();
    Promise.all([
      sb.from('classes').select('id', { count: 'exact', head: true }),
      sb.from('attendance_sessions').select('id', { count: 'exact', head: true }).eq('tanggal', hariIni()),
    ]).then(([k, h]) => { if (live) setSt({ kelas: k.count || 0, hari: h.count || 0 }); }).catch(() => { if (live) setSt({ kelas: -1, hari: -1 }); });
    return () => { live = false; };
  }, [on]);
  return st;
}

function Badge({ e, a }: { e: Me['entitlement']; a: AppDef }) {
  const ok = canOpen(e, a), st = appStatus(e, a);
  return (
    <span className={`text-xs border rounded px-2 py-0.5 shrink-0 ${ok ? (st.provisional ? 'bg-sky-50 text-sky-900 border-sky-200' : 'bg-emerald-50 text-emerald-900 border-emerald-200') : 'bg-neutral-100 text-neutral-700 border-neutral-200'}`}>
      {ok ? (a.slug === 'sadira' ? 'PRO · kuota sesi' : a.slug === 'game-studio' ? gameTierLabel(e) : e.trial ? 'PRO Gratis' : st.provisional ? 'PRO · sementara' : 'PRO aktif') : 'Terkunci'}
    </span>
  );
}

function Angka({ n, label }: { n: number | null; label: string }) {
  return (
    <div className="rounded-lg bg-black/15 px-3 py-2 min-w-0">
      {n === null ? <span className="block h-6 w-10 rounded bg-white/20 animate-pulse" aria-hidden="true" /> : <b className="block text-xl text-white">{n < 0 ? '–' : n}</b>}
      <span className="block text-xs text-sky-100">{label}</span>
    </div>
  );
}

export function Ruang({ me, open, toCart, toPengumpul, reload }: { me: Me; open: (slug: string) => void; toCart: () => void; toPengumpul: () => void; reload: () => Promise<void> }) {
  const e = me.entitlement;
  const [msg, setMsg] = useState('');
  const hadir = APPS[0], sadira = APPS.find(a => a.slug === 'sadira')!, studio = APPS.filter(a => a !== hadir && a !== sadira && !(isApp() && a.slug === 'game-studio'));
  const okHadir = canOpen(e, hadir), app = isApp();
  const st = useHadir(okHadir);
  if (e.status !== 'active' && e.trial_pending) return <Waiting me={me} toCart={toCart} reload={reload} />;
  const price = (a: AppDef) => me.plans.find(p => p.code === a.plan)?.monthly_price || 0;
  const items = (e.items || []).filter(i => new Date(i.ends_at).getTime() > Date.now());
  const tombol = (a: AppDef, cls = '') => canOpen(e, a)
    ? <button type="button" className={`rt-btn rt-btn-primary w-full ${cls}`} onClick={() => open(a.slug)}>Buka {a.name}</button>
    : app ? <p className={`text-sm text-neutral-600 ${cls}`}>Terkunci. {APP_NOTE}</p>
    : <button type="button" className={`rt-btn w-full ${cls}`} onClick={() => setMsg(addToCart(me.plans, a.plan))}>Tambah ke keranjang · {rp(price(a))}/bulan</button>;
  return (
    <div className="space-y-5">
      {e.provisional && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">Sebagian akses masih sementara sambil admin mencocokkan transfer Anda. Akses penuh berlaku otomatis setelah diverifikasi.</p>}
      {msg && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{msg} <button type="button" className="underline font-semibold" onClick={toCart}>Buka keranjang</button></p>}
      <section aria-labelledby="hadir-judul" className="rounded-2xl bg-[#0369A1] text-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-100">{app ? 'Modul utama' : 'Modul utama · 1'}</p>
          <span className="text-xs rounded px-2 py-0.5 bg-black/20 text-white">{okHadir ? (e.trial ? 'PRO Gratis' : 'PRO aktif') : 'Terkunci'}</span>
        </div>
        <h2 id="hadir-judul" className="mt-1 text-2xl font-semibold !text-white">Hadir</h2>
        <p className="mt-1 text-sm text-sky-50">{hadir.desc}. Kelas dan murid di sini menjadi dasar semua modul lain.</p>
        {okHadir && (
          <div className="mt-4 grid grid-cols-3 gap-2" aria-live="polite">
            <Angka n={st ? st.kelas : null} label="Kelas" />
            <Angka n={me.hadir_students ?? 0} label="Murid" />
            <Angka n={st ? st.hari : null} label="Presensi hari ini" />
          </div>
        )}
        {okHadir && st && st.kelas === 0 && <p className="mt-3 text-sm text-sky-50">Mulai dari sini: buat kelas dan masukkan daftar murid sekali saja, lalu pakai di semua modul.</p>}
        <div className="mt-4 sm:max-w-xs">
          {okHadir
            ? <button type="button" className="rt-btn w-full !bg-white !text-[#0369A1] !border-white font-semibold" onClick={() => open(hadir.slug)}>{st && st.kelas === 0 ? 'Siapkan kelas di Hadir' : 'Buka Hadir'}</button>
            : app ? <p className="text-sm text-sky-50">Terkunci. {APP_NOTE}</p>
            : <button type="button" className="rt-btn w-full !bg-white !text-[#0369A1] !border-white" onClick={() => setMsg(addToCart(me.plans, hadir.plan))}>Tambah ke keranjang · {rp(price(hadir))}/bulan</button>}
        </div>
      </section>
      {(okHadir || !app) && <JadwalBeranda bukaHadir={() => { if (okHadir) open(hadir.slug); else window.location.assign(hadir.path); }} />}
      {!app && <section aria-labelledby="alur-judul" className="rt-card p-5">
        <h2 id="alur-judul" className="text-lg font-semibold">Satu alur, tanpa ribet</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          <li className="rt-card-sand p-4"><b className="text-sky-800">1. Kelas & murid</b><p className="mt-1 text-sm text-neutral-700">Daftar murid dibuat sekali di Hadir.</p></li>
          <li className="rt-card-sand p-4"><b className="text-sky-800">2. Siapkan & bagikan</b><p className="mt-1 text-sm text-neutral-700">Rencanakan di Lesson Planner, susun asesmen, lalu bagikan kuis, lembar kerja, atau slide ke murid.</p></li>
          <li className="rt-card-sand p-4"><b className="text-sky-800">3. Nilai masuk Hadir</b><p className="mt-1 text-sm text-neutral-700">Kiriman murid dinilai otomatis dan dicocokkan ke daftar murid Hadir.</p></li>
        </ol>
        <button type="button" className="rt-btn mt-3 w-full sm:w-auto" onClick={toPengumpul}>Lihat kiriman murid</button>
      </section>}
      <section aria-labelledby="modul-judul">
        <h2 id="modul-judul" className="text-lg font-semibold">Modul mengajar</h2>
        <p className="text-sm text-neutral-700 mb-3">{e.trial ? 'PRO Gratis membuka semua modul dengan kuota terbatas. Data cloud mengikuti akun Anda.' : 'Modul terbuka di sini tanpa keluar dari akun. Data cloud mengikuti akun Anda.'}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {studio.map((a, n) => {
            const s = appStatus(e, a), ok = canOpen(e, a);
            if (app && !ok) return null;
            return (
              <li key={a.slug} className={`rt-card p-5 flex flex-col ${ok ? '' : 'bg-neutral-50'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 font-semibold">{!app && <span className="text-sky-800">{n + 2}. </span>}{a.name}</h3>
                  <Badge e={e} a={a} />
                </div>
                <p className="mt-1 text-sm text-neutral-700">{a.desc}</p>
                {ok && s.until && <p className="mt-1 text-xs text-neutral-600">{s.provisional ? 'Menunggu verifikasi, akses sementara sampai ' : 'Aktif sampai '}{tgl(s.until)}</p>}
                <div className="mt-auto pt-4">{tombol(a)}</div>
              </li>
            );
          })}
        </ul>
        {app && studio.some(a => !canOpen(e, a)) && (
          <div className="rt-card mt-4 p-4 bg-neutral-50" data-terkunci>
            <h3 className="text-sm font-semibold text-neutral-800">Belum termasuk paket</h3>
            <p className="mt-1 text-sm text-neutral-700">{studio.filter(a => !canOpen(e, a)).map(a => a.name).join(', ')}.</p>
            <p className="mt-1 text-xs text-neutral-600">{APP_NOTE}</p>
          </div>
        )}
      </section>
      {!app && <section aria-labelledby="terpisah-judul" className="rt-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">Modul terpisah</p>
            <h2 id="terpisah-judul" className="text-lg font-semibold">{sadira.name}</h2>
          </div>
          <Badge e={e} a={sadira} />
        </div>
        <p className="mt-1 text-sm text-neutral-700">{sadira.desc}. Tidak termasuk paket bulanan; {rp(me.sadira?.price || 20000)}/sesi, sesi pertama gratis.</p>
        <div className="mt-3 sm:max-w-xs">{tombol(sadira)}</div>
      </section>}
      {items.length > 0 && (
        <section className="rt-card p-5">
          <h2 className="text-lg font-semibold">Paket aktif</h2>
          <ul className="mt-2 divide-y divide-[#e5e0da] text-sm">
            {items.map(i => <li key={i.plan + i.ends_at} className="py-2 flex flex-wrap justify-between gap-2"><span className="font-semibold">{i.name}{i.provisional && <span className="ml-2 font-normal text-sky-900">sementara</span>}</span><span className="text-neutral-700">sampai {tgl(i.ends_at)}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

type CloudWin = Window & { EDU_CLOUD?: { open: () => void }; EDU_PUSTAKA?: { open: () => void } };

const SEEN = 'edu.alur';
const seen = (slug: string) => { try { const v = JSON.parse(localStorage.getItem(SEEN) || '[]'); return Array.isArray(v) && v.includes(slug); } catch { return false; } };
const markSeen = (slug: string, on: boolean) => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN) || '[]'), l = Array.isArray(v) ? v.filter((x: unknown) => typeof x === 'string' && x !== slug).slice(0, 20) : [];
    localStorage.setItem(SEEN, JSON.stringify(on ? [...l, slug] : l));
  } catch { return; }
};

function Guide({ app, start }: { app: AppDef; start: () => void }) {
  const src = `/ill/alur/${app.slug}`;
  return (
    <main className="flex-1 overflow-y-auto px-4 py-5" aria-labelledby="alur-judul">
      <div className="mx-auto w-full max-w-5xl grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start">
        <figure className="m-0">
        <a href={`${src}.webp`} target="_blank" rel="noopener" className="block" aria-label={`Perbesar gambar tutorial ${app.name}`}><img className="w-full max-w-[600px] mx-auto rounded-2xl border border-[#e5e0da] bg-[#2F49D8]" src={`${src}-600.webp`} srcSet={`${src}-600.webp 600w, ${src}.webp 1200w`} sizes="(min-width: 768px) 600px, 100vw" width={600} height={900} decoding="async" alt={`Alur kerja ${app.name} di ruang kerja PRO, lima langkah dari awal sampai hasil.`} /></a>
        <figcaption className="mt-2 text-center text-xs text-neutral-600">Ketuk gambar untuk memperbesar.</figcaption>
        </figure>
        <section className="rt-card p-5 md:sticky md:top-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Tutorial singkat</p>
          <h2 id="alur-judul" className="mt-1 text-lg font-semibold">Alur kerja {app.name}</h2>
          <p className="mt-2 text-sm text-neutral-700">Ikuti lima langkah di gambar. Data yang Anda buat tersimpan di akun ini.</p>
          <button type="button" className="rt-btn rt-btn-primary w-full mt-4" onClick={() => { markSeen(app.slug, true); start(); }}>Mulai {app.name}</button>
          <a className="rt-btn w-full mt-3" href={`${src}.webp`} download={`alur-${app.slug}.webp`}>Unduh gambar tutorial</a>
          <p className="mt-3 text-xs text-neutral-600">Tutorial hanya tampil sekali. Buka lagi kapan saja lewat tombol ? di bagian atas studio.</p>
        </section>
      </div>
    </main>
  );
}

export type MenuNav = { email: string; pages: { id: string; label: string }[]; goPage: (id: string) => void; logout: () => void };

export function MenuAkun({ app, apps, nav, home, go }: { app: AppDef | null; apps: AppDef[]; nav: MenuNav; home: () => void; go: (slug: string) => void }) {
  const [buka, setBuka] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!buka) return;
    const luar = (ev: MouseEvent | TouchEvent) => { if (box.current && !box.current.contains(ev.target as Node)) setBuka(false); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setBuka(false); };
    document.addEventListener('mousedown', luar);
    document.addEventListener('touchstart', luar);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', luar); document.removeEventListener('touchstart', luar); document.removeEventListener('keydown', esc); };
  }, [buka]);
  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-neutral-900 hover:bg-[#f4f1ee]';
  const aktif = '!bg-[#0369a1] !text-white';
  const pilih = (fn: () => void) => { setBuka(false); fn(); };
  const garis = <div className="my-1 h-px bg-[#e5e0da]" role="separator" />;
  return (
    <div ref={box} className="relative">
      <button type="button" className="eh-btn" aria-haspopup="menu" aria-expanded={buka} aria-label="Menu aplikasi" onClick={() => setBuka(v => !v)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        <span className="eh-txt"> Menu</span>
      </button>
      {buka && (
        <div role="menu" aria-label="Menu akun" className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-xl border border-[#e5e0da] bg-white p-1.5 shadow-lg">
          <button type="button" role="menuitem" aria-current={app ? undefined : 'page'} className={`${item} ${app ? '' : aktif}`} onClick={() => pilih(() => { if (app) home(); })}>{app ? '← Beranda' : 'Beranda'}</button>
          {apps.length > 0 && garis}
          {apps.map(a => (
            <button key={a.slug} type="button" role="menuitem" aria-current={app && a.slug === app.slug ? 'page' : undefined} className={`${item} ${app && a.slug === app.slug ? aktif : ''}`} onClick={() => pilih(() => { if (!app || a.slug !== app.slug) go(a.slug); })}>{a.name}</button>
          ))}
          {nav.pages.length > 0 && garis}
          {nav.pages.map(pg => (
            <button key={pg.id} type="button" role="menuitem" className={item} onClick={() => pilih(() => nav.goPage(pg.id))}>{pg.label}</button>
          ))}
          {garis}
          <p className="px-3 py-1.5 text-xs text-neutral-600 break-all" title={nav.email}>{nav.email}</p>
          <button type="button" role="menuitem" className={`${item} !text-red-700 hover:!bg-red-50`} onClick={() => pilih(nav.logout)}>Keluar</button>
        </div>
      )}
    </div>
  );
}

export function Frame({ app, apps, go, back, nav, trial }: { app: AppDef; apps: AppDef[]; go: (slug: string) => void; back: () => void; nav: MenuNav; trial?: boolean }) {
  const [ready, setReady] = useState(false);
  const [gagal, setGagal] = useState(false);
  const [coba, setCoba] = useState(0);
  const [cloud, setCloud] = useState(false);
  const [lib, setLib] = useState(false);
  const [guide, setGuide] = useState(() => !seen(app.slug));
  const [started, setStarted] = useState(!guide);
  const ref = useRef<HTMLIFrameElement>(null);
  const first = useRef(guide);
  const win = () => ref.current?.contentWindow as CloudWin | null | undefined;
  useEffect(() => { pasangJembatanTemplate(); }, []);
  useEffect(() => {
    const f = () => { const st = history.state as { step?: string } | null; const k = st?.step || (first.current ? 'guide' : 'studio'); if (k === 'studio') { setStarted(true); setGuide(false); } else setGuide(true); };
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);
  const step = (k: 'studio' | 'guide') => history.pushState({ edu: 1, step: k }, '', window.location.hash);
  const mulai = () => { const st = history.state as { step?: string } | null; setStarted(true); setGuide(false); if (st && st.step === 'guide') history.back(); else step('studio'); };
  const tutor = () => { setGuide(true); step('guide'); };
  const ulang = useCallback(() => { setGagal(false); setReady(false); setCoba(n => n + 1); }, []);
  useEffect(() => {
    if (!gagal) return;
    window.addEventListener('online', ulang);
    return () => window.removeEventListener('online', ulang);
  }, [gagal, ulang]);
  const check = () => {
    let terbuka = false;
    try { terbuka = !!ref.current?.contentDocument; } catch { terbuka = false; }
    if (!terbuka) { setGagal(true); return; }
    setReady(true);
    let n = 0;
    const t = setInterval(() => { const w = win(), ok = !!w?.EDU_CLOUD; if (ok || ++n > 20) { clearInterval(t); setCloud(ok); setLib(!!w?.EDU_PUSTAKA); } }, 250);
  };
  return (
    <div className="edu-frame fixed inset-0 z-40 flex flex-col bg-[#FCFBFA]">
      <header className="eh-top !static shrink-0 !pb-2">
        <div className="eh-nav flex-wrap">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <span className="eh-app"><h1>{app.name}</h1><small>{trial ? 'Hadir Guru · PRO Gratis' : 'Hadir Guru · PRO'}</small></span>
          <span className="eh-sp" aria-hidden="true" />
          <div className="eh-acts flex-wrap justify-end max-[1023px]:basis-full max-[1023px]:!flex-auto min-w-0">
            {!isApp() && <span className="eh-pill eh-hide-xs">{trial ? 'PRO Gratis' : 'PRO'}</span>}
            {!guide && <button type="button" className="eh-btn" onClick={tutor} aria-label={`Tutorial ${app.name}`}><span aria-hidden="true">?</span><span className="eh-txt"> Tutorial</span></button>}
            {!guide && app.slug !== 'hadir' && app.slug !== 'sadira' && !punyaTemplateEditor(app.slug) && <button type="button" className="eh-btn" title="Buka Pustaka: template siap pakai dan karya guru lain" onClick={() => { window.location.hash = 'pustaka/template'; }}>Template</button>}
            {!guide && app.slug !== 'hadir' && app.slug !== 'sadira' && <button type="button" className="eh-btn" title="Buka Karya saya di Pustaka" onClick={() => { window.location.hash = 'pustaka/saya'; }}>Karya</button>}
            {lib && !guide && <button type="button" className="eh-btn" aria-haspopup="dialog" title="Terbitkan karya ke Pustaka Guru" onClick={() => win()?.EDU_PUSTAKA?.open()}>Pustaka</button>}
            {cloud && !guide && <button type="button" className="eh-btn eh-pri" aria-haspopup="dialog" title="Simpan atau pulihkan data lewat cadangan cloud" onClick={() => win()?.EDU_CLOUD?.open()}><span aria-hidden="true">☁</span> Cloud</button>}
            {!isApp() && <MenuAkun app={app} apps={apps} nav={nav} home={back} go={go} />}
          </div>
        </div>
      </header>
      {guide && <Guide app={app} start={mulai} />}
      {started && <>
        {!ready && !gagal && !guide && <div className="absolute inset-x-0 top-[74px] p-6" aria-hidden="true"><div className="h-6 w-1/3 rounded bg-neutral-200 animate-pulse" /><div className="mt-4 h-40 rounded bg-neutral-100 animate-pulse" /></div>}
        {gagal && !guide && (
          <div role="alert" className="mx-auto w-full max-w-md px-4 pt-8">
            <div className="rt-card p-5">
              <h2 className="text-lg font-semibold">{navigator.onLine ? `${app.name} belum bisa dibuka` : 'Tidak ada internet'}</h2>
              <p className="mt-1 text-sm text-neutral-700">{app.name} perlu internet untuk dibuka. Data yang sudah tersimpan tetap aman. Halaman ini terbuka sendiri begitu internet kembali.</p>
              <button type="button" className="rt-btn rt-btn-primary mt-3 min-h-11" onClick={ulang}>Coba lagi</button>
            </div>
          </div>
        )}
        <iframe ref={ref} key={app.slug + coba} src={app.path} title={app.name} className={`ruang-frame w-full border-0${guide || gagal ? ' hidden' : ''}`} allow="clipboard-read; clipboard-write; fullscreen" onLoad={() => { setCloud(false); setLib(false); check(); }} />
      </>}
    </div>
  );
}
