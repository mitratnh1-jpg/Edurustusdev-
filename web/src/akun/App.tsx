import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import TombolEkspor from './Ekspor';
import { api, appByPath, APPS, BLOKIR, BRAND, TAGLINE, canOpen, clearHint, configured, daysLeft, db, friendly, getCart, isPro, rapikanMe, readFlow, rpc, saveFlow, saveHint, SERVICES, tgl, type Cloud, type Flow, type Me } from './lib';
import { SESI_TERTUNDA } from '../lib/sesiAkun';
import { FreeList, Hub } from './Hub';
import { CartView, useCart } from './Cart';
import { Frame, MenuAkun, Ruang, type MenuNav } from './Ruang';
import { Skeleton } from './Skel';
import { Footer } from './Footer';
import { APP_NOTE, isApp } from '../lib/appMode';
import { Kuota } from './Kuota';
import { TabNav } from './TabNav';
import { Batas } from './Batas';
import { adaNaskah, hapusNaskah, siapkanNaskah } from './naskah';
const PlayBilling = lazy(() => import('./PlayBilling').then(m => ({ default: m.PlayBilling })));

const Paket = lazy(() => import('./Paket'));
const Sekolah = lazy(() => import('./Sekolah'));
const Cadangan = lazy(() => import('./Cadangan'));
const Pengumpul = lazy(() => import('./Pengumpul'));
const Berkas = lazy(() => import('./Berkas'));
const Pustaka = lazy(() => import('./Pustaka'));
const Keluar = lazy(() => import('./Keluar'));
const HapusAkun = lazy(() => import('./HapusAkun'));
const AkunTerhapus = lazy(() => import('./HapusAkun').then(m => ({ default: m.AkunTerhapus })));

