import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';
import { Icon } from './icons';
import { EduCosts, EduReports } from './EduCost';
import { EduHealth } from './EduHealth';
import { EduKeamanan } from './EduKeamanan';
import { EduKeaktifan } from './EduKeaktifan';
import { EduTrial, TrialUser } from './EduTrial';
import { aturan, blokir, DaftarBlokir } from './Blokir';
import { Baris, Kotak, Lipat } from './EduBagian';
import { EduTindakan, type UserList, type UserRow } from './EduTindakan';
import { act, Grant, newKey, ORDER, OrderCard, rp, type Order } from './EduTagihan';

type Sub = { plan: string; email: string | null; school_name: string | null; starts_at: string; ends_at: string; source: string; note: string | null };
type PlanRow = { code: string; name: string; seats: number; kind: string; active: boolean; monthly_price: number; docs_limit: number; storage_mb: number; submissions_month: number; year_price?: number; year_first_price?: number; year_discount_months?: number; year_discount_once?: boolean };
type Audit = { at: string; actor: string; action: string; email?: string | null; school_name?: string | null; detail: Row };
type Metrics = { contracts: number; customers: number; teachers: number; schools: number; seats_capacity: number; seats_used: number; seats_left: number; new_customers_30d: number; revenue_30d: number; revenue_month: number; renewals_30d: number; expiring_14d: number; waiting: number; suspended: number };
type Overview = { configured: boolean; orders?: Order[]; stale?: Order[]; active?: Record<string, number>; recent?: Sub[]; plans?: PlanRow[]; metrics?: Metrics; audit?: Audit[]; version?: number };
type Detail = { user_id: string; email: string; created_at: string; last_sign_in_at: string | null; entitlement: Row; account: { suspended_at: string | null; reason: string | null; actor: string | null } | null;
  subscriptions: { id: number; plan: string; name: string; school_id: string | null; school_name: string | null; starts_at: string; ends_at: string; source: string; actor: string | null; note: string | null }[];
  orders: (Order & { items: { name: string; months: number }[] })[]; schools: { school_id: string; name: string; owner: boolean; capacity: number; seats: string[] | null; invites: string[] | null }[];
  audit: Audit[]; usage?: { docs: number; doc_bytes: number; files: number; file_bytes: number; submissions_month: number }; collectors?: number };

const ACT: Record<string, string> = { email_tandai: 'Tandai email ajakan', email_batal: 'Batalkan tanda email', email_tolak: 'Jangan dikirimi email', email_terima: 'Boleh dikirimi email', order_pending: 'Tagihan dibuat', order_submitted: 'Transfer dilaporkan', order_paid: 'Lunas', order_rejected: 'Ditolak', order_cancelled: 'Dibatalkan', order_expired: 'Kedaluwarsa', grant: 'Akses pilot', extend: 'Perpanjang', revoke: 'Cabut akses', suspend: 'Tangguhkan', unsuspend: 'Buka tangguh', plan_update: 'Ubah paket', trial_cfg: 'Atur PRO Gratis', trial_restore: 'Pulihkan kuota murid', trial_approve: 'PRO Gratis disetujui', trial_reject: 'PRO Gratis ditolak', blokir: 'Email diblokir', buka_blokir: 'Blokir dibuka', diskon_tahun: 'Atur potongan tahunan', seat_add: 'Kursi ditambah', seat_remove: 'Kursi dilepas' };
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

