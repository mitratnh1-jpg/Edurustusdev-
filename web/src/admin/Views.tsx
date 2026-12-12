import { useEffect, useState } from 'react';
import { api, errMsg, type Meta, type Row, type Page } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';

const ST = ['draft', 'review', 'scheduled', 'published', 'archived'];
export function Dashboard({ meta, go }: { meta: Meta; go: (k: string) => void }) {
  const d = useLoad<Row>(() => api('dashboard'), []);
  if (d.err) return <p className="err">{d.err}</p>; if (!d.data) return <><div className="bar"><h1>Ringkasan</h1></div><SkelStats n={7} /></>;
  const { counts, media, activity } = d.data;
  return (<><div className="bar"><h1>Ringkasan</h1></div>
    <div className="stats">{meta.entities.filter(e => e.content).map(e => <button key={e.key} className="stat" onClick={() => go(e.key)}><b>{e.plural}</b>{ST.map(s => <span key={s}><i className={'st st-' + s}>{s}</i> {counts[e.key]?.[s] || 0}</span>)}</button>)}
      <button className="stat" onClick={() => go('media')}><b>Media</b><span>{media} berkas</span></button></div>
    <h2>Aktivitas terbaru</h2>{!activity.length ? <p className="empty">Belum ada aktivitas.</p> : <ul className="log">{activity.map((a: Row, i: number) => <li key={i}><b>{a.actor_email}</b> {a.action} {a.entity_type} <span className="dim">{fmt(a.created_at)}</span></li>)}</ul>}</>);
}
export function Activity() {
  const [page, setPage] = useState(1); const d = useLoad<Page>(() => api(`activity?page=${page}`), [page]);
  return (<><div className="bar"><h1>Log aktivitas</h1></div>{d.err && <p className="err">{d.err}</p>}
    {!d.data && !d.err && <SkelTable cols={5} rows={8} />}
    {d.data && <div className="tbl"><table><thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Entitas</th><th>Detail</th></tr></thead><tbody>{d.data.rows.map(r => <tr key={r.id}><td>{fmt(r.created_at)}</td><td>{r.actor_email}</td><td>{r.action}</td><td>{r.entity_type}{r.entity_id ? ' · ' + String(r.entity_id).slice(0, 12) : ''}</td><td className="dim">{r.metadata_json || ''}</td></tr>)}</tbody></table></div>}
    {d.data && <div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="dim">Halaman {page}/{Math.max(1, Math.ceil(d.data.total / d.data.per))}</span><button className="btn" disabled={page * d.data.per >= d.data.total} onClick={() => setPage(page + 1)}>→</button></div>}</>);
}
export function Analytics() {
  const [days, setDays] = useState(30); const d = useLoad<Row>(() => api(`analytics?days=${days}`), [days]);
  return (<><div className="bar"><h1>Analitik produk</h1><select value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Rentang"><option value={7}>7 hari</option><option value={30}>30 hari</option><option value={90}>90 hari</option></select></div>
    <p className="dim">Hitungan agregat tanpa identitas. Lalu lintas halaman ada di Cloudflare Web Analytics. Isi dokumen, jawaban siswa, dan prompt tidak pernah dicatat.</p>{d.err && <p className="err">{d.err}</p>}
    {!d.data && !d.err && <SkelTable cols={2} rows={6} />}
    {d.data && (!d.data.totals.length ? <p className="empty">Belum ada peristiwa.</p> : <><div className="tbl"><table><thead><tr><th>Peristiwa</th><th>Jumlah</th></tr></thead><tbody>{d.data.totals.map((r: Row) => <tr key={r.name}><td>{r.name}</td><td>{r.n}</td></tr>)}</tbody></table></div>
      <h2>Per aplikasi/panduan</h2><div className="tbl"><table><thead><tr><th>Peristiwa</th><th>Rujukan</th><th>Jumlah</th></tr></thead><tbody>{d.data.byRef.map((r: Row, i: number) => <tr key={i}><td>{r.name}</td><td>{r.ref}</td><td>{r.n}</td></tr>)}</tbody></table></div></>)}</>);
}
export function Settings({ meta }: { meta: Meta }) {
  const [v, setV] = useState<Row>({}), [err, setErr] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { api<{ values: Row }>('settings').then(r => setV(r.values)).catch(e => setErr(errMsg(e))); }, []);
  const save = async () => { setErr(''); setMsg(''); try { await api('settings', { method: 'PUT', json: v }); setMsg('Tersimpan. Cache publik dibuang.'); } catch (e) { setErr(errMsg(e)); } };
  return (<><div className="bar"><h1>Pengaturan situs</h1></div><div className="form">{meta.settings.map(f => <div className="fld" key={f.k}><label htmlFor={'s_' + f.k}>{f.label}</label>{f.t === 'textarea' ? <textarea id={'s_' + f.k} rows={3} maxLength={f.max} value={v[f.k] ?? ''} onChange={e => setV({ ...v, [f.k]: e.target.value })} /> : f.t === 'enum' ? <select id={'s_' + f.k} value={v[f.k] || f.opts?.[0] || ''} onChange={e => setV({ ...v, [f.k]: e.target.value })}>{(f.opts || []).map(o => <option key={o}>{o}</option>)}</select> : <input id={'s_' + f.k} maxLength={f.max} value={v[f.k] ?? ''} onChange={e => setV({ ...v, [f.k]: e.target.value })} />}{f.help && <small className="dim">{f.help}</small>}</div>)}</div>
    {err && <p className="err">{err}</p>}{msg && <p className="ok">{msg}</p>}<div className="foot"><button className="btn pri" onClick={() => void save()}>Simpan</button></div></>);
}
