import { useCallback, useEffect, useState } from 'react';
import { api, errMsg, setOnExpire, signOut, type Me, type Meta, type Row } from './api';
import Crud from './Crud';
import Media from './Media';
import PromptStudio from './PromptStudio';
import { Dashboard, Activity, Analytics, Settings } from './Views';

const GROUPS: [string, string[]][] = [
  ['Ikhtisar', ['dashboard']], ['Konten', ['articles', 'categories', 'tags']], ['Aplikasi', ['applications', 'application_categories']],
  ['Pembelajaran', ['guides', 'learning_resources']], ['Studio', ['prompt_studio', 'prompts', 'media']], ['Situs', ['settings', 'analytics']], ['Sistem', ['activity', 'admin_users']],
];
const LABEL: Record<string, string> = { dashboard: 'Dashboard', prompt_studio: 'Prompt Studio', media: 'Media Library', settings: 'Website', analytics: 'Analytics', activity: 'Log aktivitas' };

export default function App() {
  const [me, setMe] = useState<Me | null>(null), [meta, setMeta] = useState<Meta | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState(location.hash.slice(2) || 'dashboard'), [drawer, setDrawer] = useState(false), [prefill, setPrefill] = useState<Row | null>(null);
  useEffect(() => { setOnExpire(() => { setMe(null); setErr('Sesi Cloudflare Access tidak aktif. Muat ulang halaman.'); }); }, []);
  useEffect(() => { Promise.all([api<Me>('me'), api<Meta>('meta')]).then(([m, t]) => { setMe(m); setMeta(t); }).catch(e => setErr(errMsg(e))); }, []);
  useEffect(() => { const f = () => setTab(location.hash.slice(2) || 'dashboard'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const go = useCallback((k: string) => { location.hash = '/' + k; setDrawer(false); window.scrollTo(0, 0); }, []);
  if (!me || !meta) return <main className="solo">{err ? <><p className="err">{err}</p><button className="btn" onClick={() => location.reload()}>Coba lagi</button><button className="btn" onClick={signOut}>Keluar</button></> : <p className="dim">Memuat…</p>}</main>;
  const ent = meta.entities.find(e => e.key === tab);
  const label = (k: string) => LABEL[k] || meta.entities.find(e => e.key === k)?.plural || k;
  const ok = (k: string) => LABEL[k] ? (['settings', 'analytics', 'activity'].includes(k) ? me.role === 'admin' || k === 'analytics' : true) : !!meta.entities.find(e => e.key === k);
  const menu = GROUPS.map(([g, ks]) => { const items = ks.filter(ok); return items.length ? <div key={g} className="ng"><div className="cap">{g}</div>{items.map(k => <button key={k} className={'ni' + (k === tab ? ' on' : '')} aria-current={k === tab ? 'page' : undefined} onClick={() => go(k)}>{label(k)}</button>)}</div> : null; });
  return (<div id="app">
    <header className="top"><button className="btn menu" onClick={() => setDrawer(!drawer)} aria-label="Menu" aria-expanded={drawer}>☰</button><b className="brand">Rutusdev Edu <span>CMS</span></b>
      <div className="tr"><a href="/" target="_blank" rel="noopener noreferrer" className="btn">Lihat situs ↗</a><span className="who">{me.email} · {me.role}</span><button className="btn" onClick={signOut}>Keluar</button></div></header>
    <div className="body"><aside className={'side' + (drawer ? ' open' : '')}><nav aria-label="Menu admin">{menu}</nav></aside>
      <main><div className="wrap">
        {tab === 'dashboard' ? <Dashboard meta={meta} go={go} /> : tab === 'media' ? <Media /> : tab === 'settings' && me.role === 'admin' ? <Settings meta={meta} /> : tab === 'analytics' ? <Analytics /> : tab === 'activity' && me.role === 'admin' ? <Activity />
          : tab === 'prompt_studio' ? <PromptStudio meta={meta} onOpen={(e, fill) => { setPrefill(fill); go(e); }} />
          : ent ? <Crud key={ent.key} ent={ent} meta={meta} me={me} prefill={prefill} clearPrefill={() => setPrefill(null)} /> : <p className="empty">Halaman tidak tersedia untuk peran Anda.</p>}
      </div></main></div></div>);
}
