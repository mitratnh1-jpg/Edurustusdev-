import { Suspense, lazy, startTransition, useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { api, errMsg, setOnExpire, signOut, type Me, type Meta, type Row, type SadiraSummary } from './api';
import { SkelPage } from './Skel';
import { bolehPergi } from './draf';
import { Icon, TAB_ICON } from './icons';

// Tiap halaman admin dimuat malas (potongan kode terpisah) dan diunduh lebih awal saat menu disinggahi.
const loaders = {
  crud: () => import('./Crud'), sadira: () => import('./SadiraPro'), edu: () => import('./EduPro'), media: () => import('./Media'), prompt: () => import('./PromptStudio'), views: () => import('./Views'), dashboard: () => import('./Dashboard'),
};
const Crud = lazy(loaders.crud);
const Media = lazy(loaders.media);
const SadiraPro = lazy(loaders.sadira);
const EduPro = lazy(loaders.edu);
const PromptStudio = lazy(loaders.prompt);
const Notif = lazy(() => import('./Notif'));
const PustakaAdmin = lazy(() => import('./Pustaka'));
const Dashboard = lazy(() => loaders.dashboard().then(m => ({ default: m.Dashboard })));
const Activity = lazy(() => loaders.views().then(m => ({ default: m.Activity })));
const Analytics = lazy(() => loaders.views().then(m => ({ default: m.Analytics })));
const Settings = lazy(() => loaders.views().then(m => ({ default: m.Settings })));
const warm = (k: string) => { if (k === 'sadira_pro') void loaders.sadira(); else if (k === 'edu_pro') void loaders.edu(); else if (k === 'media') void loaders.media(); else if (k === 'prompt_studio') void loaders.prompt(); else if (k === 'dashboard') void loaders.dashboard(); else if (['settings', 'analytics', 'activity'].includes(k)) void loaders.views(); else void loaders.crud(); };

const GROUPS: [string, string[]][] = [
  ['Ikhtisar', ['dashboard']], ['Konten', ['articles', 'categories', 'tags']], ['Aplikasi', ['applications', 'application_categories', 'edu_pro', 'pustaka', 'sadira_pro']],
  ['Pembelajaran', ['guides', 'learning_resources']], ['Studio', ['prompt_studio', 'prompts', 'media']], ['Situs', ['settings', 'analytics']], ['Monetisasi', ['ad_units']], ['Sistem', ['contact_messages', 'activity', 'admin_users']],
];
const LABEL: Record<string, string> = { dashboard: 'Dashboard', sadira_pro: 'SADIRA PRO', edu_pro: 'Edu PRO', pustaka: 'Pustaka Guru', prompt_studio: 'Prompt Studio', media: 'Media Library', settings: 'Website', analytics: 'Analytics', activity: 'Log aktivitas' };

const halaman = () => location.hash.slice(2).split('/')[0] || 'dashboard';

export default function App() {
  const [me, setMe] = useState<Me | null>(null), [meta, setMeta] = useState<Meta | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState(halaman()), [drawer, setDrawer] = useState(false), [pending, startNav] = useTransition(), [prefill, setPrefill] = useState<Row | null>(null), [sadira, setSadira] = useState<SadiraSummary | null>(null), [edu, setEdu] = useState<SadiraSummary | null>(null), [libWait, setLibWait] = useState(0);
  useEffect(() => { setOnExpire(() => { setMe(null); setErr('Sesi Cloudflare Access tidak aktif. Muat ulang halaman.'); }); }, []);
  useEffect(() => { Promise.all([api<Me>('me'), api<Meta>('meta')]).then(([m, t]) => { setMe(m); setMeta(t); }).catch(e => setErr(errMsg(e))); }, []);
  const loadSadira = useCallback(() => { api<SadiraSummary>('sadira/summary').then(setSadira).catch(() => setSadira(null)); api<SadiraSummary>('edu/summary').then(setEdu).catch(() => setEdu(null)); api<{ by_status: Record<string, number> }>('lib/summary').then(x => setLibWait(Number(x.by_status.pending) || 0)).catch(() => setLibWait(0)); }, []);
  useEffect(() => { if (me?.role !== 'admin') return; loadSadira(); window.addEventListener('adm-kabar', loadSadira); return () => window.removeEventListener('adm-kabar', loadSadira); }, [me, loadSadira]);
  const tabRef = useRef(tab); tabRef.current = tab;
  useEffect(() => { const f = () => { const k = halaman(); if (k === tabRef.current) return; if (!bolehPergi()) { location.hash = '/' + tabRef.current; return; } startTransition(() => setTab(k)); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const go = useCallback((k: string) => { if (k.split('/')[0] !== tabRef.current && !bolehPergi()) return; location.hash = '/' + k; setDrawer(false); window.scrollTo(0, 0); }, []);
  if (!me || !meta) return <main className="solo">{err ? <><p className="err">{err}</p><button className="btn" onClick={() => location.reload()}>Coba lagi</button><button className="btn danger" onClick={signOut}>Keluar</button></> : <div className="boot" role="status" aria-busy="true" aria-label="Memuat"><div className="boot-top" /><div className="boot-body"><div className="boot-side"><i className="sk" /><i className="sk" /><i className="sk" /><i className="sk" /></div><div className="boot-main"><i className="sk sk-t" /><i className="sk sk-b" /><i className="sk sk-b" /></div></div></div>}</main>;
  const ent = meta.entities.find(e => e.key === tab);
  const label = (k: string) => LABEL[k] || meta.entities.find(e => e.key === k)?.plural || k;
  const ok = (k: string) => LABEL[k] ? (['settings', 'analytics', 'activity', 'sadira_pro', 'edu_pro', 'pustaka'].includes(k) ? me.role === 'admin' || k === 'analytics' : true) : !!meta.entities.find(e => e.key === k);
  const pendingSadira = sadira?.configured ? Number(sadira.pending || 0) + Number(sadira.payments_waiting || 0) : 0;
  const lapor = edu?.configured ? Number(edu.reports_new || 0) : 0, pendingEdu = edu?.configured ? Number(edu.payments_waiting || 0) + Number(edu.signups_waiting || 0) + lapor : 0;
  const menu = GROUPS.map(([g, ks]) => { const items = ks.filter(ok); return items.length ? <div key={g} className="ng"><div className="cap">{g}</div>{items.map(k => <button key={k} className={'ni' + (k === tab ? ' on' : '')} aria-current={k === tab ? 'page' : undefined} onClick={() => go(k)} onMouseEnter={() => warm(k)} onFocus={() => warm(k)} onTouchStart={() => warm(k)}><Icon n={TAB_ICON[k] || 'doc'} /><span>{label(k)}</span>{k === 'sadira_pro' && pendingSadira > 0 && <em className="nb" aria-label={`${pendingSadira} pendaftar atau pembayaran menunggu`}>{pendingSadira}</em>}{k === 'edu_pro' && pendingEdu > 0 && <em className="nb" aria-label={`${pendingEdu} pendaftar, pembayaran, atau laporan menunggu`}>{pendingEdu}</em>}{k === 'pustaka' && libWait > 0 && <em className="nb" aria-label={`${libWait} karya menunggu tinjauan`}>{libWait}</em>}</button>)}</div> : null; });
  const initials = me.email.slice(0, 2).toUpperCase();
  return (<div id="app">
    <header className="top">
      <div className="tl">
        <button className="ib menu" onClick={() => setDrawer(!drawer)} aria-label="Menu" aria-expanded={drawer}><Icon n={drawer ? 'x' : 'menu'} s={20} /></button>
        <div className="brand"><img src="/logo-mark.svg" alt="" width="24" height="24" /><b>Rutusdev Edu</b></div>
        <span className="sub">Dashboard Administrator</span>
      </div>
      <div className="tr">
        {me.role === 'admin' && <Suspense fallback={<span className="ib nt-sk" aria-hidden="true" />}><Notif go={go} /></Suspense>}
        <a className="soft" href="/" target="_blank" rel="noopener noreferrer" aria-label="Lihat situs"><span>Lihat situs</span><Icon n="ext" s={14} /></a>
        <div className="who"><span className="av">{initials}</span><div><b>{me.email}</b><small><Icon n="shield" s={12} />{me.role}</small></div></div>
        <button className="ib out" onClick={signOut} title="Keluar dari akun" aria-label="Keluar"><Icon n="out" s={18} /></button>
      </div>
    </header>
    <div className="body">
      <aside className="side"><nav aria-label="Menu admin">{menu}</nav><div className="sfoot"><b>Rutusdev Edu Admin</b><span>Konten, aplikasi, dan traffic dalam satu panel.</span></div></aside>
      {drawer && <div className="drawer"><div className="shade" onClick={() => setDrawer(false)} /><div className="dsheet"><nav aria-label="Menu admin">{menu}</nav><button className="btn wide danger" onClick={signOut}>Keluar akun</button></div></div>}
      <main><div className={'wrap' + (pending ? ' is-pending' : '')} aria-busy={pending}><Suspense fallback={<SkelPage />}>
        {tab === 'dashboard' ? <Dashboard meta={meta} go={go} sadira={me.role === 'admin' ? sadira : null} /> : tab === 'sadira_pro' && me.role === 'admin' ? <SadiraPro onChange={loadSadira} /> : tab === 'edu_pro' && me.role === 'admin' ? <EduPro onChange={loadSadira} tunggu={pendingEdu} laporan={lapor} /> : tab === 'pustaka' && me.role === 'admin' ? <PustakaAdmin onChange={loadSadira} /> : tab === 'media' ? <Media /> : tab === 'settings' && me.role === 'admin' ? <Settings meta={meta} /> : tab === 'analytics' ? <Analytics /> : tab === 'activity' && me.role === 'admin' ? <Activity />
          : tab === 'prompt_studio' ? <PromptStudio meta={meta} onOpen={(e, fill) => { setPrefill(fill); go(e); }} />
          : ent ? <Crud key={ent.key} ent={ent} meta={meta} me={me} prefill={prefill} clearPrefill={() => setPrefill(null)} onSwitch={(k, fill) => { setPrefill(fill); go(k); }} /> : <p className="empty">Halaman tidak tersedia untuk peran Anda.</p>}
      </Suspense></div></main>
    </div>
  </div>);
}
