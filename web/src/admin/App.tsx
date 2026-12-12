import { Suspense, lazy, startTransition, useCallback, useEffect, useState, useTransition } from 'react';
import { api, errMsg, setOnExpire, signOut, type Me, type Meta, type Row } from './api';
import { SkelPage } from './Skel';

// Tiap halaman admin dimuat malas (potongan kode terpisah) dan diunduh lebih awal saat menu disinggahi.
const loaders = {
  crud: () => import('./Crud'), media: () => import('./Media'), prompt: () => import('./PromptStudio'), views: () => import('./Views'),
};
const Crud = lazy(loaders.crud);
const Media = lazy(loaders.media);
const PromptStudio = lazy(loaders.prompt);
const Dashboard = lazy(() => loaders.views().then(m => ({ default: m.Dashboard })));
const Activity = lazy(() => loaders.views().then(m => ({ default: m.Activity })));
const Analytics = lazy(() => loaders.views().then(m => ({ default: m.Analytics })));
const Settings = lazy(() => loaders.views().then(m => ({ default: m.Settings })));
const warm = (k: string) => { if (k === 'media') void loaders.media(); else if (k === 'prompt_studio') void loaders.prompt(); else if (['dashboard', 'settings', 'analytics', 'activity'].includes(k)) void loaders.views(); else void loaders.crud(); };

const GROUPS: [string, string[]][] = [
  ['Ikhtisar', ['dashboard']], ['Konten', ['articles', 'categories', 'tags']], ['Aplikasi', ['applications', 'application_categories']],
  ['Pembelajaran', ['guides', 'learning_resources']], ['Studio', ['prompt_studio', 'prompts', 'media']], ['Situs', ['settings', 'analytics']], ['Monetisasi', ['ad_units']], ['Sistem', ['contact_messages', 'activity', 'admin_users']],
];
const LABEL: Record<string, string> = { dashboard: 'Dashboard', prompt_studio: 'Prompt Studio', media: 'Media Library', settings: 'Website', analytics: 'Analytics', activity: 'Log aktivitas' };

export default function App() {
  const [me, setMe] = useState<Me | null>(null), [meta, setMeta] = useState<Meta | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState(location.hash.slice(2) || 'dashboard'), [drawer, setDrawer] = useState(false), [pending, startNav] = useTransition(), [prefill, setPrefill] = useState<Row | null>(null);
  useEffect(() => { setOnExpire(() => { setMe(null); setErr('Sesi Cloudflare Access tidak aktif. Muat ulang halaman.'); }); }, []);
  useEffect(() => { Promise.all([api<Me>('me'), api<Meta>('meta')]).then(([m, t]) => { setMe(m); setMeta(t); }).catch(e => setErr(errMsg(e))); }, []);
  useEffect(() => { const f = () => startTransition(() => setTab(location.hash.slice(2) || 'dashboard')); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const go = useCallback((k: string) => { location.hash = '/' + k; setDrawer(false); window.scrollTo(0, 0); }, []);
  if (!me || !meta) return <main className="solo">{err ? <><p className="err">{err}</p><button className="btn" onClick={() => location.reload()}>Coba lagi</button><button className="btn" onClick={signOut}>Keluar</button></> : <div className="boot" role="status" aria-busy="true" aria-label="Memuat"><div className="boot-top" /><div className="boot-body"><div className="boot-side"><i className="sk" /><i className="sk" /><i className="sk" /><i className="sk" /></div><div className="boot-main"><i className="sk sk-t" /><i className="sk sk-b" /><i className="sk sk-b" /></div></div></div>}</main>;
  const ent = meta.entities.find(e => e.key === tab);
  const label = (k: string) => LABEL[k] || meta.entities.find(e => e.key === k)?.plural || k;
  const ok = (k: string) => LABEL[k] ? (['settings', 'analytics', 'activity'].includes(k) ? me.role === 'admin' || k === 'analytics' : true) : !!meta.entities.find(e => e.key === k);
  const menu = GROUPS.map(([g, ks]) => { const items = ks.filter(ok); return items.length ? <div key={g} className="ng"><div className="cap">{g}</div>{items.map(k => <button key={k} className={'ni' + (k === tab ? ' on' : '')} aria-current={k === tab ? 'page' : undefined} onClick={() => go(k)} onMouseEnter={() => warm(k)} onFocus={() => warm(k)} onTouchStart={() => warm(k)}>{label(k)}</button>)}</div> : null; });
  return (<div id="app">
    <header className="top"><button className="btn menu" onClick={() => setDrawer(!drawer)} aria-label="Menu" aria-expanded={drawer}>☰</button><b className="brand">Rutusdev Edu <span>CMS</span></b>
      <div className="tr"><a href="/" target="_blank" rel="noopener noreferrer" className="btn">Lihat situs ↗</a><span className="who">{me.email} · {me.role}</span><button className="btn" onClick={signOut}>Keluar</button></div></header>
    <div className="body"><aside className={'side' + (drawer ? ' open' : '')}><nav aria-label="Menu admin">{menu}</nav></aside>
      <main><div className={'wrap' + (pending ? ' is-pending' : '')} aria-busy={pending}><Suspense fallback={<SkelPage />}>
        {tab === 'dashboard' ? <Dashboard meta={meta} go={go} /> : tab === 'media' ? <Media /> : tab === 'settings' && me.role === 'admin' ? <Settings meta={meta} /> : tab === 'analytics' ? <Analytics /> : tab === 'activity' && me.role === 'admin' ? <Activity />
          : tab === 'prompt_studio' ? <PromptStudio meta={meta} onOpen={(e, fill) => { setPrefill(fill); go(e); }} />
          : ent ? <Crud key={ent.key} ent={ent} meta={meta} me={me} prefill={prefill} clearPrefill={() => setPrefill(null)} /> : <p className="empty">Halaman tidak tersedia untuk peran Anda.</p>}
      </Suspense></div></main></div></div>);
}
