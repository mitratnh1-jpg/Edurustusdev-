import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';
import { Icon } from './icons';

type Order = { order_id: string; reference: string; plan_name: string; email: string; school_name: string | null; base_amount: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; review_note: string | null; created_at: string; expires_at: string; verified_at: string | null };
type Sub = { plan: string; email: string | null; school_name: string | null; starts_at: string; ends_at: string; source: string; note: string | null };
type Overview = { configured: boolean; orders?: Order[]; active?: Record<string, number>; recent?: Sub[]; plans?: { code: string; name: string; seats: number }[] };

const ORDER: Record<string, string> = { pending: 'Menunggu transfer', submitted: 'Menunggu verifikasi', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa' };
const rp = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const act = (action: string, args: Row) => api('edu', { method: 'POST', json: { action, args } });

function OrderCard({ o, onDone }: { o: Order; onDone: (m: string) => void }) {
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const run = async (action: 'payment_confirm' | 'payment_reject') => {
    if (action === 'payment_confirm' && !confirm(`Konfirmasi ${o.reference} lunas? Pastikan mutasi Bank Mandiri menunjukkan masuk tepat ${rp(o.total_amount)}.`)) return;
    if (action === 'payment_reject' && note.trim().length < 3) { setErr('Isi alasan penolakan agar guru tahu yang perlu diperbaiki.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await act(action, action === 'payment_confirm' ? { order_id: o.order_id, expected_total: o.total_amount, note } : { order_id: o.order_id, note });
      onDone(action === 'payment_confirm' ? (r?.result?.replayed ? `${o.reference} sudah lunas sebelumnya; masa aktif tidak ditambah dua kali.` : `${o.reference} lunas. ${o.plan_name} aktif untuk ${o.school_name || o.email}.`) : `${o.reference} ditolak.`);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<article className="sp-card sp-order">
    <div className="sp-head"><div className="sp-who"><b className="mono">{rp(o.total_amount)}</b><span className={'sp-badge sp-' + o.status}>{ORDER[o.status] || o.status}</span></div><small className="dim">Dibuat {fmt(o.created_at)}</small></div>
    <dl className="sp-info">
      <div><dt>Kode tagihan</dt><dd className="mono">{o.reference}</dd></div>
      <div><dt>Paket</dt><dd>{o.plan_name}</dd></div>
      <div><dt>Akun</dt><dd>{o.email}{o.school_name ? ` · ${o.school_name}` : ''}</dd></div>
      <div><dt>Isi</dt><dd>{rp(o.base_amount)} + kode unik {o.unique_code}</dd></div>
      <div><dt>Pengirim</dt><dd>{o.sender_name ? `${o.sender_name} · ${o.transfer_date || '—'}` : 'Belum dilaporkan'}</dd></div>
      {o.status === 'pending' && <div><dt>Batas bayar</dt><dd>{fmt(o.expires_at)}</dd></div>}
    </dl>
    <div className="fld"><label htmlFor={'en-' + o.order_id}>Catatan (wajib saat menolak)</label><input id={'en-' + o.order_id} maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: mutasi 15/12 pukul 09.12" /></div>
    {err && <p className="err" role="alert">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={busy} onClick={() => void run('payment_confirm')}><Icon n="check" s={14} />Konfirmasi lunas</button><button className="btn danger" disabled={busy} onClick={() => void run('payment_reject')}>Tolak</button></div>
  </article>);
}

function Grant({ onDone, plans }: { onDone: (m: string) => void; plans: { code: string; name: string; seats: number }[] }) {
  const [email, setEmail] = useState(''), [plan, setPlan] = useState('studio'), [days, setDays] = useState(30), [note, setNote] = useState(''), [key, setKey] = useState(newKey), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (<details className="sp-add"><summary>Beri akses pilot tanpa pembayaran</summary>
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setErr('');
      try { const r = await act('grant', { email, plan, days, grant_key: key, note }); onDone(r?.result?.replayed ? 'Permintaan ini sudah diproses sebelumnya.' : `Akses ${plans.find(p => p.code === plan)?.name || plan} ${days} hari diberikan ke ${email}.`); setKey(newKey()); setNote(''); setEmail(''); }
      catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <div className="fld"><label htmlFor="eg-mail">Email akun guru</label><input id="eg-mail" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="fld"><label htmlFor="eg-plan">Paket</label><select id="eg-plan" value={plan} onChange={e => setPlan(e.target.value)}>{plans.filter(p => p.seats === 1).map(p => <option key={p.code} value={p.code}>{p.name}</option>)}</select></div>
      <div className="fld"><label htmlFor="eg-days">Lama (hari)</label><input id="eg-days" type="number" min={1} max={366} value={days} onChange={e => setDays(Number(e.target.value))} /></div>
      <div className="fld wide"><label htmlFor="eg-note">Alasan</label><input id="eg-note" maxLength={300} required value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: pilot SMPN 1, Januari" /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="btn pri" disabled={busy}>Berikan akses</button></div>
      <p className="dim">Guru harus sudah pernah masuk sekali di halaman Akun. Kunci permintaan mencegah akses ganda bila tombol ditekan dua kali.</p>
    </form>
  </details>);
}

export default function EduPro({ onChange }: { onChange: () => void }) {
  const d = useLoad<Overview>(() => api('edu'), []);
  const [msg, setMsg] = useState(''), [q, setQ] = useState('');
  const done = (m: string) => { setMsg(m); d.reload(); onChange(); };
  const data = d.data;
  const open = (data?.orders || []).filter(o => o.status === 'pending' || o.status === 'submitted');
  const past = (data?.orders || []).filter(o => o.status !== 'pending' && o.status !== 'submitted');
  const digits = q.replace(/\D/g, ''), key = q.trim().toUpperCase();
  const shown = q.trim() ? open.filter(o => (digits && String(o.total_amount).includes(digits)) || o.reference.includes(key) || o.email.includes(q.trim().toLowerCase())) : open;
  return (<>
    <div className="bar"><h1>Edu PRO</h1><a className="btn" href="/akun/" target="_blank" rel="noopener noreferrer">Lihat halaman Akun<Icon n="ext" s={14} /></a></div>
    <p className="dim">Paket langganan Rutusdev Edu (paket lengkap, ketengan per aplikasi, dan sekolah). Satu tagihan bisa berisi beberapa paket. Akun guru sama dengan Hadir dan SADIRA PRO. Setiap konfirmasi dicatat atas email Anda dan langsung mengaktifkan paket.</p>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!data && !d.err && <><SkelStats n={4} /><SkelTable cols={4} rows={4} /></>}
    {data && !data.configured && <div className="banner sp-setup"><b>Database akun belum dihubungkan.</b> Simpan <code>SADIRA_DB_URL</code> dan <code>SADIRA_DB_SECRET</code> sebagai secret Worker, lalu jalankan migrasi <code>20261219000000_edu_pro.sql</code>. Langkah lengkap ada di <code>docs/EDU-PRO.md</code>.</div>}
    {msg && <p className="ok" role="status">{msg}</p>}
    {data?.configured && <>
      <section className="box"><h3><Icon n="trend" />Langganan aktif</h3>
        <div className="sp-info">{(data.plans || []).map(p => <div key={p.code}><dt>{p.name}</dt><dd className="mono">{data.active?.[p.code] || 0}</dd></div>)}</div>
      </section>
      <section className="box" id="edu-payments"><h3><Icon n="wallet" />Pembayaran Bank Mandiri ({open.filter(o => o.status === 'submitted').length} menunggu verifikasi)</h3>
        <p className="dim">Kode unik Edu 500–999 dan SADIRA 1–499, sehingga nominal kedua produk tidak tertukar di rekening yang sama.</p>
        {open.length > 0 && <div className="fld sp-find"><label htmlFor="edu-find">Cari nominal mutasi, kode tagihan, atau email</label><input id="edu-find" inputMode="search" placeholder="Contoh: 690777 atau EDU-ABC123" value={q} onChange={e => setQ(e.target.value)} /></div>}
        {shown.length ? shown.map(o => <OrderCard key={o.order_id} o={o} onDone={done} />) : <p className="dim">{open.length ? 'Tidak ada tagihan yang cocok.' : 'Tidak ada tagihan terbuka.'}</p>}
        {past.length > 0 && <details className="sp-add"><summary>Riwayat 60 hari ({past.length})</summary>
          <div className="tbl"><table><thead><tr><th>Kode</th><th>Akun</th><th>Paket</th><th>Nominal</th><th>Status</th></tr></thead><tbody>
            {past.map(o => <tr key={o.order_id}><td className="mono">{o.reference}</td><td>{o.email}</td><td>{o.plan_name}</td><td className="mono">{rp(o.total_amount)}</td><td>{ORDER[o.status] || o.status}{o.review_note ? ' · ' + o.review_note : ''}</td></tr>)}
          </tbody></table></div></details>}
        <Grant onDone={done} plans={data.plans || []} />
      </section>
      {(data.recent || []).length > 0 && <section className="box"><h3><Icon n="doc" />Langganan terbaru</h3>
        <div className="tbl"><table><thead><tr><th>Akun</th><th>Paket</th><th>Mulai</th><th>Berakhir</th><th>Sumber</th></tr></thead><tbody>
          {(data.recent || []).map((s, i) => <tr key={i}><td>{s.school_name || s.email}</td><td>{s.plan}</td><td>{fmt(s.starts_at)}</td><td>{fmt(s.ends_at)}</td><td>{s.source === 'grant' ? 'Pilot' + (s.note ? ' · ' + s.note : '') : 'Pembayaran'}</td></tr>)}
        </tbody></table></div></section>}
    </>}
  </>);
}
