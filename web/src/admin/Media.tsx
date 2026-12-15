import { useRef, useState } from 'react';
import { api, upload, errMsg, type Row, type Page } from './api';
import { useLoad, useDebounced, fmt } from './util';
import { SkelGrid } from './Skel';

export type PickMeta = { alt: string; gambar: boolean; publik: boolean };
const isImg = (m: string) => m.startsWith('image/');
export function MediaPicker({ onPick, onClose, scope = 'general', owner = '' }: { onPick: (key: string, meta?: PickMeta) => void; onClose: () => void; scope?: string; owner?: string }) {
  return <div className="modal" role="dialog" aria-modal="true" aria-label="Pustaka media"><div className="sheet"><div className="bar"><h2>Pilih media</h2><button className="btn keluar" onClick={onClose}>✕ Tutup</button></div><Library scope={scope} owner={owner} onPick={onPick} /></div></div>;
}
export default function Media() { return <><div className="bar"><h1>Pustaka media</h1></div><Library scope="general" owner="" /></>; }

function Library({ onPick, scope, owner }: { onPick?: (k: string, meta?: PickMeta) => void; scope: string; owner: string }) {
  const [page, setPage] = useState(1), [q, setQ] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [alt, setAlt] = useState(''), [access, setAccess] = useState('public'), [lic, setLic] = useState(''), [attr, setAttr] = useState(''), [info, setInfo] = useState(''), [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const dq = useDebounced(q, 300);
  const list = useLoad<Page>(() => api(`media?page=${page}&q=${encodeURIComponent(dq)}`), [page, dq]);
  const kb = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const doUpload = async (f: File | undefined) => {
    if (!f) return;
    const reset = () => { if (fileRef.current) fileRef.current.value = ''; };
    // Cek lebih awal agar tidak membuang waktu mengompres lalu ditolak server.
    if (access === 'public' && f.type.startsWith('image/') && !alt.trim()) { setInfo(''); setErr('Isi teks alternatif dulu, lalu pilih file lagi.'); document.getElementById('alt')?.focus(); reset(); return; }
    setBusy(true); setErr(''); setInfo(''); setStatus('');
    try {
      const r = await upload(f, { alt, scope, owner: owner || undefined, access, license: lic, attribution: attr, onStatus: setStatus });
      if (r._after < r._before) setInfo(`Terunggah: ${kb(r._before)} → ${kb(r._after)} (hemat ${Math.round((1 - r._after / r._before) * 100)}%).`); else setInfo(`Terunggah (${kb(r._after)}).`);
      setAlt(''); setPage(1); list.reload();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); setStatus(''); reset(); }
  };
  const edit = async (r: Row) => {
    const alt_text = prompt('Teks alternatif', r.alt_text || ''); if (alt_text === null) return;
    try { await api(`media/${r.id}`, { method: 'PATCH', json: { alt_text, attribution: r.attribution, license: r.license, access_level: r.access_level } }); list.reload(); } catch (e) { setErr(errMsg(e)); }
  };
  const del = async (r: Row) => { if (!confirm('Hapus berkas ini?')) return; try { await api(`media/${r.id}`, { method: 'DELETE' }); list.reload(); } catch (e) { setErr(errMsg(e)); } };
  const d = list.data;
  return (<>
    <div className="up"><div className="fld"><label htmlFor="alt">Teks alternatif (wajib untuk gambar publik)</label><input id="alt" value={alt} onChange={e => setAlt(e.target.value)} maxLength={300} /></div>
      <div className="fld"><label htmlFor="acc">Akses</label><select id="acc" value={access} onChange={e => setAccess(e.target.value)}><option value="public">public</option><option value="private">private (hanya admin)</option></select></div>
      <div className="fld"><label htmlFor="lic">Lisensi</label><input id="lic" value={lic} onChange={e => setLic(e.target.value)} maxLength={120} /></div>
      <div className="fld"><label htmlFor="att">Atribusi/sumber</label><input id="att" value={attr} onChange={e => setAttr(e.target.value)} maxLength={300} /></div>
      <div className="fld"><label htmlFor="file">Berkas (PNG, JPG, WebP, GIF, PDF, DOCX, PPTX, XLSX)</label><input id="file" ref={fileRef} type="file" disabled={busy} accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.docx,.pptx,.xlsx" onChange={e => void doUpload(e.target.files?.[0])} /></div></div>
    {busy && <p className="dim">{status || 'Memproses…'}</p>}{info && !busy && <p className="dim">{info}</p>}{(err || list.err) && <p className="err">{err || list.err}</p>}
    <div className="filters"><input type="search" placeholder="Cari kunci/alt…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Cari media" /></div>
    {!d && !list.err && <SkelGrid n={8} />}
    <div className="grid">{(d?.rows || []).map(r => <figure key={r.id} className="mi">
      <div className="th">{isImg(r.mime_type) && r.access_level === 'public' ? <img src={'/' + r.object_key} alt={r.alt_text || ''} loading="lazy" decoding="async" onLoad={e => e.currentTarget.classList.add('ld')} onError={e => e.currentTarget.classList.add('ld')} /> : <span className="doc">{r.mime_type.split('/').pop()?.slice(0, 12)}</span>}</div>
      <figcaption><small>{r.access_level} · {(r.size_bytes / 1024).toFixed(0)} KB{r.width ? ` · ${r.width}×${r.height}` : ''}</small><small className="dim">{r.alt_text || 'tanpa alt'} · {fmt(r.created_at)}</small>
        <div className="acts">{onPick && <button className="btn pri" onClick={() => onPick(r.object_key, { alt: r.alt_text || '', gambar: isImg(r.mime_type), publik: r.access_level === 'public' })}>Pakai</button>}<button className="btn" onClick={() => void navigator.clipboard.writeText(isImg(r.mime_type) ? `![${r.alt_text || ''}](${r.object_key})` : r.object_key)}>Salin</button><button className="btn" onClick={() => void edit(r)}>Alt</button><button className="btn danger" onClick={() => void del(r)}>Hapus</button></div></figcaption></figure>)}</div>
    {d && !d.rows.length && <p className="empty">Belum ada media.</p>}
    {d && d.total > d.per && <div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="dim">Halaman {page}/{Math.ceil(d.total / d.per)}</span><button className="btn" disabled={page * d.per >= d.total} onClick={() => setPage(page + 1)}>→</button></div>}
  </>);
}
