import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';
import { Icon } from './icons';

type Summary = { by_status: Record<string, number>; reports_open: number; bytes: number; uses: number; authors: number; settings: Record<string, number>; defaults: Record<string, number> };
type Item = Row & { id: string; title: string; app_name: string; status: string; preview: { t: string; o?: string[] }[] };
const call = (action: string, args: Row) => api('lib', { method: 'POST', json: { action, args } });
const STATUSES: [string, string][] = [['pending', 'Menunggu'], ['published', 'Terbit'], ['rejected', 'Ditolak'], ['withdrawn', 'Ditarik pembuat'], ['removed', 'Diturunkan']];
const KEYS: [string, string][] = [
  ['enabled', 'Publikasi dibuka (1 = ya, 0 = tutup)'], ['max_items_pro', 'Karya per akun berbayar'], ['max_items_trial', 'Karya per akun PRO Gratis'],
  ['max_pkg_kb', 'Ukuran paket maks. (KB, setelah kompres)'], ['max_publish_day', 'Unggahan karya per hari per akun'], ['use_day', 'Karya baru yang dipakai per hari per akun'],
  ['trial_use_month', 'Karya dipakai per bulan (PRO Gratis)'], ['report_hide_at', 'Laporan terbuka sebelum karya disembunyikan otomatis'], ['public_cap_mb', 'Kapasitas total Pustaka (MB)'],
];
const REASON: Record<string, string> = { hak_cipta: 'Hak cipta', tidak_pantas: 'Tidak pantas', salah_isi: 'Isi keliru', data_pribadi: 'Data pribadi', spam: 'Spam', lain: 'Lain' };
const mb = (b: number) => (b / 1048576).toFixed(1).replace('.', ',') + ' MB';

