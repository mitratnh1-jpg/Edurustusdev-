import { useMemo, useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats, SkelTable } from './Skel';
import { Icon } from './icons';

type School = { school_id: string; name: string; school_code: string; status: string };
type Klass = { class_id: string; school_id: string; class_name: string; academic_year: string; status: string };
type Teacher = { user_id: string; display_name: string; account_status: string; class_ids: string[] };
type Reg = { registration_id: string; user_id: string; display_name: string; email: string | null; requested: Row; created_at: string };
type Order = { order_id: string; reference: string; school_id: string; school_name: string; requested_by_name?: string; quantity: number; unit_price: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; submitted_at: string | null; verified_at: string | null; verified_by_email?: string | null; review_note: string | null; created_at: string; expires_at: string };
type Payments = { unit_price: number; open: Order[]; recent: Order[]; balances: Record<string, number> };
type Overview = { configured: boolean; registrations?: Reg[]; schools?: School[]; classes?: Klass[]; teachers?: Teacher[]; payments?: Payments };

const ACCOUNT: Record<string, string> = { active: 'Aktif', suspended: 'Ditangguhkan', rejected: 'Ditolak', pending: 'Menunggu' };
const ORDER: Record<string, string> = { pending: 'Menunggu transfer', submitted: 'Menunggu verifikasi', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa' };
const rp = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const thisYear = () => { const d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y}/${y + 1}`; };

async function act(action: string, args: Row) {
  return api('sadira', { method: 'POST', json: { action, args } });
}

function RegCard({ r, schools, classes, onDone }: { r: Reg; schools: School[]; classes: Klass[]; onDone: (m: string) => void }) {
  const code = String(r.requested?.school_code || '').toUpperCase();
  const match = schools.find(s => s.status === 'active' && s.school_code === code);
  const [school, setSchool] = useState(match?.school_id || ''), [picked, setPicked] = useState<string[]>([]), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const opts = classes.filter(c => c.school_id === school && c.status === 'active');
  const run = async (decision: 'approve' | 'reject') => {
    if (decision === 'reject' && !confirm(`Tolak pendaftaran ${r.display_name || r.email || 'guru ini'}?`)) return;
    setBusy(true); setErr('');
    try { await act('review_registration', { registration_id: r.registration_id, decision, school_id: decision === 'approve' ? school : null, class_ids: decision === 'approve' ? picked : [], note }); onDone(decision === 'approve' ? 'Guru disetujui dan ditugaskan.' : 'Pendaftaran ditolak.'); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<article className="sp-card">
    <div className="sp-head"><div className="sp-who"><b>{r.display_name || 'Tanpa nama'}</b><span className="dim">{r.email || '—'}</span></div><small className="dim">Mendaftar {fmt(r.created_at)}</small></div>
    <dl className="sp-info">
      <div><dt>Sekolah</dt><dd>{r.requested?.school_name || '—'}</dd></div>
      <div><dt>Kode</dt><dd className="mono">{code || '—'}</dd></div>
      <div><dt>Kontak</dt><dd>{r.requested?.contact || '—'}</dd></div>
      <div><dt>Catatan</dt><dd>{r.requested?.note || '—'}</dd></div>
    </dl>
    {!match && code && <p className="sp-warn">Kode {code} belum terdaftar. Tambahkan sekolahnya di bagian Sekolah, atau pilih sekolah lain.</p>}
    <div className="sp-form">
      <div className="fld"><label htmlFor={'sch-' + r.registration_id}>Sekolah yang dicocokkan</label>
        <select id={'sch-' + r.registration_id} value={school} onChange={e => { setSchool(e.target.value); setPicked([]); }}>
          <option value="">Pilih sekolah</option>{schools.filter(s => s.status === 'active').map(s => <option key={s.school_id} value={s.school_id}>{s.name} ({s.school_code})</option>)}
        </select></div>
      <fieldset><legend>Kelas yang ditugaskan</legend>
        {school ? (opts.length ? <div className="chk">{opts.map(c => <label key={c.class_id}><input type="checkbox" checked={picked.includes(c.class_id)} onChange={e => setPicked(e.target.checked ? [...picked, c.class_id] : picked.filter(x => x !== c.class_id))} /> {c.class_name} · {c.academic_year}</label>)}</div>
          : <p className="dim">Sekolah ini belum punya kelas aktif. Tambahkan di bagian Kelas.</p>) : <p className="dim">Pilih sekolah lebih dulu.</p>}
      </fieldset>
      <div className="fld wide"><label htmlFor={'note-' + r.registration_id}>Catatan internal (opsional)</label><input id={'note-' + r.registration_id} maxLength={300} value={note} onChange={e => setNote(e.target.value)} /></div>
    </div>
    {err && <p className="err" role="alert">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={busy || !school || !picked.length} onClick={() => void run('approve')}><Icon n="check" s={14} />Setujui dan tugaskan</button><button className="btn danger" disabled={busy} onClick={() => void run('reject')}>Tolak</button></div>
  </article>);
}

function OrderCard({ o, onDone }: { o: Order; onDone: (m: string) => void }) {
  const [note, setNote] = useState(''), [amt, setAmt] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const run = async (action: 'payment_confirm' | 'payment_reject') => {
    const typed = Number(amt.replace(/\D/g, ''));
    if (action === 'payment_confirm' && !typed) { setErr('Ketik nominal yang tertera di mutasi Bank Mandiri.'); return; }
    if (action === 'payment_confirm' && typed !== o.total_amount) { setErr(`Nominal mutasi ${rp(typed)} tidak sama dengan tagihan ${rp(o.total_amount)}. Periksa lagi mutasi atau cari tagihan dengan nominal itu.`); return; }
    if (action === 'payment_confirm' && !confirm(`Konfirmasi ${o.reference} lunas sebesar ${rp(typed)}?`)) return;
    if (action === 'payment_reject' && note.trim().length < 3) { setErr('Isi alasan penolakan agar guru tahu yang perlu diperbaiki.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await act(action, action === 'payment_confirm' ? { order_id: o.order_id, expected_total: typed, note } : { order_id: o.order_id, note });
      const already = !!r?.result?.already;
      onDone(action === 'payment_confirm' ? (already ? `${o.reference} sudah lunas sebelumnya; kuota tidak ditambah dua kali.` : `${o.reference} lunas. ${o.quantity} kuota ditambahkan ke ${o.school_name}.`) : `${o.reference} ditolak.`);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<article className="sp-card sp-order">
    <div className="sp-head"><div className="sp-who"><b className="mono">{rp(o.total_amount)}</b><span className={'sp-badge sp-' + o.status}>{ORDER[o.status] || o.status}</span></div><small className="dim">Dibuat {fmt(o.created_at)}</small></div>
    <dl className="sp-info">
      <div><dt>Kode tagihan</dt><dd className="mono">{o.reference}</dd></div>
      <div><dt>Sekolah</dt><dd>{o.school_name}</dd></div>
      <div><dt>Isi</dt><dd>{o.quantity} × {rp(o.unit_price)} + kode unik {o.unique_code}</dd></div>
      <div><dt>Pengirim</dt><dd>{o.sender_name ? `${o.sender_name} · ${o.transfer_date || '—'}` : 'Belum dilaporkan'}</dd></div>
      {o.requested_by_name && <div><dt>Guru</dt><dd>{o.requested_by_name}</dd></div>}
      {o.status === 'pending' && <div><dt>Batas bayar</dt><dd>{fmt(o.expires_at)}</dd></div>}
    </dl>
    <div className="fld"><label htmlFor={'pa-' + o.order_id}>Nominal di mutasi bank (wajib saat konfirmasi)</label><input id={'pa-' + o.order_id} inputMode="numeric" maxLength={14} value={amt} onChange={e => setAmt(e.target.value)} placeholder="Ketik dari mutasi, contoh 40321" /></div>
    <div className="fld"><label htmlFor={'pn-' + o.order_id}>Catatan (wajib saat menolak)</label><input id={'pn-' + o.order_id} maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: mutasi 15/12 pukul 09.12" /></div>
    {err && <p className="err" role="alert">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={busy} onClick={() => void run('payment_confirm')}><Icon n="check" s={14} />Konfirmasi lunas</button><button className="btn danger" disabled={busy} onClick={() => void run('payment_reject')}>Tolak</button></div>
  </article>);
}

function PaymentsBox({ p, onDone }: { p: Payments; onDone: (m: string) => void }) {
  const [q, setQ] = useState('');
  const digits = q.replace(/\D/g, '');
  const shown = digits ? p.open.filter(o => String(o.total_amount).includes(digits) || o.reference.includes(q.trim().toUpperCase())) : q.trim() ? p.open.filter(o => o.reference.includes(q.trim().toUpperCase())) : p.open;
  const waiting = p.open.filter(o => o.status === 'submitted').length;
  return (<section className="box" id="sp-payments"><h3><Icon n="wallet" />Pembayaran Bank Mandiri ({waiting} menunggu verifikasi)</h3>
    <p className="dim">Harga {rp(p.unit_price)} per penggunaan (1 sesi antrean satu kelas). Setiap tagihan punya nominal unik; cocokkan nominal persis di mutasi rekening lalu tekan Konfirmasi lunas. Konfirmasi ulang tidak menambah kuota dua kali.</p>
    {p.open.length > 0 && <div className="fld sp-find"><label htmlFor="sp-find">Cari nominal mutasi atau kode tagihan</label><input id="sp-find" inputMode="numeric" placeholder="Contoh: 100123 atau SDR-ABC123" value={q} onChange={e => setQ(e.target.value)} /></div>}
    {shown.length ? shown.map(o => <OrderCard key={o.order_id} o={o} onDone={onDone} />) : <p className="dim">{p.open.length ? 'Tidak ada tagihan dengan nominal atau kode itu.' : 'Tidak ada tagihan terbuka.'}</p>}
    {p.recent.length > 0 && <details className="sp-add"><summary>Riwayat pembayaran ({p.recent.length})</summary>
      <div className="tbl"><table><thead><tr><th>Kode</th><th>Sekolah</th><th>Nominal</th><th>Status</th><th>Diperiksa</th></tr></thead><tbody>
        {p.recent.map(o => <tr key={o.order_id}><td className="mono">{o.reference}</td><td>{o.school_name}</td><td className="mono">{rp(o.total_amount)}</td><td>{ORDER[o.status] || o.status}{o.review_note ? ' · ' + o.review_note : ''}</td><td>{o.verified_at ? `${fmt(o.verified_at)} · ${o.verified_by_email || ''}` : '—'}</td></tr>)}
      </tbody></table></div></details>}
  </section>);
}

function Grant({ schools, onDone }: { schools: School[]; onDone: (m: string) => void }) {
  const [school, setSchool] = useState(''), [qty, setQty] = useState(1), [note, setNote] = useState(''), [key, setKey] = useState(newKey), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (<details className="sp-add"><summary>Tambah kuota manual</summary>
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setErr('');
      try { const r = await act('grant_credit', { school_id: school, quantity: qty, grant_key: key, note }); onDone(r?.result?.already ? 'Permintaan ini sudah diproses; kuota tidak ditambah dua kali.' : `${qty} kuota ditambahkan.`); setKey(newKey()); setNote(''); }
      catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <div className="fld"><label htmlFor="sp-gschool">Sekolah</label><select id="sp-gschool" value={school} onChange={e => setSchool(e.target.value)} required><option value="">Pilih sekolah</option>{schools.map(s => <option key={s.school_id} value={s.school_id}>{s.name}</option>)}</select></div>
      <div className="fld"><label htmlFor="sp-gqty">Jumlah penggunaan</label><input id="sp-gqty" type="number" min={1} max={100} value={qty} onChange={e => setQty(Math.floor(Number(e.target.value)))} required /></div>
      <div className="fld wide"><label htmlFor="sp-gnote">Alasan</label><input id="sp-gnote" maxLength={300} placeholder="Contoh: kompensasi gangguan layanan" value={note} onChange={e => setNote(e.target.value)} required /></div>
      <div className="fld wide"><button className="btn pri" disabled={busy || !school}>Tambah kuota</button><small className="dim">Untuk kompensasi atau pembayaran di luar tagihan. Tercatat di audit atas email Anda.</small></div>
    </form>
    {err && <p className="err" role="alert">{err}</p>}
  </details>);
}

function Schools({ schools, balances, onDone }: { schools: School[]; balances: Record<string, number>; onDone: (m: string) => void }) {
  const [name, setName] = useState(''), [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const save = async (s: Partial<School> & { status: string }, msg: string) => {
    setBusy(true); setErr('');
    try { await act('school_save', { school_id: s.school_id || null, name: s.name, school_code: s.school_code, status: s.status }); onDone(msg); if (!s.school_id) { setName(''); setCode(''); } }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<section className="box"><h3><Icon n="org" />Sekolah ({schools.length})</h3>
    {schools.length ? <div className="tbl"><table><thead><tr><th>Nama</th><th>Kode</th><th>Sisa kuota</th><th>Status</th><th aria-label="Aksi" /></tr></thead><tbody>
      {schools.map(s => <tr key={s.school_id}><td>{s.name}</td><td className="mono">{s.school_code}</td><td className="mono">{balances[s.school_id] ?? 0}</td><td>{s.status === 'active' ? 'Aktif' : 'Nonaktif'}</td>
        <td><button className={s.status === 'active' ? 'btn danger' : 'btn'} disabled={busy} onClick={() => void save({ ...s, status: s.status === 'active' ? 'inactive' : 'active' }, 'Status sekolah diperbarui.')}>{s.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>)}
    </tbody></table></div> : <p className="dim">Belum ada sekolah.</p>}
    <details className="sp-add"><summary>Tambah sekolah</summary>
      <form className="form" onSubmit={e => { e.preventDefault(); void save({ name, school_code: code, status: 'active' }, 'Sekolah ditambahkan.'); }}>
        <div className="fld"><label htmlFor="sp-sname">Nama sekolah</label><input id="sp-sname" maxLength={120} value={name} onChange={e => setName(e.target.value)} required /></div>
        <div className="fld"><label htmlFor="sp-scode">Kode sekolah (NPSN)</label><input id="sp-scode" maxLength={20} value={code} onChange={e => setCode(e.target.value.toUpperCase())} pattern="[A-Za-z0-9-]{3,20}" required /><small className="dim">Huruf besar, angka, tanda -. Sama dengan kode yang diisi guru saat mendaftar.</small></div>
        <div className="fld wide"><button className="btn pri" disabled={busy}>Simpan sekolah</button></div>
      </form></details>
    {schools.length > 0 && <Grant schools={schools} onDone={onDone} />}
    {err && <p className="err" role="alert">{err}</p>}
  </section>);
}

function Classes({ schools, classes, onDone }: { schools: School[]; classes: Klass[]; onDone: (m: string) => void }) {
  const [school, setSchool] = useState(''), [name, setName] = useState(''), [year, setYear] = useState(thisYear()), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const schoolName = (id: string) => schools.find(s => s.school_id === id)?.name || '—';
  const save = async (c: Partial<Klass> & { school_id: string; status: string }, msg: string) => {
    setBusy(true); setErr('');
    try { await act('class_save', { class_id: c.class_id || null, school_id: c.school_id, class_name: c.class_name, academic_year: c.academic_year, status: c.status }); onDone(msg); if (!c.class_id) setName(''); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<section className="box"><h3><Icon n="layers" />Kelas ({classes.length})</h3>
    {classes.length ? <div className="tbl"><table><thead><tr><th>Kelas</th><th>Sekolah</th><th>Tahun ajaran</th><th>Status</th><th aria-label="Aksi" /></tr></thead><tbody>
      {classes.map(c => <tr key={c.class_id}><td>{c.class_name}</td><td>{schoolName(c.school_id)}</td><td>{c.academic_year}</td><td>{c.status === 'active' ? 'Aktif' : 'Diarsipkan'}</td>
        <td><button className={c.status === 'active' ? 'btn danger' : 'btn'} disabled={busy} onClick={() => void save({ ...c, status: c.status === 'active' ? 'archived' : 'active' }, 'Status kelas diperbarui.')}>{c.status === 'active' ? 'Arsipkan' : 'Aktifkan'}</button></td></tr>)}
    </tbody></table></div> : <p className="dim">Belum ada kelas.</p>}
    <details className="sp-add"><summary>Tambah kelas</summary>
      <form className="form" onSubmit={e => { e.preventDefault(); void save({ school_id: school, class_name: name, academic_year: year, status: 'active' }, 'Kelas ditambahkan.'); }}>
        <div className="fld"><label htmlFor="sp-cschool">Sekolah</label><select id="sp-cschool" value={school} onChange={e => setSchool(e.target.value)} required><option value="">Pilih sekolah</option>{schools.filter(s => s.status === 'active').map(s => <option key={s.school_id} value={s.school_id}>{s.name}</option>)}</select></div>
        <div className="fld"><label htmlFor="sp-cname">Nama kelas</label><input id="sp-cname" maxLength={60} placeholder="Contoh: VI A" value={name} onChange={e => setName(e.target.value)} required /></div>
        <div className="fld"><label htmlFor="sp-cyear">Tahun ajaran</label><input id="sp-cyear" maxLength={9} pattern="\d{4}/\d{4}" value={year} onChange={e => setYear(e.target.value)} required /></div>
        <div className="fld wide"><button className="btn pri" disabled={busy}>Simpan kelas</button></div>
      </form></details>
    {err && <p className="err" role="alert">{err}</p>}
  </section>);
}

function Teachers({ teachers, classes, schools, onDone }: { teachers: Teacher[]; classes: Klass[]; schools: School[]; onDone: (m: string) => void }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [add, setAdd] = useState<Record<string, string>>({});
  const label = (id: string) => { const c = classes.find(x => x.class_id === id); if (!c) return 'Kelas terhapus'; const s = schools.find(x => x.school_id === c.school_id); return `${c.class_name} · ${c.academic_year}${s ? ' · ' + s.name : ''}`; };
  const run = async (action: string, args: Row, msg: string) => {
    setBusy(true); setErr('');
    try { await act(action, args); onDone(msg); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (<section className="box"><h3><Icon n="users" />Guru terverifikasi ({teachers.length})</h3>
    {!teachers.length && <p className="dim">Belum ada guru terverifikasi.</p>}
    {teachers.map(t => {
      const free = classes.filter(c => c.status === 'active' && !t.class_ids.includes(c.class_id));
      return (<div className="sp-teacher" key={t.user_id}>
        <div className="sp-head"><div className="sp-who"><b>{t.display_name || 'Tanpa nama'}</b><span className={'sp-badge sp-' + t.account_status}>{ACCOUNT[t.account_status] || t.account_status}</span></div>
          {t.account_status === 'active'
            ? <button className="btn danger" disabled={busy} onClick={() => { if (confirm(`Tangguhkan akun ${t.display_name || 'guru ini'}? Guru tidak dapat mengelola antrean sampai diaktifkan lagi.`)) void run('set_account_status', { user_id: t.user_id, status: 'suspended' }, 'Akun ditangguhkan.'); }}>Tangguhkan</button>
            : <button className="btn" disabled={busy} onClick={() => void run('set_account_status', { user_id: t.user_id, status: 'active' }, 'Akun diaktifkan.')}>Aktifkan</button>}
        </div>
        <ul className="sp-chips">{t.class_ids.length ? t.class_ids.map(id => <li key={id}><span>{label(id)}</span><button type="button" aria-label={'Cabut ' + label(id)} disabled={busy} onClick={() => void run('assign_class', { user_id: t.user_id, class_id: id, assign: false }, 'Penugasan dicabut.')}><Icon n="x" s={12} /></button></li>) : <li className="dim">Belum ada kelas.</li>}</ul>
        {free.length > 0 && <div className="mrow sp-assign"><select aria-label={'Kelas untuk ' + (t.display_name || 'guru')} value={add[t.user_id] || ''} onChange={e => setAdd({ ...add, [t.user_id]: e.target.value })}><option value="">Pilih kelas</option>{free.map(c => <option key={c.class_id} value={c.class_id}>{label(c.class_id)}</option>)}</select>
          <button className="btn" disabled={busy || !add[t.user_id]} onClick={() => void run('assign_class', { user_id: t.user_id, class_id: add[t.user_id], assign: true }, 'Kelas ditugaskan.').then(() => setAdd({ ...add, [t.user_id]: '' }))}>Tugaskan</button></div>}
      </div>);
    })}
    {err && <p className="err" role="alert">{err}</p>}
  </section>);
}

function Retention({ onDone }: { onDone: (m: string) => void }) {
  const [days, setDays] = useState(180), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (<details className="box sp-add"><summary>Retensi data antrean</summary>
    <p className="dim">Menghapus permanen sesi berstatus ditutup atau kedaluwarsa beserta tiketnya. Cadangkan database SADIRA PRO sebelum menjalankan. Catatan kuota dan pembayaran tidak ikut terhapus.</p>
    <form className="mrow" onSubmit={async e => { e.preventDefault(); if (!confirm(`Hapus permanen data sesi lebih dari ${days} hari?`)) return; setBusy(true); setErr(''); try { const r = await act('purge_old_data', { days }); onDone(`Data lama dihapus (${r?.result?.deleted_sessions ?? 0} sesi).`); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } }}>
      <label htmlFor="sp-days" className="dim">Lebih dari</label><input id="sp-days" type="number" min={7} max={3650} value={days} onChange={e => setDays(Number(e.target.value))} className="sp-num" /><span className="dim">hari</span>
      <button className="btn danger" disabled={busy}>Hapus data lama</button>
    </form>
    {err && <p className="err" role="alert">{err}</p>}
  </details>);
}

export default function SadiraPro({ onChange }: { onChange: () => void }) {
  const d = useLoad<Overview>(() => api('sadira'), []);
  const [msg, setMsg] = useState('');
  const done = (m: string) => { setMsg(m); d.reload(); onChange(); };
  const data = d.data;
  const pending = useMemo(() => data?.registrations || [], [data]);
  return (<>
    <div className="bar"><h1>SADIRA PRO</h1><a className="btn" href="/tools/sadira/pro/" target="_blank" rel="noopener noreferrer">Lihat halaman guru<Icon n="ext" s={14} /></a></div>
    <p className="dim">Verifikasi guru dan pembayaran, kelola sekolah, kelas, kuota, serta penugasan. Akses memakai login Cloudflare Access ini; setiap aksi dicatat atas email Anda di audit database dan log aktivitas.</p>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!data && !d.err && <><SkelStats n={3} /><SkelTable cols={4} rows={4} /></>}
    {data && !data.configured && <div className="banner sp-setup"><b>SADIRA PRO belum dihubungkan.</b> Simpan <code>SADIRA_DB_URL</code> dan <code>SADIRA_DB_SECRET</code> sebagai secret Worker, lalu jalankan migrasi database PRO terbaru. Langkah lengkap ada di <code>docs/SADIRA.md</code>.</div>}
    {msg && <p className="ok" role="status">{msg}</p>}
    {data?.configured && <>
      <section className="box"><h3><Icon n="alert" />Pendaftar menunggu verifikasi ({pending.length})</h3>
        {pending.length ? pending.map(r => <RegCard key={r.registration_id} r={r} schools={data.schools || []} classes={data.classes || []} onDone={done} />) : <p className="dim">Tidak ada pendaftaran baru.</p>}
      </section>
      {data.payments && <PaymentsBox p={data.payments} onDone={done} />}
      <Teachers teachers={data.teachers || []} classes={data.classes || []} schools={data.schools || []} onDone={done} />
      <Schools schools={data.schools || []} balances={data.payments?.balances || {}} onDone={done} />
      <Classes schools={data.schools || []} classes={data.classes || []} onDone={done} />
      <Retention onDone={done} />
    </>}
  </>);
}
