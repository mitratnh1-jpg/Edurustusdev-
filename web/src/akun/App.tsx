import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api, configured, db, friendly, needsPlan, readFlow, rpc, saveFlow, SERVICES, tgl, type Cloud, type Flow, type Me } from './lib';
import { Hub } from './Hub';
import { Skeleton } from './Skel';
import { Footer } from './Footer';

const Paket = lazy(() => import('./Paket'));
const Sekolah = lazy(() => import('./Sekolah'));
const Cadangan = lazy(() => import('./Cadangan'));
const Pengumpul = lazy(() => import('./Pengumpul'));
const Berkas = lazy(() => import('./Berkas'));

const TABS = [
  { id: 'paket', label: 'Paket & tagihan' },
  { id: 'sekolah', label: 'Sekolah' },
  { id: 'pengumpul', label: 'Pengumpul hasil' },
  { id: 'cadangan', label: 'Cadangan cloud' },
  { id: 'berkas', label: 'Berkas' },
] as const;
type Tab = typeof TABS[number]['id'];

const APPS = [
  ['Lesson Planner', '/tools/lesson-planner/'], ['Quiz Studio', '/tools/quiz-studio/'], ['Worksheet Studio', '/tools/worksheet-studio/'],
  ['Assessment Studio', '/tools/assessment-studio/'], ['Learning Media Studio', '/tools/learning-media-studio/'], ['Hadir', '/tools/hadir/'], ['SADIRA PRO', '/tools/sadira/pro/'],
];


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
  const [tab, setTab] = useState<Tab>(() => (TABS.find(t => '#' + t.id === window.location.hash)?.id) || 'paket');
  const [flow, setFlow] = useState<Flow>(readFlow);
  const [leaving, setLeaving] = useState(false);
  const urlErr = new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.hash.slice(1)).get('error_description') || '';

  useEffect(() => {
    if (!configured) { setSession(null); return; }
    db().auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db().auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async (fresh = false) => {
    setErr('');
    try {
      const [m, c] = await Promise.all([rpc<Me>('edu_me'), api('me' + (fresh ? '?fresh=1' : '')).then(r => r.json() as Promise<Cloud>).catch(() => null)]);
      setMe(m); setCloud(c);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { if (session) reload(); else { setMe(null); setCloud(null); } }, [session?.user.id, reload]);

  useEffect(() => {
    if (!session || !flow.next || leaving) return;
    if (needsPlan(flow) && me?.entitlement.status !== 'active') return;
    const next = flow.next; saveFlow({ next: '', pick: '' }); setLeaving(true); window.location.replace(next);
  }, [session, me, flow, leaving]);
  useEffect(() => { if (session && flow.pick && !flow.next) { setTab('paket'); saveFlow({ next: '', pick: '' }); } }, [session, flow]);

  const go = (t: Tab) => { setTab(t); history.replaceState(null, '', '#' + t); };

  if (!configured) return <main className="max-w-xl mx-auto p-6"><h1 className="text-2xl font-semibold">Akun Rutusdev Edu</h1><p className="mt-3 text-neutral-700">Layanan akun belum dihubungkan. Coba lagi nanti.</p></main>;
  if (session === undefined || leaving || (session && flow.next && !needsPlan(flow))) return <main className="max-w-5xl mx-auto p-6" aria-busy="true"><Skeleton /></main>;
  if (!session) return <Hub flow={flow} setFlow={setFlow} notice={urlErr ? friendly(urlErr) : undefined} />;

  const e = me?.entitlement;
  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4">
      <header className="rt-nav flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href="/" className="flex items-center gap-2 min-w-0">
          <img src="/logo-mark.svg" alt="" width={32} height={32} className="w-8 h-8" />
          <span className="min-w-0"><span className="block font-semibold leading-tight">Akun</span><span className="rt-label block truncate">Rutusdev Edu</span></span>
        </a>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm text-neutral-700 truncate max-w-[45vw]" title={session.user.email || ''}>{session.user.email}</span>
          <button type="button" className="rt-btn rt-btn-sm" onClick={() => db().auth.signOut()}>Keluar</button>
        </div>
      </header>

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">{e ? (e.status === 'active' ? 'Paket aktif' : e.status === 'grace' ? 'Masa tenggang' : 'Gratis') : 'Memuat'}</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">{e?.plan_name || 'Rutusdev Edu Gratis'}</h1>
        <p>{e?.status === 'active' ? `Aktif sampai ${tgl(e.valid_until)}.` : e?.status === 'grace' ? `Paket berakhir ${tgl(e.valid_until)}. Data masih bisa dibuka dan diunduh sampai ${tgl(e.grace_until)}.` : 'Semua studio tetap gratis di perangkat Anda. Paket PRO menambah cadangan cloud, pengumpul hasil kuis dan lembar kerja, penyimpanan berkas, serta kelas tanpa batas di Hadir.'}</p>
        <nav aria-label="Aplikasi" className="mt-4 flex flex-wrap gap-2">
          {APPS.map(([n, h]) => <a key={h} href={h} className="rt-pill rt-pill-dark hover:!text-white">{n}</a>)}
        </nav>
      </section>

      {flow.next && needsPlan(flow) && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Selesaikan pembayaran paket di bawah. Setelah paket aktif, Anda akan diarahkan kembali ke {SERVICES[flow.next]}. <a className="underline font-semibold" href={flow.next} onClick={() => saveFlow({ next: '', pick: '' })}>Kembali sekarang</a></p>}
      {recovery && <div className="mt-4"><NewPassword done={() => setRecovery(false)} /></div>}
      {err && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">{err} <button type="button" className="underline" onClick={() => reload()}>Coba lagi</button></p>}

      <div role="tablist" aria-label="Bagian akun" className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map(t => <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} className="rt-tab shrink-0" onClick={() => go(t.id)}>{t.label}</button>)}
      </div>
      <main className="mt-4" role="tabpanel">
        {!me ? <Skeleton /> : (
          <Suspense fallback={<Skeleton />}>
            {tab === 'paket' && <Paket me={me} cloud={cloud} reload={reload} pick={flow.pick} />}
            {tab === 'sekolah' && <Sekolah me={me} reload={reload} goPaket={() => go('paket')} />}
            {tab === 'pengumpul' && <Pengumpul ent={me.entitlement} />}
            {tab === 'cadangan' && <Cadangan ent={me.entitlement} />}
            {tab === 'berkas' && <Berkas ent={me.entitlement} cloud={cloud} reload={reload} />}
          </Suspense>
        )}
      </main>
      <Footer />
    </div>
  );
}
