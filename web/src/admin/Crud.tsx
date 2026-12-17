import { useEffect, useState } from 'react';
import type { Entity, Field } from '../../../shared/entities';
import { periksaKlise } from '../../../shared/gayaTulis';
import { api, errMsg, type Me, type Meta, type Row, type Page } from './api';
import { useLoad, useDebounced, fmt, toLocalInput, slugify } from './util';
import { SkelTable, SkelForm } from './Skel';
import { MediaPicker } from './Media';
import { parseMd, MD_IMPORT } from './mdImport';
import MdEditor from './MdEditor';
import { JENIS_KONTEN, pindahJenis } from './kerangka';

type Refs = Record<string, { id: string; label: string }[]>;
const REF_SOURCES = ['categories', 'tags', 'applications', 'application_categories'];

export default function Crud({ ent, meta, me, prefill, clearPrefill, onSwitch }: { ent: Entity; meta: Meta; me: Me; prefill: Row | null; clearPrefill: () => void; onSwitch: (key: string, fill: Row) => void }) {
  const [mode, setMode] = useState<'list' | 'edit'>('list'), [id, setId] = useState<string | null>(null), [page, setPage] = useState(1), [q, setQ] = useState(''), [status, setStatus] = useState('');
  const dq = useDebounced(q, 300); // jangan kirim permintaan di setiap ketukan huruf
  const list = useLoad<Page>(() => api(`${ent.key}?page=${page}&q=${encodeURIComponent(dq)}&status=${status}`), [ent.key, page, dq, status, mode]);
  useEffect(() => { setMode('list'); setPage(1); setQ(''); setStatus(''); }, [ent.key]);
  useEffect(() => { if (prefill) { setId(null); setMode('edit'); } }, [prefill]);
  const hasStatus = ent.content || ent.table === 'prompts';
  if (mode === 'edit') return <Editor ent={ent} meta={meta} me={me} id={id} prefill={id ? null : prefill} onSwitch={onSwitch} onDone={() => { clearPrefill(); setMode('list'); }} />;
  const d = list.data, pages = d ? Math.max(1, Math.ceil(d.total / d.per)) : 1;
  return (<>
    <div className="bar"><h1>{ent.plural}</h1>{!ent.inbox && <button className="btn pri" onClick={() => { setId(null); setMode('edit'); }}>+ Tambah</button>}</div>
    <div className="filters"><input type="search" placeholder="Cari…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Cari" />
      {hasStatus && <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Filter status"><option value="">Semua status</option>{meta.statuses.map(s => <option key={s}>{s}</option>)}</select>}</div>
    {list.err && <p className="err">{list.err}</p>}
    {!d ? (list.err ? null : <SkelTable cols={ent.cols.length} rows={8} />) : !d.rows.length ? <p className="empty">Belum ada data.</p> :
      <div className="tbl"><table><thead><tr>{ent.cols.map(c => <th key={c}>{c.replace(/_/g, ' ')}</th>)}<th /></tr></thead><tbody>
        {d.rows.map(r => <tr key={r.id}>{ent.cols.map(c => <td key={c}>{c === 'status' ? <span className={'st st-' + r[c]}>{r[c]}</span> : /_at$/.test(c) ? fmt(r[c]) : String(r[c] ?? '—')}</td>)}
          <td className="act"><button className="btn danger" onClick={() => { setId(r.id); setMode('edit'); }}>Ubah</button></td></tr>)}</tbody></table></div>}
    {d && pages > 1 && <div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Sebelumnya</button><span className="dim">Halaman {page}/{pages} · {d.total} data</span><button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya →</button></div>}
  </>);
}

function Editor({ ent, meta, me, id, prefill, onDone, onSwitch }: { ent: Entity; meta: Meta; me: Me; id: string | null; prefill: Row | null; onDone: () => void; onSwitch: (key: string, fill: Row) => void }) {
  const [v, setV] = useState<Row>({}), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [touchedSlug, setTouched] = useState(false), [loaded, setLoaded] = useState(!id), [imp, setImp] = useState(''), [rep, setRep] = useState<string[]>([]);
  const [refs, setRefs] = useState<Refs>({});
  useEffect(() => { (async () => { const o: Refs = {}; for (const k of REF_SOURCES) if (ent.fields.some(f => f.ref === k) || (ent.tags && k === 'tags')) o[k] = await api(`${k}?all=1`).catch(() => []); setRefs(o); })(); }, [ent.key]);
  useEffect(() => {
    if (id) api<Row>(`${ent.key}/${encodeURIComponent(id)}`).then(r => { setV(r); setTouched(true); setLoaded(true); }).catch(e => setErr(errMsg(e)));
    else setV({ status: 'draft', availability: 'soon', difficulty: 'pemula', role: 'editor', active: 1, ...(prefill || {}) });
  }, [id, ent.key]);
  const set = (k: string, val: any) => setV(o => { const n = { ...o, [k]: val }; if (k === (ent.nameCol) && !touchedSlug && ent.fields.some(f => f.k === 'slug')) n.slug = slugify(String(val)); return n; });
  const statuses = me.role === 'admin' ? meta.statuses : meta.editorStatuses;

  const save = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const body: Row = {};
      for (const f of ent.fields) { if (f.k === ent.pk && id) continue; body[f.k] = v[f.k] ?? ''; }
      if (ent.tags) body.tag_ids = v.tag_ids || [];
      if (id) { await api(`${ent.key}/${encodeURIComponent(id)}`, { method: 'PUT', json: body }); setMsg('Tersimpan.'); }
      else { await api(ent.key, { method: 'POST', json: body }); onDone(); }
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!id || !confirm('Hapus permanen? Tindakan ini tidak dapat dibatalkan.')) return;
    try { await api(`${ent.key}/${encodeURIComponent(id)}`, { method: 'DELETE' }); onDone(); } catch (e) { setErr(errMsg(e)); }
  };
  const doImport = () => {
    const r = parseMd(ent.key, imp, refs); setV(o => ({ ...o, ...r.fill }));
    const klise = periksaKlise(String(r.fill.body_md || r.fill.description_md || ''));
    setRep([...(r.report ? ['Laporan verifikasi AI: ' + r.report] : []), ...klise.map(x => `Frasa klise "${x.label}" × ${x.jumlah}. ${x.saran}`), ...r.unknown.map(x => 'Tidak dikenali: ' + x), ...r.over.map(x => 'Melebihi batas: ' + x), ...r.review.map(x => 'Perlu verifikasi: ' + x), `${Object.keys(r.fill).length} kolom terisi. Tinjau sebelum menyimpan.`]);
  };
  if (!loaded) return err ? <p className="dim">{err}</p> : <><div className="bar"><i className="sk" style={{ width: 200, height: 28 }} /></div><SkelForm n={8} /></>;
  const locked = me.role !== 'admin' && id && v.status && !meta.editorStatuses.includes(v.status);

  return (<>
    <div className="bar"><h1>{id ? 'Ubah' : 'Tambah'} {ent.label.toLowerCase()}</h1><button className="btn" onClick={onDone}>← Kembali</button></div>
    {locked && <p className="err">Konten ini sudah terbit/terjadwal/diarsipkan. Hanya admin yang dapat mengubahnya.</p>}
    {MD_IMPORT[ent.key] && !id && <details className="imp"><summary>Impor hasil AI (Markdown berpenanda @@)</summary><textarea rows={6} value={imp} onChange={e => setImp(e.target.value)} placeholder="@@ Judul&#10;…&#10;@@ Isi&#10;…" /><button className="btn" onClick={doImport} disabled={!imp.trim()}>Isi formulir</button>{rep.length > 0 && <ul className="rep">{rep.map((x, i) => <li key={i}>{x}</li>)}</ul>}</details>}
    {!id && JENIS_KONTEN.some(j => j.ent === ent.key) && <div className="jenis" role="radiogroup" aria-label="Jenis konten">{JENIS_KONTEN.map(j => <button type="button" key={j.ent} role="radio" aria-checked={j.ent === ent.key} className={'jn' + (j.ent === ent.key ? ' on' : '')} onClick={() => { if (j.ent !== ent.key) onSwitch(j.ent, pindahJenis(ent.key, v)); }}><b>{j.nama}</b><small>{j.ket}</small></button>)}</div>}
    <div className="form">
      {ent.fields.map(f => <FieldInput key={f.k} f={f} v={v[f.k]} set={val => { if (f.k === 'slug') setTouched(true); set(f.k, val); }} refs={refs} statuses={statuses} readOnlyPk={(!!id && f.k === ent.pk) || !!f.ro} owner={String(v.slug || '')} scope={ent.key === 'applications' ? 'apps' : ent.key === 'learning_resources' ? 'resources' : ent.key} />)}
      {ent.tags && <fieldset><legend>Tag</legend><div className="chk">{(refs.tags || []).map(t => <label key={t.id}><input type="checkbox" checked={(v.tag_ids || []).includes(t.id)} onChange={e => set('tag_ids', e.target.checked ? [...(v.tag_ids || []), t.id] : (v.tag_ids || []).filter((x: string) => x !== t.id))} /> {t.label}</label>)}{!(refs.tags || []).length && <span className="dim">Belum ada tag (buat di menu Tag).</span>}</div></fieldset>}
    </div>
    {err && <p className="err" role="alert">{err}</p>}{msg && <p className="ok" role="status">{msg}</p>}
    <div className="foot"><button className="btn pri" onClick={save} disabled={busy || !!locked}>{busy ? 'Menyimpan…' : 'Simpan'}</button>{id && me.role === 'admin' && <button className="btn danger" onClick={del}>Hapus</button>}</div>
  </>);
}

