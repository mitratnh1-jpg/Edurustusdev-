import { useEffect, useState, type ReactNode } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';
import { Icon } from './icons';
import { EduCosts, EduReports } from './EduCost';
import { EduHealth } from './EduHealth';
import { EduTrial, TrialUser } from './EduTrial';
import { EduLapor } from './EduLapor';
import { aturan, blokir, CentangBlokir, DaftarBlokir } from './Blokir';

type Order = { order_id: string; reference: string; plan_name: string; email: string; school_name: string | null; base_amount: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; review_note: string | null; created_at: string; expires_at: string; verified_at: string | null; submitted_at?: string | null; klaim_lama?: number };
type Sub = { plan: string; email: string | null; school_name: string | null; starts_at: string; ends_at: string; source: string; note: string | null };
type PlanRow = { code: string; name: string; seats: number; kind: string; active: boolean; monthly_price: number; docs_limit: number; storage_mb: number; submissions_month: number; year_price?: number; year_first_price?: number; year_discount_months?: number; year_discount_once?: boolean };
type Audit = { at: string; actor: string; action: string; email?: string | null; school_name?: string | null; detail: Row };
type Metrics = { contracts: number; customers: number; teachers: number; schools: number; seats_capacity: number; seats_used: number; seats_left: number; new_customers_30d: number; revenue_30d: number; revenue_month: number; renewals_30d: number; expiring_14d: number; waiting: number; suspended: number };
type Overview = { configured: boolean; orders?: Order[]; stale?: Order[]; active?: Record<string, number>; recent?: Sub[]; plans?: PlanRow[]; metrics?: Metrics; audit?: Audit[]; version?: number };
type Detail = { user_id: string; email: string; created_at: string; last_sign_in_at: string | null; entitlement: Row; account: { suspended_at: string | null; reason: string | null; actor: string | null } | null;
  subscriptions: { id: number; plan: string; name: string; school_id: string | null; school_name: string | null; starts_at: string; ends_at: string; source: string; actor: string | null; note: string | null }[];
  orders: (Order & { items: { name: string; months: number }[] })[]; schools: { school_id: string; name: string; owner: boolean; capacity: number; seats: string[] | null; invites: string[] | null }[];
  audit: Audit[]; usage?: { docs: number; doc_bytes: number; files: number; file_bytes: number; submissions_month: number }; collectors?: number };