function Customer({ id, plans, onDone, close, row, kabar }: { id: string; plans: PlanRow[]; onDone: (m: string) => void; close: () => void; row?: UserRow; kabar: string }) {
  const lembar = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = lembar.current; if (el && !el.open) el.showModal(); }, []);
  const d = useLoad<{ result: Detail }>(() => act('user_detail', { user_id: id }), [id]);
  const u = d.data?.result, e = u?.entitlement || {};
  const fin = (m: string) => { onDone(m); d.reload(); return m; };
  const single = plans.filter(p => p.seats === 1), multi = plans.filter(p => p.seats > 1);
  const days = (set: (k: string, v: unknown) => void, v: Row, list: PlanRow[]) => <>
    <div className="fld"><label htmlFor={'p-' + id}>Paket</label><select id={'p-' + id} value={String(v.plan || list[0]?.code || '')} onChange={x => set('plan', x.target.value)}>{list.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}</select></div>
    <div className="fld"><label htmlFor={'d-' + id}>Lama (hari)</label><input id={'d-' + id} type="number" min={1} max={400} value={Number(v.days || 30)} onChange={x => set('days', Number(x.target.value))} /></div>
  </>;
  return (<dialog ref={lembar} className="pro-lembar" aria-labelledby="pro-lembar-j" onClose={close}>
    <div className="pro-kepala"><h2 id="pro-lembar-j">{u?.email || row?.email || 'Memuat…'}</h2><button type="button" className="btn keluar" onClick={() => lembar.current?.close()}><Icon n="x" s={14} />Tutup</button></div>
    {kabar && <p className="ok" role="status">{kabar}</p>}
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
        {row && <div><dt>Hadir</dt><dd>{row.classes} kelas · {row.students} murid</dd></div>}
        {row && <div><dt>SADIRA PRO</dt><dd>{SADIRA[row.sadira] || row.sadira}{row.sadira_free_used > 0 ? ' · sesi gratis terpakai' : ''}</dd></div>}
        {row && <div><dt>Total bayar</dt><dd>{rp(row.paid_total)}</dd></div>}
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
  </dialog>);
}

const STATE: Record<string, string> = { all: 'Semua', pending: 'Menunggu persetujuan', trial: 'PRO Gratis (free tier)', paid: 'Semua paket aktif', guru: 'PRO Guru', sekolah: 'PRO Sekolah', lisensi: 'Lisensi per aplikasi', akses_admin: 'Paket dari admin (tanpa bayar)', ended: 'Paket berakhir', rejected: 'PRO Gratis ditolak', free: 'Free', suspended: 'Ditangguhkan', sadira: 'Guru SADIRA PRO' };
const TIER: Record<string, string> = { gratis: 'PRO Gratis · free tier', guru: 'PRO Guru', sekolah: 'PRO Sekolah', lisensi: 'Lisensi aplikasi' };
const TIERS = ['guru', 'sekolah', 'lisensi', 'akses_admin'];
function Jenis({ u }: { u: UserRow }) {
  if (!u.tier) return <span className={u.state === 'pending' ? 'tunggu' : undefined}>{STATE[u.state] || u.state}</span>;
  return (<span className="sp-chips sp-jenis">
    <span className={'sp-badge sp-tier-' + u.tier}>{TIER[u.tier] || u.tier}</span>
    {u.source === 'bayar' && <span className="sp-badge sp-paid">Berbayar</span>}
    {u.source === 'admin' && <span className="sp-badge sp-src-admin">Akses admin</span>}
  </span>);
}
const SADIRA: Record<string, string> = { active: 'Aktif', pending: 'Menunggu verifikasi', rejected: 'Ditolak', suspended: 'Ditangguhkan', admin: 'Admin Pusat', none: '—' };
const users = (action: 'list' | 'export', args: Row) => api('edu/users', { method: 'POST', json: { action, args } });

