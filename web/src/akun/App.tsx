import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api, appByPath, APPS, canOpen, clearHint, configured, db, friendly, getCart, isPro, readFlow, rpc, saveFlow, saveHint, SERVICES, tgl, type Cloud, type Flow, type Me } from './lib';
import { FreeList, Hub } from './Hub';
import { CartView, useCart } from './Cart';
import { Frame, Ruang } from './Ruang';
import { Skeleton } from './Skel';
import { Footer } from './Footer';

const Paket = lazy(() => import('./Paket'));
const Sekolah = lazy(() => import('./Sekolah'));
const Cadangan = lazy(() => import('./Cadangan'));
const Pengumpul = lazy(() => import('./Pengumpul'));
const Berkas = lazy(() => import('./Berkas'));

const TABS = [
  { id: 'ruang', label: 'Ruang kerja', pro: true },
  { id: 'paket', label: 'Paket & tagihan', pro: false },
  { id: 'keranjang', label: 'Keranjang', pro: false },
  { id: 'sekolah', label: 'Sekolah', pro: true },
  { id: 'pengumpul', label: 'Pengumpul hasil', pro: true },
  { id: 'cadangan', label: 'Cadangan cloud', pro: true },
  { id: 'berkas', label: 'Berkas', pro: true },
] as const;
type Tab = typeof TABS[number]['id'];
const readHash = () => window.location.hash.slice(1);