const ORDER: Record<string, string> = { pending: 'Menunggu transfer', submitted: 'Menunggu verifikasi', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa' };
const rp = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const act = (action: string, args: Row) => api('edu', { method: 'POST', json: { action, args } });

function OrderCard({ o, onDone }: { o: Order; onDone: (m: string) => void }) {
  const [curang, setCurang] = useState(false), [note, setNote] = useState(''), [amt, setAmt] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const run = async (action: 'payment_confirm' | 'payment_reject') => {
    const typed = Number(amt.replace(/\D/g, ''));
    if (action === 'payment_confirm' && !typed) { setErr('Ketik nominal yang tertera di mutasi Bank Mandiri.'); return; }
    if (action === 'payment_confirm' && typed !== o.total_amount) { setErr(`Nominal mutasi ${rp(typed)} tidak sama dengan tagihan ${rp(o.total_amount)}. Periksa lagi mutasi atau cari tagihan dengan nominal itu.`); return; }
    if (action === 'payment_confirm' && !confirm(`Konfirmasi ${o.reference} lunas sebesar ${rp(typed)}?`)) return;
    if (action === 'payment_reject' && note.trim().length < 3) { setErr('Isi alasan penolakan agar guru tahu yang perlu diperbaiki.'); return; }
    if (action === 'payment_reject' && curang && note.trim().length < 5) { setErr('Isi alasan minimal 5 karakter untuk memblokir email.'); return; }
    if (action === 'payment_reject' && curang && !confirm(`Tolak ${o.reference} dan blokir ${o.email}? Email ini tidak bisa masuk atau mendaftar lagi sampai blokirnya dibuka admin.`)) return;
    setBusy(true); setErr('');
    try {
      const r = await act(action, action === 'payment_confirm' ? { order_id: o.order_id, expected_total: typed, note } : { order_id: o.order_id, note });
      const pesan = action === 'payment_reject' && curang ? await blokir({ order_id: o.order_id }, note.trim()) : '';
      onDone(action === 'payment_confirm' ? (r?.result?.replayed ? `${o.reference} sudah lunas sebelumnya; masa aktif tidak ditambah dua kali.` : `${o.reference} lunas. ${o.plan_name} aktif untuk ${o.school_name || o.email}.`) : `${o.reference} ditolak. ` + (pesan || 'Akun ini kini hanya memakai batas PRO Gratis, kecuali masih punya paket lain yang aktif.'));
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<article className="sp-card sp-order">
    <div className="sp-head"><div className="sp-who"><b className="mono">{rp(o.total_amount)}</b><span className={'sp-badge sp-' + o.status}>{ORDER[o.status] || o.status}</span>{o.status === 'submitted' && o.submitted_at && Date.now() - Date.parse(o.submitted_at) > 3 * 864e5 && <span className="sp-badge sp-expired">Usang · lapor {fmt(o.submitted_at)}</span>}</div><small className="dim">Dibuat {fmt(o.created_at)}</small></div>
    <dl className="sp-info">
      <div><dt>Kode tagihan</dt><dd className="mono">{o.reference}</dd></div>
      <div><dt>Paket</dt><dd>{o.plan_name}</dd></div>
      <div><dt>Akun</dt><dd>{o.email}{o.school_name ? ` · ${o.school_name}` : ''}</dd></div>
      <div><dt>Isi</dt><dd>{rp(o.base_amount)} + kode unik {o.unique_code}</dd></div>
      <div><dt>Pengirim</dt><dd>{o.sender_name ? `${o.sender_name} · ${o.transfer_date || '—'}` : 'Belum dilaporkan'}</dd></div>
      {o.status === 'pending' && <div><dt>Batas bayar</dt><dd>{fmt(o.expires_at)}</dd></div>}
    </dl>
    {o.status === 'submitted' && !!o.klaim_lama && <p className="err">Akun ini pernah melapor transfer {o.klaim_lama} kali tanpa pembayaran yang disetujui, jadi akses sementara tidak diberikan untuk tagihan ini. Cocokkan mutasi dengan teliti.</p>}
    {o.status === 'expired' && <p className="dim">Tagihan ini kedaluwarsa otomatis 14 hari setelah guru melapor transfer. Kode unik sudah dibebaskan; konfirmasi hanya bila mutasi benar-benar ada.</p>}
    <div className="fld"><label htmlFor={'ea-' + o.order_id}>Nominal di mutasi bank (wajib saat konfirmasi)</label><input id={'ea-' + o.order_id} inputMode="numeric" maxLength={14} value={amt} onChange={e => setAmt(e.target.value)} placeholder="Ketik dari mutasi, contoh 690777" /></div>
    <div className="fld"><label htmlFor={'en-' + o.order_id}>Catatan (wajib saat menolak)</label><input id={'en-' + o.order_id} maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: mutasi 15/12 pukul 09.12" /></div>
    <CentangBlokir id={'ec-' + o.order_id} nilai={curang} ubah={setCurang} />
    {err && <p className="err" role="alert">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={busy || curang} onClick={() => void run('payment_confirm')}><Icon n="check" s={14} />Konfirmasi lunas</button><button className="btn danger" disabled={busy} onClick={() => void run('payment_reject')}>{curang ? 'Tolak dan blokir' : 'Tolak'}</button></div>
  </article>);
}

function Grant({ onDone, plans }: { onDone: (m: string) => void; plans: { code: string; name: string; seats: number }[] }) {
  const [email, setEmail] = useState(''), [plan, setPlan] = useState('guru'), [days, setDays] = useState(30), [note, setNote] = useState(''), [key, setKey] = useState(newKey), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (<details className="sp-add"><summary>Beri paket berbayar tanpa pembayaran (akses admin)</summary>
    <p className="sp-warn">Formulir ini memasang paket berbayar seperti PRO Guru, bukan PRO Gratis. Akun yang pernah memakai paket berbayar tidak bisa kembali ke PRO Gratis. Untuk menyetujui PRO Gratis (free tier), pakai daftar persetujuan di bagian PRO Gratis.</p>
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setErr('');
      try { const r = await act('grant', { email, plan, days, grant_key: key, note }); onDone(r?.result?.replayed ? 'Permintaan ini sudah diproses sebelumnya.' : `Paket ${plans.find(p => p.code === plan)?.name || plan} (akses admin) ${days} hari diberikan ke ${email}.`); setKey(newKey()); setNote(''); setEmail(''); }
      catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <div className="fld"><label htmlFor="eg-mail">Email akun guru</label><input id="eg-mail" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div className="fld"><label htmlFor="eg-plan">Paket</label><select id="eg-plan" value={plan} onChange={e => setPlan(e.target.value)}>{plans.filter(p => p.seats === 1).map(p => <option key={p.code} value={p.code}>{p.name} · {p.code === 'guru' ? 'paket berbayar' : 'lisensi aplikasi'}</option>)}</select></div>
      <div className="fld"><label htmlFor="eg-days">Lama (hari)</label><input id="eg-days" type="number" min={1} max={400} value={days} onChange={e => setDays(Number(e.target.value))} /></div>
      <div className="fld wide"><label htmlFor="eg-note">Alasan</label><input id="eg-note" maxLength={300} minLength={5} required value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: pilot SMPN 1, Januari" /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="btn pri" disabled={busy}>Berikan akses</button></div>
      <p className="dim">Guru harus sudah pernah masuk sekali di halaman Akun. Kunci permintaan mencegah akses ganda bila tombol ditekan dua kali.</p>
    </form>
  </details>);
}

const ACT: Record<string, string> = { order_pending: 'Tagihan dibuat', order_submitted: 'Transfer dilaporkan', order_paid: 'Lunas', order_rejected: 'Ditolak', order_cancelled: 'Dibatalkan', order_expired: 'Kedaluwarsa', grant: 'Akses pilot', extend: 'Perpanjang', revoke: 'Cabut akses', suspend: 'Tangguhkan', unsuspend: 'Buka tangguh', plan_update: 'Ubah paket', trial_cfg: 'Atur PRO Gratis', trial_restore: 'Pulihkan kuota murid', trial_approve: 'PRO Gratis disetujui', trial_reject: 'PRO Gratis ditolak', blokir: 'Email diblokir', buka_blokir: 'Blokir dibuka', diskon_tahun: 'Atur potongan tahunan', seat_add: 'Kursi ditambah', seat_remove: 'Kursi dilepas' };
const STATUS: Record<string, string> = { active: 'Aktif', grace: 'Masa tenggang', none: 'Free' };
const mb = (n: number) => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
const save = (name: string, text: string, type: string) => { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const csv = (rows: Row[]) => { const k = Object.keys(rows[0] || {}); const c = (v: unknown) => { const t = v == null ? '' : String(v); return /[",\n;]/.test(t) || /^[=+\-@]/.test(t) ? '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"' : t; }; return [k.join(','), ...rows.map(r => k.map(x => c(r[x])).join(','))].join('\n'); };
const auditText = (a: Audit) => { const d = a.detail || {}; return [d.plan, d.days ? d.days + ' hari' : '', d.total ? rp(Number(d.total)) : '', d.reference, d.reason, a.action === 'diskon_tahun' && d.after ? `${String((d.after as Row).bulan)} bulan` : d.before && d.after && typeof d.before === 'object' ? `${rp(Number((d.before as Row).monthly_price))} → ${rp(Number((d.after as Row).monthly_price))}` : d.key ? `${d.key}: ${String(d.before ?? '—')} → ${String(d.after)}` : d.amount ? `${String(d.before)} → ${String(d.after)} murid` : ''].filter(Boolean).join(' · '); };

function Kpis({ m }: { m: Metrics }) {
  const k: [string, string, string][] = [
    ['Pelanggan aktif', String(m.customers), `${m.teachers} guru memakai PRO`],
    ['Kontrak aktif', String(m.contracts), `${m.schools} sekolah`],
    ['Kursi sekolah', `${m.seats_used}/${m.seats_capacity}`, `${m.seats_left} kursi tersisa`],
    ['Pelanggan baru', String(m.new_customers_30d), '30 hari terakhir'],
    ['Pendapatan', rp(m.revenue_30d), `Bulan ini ${rp(m.revenue_month)}`],
    ['Perpanjangan', String(m.renewals_30d), `${m.expiring_14d} berakhir ≤ 14 hari`],
    ['Menunggu verifikasi', String(m.waiting), `${m.suspended} akun ditangguhkan`],
  ];
  return <div className="kpis">{k.map(([l, v, s]) => <div className="kpi" key={l}><div className="kh"><small>{l}</small></div><b>{v}</b><span>{s}</span></div>)}</div>;
}

const SUDAH = 'Permintaan ini sudah tercatat sebelumnya, jadi masa aktif tidak ditambah dua kali. Periksa tabel paket di bawah.';
function Act({ label, danger, fields, run }: { label: string; danger?: boolean; fields?: (set: (k: string, v: unknown) => void, v: Row) => ReactNode; run: (v: Row, kunci: string) => Promise<string | null> }) {
  const [kunci, setKunci] = useState(newKey), [v, setV] = useState<Row>({}), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const set = (k: string, x: unknown) => setV(o => ({ ...o, [k]: x }));
  const id = 'a-' + label.replace(/\W+/g, '').toLowerCase();
  return (<details className="sp-add"><summary>{label}</summary>
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setErr('');
      if (String(v.reason || '').trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
      setBusy(true);
      try { const m = await run(v, kunci); if (m !== null) { setV({}); setKunci(newKey()); } } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      {fields?.(set, v)}
      <div className="fld wide"><label htmlFor={id}>Alasan (wajib, tercatat di audit)</label><input id={id} maxLength={300} value={String(v.reason || '')} onChange={e => set('reason', e.target.value)} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className={'btn ' + (danger ? 'danger' : 'pri')} disabled={busy}>{label}</button></div>
    </form>
  </details>);
}

function Customer({ id, plans, onDone, close, row }: { id: string; plans: PlanRow[]; onDone: (m: string) => void; close: () => void; row?: UserRow }) {
  const d = useLoad<{ result: Detail }>(() => act('user_detail', { user_id: id }), [id]);
  const u = d.data?.result, e = u?.entitlement || {};
  const fin = (m: string) => { onDone(m); d.reload(); return m; };
  const single = plans.filter(p => p.seats === 1), multi = plans.filter(p => p.seats > 1);
  const days = (set: (k: string, v: unknown) => void, v: Row, list: PlanRow[]) => <>
    <div className="fld"><label htmlFor={'p-' + id}>Paket</label><select id={'p-' + id} value={String(v.plan || list[0]?.code || '')} onChange={x => set('plan', x.target.value)}>{list.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}</select></div>
    <div className="fld"><label htmlFor={'d-' + id}>Lama (hari)</label><input id={'d-' + id} type="number" min={1} max={400} value={Number(v.days || 30)} onChange={x => set('days', Number(x.target.value))} /></div>
  </>;
  return (<section className="box" aria-live="polite">
    <div className="bar"><h3><Icon n="users" />{u?.email || 'Memuat…'}</h3><button type="button" className="btn" onClick={close} aria-label="Tutup detail"><Icon n="x" s={14} /></button></div>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!u && !d.err && <SkelTable cols={3} rows={3} />}
    {u && <>
      <dl className="sp-info">
        <div><dt>Status</dt><dd>{u.account?.suspended_at ? (e.blocked ? 'Email diblokir · ' : 'Ditangguhkan · ') + (u.account.reason || '') : (STATUS[String(e.status)] || String(e.status)) + (e.provisional ? ' (sementara)' : '')}</dd></div>
        {row && <div><dt>Jenis</dt><dd><Jenis u={row} /></dd></div>}
        <div><dt>Hak akses</dt><dd>{String(e.plan_name || '—')}</dd></div>
        <div><dt>Aktif sampai</dt><dd>{e.valid_until ? fmt(String(e.valid_until)) : '—'}</dd></div>
        <div><dt>Tenggang / hapus data</dt><dd>{e.grace_until ? fmt(String(e.grace_until)) : '—'}{e.delete_at ? ' · hapus ' + fmt(String(e.delete_at)) : ''}</dd></div>
        <div><dt>Aplikasi</dt><dd>{(e.features as string[] || []).filter(f => f !== 'studio').join(', ') || '—'}</dd></div>
        {u.usage && <div><dt>Penyimpanan</dt><dd>{mb(u.usage.doc_bytes + u.usage.file_bytes)} dari {e.storage_mb ? Number(e.storage_mb) / 1024 + ' GB' : '—'} · {u.usage.docs}/{String(e.docs_limit ?? 0)} cadangan · {u.usage.files} berkas</dd></div>}
        {u.usage && <div><dt>Kiriman murid bulan ini</dt><dd>{u.usage.submissions_month} dari {String(e.submissions_month ?? 0)} · {u.collectors || 0} pengumpul</dd></div>}
        <div><dt>Akun dibuat / masuk terakhir</dt><dd>{fmt(u.created_at)} · {u.last_sign_in_at ? fmt(u.last_sign_in_at) : '—'}</dd></div>
      </dl>
      {(e.trial || !u.subscriptions.length) && <TrialUser id={u.user_id} onDone={onDone} />}
      {u.schools.length > 0 && <div className="tbl"><table><thead><tr><th>Sekolah</th><th>Peran</th><th>Kursi</th><th>Guru</th></tr></thead><tbody>
        {u.schools.map(s => <tr key={s.school_id}><td>{s.name}</td><td>{s.owner ? 'Pemilik' : 'Anggota'}</td><td className="mono">{(s.seats || []).length}/{s.capacity}{(s.invites || []).length ? ` + ${(s.invites || []).length} undangan` : ''}</td><td>{(s.seats || []).join(', ')}</td></tr>)}
      </tbody></table></div>}
      <div className="tbl"><table><thead><tr><th>Paket</th><th>Pemegang</th><th>Mulai</th><th>Berakhir</th><th>Sumber</th></tr></thead><tbody>
        {u.subscriptions.length ? u.subscriptions.map(s => <tr key={s.id}><td>{s.name}</td><td>{s.school_name || 'Pribadi'}</td><td>{fmt(s.starts_at)}</td><td>{fmt(s.ends_at)}</td><td>{s.source === 'grant' ? 'Admin' : 'Pembayaran'}{s.note ? ' · ' + s.note : ''}</td></tr>) : <tr><td colSpan={5} className="dim">Belum ada langganan.</td></tr>}
      </tbody></table></div>
      <Act label="Perpanjang akses guru" fields={(set, v) => days(set, v, single)} run={async (v, kunci) => {
        const plan = String(v.plan || single[0]?.code), n = Number(v.days || 30);
        if (!confirm(`Tambah ${n} hari ${plans.find(p => p.code === plan)?.name} untuk ${u.email}?`)) return null;
        const r = await act('extend', { user_id: u.user_id, plan, days: n, reason: v.reason, grant_key: kunci }); return fin(r?.result?.replayed ? SUDAH : `${u.email}: ${plan} diperpanjang ${n} hari.`);
      }} />
      {u.schools.filter(s => s.owner).map(s => <Act key={s.school_id} label={'Perpanjang kontrak ' + s.name} fields={(set, v) => days(set, v, multi)} run={async (v, kunci) => {
        const plan = String(v.plan || multi[0]?.code), n = Number(v.days || 30);
        if (!confirm(`Tambah ${n} hari ${plan} untuk sekolah ${s.name}?`)) return null;
        const r = await act('extend', { school_id: s.school_id, plan, days: n, reason: v.reason, grant_key: kunci }); return fin(r?.result?.replayed ? SUDAH : `${s.name}: diperpanjang ${n} hari.`);
      }} />)}
      <Act label="Cabut akses" danger fields={(set, v) => <div className="fld"><label htmlFor={'r-' + id}>Paket (kosong = semua)</label><select id={'r-' + id} value={String(v.plan || '')} onChange={x => set('plan', x.target.value)}><option value="">Semua paket pribadi</option>{single.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}</select></div>} run={async v => {
        if (!confirm(`Cabut akses ${v.plan || 'semua paket pribadi'} milik ${u.email}? Data tidak dihapus; masuk masa tenggang lalu retensi.`)) return null;
        const r = await act('revoke', { user_id: u.user_id, plan: v.plan || undefined, reason: v.reason }); return fin(`${r?.result?.revoked ?? 0} langganan dicabut untuk ${u.email}.`);
      }} />
      {u.schools.filter(s => s.owner).map(s => <Act key={'r' + s.school_id} label={'Cabut kontrak ' + s.name} danger run={async v => {
        if (!confirm(`Cabut kontrak sekolah ${s.name}? Semua guru di kursinya kehilangan akses PRO.`)) return null;
        const r = await act('revoke', { school_id: s.school_id, reason: v.reason }); return fin(`${s.name}: ${r?.result?.revoked ?? 0} kontrak dicabut.`);
      }} />)}
      {u.account?.suspended_at
        ? <Act label={e.blocked ? 'Buka blokir email' : 'Buka tangguhan'} run={async v => { await act('unsuspend', { user_id: u.user_id, reason: v.reason }); return fin(`${u.email} bisa memakai akunnya lagi.`); }} />
        : <Act label="Tangguhkan akun" danger run={async v => {
          if (!confirm(`Tangguhkan ${u.email}? Akses PRO dan checkout dihentikan; data tetap disimpan sesuai retensi.`)) return null;
          await act('suspend', { user_id: u.user_id, reason: v.reason }); return fin(`${u.email} ditangguhkan.`);
        }} />}
      {!e.blocked && <Act label="Blokir email" danger run={async v => {
        if (!confirm(`Blokir ${u.email}? Email ini tidak bisa masuk atau mendaftar lagi sampai blokirnya dibuka admin. Data tidak dihapus.`)) return null;
        return fin(await blokir({ user_id: u.user_id }, String(v.reason).trim()));
      }} />}
      <div className="foot"><button type="button" className="btn" onClick={() => save(`pelanggan-${u.email.replace(/[^a-z0-9]+/gi, '-')}.json`, JSON.stringify(u, null, 1), 'application/json')}>Ekspor data pelanggan</button></div>
      {u.audit.length > 0 && <details className="sp-add"><summary>Riwayat audit ({u.audit.length})</summary>
        <div className="tbl"><table><thead><tr><th>Waktu</th><th>Tindakan</th><th>Oleh</th><th>Rincian</th></tr></thead><tbody>
          {u.audit.map((a, i) => <tr key={i}><td>{fmt(a.at)}</td><td>{ACT[a.action] || a.action}</td><td>{a.actor}</td><td>{auditText(a)}</td></tr>)}
        </tbody></table></div></details>}
    </>}
  </section>);
}

type UserRow = { user_id: string; email: string; name: string; provider: string; created_at: string; last_sign_in_at: string | null; state: string; plan_name: string | null; valid_until: string | null; classes: number; students: number; paid_total: number; schools: string | null; sadira: string; sadira_free_used: number; tier?: string | null; source?: string | null };
type UserList = { total: number; page: number; limit: number; all: number; counts: Record<string, number>; tiers?: Record<string, number>; rows: UserRow[] };
const STATE: Record<string, string> = { all: 'Semua', pending: 'Menunggu persetujuan', trial: 'PRO Gratis (free tier)', paid: 'Semua paket aktif', guru: 'PRO Guru', sekolah: 'PRO Sekolah', lisensi: 'Lisensi per aplikasi', akses_admin: 'Paket dari admin (tanpa bayar)', ended: 'Paket berakhir', rejected: 'PRO Gratis ditolak', free: 'Free', suspended: 'Ditangguhkan', sadira: 'Guru SADIRA PRO' };
const TIER: Record<string, string> = { gratis: 'PRO Gratis · free tier', guru: 'PRO Guru', sekolah: 'PRO Sekolah', lisensi: 'Lisensi aplikasi' };
const TIERS = ['guru', 'sekolah', 'lisensi', 'akses_admin'];
function Jenis({ u }: { u: UserRow }) {
  if (!u.tier) return <>{STATE[u.state] || u.state}</>;
  return (<span className="sp-chips sp-jenis">
    <span className={'sp-badge sp-tier-' + u.tier}>{TIER[u.tier] || u.tier}</span>
    {u.source === 'bayar' && <span className="sp-badge sp-paid">Berbayar</span>}
    {u.source === 'admin' && <span className="sp-badge sp-src-admin">Akses admin</span>}
  </span>);
}
const SADIRA: Record<string, string> = { active: 'Aktif', pending: 'Menunggu verifikasi', rejected: 'Ditolak', suspended: 'Ditangguhkan', admin: 'Admin Pusat', none: '—' };
const users = (action: 'list' | 'export', args: Row) => api('edu/users', { method: 'POST', json: { action, args } });

function Customers({ plans, onDone }: { plans: PlanRow[]; onDone: (m: string) => void }) {
  const [q, setQ] = useState(''), [state, setState] = useState('all'), [page, setPage] = useState(0), [data, setData] = useState<UserList | null>(null);
  const [sel, setSel] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const load = async (st = state, pg = page, text = q) => {
    setErr(''); setBusy(true);
    try { const r = await users('list', { q: text.trim(), state: st, page: pg }); setData(r?.result || null); setState(st); setPage(pg); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  const exp = async (kind: 'users' | 'customers') => {
    setBusy(true); setErr('');
    try {
      const r = kind === 'users' ? await users('export', {}) : await act('customers_export', {});
      const rows: Row[] = r?.result || [];
      if (!rows.length) setErr(kind === 'users' ? 'Belum ada pengguna.' : 'Belum ada pelanggan.');
      else save(`${kind === 'users' ? 'pengguna' : 'pelanggan'}-edu-${new Date().toISOString().slice(0, 10)}.csv`, '\ufeff' + csv(rows), 'text/csv');
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  useEffect(() => { void load('all', 0, ''); }, []);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (<section className="box" id="edu-customers"><h3><Icon n="users" />Pelanggan dan pengguna</h3>
    <p className="dim">Semua akun yang pernah masuk. Kolom Jenis membedakan PRO Gratis (free tier), PRO Guru, PRO Sekolah, dan lisensi per aplikasi, beserta sumbernya: Berbayar (lunas lewat tagihan) atau Akses admin (diberikan admin tanpa bayar). Buka Detail untuk riwayat tagihan, kontrak, kuota, persetujuan, dan tindakan admin.</p>
    <form className="form" onSubmit={e => { e.preventDefault(); void load(state, 0); }}>
      <div className="fld wide"><label htmlFor="cu-q">Cari email, nama guru, atau nama sekolah</label><input id="cu-q" inputMode="search" maxLength={100} value={q} onChange={e => setQ(e.target.value)} placeholder="Kosongkan untuk menampilkan semua" /></div>
      <div className="fld"><label htmlFor="cu-st">Status</label><select id="cu-st" value={state} onChange={e => void load(e.target.value, 0)}>{Object.entries(STATE).map(([k, v]) => <option key={k} value={k}>{TIERS.includes(k) ? '\u00a0\u00a0· ' : ''}{v}{data && k === 'all' ? ` (${data.all})` : data && TIERS.includes(k) ? ` (${data.tiers?.[k] || 0})` : data && k !== 'sadira' ? ` (${data.counts[k] || 0})` : ''}</option>)}</select></div>
      <div className="foot"><button className="btn pri" disabled={busy}>Cari</button>
        <button type="button" className="btn" disabled={busy} onClick={() => void exp('users')}>Ekspor semua pengguna (CSV)</button>
        <button type="button" className="btn" disabled={busy} onClick={() => void exp('customers')}>Ekspor pelanggan berbayar (CSV)</button></div>
    </form>
    {err && <p className="err" role="alert">{err}</p>}
    {data && (data.rows.length ? <>
      <p className="dim" aria-live="polite">{data.total} akun · halaman {data.page + 1} dari {pages}</p>
      <div className="tbl"><table><thead><tr><th>Akun</th><th>Jenis</th><th>Paket</th><th>Hadir</th><th>SADIRA PRO</th><th>Bayar</th><th>Masuk terakhir</th><th><span className="sr-only">Buka</span></th></tr></thead><tbody>
        {data.rows.map(u => <tr key={u.user_id}>
          <td><b>{u.email}</b>{u.name && <><br /><span className="dim">{u.name}</span></>}<br /><span className="dim">{u.provider === 'google' ? 'Google' : 'Email'} · daftar {fmt(u.created_at)}{u.schools ? ' · ' + u.schools : ''}</span></td>
          <td><Jenis u={u} /></td>
          <td>{u.plan_name || '—'}{u.valid_until && <><br /><span className="dim">sampai {fmt(u.valid_until)}</span></>}</td>
          <td className="mono">{u.classes} kelas · {u.students} murid</td>
          <td>{SADIRA[u.sadira] || u.sadira}{u.sadira_free_used > 0 && <><br /><span className="dim">sesi gratis terpakai</span></>}</td>
          <td className="mono">{rp(u.paid_total)}</td>
          <td>{u.last_sign_in_at ? fmt(u.last_sign_in_at) : '—'}</td>
          <td><button type="button" className="btn" onClick={() => setSel(u.user_id)}>Detail</button></td>
        </tr>)}
      </tbody></table></div>
      {pages > 1 && <div className="foot"><button type="button" className="btn" disabled={busy || page === 0} onClick={() => void load(state, page - 1)}>Sebelumnya</button><button type="button" className="btn" disabled={busy || page + 1 >= pages} onClick={() => void load(state, page + 1)}>Berikutnya</button></div>}
    </> : <p className="dim">Tidak ada akun yang cocok.</p>)}
    {sel && <Customer key={sel} id={sel} row={data?.rows.find(r => r.user_id === sel)} plans={plans} onDone={m => { onDone(m); void load(); }} close={() => setSel('')} />}
  </section>);
}

type Tahun = { bulan: number; sekali: number };
function PotonganTahun({ kini, ubah }: { kini: Tahun | null; ubah: (t: Tahun, m: string) => void }) {
  const [bulan, setBulan] = useState<number | null>(null), [sekali, setSekali] = useState<number | null>(null), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const b = bulan ?? kini?.bulan ?? 1, s = sekali ?? kini?.sekali ?? 1;
  return (<details className="sp-add"><summary>Potongan pembayaran 12 bulan{kini ? `: ${kini.bulan ? `${kini.bulan} bulan${kini.sekali ? ', satu kali per akun' : ', setiap pembayaran'}` : 'tidak ada'}` : ''}</summary>
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setErr('');
      if (!Number.isInteger(b) || b < 0 || b > 6) { setErr('Isi 0 sampai 6 bulan.'); return; }
      if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
      if (!confirm(`Pembayaran 12 bulan dihitung ${12 - b} kali harga bulanan${s ? ' untuk pembayaran tahunan pertama setiap akun' : ' setiap kali'}. Simpan?`)) return;
      setBusy(true);
      try { await aturan('diskon_tahun', { bulan: b, sekali: s, reason: why.trim() }); setWhy(''); ubah({ bulan: b, sekali: s }, 'Potongan pembayaran 12 bulan diperbarui.'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <p className="wide dim">Harga 12 bulan selalu 12 kali harga bulanan, lalu dikurangi potongan ini. Tagihan yang sudah dibuat tidak berubah.</p>
      <div className="fld"><label htmlFor="pt-bulan">Potongan (kali harga bulanan)</label><input id="pt-bulan" type="number" min={0} max={6} value={b} onChange={e => setBulan(Number(e.target.value))} /></div>
      <div className="fld"><label htmlFor="pt-sekali">Berlaku</label><select id="pt-sekali" value={s} onChange={e => setSekali(Number(e.target.value))}><option value={1}>Satu kali per akun</option><option value={0}>Setiap pembayaran 12 bulan</option></select></div>
      <div className="fld wide"><label htmlFor="pt-why">Alasan (wajib, tercatat di audit)</label><input id="pt-why" maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="btn danger" disabled={busy}>Simpan potongan</button></div>
    </form>
  </details>);
}

function Plans({ plans, onDone }: { plans: PlanRow[]; onDone: (m: string) => void }) {
  const [ed, setEd] = useState<string>(''), [v, setV] = useState<Row>({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const p = plans.find(x => x.code === ed);
  const [tahun, setTahun] = useState<Tahun | null>(null);
  useEffect(() => { void fetch('/api/edu/plans', { cache: 'no-store' }).then(r => r.json()).then(d => { const x = d?.plans?.[0]; if (x && x.year_discount_months !== undefined) setTahun({ bulan: Number(x.year_discount_months), sekali: x.year_discount_once ? 1 : 0 }); }).catch(() => undefined); }, []);
  const num = (k: keyof PlanRow, label: string, min: number, max: number, step = 1) => <div className="fld"><label htmlFor={'pe-' + k}>{label}</label><input id={'pe-' + k} type="number" min={min} max={max} step={step} value={Number(v[k] ?? p?.[k] ?? 0)} onChange={e => setV(o => ({ ...o, [k]: Number(e.target.value) }))} /></div>;
  return (<section className="box" id="edu-plans"><h3><Icon n="tag" />Produk dan harga</h3>
    <p className="dim">Harga di katalog tersimpan di cache paling lama 5 menit; checkout selalu memakai harga database saat itu. Tagihan yang sudah dibuat tidak berubah. Setiap perubahan dicatat sebelum/sesudah.</p>
    <div className="tbl"><table><thead><tr><th>Paket</th><th>Jenis</th><th>Bulanan</th><th>12 bulan</th><th>Kuota</th><th>Dijual</th><th><span className="sr-only">Ubah</span></th></tr></thead><tbody>
      {plans.map(x => <tr key={x.code}><td>{x.name}</td><td>{x.kind === 'app' ? 'Lisensi aplikasi' : x.seats > 1 ? `Terintegrasi · ${x.seats} kursi` : 'Terintegrasi'}</td><td className="mono">{rp(x.monthly_price)}</td><td className="mono">{tahun ? rp(x.monthly_price * (12 - tahun.bulan)) : '—'}{tahun && tahun.bulan > 0 && tahun.sekali === 1 && <><br /><span className="dim">lalu {rp(x.monthly_price * 12)}</span></>}</td><td>{x.docs_limit} cadangan · {x.storage_mb} MB · {x.submissions_month} kiriman</td><td>{x.active ? 'Ya' : 'Tidak'}</td><td><button type="button" className="btn danger" onClick={() => { setEd(x.code); setV({}); setErr(''); }}>Ubah</button></td></tr>)}
    </tbody></table></div>
    <PotonganTahun kini={tahun} ubah={(t, m) => { setTahun(t); onDone(m); }} />
    {p && <form className="form" onSubmit={async e => {
      e.preventDefault(); setErr('');
      const next = { ...v }; const changes = Object.entries(next).filter(([k, x]) => k !== 'reason' && x !== (p as unknown as Row)[k]);
      if (!changes.length) { setErr('Belum ada perubahan.'); return; }
      if (String(v.reason || '').trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
      if (!confirm(`Simpan perubahan ${p.name}?\n` + changes.map(([k, x]) => `${k}: ${String((p as unknown as Row)[k])} → ${String(x)}`).join('\n'))) return;
      setBusy(true);
      try { await act('plan_update', { code: p.code, expected_price: p.monthly_price, ...Object.fromEntries(changes), reason: v.reason }); setEd(''); onDone(`${p.name} diperbarui.`); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <p className="wide"><b>{p.name}</b></p>
      {num('monthly_price', 'Harga bulanan (Rp, kelipatan 1.000)', 1000, 100000000, 1000)}
      {num('docs_limit', 'Batas cadangan', 0, 1000)}
      {num('storage_mb', 'Penyimpanan (MB)', 0, 20480)}
      {num('submissions_month', 'Kiriman murid/bulan', 0, 100000)}
      <div className="fld"><label htmlFor="pe-active">Status jual</label><select id="pe-active" value={String(v.active ?? p.active)} onChange={e => setV(o => ({ ...o, active: e.target.value === 'true' }))}><option value="true">Dijual</option><option value="false">Tidak dijual</option></select></div>
      <div className="fld wide"><label htmlFor="pe-reason">Alasan perubahan</label><input id="pe-reason" maxLength={300} value={String(v.reason || '')} onChange={e => setV(o => ({ ...o, reason: e.target.value }))} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="btn danger" disabled={busy}>Simpan perubahan</button><button type="button" className="btn" onClick={() => setEd('')}>Batal</button></div>
    </form>}
  </section>);
}

export default function EduPro({ onChange }: { onChange: () => void }) {
  const d = useLoad<Overview>(() => api('edu'), []);
  const [msg, setMsg] = useState(''), [q, setQ] = useState(''), [who, setWho] = useState('');
  const done = (m: string) => { setMsg(m); d.reload(); onChange(); };
  const data = d.data;
  const open = (data?.orders || []).filter(o => o.status === 'pending' || o.status === 'submitted');
  const usang = (data?.stale || []).filter(o => o.status === 'expired');
  const past = (data?.orders || []).filter(o => o.status !== 'pending' && o.status !== 'submitted' && !usang.some(u => u.order_id === o.order_id));
  const digits = q.replace(/\D/g, ''), key = q.trim().toUpperCase();
  const shown = q.trim() ? open.filter(o => (digits && String(o.total_amount).includes(digits)) || o.reference.includes(key) || o.email.includes(q.trim().toLowerCase())) : open;
  return (<>
    <div className="bar"><h1>Edu PRO</h1><a className="btn" href="/akun/" target="_blank" rel="noopener noreferrer">Lihat halaman Akun<Icon n="ext" s={14} /></a></div>
    <p className="dim">Paket langganan Rutusdev Edu (Paket PRO Terintegrasi, Lisensi PRO per Aplikasi, dan paket sekolah). Satu tagihan bisa berisi beberapa paket. Akun guru sama dengan Hadir dan SADIRA PRO. Setiap konfirmasi dicatat atas email Anda dan langsung mengaktifkan paket.</p>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!data && !d.err && <><SkelStats n={4} /><SkelTable cols={4} rows={4} /></>}
    {data && !data.configured && <div className="banner sp-setup"><b>Database akun belum dihubungkan.</b> Simpan <code>SADIRA_DB_URL</code> dan <code>SADIRA_DB_SECRET</code> sebagai secret Worker, lalu jalankan migrasi <code>20261219000000_edu_pro.sql</code>. Langkah lengkap ada di <code>docs/EDU-PRO.md</code>.</div>}
    {msg && <p className="ok" role="status">{msg}</p>}
    {data?.configured && <>
      <section className="box"><h3><Icon n="trend" />Ringkasan bisnis</h3>
        {data.metrics && <Kpis m={data.metrics} />}
        <details className="sp-add"><summary>Kontrak aktif per paket</summary>
          <div className="sp-info">{(data.plans || []).map(p => <div key={p.code}><dt>{p.name}</dt><dd className="mono">{data.active?.[p.code] || 0}</dd></div>)}</div></details>
      </section>
      <section className="box" id="edu-payments"><h3><Icon n="wallet" />Pembayaran Bank Mandiri ({open.filter(o => o.status === 'submitted').length} menunggu verifikasi)</h3>
        <p className="dim">Kode unik Edu 500–999 dan SADIRA 1–499, sehingga nominal kedua produk tidak tertukar di rekening yang sama.</p>
        {open.length > 0 && <div className="fld sp-find"><label htmlFor="edu-find">Cari nominal mutasi, kode tagihan, atau email</label><input id="edu-find" inputMode="search" placeholder="Contoh: 690777 atau EDU-ABC123" value={q} onChange={e => setQ(e.target.value)} /></div>}
        {shown.length ? shown.map(o => <OrderCard key={o.order_id} o={o} onDone={done} />) : <p className="dim">{open.length ? 'Tidak ada tagihan yang cocok.' : 'Tidak ada tagihan terbuka.'}</p>}
        {usang.length > 0 && <details className="sp-add" open><summary>Tagihan usang: dilapor transfer, kedaluwarsa otomatis ({usang.length})</summary>
          <p className="dim">Guru sudah melapor transfer, tetapi tagihan tidak diverifikasi dalam 14 hari sehingga kedaluwarsa dan kode unik dibebaskan. Cocokkan dengan mutasi lalu konfirmasi atau tolak. Tagihan yang belum diverifikasi lebih dari 3 hari ditandai "Usang" di daftar atas.</p>
          {usang.map(o => <OrderCard key={'st-' + o.order_id} o={o} onDone={done} />)}</details>}
        {past.length > 0 && <details className="sp-add"><summary>Riwayat 60 hari ({past.length})</summary>
          <div className="tbl"><table><thead><tr><th>Kode</th><th>Akun</th><th>Paket</th><th>Nominal</th><th>Status</th></tr></thead><tbody>
            {past.map(o => <tr key={o.order_id}><td className="mono">{o.reference}</td><td>{o.email}</td><td>{o.plan_name}</td><td className="mono">{rp(o.total_amount)}</td><td>{ORDER[o.status] || o.status}{o.review_note ? ' · ' + o.review_note : ''}</td></tr>)}
          </tbody></table></div></details>}
        <Grant onDone={done} plans={(data.plans || []).filter(p => p.active)} />
      </section>
      <Customers plans={data.plans || []} onDone={done} />
      <Plans plans={data.plans || []} onDone={done} />
      <EduTrial onDone={done} />
      <DaftarBlokir onDone={done} />
      <EduLapor onDone={done} />
      <EduHealth />
      <EduReports />
      <EduCosts plans={data.plans || []} teachers={data.metrics?.teachers || 0} openUser={setWho} />
      {who && <Customer key={who} id={who} plans={data.plans || []} onDone={done} close={() => setWho('')} />}
      {(data.audit || []).length > 0 && <section className="box"><h3><Icon n="shield" />Audit terbaru</h3>
        <div className="tbl"><table><thead><tr><th>Waktu</th><th>Tindakan</th><th>Akun</th><th>Oleh</th><th>Rincian</th></tr></thead><tbody>
          {(data.audit || []).map((a, i) => <tr key={i}><td>{fmt(a.at)}</td><td>{ACT[a.action] || a.action}</td><td>{a.school_name || a.email || '—'}</td><td>{a.actor}</td><td>{auditText(a)}</td></tr>)}
        </tbody></table></div></section>}
      {(data.recent || []).length > 0 && <section className="box"><h3><Icon n="doc" />Langganan terbaru</h3>
        <div className="tbl"><table><thead><tr><th>Akun</th><th>Paket</th><th>Mulai</th><th>Berakhir</th><th>Sumber</th></tr></thead><tbody>
          {(data.recent || []).map((s, i) => <tr key={i}><td>{s.school_name || s.email}</td><td>{s.plan}</td><td>{fmt(s.starts_at)}</td><td>{fmt(s.ends_at)}</td><td>{s.source === 'grant' ? 'Pilot' + (s.note ? ' · ' + s.note : '') : 'Pembayaran'}</td></tr>)}
        </tbody></table></div></section>}
    </>}
  </>);
}