const TABS = [
  { id: 'ruang', label: 'Beranda', pro: true },
  { id: 'pustaka', label: 'Pustaka', pro: true },
  { id: 'paket', label: 'Paket & tagihan', pro: false },
  { id: 'keranjang', label: 'Keranjang', pro: false },
  { id: 'sekolah', label: 'Sekolah', pro: true },
  { id: 'pengumpul', label: 'Ruang pengumpulan', pro: true },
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
  const [gone, setGone] = useState(false);
  const [tutup, setTutup] = useState('');
  const [naskah, setNaskah] = useState({ uid: '', beres: false });
  const [tanyaKeluar, setTanyaKeluar] = useState(false);
  const cart = useCart();
  const urlErr = new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.hash.slice(1)).get('error_description') || '';

  useEffect(() => {
    if (!configured) { setSession(null); return; }
    db().auth.getSession().then(({ data, error }) => { if (!data.session && error?.name === 'AuthRetryableFetchError') setTutup(SESI_TERTUNDA); setSession(data.session); });
    const { data } = db().auth.onAuthStateChange((ev, s) => { if (s) setTutup(''); setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true); if (ev === 'SIGNED_OUT') clearHint(); setTimeout(() => window.dispatchEvent(new Event('edu-ruang')), 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('edu-in', !!session); }, [session]);
  useEffect(() => {
    const f = () => setRoute(readHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const reload = useCallback(async (fresh = false) => {
    setErr('');
    try {
      const ambil = (baru: boolean) => api('me' + (baru ? '?fresh=1' : '')).then(r => r.json() as Promise<Cloud>).catch(() => null);
      const [m, awal] = await Promise.all([rpc<Me>('edu_me'), ambil(fresh)]);
      const beda = awal && m.entitlement && (awal.entitlement?.status !== m.entitlement.status || (awal.entitlement?.plan || '') !== (m.entitlement.plan || ''));
      const c = beda ? await ambil(true) || awal : awal;
      if (m.entitlement?.blocked) { setTutup(BLOKIR); clearHint(); await db().auth.signOut({ scope: 'local' }).catch(() => undefined); return; }
      setMe(rapikanMe(m)); setCloud(c); saveHint(m.entitlement);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { if (session) reload(); else { setMe(null); setCloud(null); } }, [session?.user.id, reload]);

  useEffect(() => {
    if (!session || !err) return;
    const f = () => { void reload(); };
    window.addEventListener('online', f);
    return () => window.removeEventListener('online', f);
  }, [session?.user.id, err, reload]);

  const uid = session?.user.id || '';
  const pisahkan = useCallback((id: string) => { setNaskah({ uid: '', beres: false }); siapkanNaskah(id).then(beres => setNaskah({ uid: id, beres })); }, []);
  useEffect(() => { setTanyaKeluar(false); if (uid) pisahkan(uid); else setNaskah({ uid: '', beres: false }); }, [uid, pisahkan]);

  const go = useCallback((r: string, rep = false) => {
    setRoute(r);
    if (rep || readHash() === r) history.replaceState(history.state, '', '#' + r); else history.pushState({ edu: 1 }, '', '#' + r);
  }, []);

  useEffect(() => {
    if (session === null && readHash() === 'hapus-akun') sessionStorage.setItem('edu.hapus', '1');
    if (session && sessionStorage.getItem('edu.hapus')) { sessionStorage.removeItem('edu.hapus'); go('hapus-akun', true); }
  }, [session, go]);

  useEffect(() => {
    if (!me || leaving) return;
    const e = me.entitlement;
    if (flow.next || flow.pick) {
      const a = appByPath(flow.next), next = flow.next;
      setFlow({ next: '', pick: '' }); saveFlow({ next: '', pick: '' });
      if (a && canOpen(e, a)) { go('app/' + a.slug, true); return; }
      if (a && (a.slug === 'hadir' || a.slug === 'sadira')) { setLeaving(true); window.location.replace(next); return; }
      if (a) setBack(next);
      go(isApp() ? 'ruang' : getCart().length ? 'keranjang' : 'paket', true); return;
    }
    const app = route.startsWith('app/') ? APPS.find(x => 'app/' + x.slug === route) : undefined;
    if (!route || (route.startsWith('app/') && !(app && canOpen(e, app))) || (!isApp() && !isPro(e) && !e.trial_pending && route === 'ruang') || (isApp() && /^(paket|keranjang|checkout)$/.test(route))) go(isApp() ? 'ruang' : getCart().length ? 'keranjang' : isPro(e) || e.trial_pending ? 'ruang' : 'paket', true);
  }, [me, flow, leaving, route]);

  if (gone) return <Suspense fallback={null}><AkunTerhapus /></Suspense>;
  if (!configured) return <main className="max-w-xl mx-auto p-6"><h1 className="text-2xl font-semibold">Akun Rutusdev Edu</h1><p className="mt-3 text-neutral-700">Layanan akun belum dihubungkan. Coba lagi nanti.</p></main>;
  if (session === undefined || leaving) return <main className="max-w-5xl mx-auto p-6" aria-busy="true"><Skeleton /></main>;
  if (!session) return <Hub flow={flow} notice={tutup || (urlErr ? friendly(urlErr) : undefined)} info={route === 'hapus-akun' ? 'Masuk dengan akun yang ingin dihapus. Jendela Hapus akun terbuka setelah masuk.' : undefined} />;

  const e = me?.entitlement, pro = isPro(e);
  const menuPages = TABS.filter(t => t.id === 'pengumpul' || t.id === 'cadangan' || t.id === 'berkas');
  const keluar = () => { setTanyaKeluar(false); clearHint(); db().auth.signOut(); };
  const nav: MenuNav = { email: session.user.email || '', pages: pro ? menuPages.map(t => ({ id: t.id, label: t.label })) : [], goPage: id => go(id), logout: () => { adaNaskah().catch(() => false).then(ada => { if (ada) setTanyaKeluar(true); else keluar(); }); } };
  const lembarKeluar = tanyaKeluar && <Suspense fallback={null}><Keluar tutup={() => { setTanyaKeluar(false); if (naskah.uid !== uid) pisahkan(uid); }} keluar={keluar} hapus={async () => { setNaskah({ uid: '', beres: false }); await new Promise(r => setTimeout(r, 400)); return hapusNaskah(uid); }} /></Suspense>;
  const frameApp = route.startsWith('app/') && me ? APPS.find(a => 'app/' + a.slug === route && canOpen(e, a)) : undefined;
  const studio = !!frameApp && frameApp.slug !== 'hadir' && frameApp.slug !== 'sadira';
  if (studio && naskah.uid !== uid) return <><main className="max-w-5xl mx-auto p-6" aria-busy="true"><Skeleton /></main>{lembarKeluar}</>;
  if (studio && !naskah.beres) return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-xl font-semibold">Naskah akun lain masih ada di perangkat ini</h1>
      <p className="mt-3 text-sm text-neutral-700">Naskah studio dari akun sebelumnya belum bisa dipisahkan dari akun ini. Tutup tab studio lain, lalu coba lagi.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="rt-btn rt-btn-primary" onClick={() => pisahkan(uid)}>Coba lagi</button>
        <button type="button" className="rt-btn" onClick={() => go('ruang')}>Kembali ke Beranda</button>
      </div>
    </main>
  );
  if (frameApp) return <><Frame key={uid + frameApp.slug} app={frameApp} apps={APPS.filter(a => canOpen(e, a))} go={s => go('app/' + s)} back={() => go('ruang')} nav={nav} trial={!!e?.trial} />{lembarKeluar}</>;

  const keep = !e?.suspended && (e?.status === 'grace' || !!e?.delete_at), left = daysLeft(e?.delete_at);
  const wait = !pro && !!e?.trial_pending, app = isApp();
  const tabs = TABS.filter(t => !(app && (t.id === 'paket' || t.id === 'keranjang' || (t.id === 'sekolah' && !me?.schools.length && !me?.memberships.length)))).filter(t => (app && t.id === 'ruang') || !t.pro || pro || (wait && t.id === 'ruang') || (t.id === 'sekolah' && !!me?.schools.length) || (keep && t.id !== 'ruang'));
  const tab: Tab = (tabs.find(t => t.id === route.split('/')[0])?.id) || (app ? 'ruang' : route === 'checkout' ? 'keranjang' : pro || wait ? 'ruang' : 'paket');

  const heroMuat = err ? 'Data akun belum bisa dimuat. Paket dan data Anda tidak berubah.' : 'Menyiapkan data akun Anda.';
  const heroTxt = e?.minta_sekolah ? 'Akun Anda sudah dibuat. Isi nama sekolah tempat Anda mengajar di bawah untuk membuka Hadir Guru.' : e?.trial_pending ? 'Akun Anda sudah dibuat. Beranda Hadir Guru terbuka setelah admin menyetujui akun ini; aplikasi versi Free tetap bisa dipakai sambil menunggu.' : e?.suspended ? 'Akun ini sedang ditangguhkan admin. Data tetap disimpan sesuai masa retensi. Hubungi admin Rutusdev Edu.' : pro && e?.trial ? 'Hadir dan lima modul mengajar aktif tanpa biaya dalam satu alur: kuota murid sekali per akun dan batas pemakaian bulanan. Pantau sisa kuota di bawah; bila penuh, data lama tetap aman dan Anda bisa memilih paket berbayar di Paket & tagihan.' : pro && e?.provisional ? `Akses sementara aktif sampai ${tgl(e.valid_until)} selama pembayaran diverifikasi admin. Bila transfer tidak ditemukan, akses sementara dicabut.` : pro ? `Modul berbayar Anda terbuka di beranda Hadir Guru. Masa aktif terpanjang sampai ${tgl(e?.valid_until)}.` : e?.status === 'grace' ? `Paket berakhir ${tgl(e.valid_until)}. Data masih bisa dibuka dan diunduh sampai ${tgl(e.grace_until)}.` : e?.delete_at ? `Paket sudah berakhir. Data cloud masih disimpan sampai ${tgl(e.delete_at)} dan bisa diekspor; perpanjang paket untuk menyimpan lagi.` : 'Akun Free memakai aplikasi versi Free yang berdiri sendiri dengan fitur terbatas. Pilih Paket PRO Terintegrasi atau Lisensi PRO per Aplikasi untuk membuka ruang kerja terintegrasi: cadangan cloud, pengumpul hasil, penyimpanan berkas, dan Hadir tanpa batas kelas.';
  const appHero = e?.minta_sekolah ? heroTxt : e?.trial_pending ? 'Akun Anda sudah dibuat. Beranda Hadir Guru terbuka setelah admin menyetujui akun ini.' : e?.suspended ? 'Akun ini sedang ditangguhkan admin. Data tetap disimpan sesuai masa retensi. Hubungi admin Rutusdev Edu.' : pro && e?.trial ? 'Hadir dan modul mengajar aktif tanpa biaya dengan kuota terbatas. Pantau sisa kuota di bawah; data lama tetap aman bila kuota penuh.' : pro ? `Hak akses aktif sampai ${tgl(e?.valid_until)}.` : e?.status === 'grace' ? `Masa aktif berakhir ${tgl(e.valid_until)}. Data masih bisa dibuka dan diunduh sampai ${tgl(e.grace_until)}. ${APP_NOTE}` : e?.delete_at ? `Data cloud masih disimpan sampai ${tgl(e.delete_at)} dan bisa diekspor. ${APP_NOTE}` : `Akun ini belum memiliki akses Hadir Guru. ${APP_NOTE}`;
  return (
    <>
    <header className="eh-top">
      <div className="eh-nav">
        <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
          <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
          <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
        </a>
        <span className="eh-app"><b>{pro || wait ? 'Hadir Guru' : 'Akun'}</b><small className="normal-case" title={session.user.email || ''}>{session.user.email}</small></span>
        <span className="eh-sp" aria-hidden="true" />
        <div className="eh-acts">
          {!app && <button type="button" className="eh-btn" onClick={() => go('keranjang')}>Keranjang{cart.length ? ` (${cart.length})` : ''}</button>}
          {app
            ? <button type="button" className="eh-btn eh-danger" onClick={nav.logout}>Keluar</button>
            : <MenuAkun app={null} apps={APPS.filter(a => canOpen(e, a))} nav={nav} home={() => go('ruang')} go={s => go('app/' + s)} />}
        </div>
      </div>
    </header>
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-4 pt-1">

      <section className="rt-hero mt-4">
        <span className="rt-pill rt-pill-dark">{e ? (e.suspended ? 'Ditangguhkan' : e.trial && pro ? 'PRO Gratis' : pro ? (e.provisional ? 'Aktif sementara' : 'Paket aktif') : e.status === 'grace' ? 'Masa tenggang' : e.minta_sekolah ? 'Lengkapi data sekolah' : e.trial_pending ? 'Menunggu persetujuan' : 'Free') : err ? 'Belum terhubung' : 'Memuat'}</span>
        <h1 className="!text-white text-2xl sm:text-3xl font-medium mt-3">{pro || wait || !e ? BRAND : e.plan_name || (app ? BRAND : 'Akun Free')}</h1>
        {(pro || wait) && <p className="!text-sky-100 font-semibold">{TAGLINE}{e?.trial ? ' · PRO Gratis' : wait ? ' · menunggu PRO Gratis' : e?.plan_name ? ` · ${e.plan_name}` : ''}</p>}
        <p>{!e ? heroMuat : app ? appHero : heroTxt}</p>
      </section>

      {e?.trial_rejected && <p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Pengajuan PRO Gratis akun ini ditolak admin. Hadir hanya bisa dipakai dengan batas PRO Gratis, tanpa penyimpanan cloud. {app ? APP_NOTE : 'Anda tetap bisa memakai aplikasi versi Free atau memilih paket berbayar di Paket & tagihan.'}</p>}
      {me && <Kuota me={me} cloud={cloud} toPaket={app ? undefined : () => go('paket')} ringkas={app || tab !== 'ruang'} />}

      {back && !pro && !app && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{SERVICES[back]} versi PRO dibuka di Hadir Guru setelah paketnya dibayar. <a className="underline font-semibold" href={back} onClick={() => setBack('')}>Pakai {SERVICES[back]} versi Free</a></p>}
      {keep && e?.delete_at && left <= 30 && (
        <div role="alert" className={`mt-4 rounded-lg border px-3 py-2 text-sm ${left <= 7 ? 'border-red-200 bg-red-50 text-red-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
          <p>Data cloud akun ini (cadangan, berkas, dan pengumpul hasil) dihapus otomatis pada <b>{tgl(e.delete_at)}</b>, {left} hari lagi. Unduh ekspor data{app ? `. ${APP_NOTE}` : ' atau perpanjang paket agar data tetap tersimpan.'}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <TombolEkspor />
            <button type="button" className="rt-btn rt-btn-sm" onClick={() => go('cadangan')}>Lihat cadangan</button>
            {!app && <button type="button" className="rt-btn rt-btn-sm" onClick={() => go('paket')}>Perpanjang paket</button>}
          </div>
        </div>
      )}
      {recovery && <div className="mt-4"><NewPassword done={() => setRecovery(false)} /></div>}
      {err && <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"><p className="min-w-0 flex-1 basis-48">{err}</p><button type="button" className="rt-btn min-h-11" onClick={() => reload()}>Coba lagi</button></div>}

      <TabNav items={tabs.filter(t => app || !menuPages.some(m => m.id === t.id)).map(t => ({ id: t.id, label: `${t.label}${t.id === 'keranjang' && cart.length ? ` (${cart.length})` : ''}` }))} active={tab} onPick={id => go(id)} />
      <main className="mt-4" role="tabpanel">
        {!me ? !err && <Skeleton /> : (
          <Batas key={tab}><Suspense fallback={<Skeleton />}>
            {tab === 'ruang' && app && <PlayBilling reload={() => reload(true)} paid={pro && !e?.trial && !e?.provisional} email={me?.email} />}
            {tab === 'ruang' && <Ruang me={me} open={s => go('app/' + s)} toCart={() => go('keranjang')} toPengumpul={() => go('pengumpul')} reload={() => reload(true)} />}
            {tab === 'paket' && !app && <Paket me={me} cloud={cloud} reload={reload} pick={pick} onPaid={() => { setPick(''); go('ruang'); }} />}
            {tab === 'keranjang' && !app && <CartView plans={me.plans} me={me} onDone={async () => { await reload(); go('paket'); setTimeout(() => document.getElementById('tagihan')?.scrollIntoView({ behavior: 'smooth' }), 200); }} />}
            {tab === 'sekolah' && <Sekolah me={me} reload={reload} goPaket={app ? undefined : () => go('paket')} />}
            {tab === 'pengumpul' && <Pengumpul ent={me.entitlement} />}
            {tab === 'cadangan' && <Cadangan ent={me.entitlement} />}
            {tab === 'pustaka' && <Pustaka ent={me.entitlement} route={route} go={r => go(r)} open={s => go('app/' + s)} />}
            {tab === 'berkas' && <Berkas ent={me.entitlement} cloud={cloud} reload={reload} />}
          </Suspense></Batas>
        )}
        {me && !pro && !app && tab !== 'keranjang' && <div className="mt-6"><FreeList /></div>}
      </main>
    </div>
    <Footer onHapus={() => go('hapus-akun')} />
    {route === 'hapus-akun' && <Suspense fallback={null}><HapusAkun me={me} close={() => go(tab)} onDone={() => { history.replaceState(null, '', '/akun/'); setGone(true); }} /></Suspense>}
    {lembarKeluar}
    </>
  );
}