function Review({ it, done }: { it: Item; done: (m: string) => void }) {
  const [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const run = async (action: string, ask: string, ok: string, needWhy = false) => {
    setErr('');
    if (needWhy && why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter. Alasan ditampilkan ke pembuat.'); return; }
    if (!confirm(ask)) return;
    setBusy(true);
    try { await call(action, { id: it.id, reason: why.trim() }); done(ok); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (<article className="sp-card">
    <h4>{it.title}</h4>
    <dl className="sp-info">
      <div><dt>Aplikasi</dt><dd>{it.app_name}</dd></div>
      <div><dt>Mapel · jenjang</dt><dd>{it.subject} · {it.level}{it.grade ? ` · ${it.grade}` : ''}</dd></div>
      <div><dt>Pembuat</dt><dd>{it.author || '—'}{it.author_school ? `, ${it.author_school}` : ''}{it.author_status && it.author_status !== 'ok' ? ` (${it.author_status})` : ''}</dd></div>
      <div><dt>Akun</dt><dd className="mono">{it.uid}</dd></div>
      <div><dt>Lisensi</dt><dd>{it.license_name}</dd></div>
      <div><dt>Isi · ukuran</dt><dd>{it.n} {it.unit} · {Math.max(1, Math.round(Number(it.pkg_bytes || 0) / 1024))} KB · v{it.version}</dd></div>
      <div><dt>Laporan</dt><dd>{it.reports}</dd></div>
      <div><dt>Diperbarui</dt><dd>{fmt(it.updated_at)}</dd></div>
    </dl>
    {it.summary && <p className="dim">{it.summary}</p>}
    {it.source_item && <p className="dim">Turunan dari <span className="mono">{it.source_item}</span></p>}
    {it.reason && <p className="dim">Catatan: {it.reason}</p>}
    {it.preview?.length > 0 && <ol>{it.preview.map((p, i) => <li key={i}>{p.t}{p.o?.length ? <small> — {p.o.join(' / ')}</small> : null}</li>)}</ol>}
    <p><a href={`/api/admin/lib/package?id=${it.id}`} target="_blank" rel="noopener noreferrer">Unduh isi lengkap (JSON) untuk diperiksa</a>{it.status === 'published' && <> · <a href={`/pustaka/${it.id}/`} target="_blank" rel="noopener noreferrer">Halaman publik</a></>}</p>
    <div className="fld wide"><label htmlFor={'why-' + it.id}>Alasan (wajib untuk tolak dan turunkan, dilihat pembuat)</label><input id={'why-' + it.id} maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
    <div className="foot">
      {it.status === 'pending' && <button type="button" className="btn pri" disabled={busy} onClick={() => run('approve', `Setujui "${it.title}"? Karya langsung tampil di katalog.`, 'Karya disetujui dan terbit.')}>Setujui</button>}
      {(it.status === 'pending' || it.status === 'published') && <button type="button" className="btn danger" disabled={busy} onClick={() => run('reject', `Tolak "${it.title}"? Pembuat bisa memperbaiki lalu mengajukan ulang.`, 'Karya ditolak.', true)}>Tolak</button>}
      {it.status !== 'removed' && <button type="button" className="btn danger" disabled={busy} onClick={() => run('remove', `Turunkan "${it.title}"? Karya hilang dari katalog dan pembuat tidak bisa mengajukannya ulang.`, 'Karya diturunkan.', true)}>Turunkan</button>}
      {it.status === 'removed' && <button type="button" className="btn" disabled={busy} onClick={() => run('restore', `Pulihkan "${it.title}" ke antrean tinjauan?`, 'Karya dikembalikan ke antrean.')}>Pulihkan ke antrean</button>}
      {it.uid && <button type="button" className="btn danger" disabled={busy} onClick={async () => {
        setErr(''); if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
        const st = it.author_status === 'banned' ? 'ok' : 'banned';
        if (!confirm(st === 'banned' ? 'Blokir pembuat ini? Semua karyanya disembunyikan dan ia tidak bisa menerbitkan lagi.' : 'Buka blokir pembuat ini?')) return;
        setBusy(true); try { await call('author', { uid: it.uid, status: st, reason: why.trim() }); done(st === 'banned' ? 'Pembuat diblokir.' : 'Blokir pembuat dibuka.'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
      }}>{it.author_status === 'banned' ? 'Buka blokir pembuat' : 'Blokir pembuat'}</button>}
    </div>
    {err && <p className="err" role="alert">{err}</p>}
  </article>);
}

export default function Pustaka({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState('pending'), [page, setPage] = useState(1), [msg, setMsg] = useState('');
  const s = useLoad<Summary>(() => api('lib/summary'), []);
  const list = useLoad<{ items: Item[]; more: boolean }>(() => api(`lib/items?status=${status}&page=${page}`), [status, page]);
  const reps = useLoad<{ reports: Row[] }>(() => api('lib/reports'), []);
  const [k, setK] = useState(''), [val, setVal] = useState(''), [why, setWhy] = useState(''), [err, setErr] = useState('');
  const done = (m: string) => { setMsg(m); s.reload(); list.reload(); reps.reload(); onChange(); };
  const sum = s.data, cfg = sum?.settings || {};
  return (<>
    <div className="bar"><h1>Pustaka Guru</h1><a className="btn" href="/pustaka/" target="_blank" rel="noopener noreferrer">Lihat katalog publik<Icon n="ext" s={14} /></a></div>
    <p className="dim">Karya guru (kuis, lembar kerja, media ajar) yang dibagikan antarakun PRO. Setiap karya baru dan versi baru menunggu persetujuan di sini sebelum tampil. Periksa hak cipta, data pribadi murid, dan kepantasan isi. Semua aksi tercatat di log aktivitas.</p>
    {msg && <p className="ok" role="status">{msg}</p>}
    {s.err && <p className="err" role="alert">{s.err}</p>}
    {!sum && !s.err && <SkelStats n={4} />}
    {sum && <dl className="sp-info">
      <div><dt>Menunggu tinjauan</dt><dd className="mono">{sum.by_status.pending || 0}</dd></div>
      <div><dt>Terbit</dt><dd className="mono">{sum.by_status.published || 0}</dd></div>
      <div><dt>Laporan terbuka</dt><dd className="mono">{sum.reports_open}</dd></div>
      <div><dt>Kontributor</dt><dd className="mono">{sum.authors}</dd></div>
      <div><dt>Total dipakai</dt><dd className="mono">{sum.uses.toLocaleString('id-ID')}</dd></div>
      <div><dt>Penyimpanan Pustaka</dt><dd className="mono">{mb(sum.bytes)} dari {(cfg.public_cap_mb || 0).toLocaleString('id-ID')} MB</dd></div>
    </dl>}

    <section className="box"><h3><Icon n="flag" />Laporan karya</h3>
      {reps.err && <p className="err" role="alert">{reps.err}</p>}
      {!reps.data ? <SkelTable cols={4} rows={2} /> : !reps.data.reports.length ? <p className="dim">Tidak ada laporan terbuka.</p> : <div className="tbl"><table><thead><tr><th>Karya</th><th>Alasan</th><th>Waktu</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
        {reps.data.reports.map(r => <tr key={r.id}><td>{r.title || r.item}<br /><small className="dim">{r.item_status}</small></td><td>{REASON[r.reason] || r.reason}{r.note ? <><br /><small>{r.note}</small></> : null}</td><td>{fmt(r.created_at)}</td><td>
          <button type="button" className="btn" onClick={() => { setStatus(r.item_status === 'pending' ? 'pending' : 'published'); setPage(1); }}>Tinjau karya</button>{' '}
          <button type="button" className="btn" onClick={async () => { try { await call('report_close', { report: r.id, status: 'dismissed' }); done('Laporan diabaikan.'); } catch (x) { setMsg(''); alert(errMsg(x)); } }}>Abaikan</button>
        </td></tr>)}
      </tbody></table></div>}
    </section>

    <section className="box"><h3><Icon n="layers" />Karya</h3>
      <div className="foot">{STATUSES.map(([k2, l]) => <button key={k2} type="button" className={'btn' + (status === k2 ? ' pri' : '')} aria-pressed={status === k2} onClick={() => { setStatus(k2); setPage(1); }}>{l}{k2 === 'pending' && sum?.by_status.pending ? ` (${sum.by_status.pending})` : ''}</button>)}</div>
      {list.err && <p className="err" role="alert">{list.err}</p>}
      {!list.data ? <SkelTable cols={3} rows={3} /> : !list.data.items.length ? <p className="dim">Tidak ada karya dengan status ini.</p> : list.data.items.map(it => <Review key={it.id + it.status + it.version} it={it} done={done} />)}
      {list.data && (page > 1 || list.data.more) && <div className="foot">{page > 1 && <button type="button" className="btn" onClick={() => setPage(p => p - 1)}>Sebelumnya</button>}{list.data.more && <button type="button" className="btn" onClick={() => setPage(p => p + 1)}>Berikutnya</button>}</div>}
    </section>

    <section className="box"><h3><Icon n="sliders" />Batas dan kuota</h3>
      <p className="dim">Ubah batas tanpa deploy. Berlaku untuk unggahan dan pemakaian berikutnya (paling lambat 1 menit). Alasan wajib dan tercatat.</p>
      {sum && <div className="tbl"><table><thead><tr><th>Pengaturan</th><th>Nilai</th><th>Bawaan</th><th><span className="sr-only">Ubah</span></th></tr></thead><tbody>
        {KEYS.map(([key, label]) => <tr key={key}><td>{label}</td><td className="mono">{cfg[key] ?? '—'}</td><td className="mono">{sum.defaults[key]}</td><td><button type="button" className="btn danger" onClick={() => { setK(key); setVal(String(cfg[key] ?? '')); setWhy(''); setErr(''); }}>Ubah</button></td></tr>)}
      </tbody></table></div>}
      {k && <form className="form" onSubmit={async e => {
        e.preventDefault(); setErr('');
        const n = Number(val);
        if (!Number.isInteger(n)) { setErr('Isi bilangan bulat.'); return; }
        if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
        if (!confirm(`Ubah ${KEYS.find(x => x[0] === k)?.[1]}: ${cfg[k] ?? '—'} → ${n}?`)) return;
        try { await call('settings', { values: { [k]: n }, reason: why.trim() }); setK(''); done('Pengaturan Pustaka diperbarui.'); } catch (x) { setErr(errMsg(x)); }
      }}>
        <p className="wide"><b>{KEYS.find(x => x[0] === k)?.[1]}</b></p>
        <div className="fld"><label htmlFor="lib-val">Nilai baru</label><input id="lib-val" type="number" value={val} onChange={e => setVal(e.target.value)} /></div>
        <div className="fld wide"><label htmlFor="lib-why">Alasan (wajib, tercatat)</label><input id="lib-why" maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
        <div className="foot"><button className="btn danger">Simpan perubahan</button><button type="button" className="btn" onClick={() => setK('')}>Batal</button></div>
        {err && <p className="err wide" role="alert">{err}</p>}
      </form>}
    </section>
  </>);
}