function FieldInput({ f, v, set, refs, statuses, readOnlyPk, owner, scope }: { f: Field; v: any; set: (x: any) => void; refs: Refs; statuses: string[]; readOnlyPk: boolean; owner: string; scope: string }) {
  const [pick, setPick] = useState(false);
  const id = 'f_' + f.k, val = v ?? '';
  const label = <label htmlFor={id}>{f.label}{f.req && <b className="req"> *</b>}</label>;
  const help = f.help && <small className="dim">{f.help}</small>, count = f.max && (f.t === 'text' || f.t === 'textarea' || f.t === 'md') ? <small className="dim cnt">{String(val).length}/{f.max}</small> : null;
  let input;
  switch (f.t) {
    case 'textarea': input = <textarea id={id} rows={4} maxLength={f.max} value={val} readOnly={!!f.ro} onChange={e => set(e.target.value)} />; break;
    case 'md': input = <MdEditor id={id} value={String(val)} max={f.max} onChange={set} scope={scope} owner={owner} kerangka={scope === 'articles' || scope === 'guides' ? scope : null} />; break;
    case 'bool': input = <label className="chk1"><input id={id} type="checkbox" checked={!!v} onChange={e => set(e.target.checked ? 1 : 0)} /> Ya</label>; break;
    case 'int': input = <input id={id} type="number" value={val} onChange={e => set(e.target.value)} />; break;
    case 'enum': input = <select id={id} value={val} onChange={e => set(e.target.value)}>{(f.k === 'status' ? statuses : f.opts || []).map(o => <option key={o}>{o}</option>)}</select>; break;
    case 'date': input = <input id={id} type="datetime-local" value={toLocalInput(v)} onChange={e => set(e.target.value ? new Date(e.target.value).toISOString() : '')} />; break;
    case 'ref': input = <select id={id} value={val} onChange={e => set(e.target.value)}><option value="">— tidak ada —</option>{(refs[f.ref!] || []).map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select>; break;
    case 'media': input = <div className="mrow"><code>{val || 'belum dipilih'}</code><button type="button" className="btn" onClick={() => setPick(true)}>Pilih</button>{val && <button type="button" className="btn" onClick={() => set('')}>Lepas</button>}{pick && <MediaPicker scope={scope} owner={owner} onClose={() => setPick(false)} onPick={k => { set(k); setPick(false); }} />}</div>; break;
    default: input = <input id={id} type="text" maxLength={f.max} value={val} readOnly={readOnlyPk} onChange={e => set(e.target.value)} />;
  }
  return <div className={'fld' + (f.t === 'md' ? ' wide' : '')}>{label}{input}<div className="meta">{help}{count}</div></div>;
}