function Customers({ segar, lihat }: { segar: number; lihat: (u: UserRow) => void }) {
  const [q, setQ] = useState(''), [state, setState] = useState('all'), [page, setPage] = useState(0), [data, setData] = useState<UserList | null>(null);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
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
  useEffect(() => { void load(); }, [segar]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  return (<Kotak id="edu-customers" judul="Semua pengguna">
    <form className="pro-cari" onSubmit={e => { e.preventDefault(); void load(state, 0); }}>
      <div className="fld"><label htmlFor="cu-q">Cari email, nama, atau sekolah</label><input id="cu-q" type="search" maxLength={100} value={q} onChange={e => setQ(e.target.value)} /></div>
      <div className="fld"><label htmlFor="cu-st">Status</label><select id="cu-st" value={state} onChange={e => void load(e.target.value, 0)}>{Object.entries(STATE).map(([k, v]) => <option key={k} value={k}>{TIERS.includes(k) ? '\u00a0\u00a0· ' : ''}{v}{data && k === 'all' ? ` (${data.all})` : data && TIERS.includes(k) ? ` (${data.tiers?.[k] || 0})` : data && k !== 'sadira' ? ` (${data.counts[k] || 0})` : ''}</option>)}</select></div>
      <button className="btn pri" disabled={busy}>Cari</button>
    </form>
    {err && <p className="err pro-pesan" role="alert">{err}</p>}
    {!data && !err && <div className="pro-pesan"><SkelTable cols={3} rows={4} /></div>}
    {data && (data.rows.length ? <>
      <p className="dim pro-pesan" aria-live="polite">{data.total} akun, terbaru lebih dulu{pages > 1 ? `. Halaman ${data.page + 1} dari ${pages}` : ''}</p>
      <ul className="pro-daftar">{data.rows.map(u => <Baris key={u.user_id} judul={u.name || u.email} rinci={[u.name ? u.email : '', u.sekolah ? `Mengajar di ${u.sekolah}` : '', `${u.provider === 'google' ? 'Google' : 'Tautan email'}, daftar ${fmt(u.created_at)}${u.schools ? `. ${u.schools}` : ''}`, `Masuk terakhir ${u.last_sign_in_at ? fmt(u.last_sign_in_at) : 'belum pernah'}. Hadir ${u.classes} kelas, ${u.students} murid`]}
        status={<><Jenis u={u} />{u.plan_name && u.valid_until && <small>{u.plan_name} sampai {fmt(u.valid_until)}</small>}</>}
        aksi={<button type="button" className="btn" aria-label={'Detail ' + u.email} onClick={() => lihat(u)}>Detail</button>} />)}</ul>
      {pages > 1 && <div className="foot pro-pesan"><button type="button" className="btn" disabled={busy || page === 0} onClick={() => void load(state, page - 1)}>Sebelumnya</button><button type="button" className="btn" disabled={busy || page + 1 >= pages} onClick={() => void load(state, page + 1)}>Berikutnya</button></div>}
    </> : <p className="dim pro-pesan">Tidak ada akun yang cocok.</p>)}
    <div className="pro-pesan pro-ekspor"><span className="dim">Ekspor CSV:</span><button type="button" className="btn" disabled={busy} onClick={() => void exp('users')}>Semua pengguna</button><button type="button" className="btn" disabled={busy} onClick={() => void exp('customers')}>Pelanggan berbayar</button></div>
  </Kotak>);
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
    <p className="dim">Harga baru tampil di katalog paling lama 5 menit. Tagihan yang sudah dibuat tidak berubah.</p>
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

const MENU: [string, string][] = [['tindakan', 'Perlu tindakan'], ['pengguna', 'Pengguna'], ['pembayaran', 'Pembayaran'], ['paket', 'Paket dan kuota'], ['laporan', 'Laporan']];
const baca = () => { const [, , a = '', b = ''] = location.hash.split('/'); return [MENU.some(m => m[0] === a) ? a : 'tindakan', b]; };

function Pembayaran({ data, usang, onDone }: { data: Overview; usang: Order[]; onDone: (m: string) => void }) {
  const [q, setQ] = useState('');
  const semua = data.orders || [], open = semua.filter(o => o.status === 'pending' || o.status === 'submitted').sort((a, b) => Number(b.status === 'submitted') - Number(a.status === 'submitted'));
  const past = semua.filter(o => o.status !== 'pending' && o.status !== 'submitted' && !usang.some(u => u.order_id === o.order_id)), recent = data.recent || [];
  const digits = q.replace(/\D/g, ''), key = q.trim().toUpperCase();
  const cocok = (o: Order) => !q.trim() || (!!digits && String(o.total_amount).includes(digits)) || o.reference.includes(key) || o.email.includes(q.trim().toLowerCase());
  const shown = open.filter(cocok), lama = usang.filter(cocok);
  return (<>
    <section className="box" id="edu-payments"><h3><Icon n="wallet" />Tagihan terbuka</h3>
      <div className="fld sp-find"><label htmlFor="edu-find">Cari nominal mutasi, kode tagihan, atau email</label><input id="edu-find" type="search" placeholder="Contoh: 690777 atau EDU-ABC123" value={q} onChange={e => setQ(e.target.value)} /></div>
      <p className="dim note">Transfer ke rekening Bank Mandiri. Kode unik Edu 500–999, SADIRA 1–499.</p>
      {shown.length ? shown.map(o => <OrderCard key={o.order_id} o={o} onDone={onDone} />) : <p className="dim">{open.length ? 'Tidak ada tagihan yang cocok.' : 'Tidak ada tagihan terbuka.'}</p>}
    </section>
    {lama.length > 0 && <Lipat ikon="alert" judul="Dilapor transfer, tetapi kedaluwarsa" jumlah={lama.length} buka>
      <p className="dim">Guru sudah melapor transfer, tetapi tagihan tidak diverifikasi dalam 14 hari. Cocokkan dengan mutasi, lalu konfirmasi atau tolak.</p>
      {lama.map(o => <OrderCard key={'st-' + o.order_id} o={o} onDone={onDone} />)}</Lipat>}
    <Grant onDone={onDone} plans={(data.plans || []).filter(p => p.active)} />
    <Lipat ikon="history" judul="Riwayat 60 hari">
      {past.length ? <div className="tbl"><table><thead><tr><th>Kode</th><th>Akun</th><th>Paket</th><th>Nominal</th><th>Status</th></tr></thead><tbody>
        {past.map(o => <tr key={o.order_id}><td className="mono">{o.reference}</td><td>{o.email}</td><td>{o.plan_name}</td><td className="mono">{rp(o.total_amount)}</td><td>{ORDER[o.status] || o.status}{o.review_note ? ' · ' + o.review_note : ''}</td></tr>)}
      </tbody></table></div> : <p className="dim">Belum ada riwayat.</p>}</Lipat>
    <Lipat ikon="doc" judul="Langganan terbaru">
      {recent.length ? <div className="tbl"><table><thead><tr><th>Akun</th><th>Paket</th><th>Mulai</th><th>Berakhir</th><th>Sumber</th></tr></thead><tbody>
        {recent.map((s, i) => <tr key={i}><td>{s.school_name || s.email}</td><td>{s.plan}</td><td>{fmt(s.starts_at)}</td><td>{fmt(s.ends_at)}</td><td>{s.source === 'grant' ? 'Pilot' + (s.note ? ' · ' + s.note : '') : 'Pembayaran'}</td></tr>)}
      </tbody></table></div> : <p className="dim">Belum ada langganan.</p>}</Lipat>
  </>);
}

function Laporan({ data, bagian, lihat }: { data: Overview; bagian: string; lihat: (id: string) => void }) {
  const audit = data.audit || [];
  return (<>
    <section className="box"><h3><Icon n="trend" />Ringkasan bisnis</h3>
      {data.metrics && <Kpis m={data.metrics} />}
      <details className="sp-add"><summary>Kontrak aktif per paket</summary>
        <dl className="sp-info">{(data.plans || []).map(p => <div key={p.code}><dt>{p.name}</dt><dd className="mono">{data.active?.[p.code] || 0}</dd></div>)}</dl></details>
    </section>
    <Lipat ikon="trend" judul="Pendapatan dan retensi"><EduReports /></Lipat>
    <Lipat ikon="wallet" judul="Biaya operasional"><EduCosts plans={data.plans || []} teachers={data.metrics?.teachers || 0} openUser={lihat} /></Lipat>
    <Lipat ikon="cpu" judul="Kesehatan server" buka={bagian === 'server'}><EduHealth /></Lipat>
    <Lipat ikon="shield" judul="Keamanan" buka={bagian === 'keamanan'}><EduKeamanan /></Lipat>
    <Lipat ikon="shield" judul="Audit terbaru">
      {audit.length ? <div className="tbl"><table><thead><tr><th>Waktu</th><th>Tindakan</th><th>Akun</th><th>Oleh</th><th>Rincian</th></tr></thead><tbody>
        {audit.map((a, i) => <tr key={i}><td>{fmt(a.at)}</td><td>{ACT[a.action] || a.action}</td><td>{a.school_name || a.email || '—'}</td><td>{a.actor}</td><td>{auditText(a)}</td></tr>)}
      </tbody></table></div> : <p className="dim">Belum ada catatan.</p>}</Lipat>
  </>);
}

export default function EduPro({ onChange, tunggu, laporan }: { onChange: () => void; tunggu: number; laporan: number }) {
  const d = useLoad<Overview>(() => api('edu'), []);
  const [[tab, bagian], setTab] = useState(baca), [segar, setSegar] = useState(0), [msg, setMsg] = useState(''), [who, setWho] = useState<{ id: string; row?: UserRow } | null>(null);
  const muat = () => { d.reload(); setSegar(n => n + 1); };
  const done = (m: string) => { setMsg(m); muat(); onChange(); };
  const buka = (x: { id: string; row?: UserRow }) => { setMsg(''); setWho(x); };
  useEffect(() => { const f = () => { if (!/^#\/edu_pro(\/|$)/.test(location.hash)) return; setTab(baca()); setMsg(''); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { window.addEventListener('adm-kabar', muat); return () => window.removeEventListener('adm-kabar', muat); }, []);
  useEffect(() => { if (!msg || who) return; const t = window.setTimeout(() => setMsg(''), 8000); return () => window.clearTimeout(t); }, [msg, who]);
  const data = d.data, usang = (data?.stale || []).filter(o => o.status === 'expired');
  return (<>
    <div className="bar"><h1>Edu PRO</h1><a className="btn" href="/akun/" target="_blank" rel="noopener noreferrer">Halaman Akun<Icon n="ext" s={14} /></a></div>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!data && !d.err && <><SkelStats n={4} /><SkelTable cols={4} rows={4} /></>}
    {data && !data.configured && <div className="banner sp-setup"><b>Database akun belum dihubungkan.</b> Simpan <code>SADIRA_DB_URL</code> dan <code>SADIRA_DB_SECRET</code> sebagai secret Worker, lalu jalankan migrasi <code>20261219000000_edu_pro.sql</code>. Langkah lengkap ada di <code>docs/EDU-PRO.md</code>.</div>}
    {data?.configured && <>
      <nav className="pro-nav" aria-label="Bagian Edu PRO">{MENU.map(([k, l]) => <a key={k} href={'#/edu_pro/' + k} className={k === tab ? 'on' : undefined} aria-current={k === tab ? 'page' : undefined}>{l}{k === 'tindakan' && tunggu > 0 && <span className="pro-n">{tunggu.toLocaleString('id-ID')}<span className="sr-only"> perlu tindakan</span></span>}</a>)}</nav>
      {tab === 'tindakan' && <EduTindakan segar={segar} orders={(data.orders || []).filter(o => o.status === 'submitted')} usang={usang.length} laporan={laporan} onDone={done} lihat={u => buka({ id: u.user_id, row: u })} />}
      {tab === 'pengguna' && <><Customers segar={segar} lihat={u => buka({ id: u.user_id, row: u })} /><Lipat id="edu-keaktifan" ikon="trend" judul="Keaktifan dan email ajakan"><EduKeaktifan lihat={id => buka({ id })} /></Lipat><Lipat id="edu-blokir" ikon="shield" judul="Email yang diblokir"><DaftarBlokir key={segar} onDone={done} /></Lipat></>}
      {tab === 'pembayaran' && <Pembayaran data={data} usang={usang} onDone={done} />}
      {tab === 'paket' && <><Plans plans={data.plans || []} onDone={done} /><EduTrial onDone={done} /></>}
      {tab === 'laporan' && <Laporan key={bagian} data={data} bagian={bagian} lihat={id => buka({ id })} />}
      {who && <Customer key={who.id} id={who.id} row={who.row} kabar={msg} plans={data.plans || []} onDone={done} close={() => { setWho(null); setMsg(''); }} />}
    </>}
    <div role="status" aria-live="polite">{msg && !who && <div className="nt-toast pro-kabar"><span>{msg}</span><button type="button" className="ib nt-x" onClick={() => setMsg('')} aria-label="Tutup pesan"><Icon n="x" s={16} /></button></div>}</div>
  </>);
}