function NewPassword({ done }: { done: () => void }) {
  const [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  return (
    <form className="rt-card p-5 mb-5 space-y-3" onSubmit={async e => {
      e.preventDefault(); if (pw.length < 8) return setMsg('Kata sandi minimal 8 karakter.');
      setBusy(true); const { error } = await db().auth.updateUser({ password: pw }); setBusy(false);
      if (error) setMsg(friendly(error.message)); else done();
    }}>
      <h2 className="text-lg font-semibold">Buat kata sandi baru</h2>
      <label htmlFor="npw" className="text-sm font-medium">Kata sandi baru</label>
      <input id="npw" type="password" autoComplete="new-password" className="rt-input" value={pw} onChange={e => setPw(e.target.value)} />
      {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
      <button className="rt-btn rt-btn-primary" disabled={busy}>Simpan kata sandi</button>
    </form>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [err, setErr] = useState('');
  const [route, setRoute] = useState(readHash);
  const [flow, setFlow] = useState<Flow>(readFlow);
  const [pick, setPick] = useState(flow.pick);
  const [back, setBack] = useState('');
  const [leaving, setLeaving] = useState(false);
  const cart = useCart();
  const urlErr = new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.hash.slice(1)).get('error_description') || '';

  useEffect(() => {
    if (!configured) { setSession(null); return; }
    db().auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db().auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true); if (ev === 'SIGNED_OUT') clearHint(); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const f = () => setRoute(readHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const reload = useCallback(async (fresh = false) => {
    setErr('');
    try {
      const [m, c] = await Promise.all([rpc<Me>('edu_me'), api('me' + (fresh ? '?fresh=1' : '')).then(r => r.json() as Promise<Cloud>).catch(() => null)]);
      setMe(m); setCloud(c); saveHint(m.entitlement);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { if (session) reload(); else { setMe(null); setCloud(null); } }, [session?.user.id, reload]);

  const go = useCallback((r: string) => {
    setRoute(r);
    if (r.startsWith('app/')) history.pushState(null, '', '#' + r); else history.replaceState(null, '', '#' + r);
  }, []);

  useEffect(() => {
    if (!me || leaving) return;
    const e = me.entitlement;
    if (flow.next || flow.pick) {
      const a = appByPath(flow.next), next = flow.next;
      setFlow({ next: '', pick: '' }); saveFlow({ next: '', pick: '' });
      if (a && canOpen(e, a)) { go('app/' + a.slug); return; }
      if (a && (a.slug === 'hadir' || a.slug === 'sadira')) { setLeaving(true); window.location.replace(next); return; }
      if (a) setBack(next);
      go(getCart().length ? 'keranjang' : 'paket'); return;
    }
    const app = route.startsWith('app/') ? APPS.find(x => 'app/' + x.slug === route) : undefined;
    if (!route || (route.startsWith('app/') && !(app && canOpen(e, app))) || (!isPro(e) && route === 'ruang')) go(getCart().length ? 'keranjang' : isPro(e) ? 'ruang' : 'paket');
  }, [me, flow, leaving, route]);

  if (!configured) return <main className="max-w-xl mx-auto p-6"><h1 className="text-2xl font-semibold">Akun Rutusdev Edu</h1><p className="mt-3 text-neutral-700">Layanan akun belum dihubungkan. Coba lagi nanti.</p></main>;
  if (session === undefined || leaving) return <main className="max-w-5xl mx-auto p-6" aria-busy="true"><Skeleton /></main>;
  if (!session) return <Hub flow={flow} notice={urlErr ? friendly(urlErr) : undefined} />;

  const e = me?.entitlement, pro = isPro(e);
  const frameApp = route.startsWith('app/') && me ? APPS.find(a => 'app/' + a.slug === route && canOpen(e, a)) : undefined;
  if (frameApp) return <Frame app={frameApp} back={() => go('ruang')} />;

  const keep = e?.status === 'grace';
  const tabs = TABS.filter(t => !t.pro || pro || (t.id === 'sekolah' && !!me?.schools.length) || (keep && t.id !== 'ruang'));
  const tab: Tab = (tabs.find(t => t.id === route)?.id) || (route === 'checkout' ? 'keranjang' : pro ? 'ruang' : 'paket');

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4">
      <header className="rt-nav flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href="/" className="flex items-center gap-2 min-w-0">
          <img src="/logo-mark.svg" alt="" width={32} height={32} className="w-8 h-8" />
          <span className="min-w-0"><span className="block font-semibold leading-tight">Akun</span><span className="rt-label block truncate">Rutusdev Edu</span></span>
        </a>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm text-neutral-700 truncate max-w-[40vw]" title={session.user.email || ''}>{session.user.email}</span>
          <button type="button" className="rt-btn rt-btn-sm" onClick={() => go('keranjang')}>Keranjang{cart.length ? ` (${cart.length})` : ''}</button>
          <button type="button" className="rt-btn rt-btn-sm" onClick={() => { clearHint(); db().auth.signOut(); }}>Keluar</button>
        </div>
      </header>

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">{e ? (pro ? (e.provisional ? 'Aktif sementara' : 'Paket aktif') : e.status === 'grace' ? 'Masa tenggang' : 'Gratis') : 'Memuat'}</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">{e?.plan_name || 'Rutusdev Edu Gratis'}</h1>
        <p>{pro ? `Aplikasi berbayar Anda terbuka di ruang kerja akun. Masa aktif terpanjang sampai ${tgl(e?.valid_until)}.` : e?.status === 'grace' ? `Paket berakhir ${tgl(e.valid_until)}. Data masih bisa dibuka dan diunduh sampai ${tgl(e.grace_until)}.` : 'Akun gratis memakai aplikasi versi mandiri dengan fitur terbatas. Beli paket lengkap atau ketengan untuk membuka ruang kerja terintegrasi: cadangan cloud, pengumpul hasil, penyimpanan berkas, dan Hadir tanpa batas kelas.'}</p>
      </section>

      {back && !pro && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{SERVICES[back]} versi PRO dibuka di ruang kerja akun setelah paketnya dibayar. <a className="underline font-semibold" href={back} onClick={() => setBack('')}>Kembali ke {SERVICES[back]} gratis</a></p>}
      {recovery && <div className="mt-4"><NewPassword done={() => setRecovery(false)} /></div>}
      {err && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">{err} <button type="button" className="underline" onClick={() => reload()}>Coba lagi</button></p>}

      <div role="tablist" aria-label="Bagian akun" className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(t => <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} className="rt-tab shrink-0" onClick={() => go(t.id)}>{t.label}{t.id === 'keranjang' && cart.length ? ` (${cart.length})` : ''}</button>)}
      </div>
      <main className="mt-4" role="tabpanel">
        {!me ? <Skeleton /> : (
          <Suspense fallback={<Skeleton />}>
            {tab === 'ruang' && <Ruang me={me} open={s => go('app/' + s)} toCart={() => go('keranjang')} />}
            {tab === 'paket' && <Paket me={me} cloud={cloud} reload={reload} pick={pick} onPaid={() => { setPick(''); go('ruang'); }} />}
            {tab === 'keranjang' && <CartView plans={me.plans} me={me} onDone={async () => { await reload(); go('paket'); setTimeout(() => document.getElementById('tagihan')?.scrollIntoView({ behavior: 'smooth' }), 200); }} />}
            {tab === 'sekolah' && <Sekolah me={me} reload={reload} goPaket={() => go('paket')} />}
            {tab === 'pengumpul' && <Pengumpul ent={me.entitlement} />}
            {tab === 'cadangan' && <Cadangan ent={me.entitlement} />}
            {tab === 'berkas' && <Berkas ent={me.entitlement} cloud={cloud} reload={reload} />}
          </Suspense>
        )}
        {me && !pro && tab !== 'keranjang' && <div className="mt-6"><FreeList title="Aplikasi gratis (mandiri)" /></div>}
      </main>
      <Footer />
    </div>
  );
}
