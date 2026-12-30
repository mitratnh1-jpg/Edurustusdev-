import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad } from './util';
import { SkelTable } from './Skel';
import { Icon } from './icons';
import { blokir, CentangBlokir } from './Blokir';

const trial = (action: string, args: Row) => api('edu/trial', { method: 'POST', json: { action, args } });

const KEYS: [string, string, number][] = [
  ['trial_on', 'PRO Gratis aktif (1 = ya, 0 = tidak)', 1],
  ['trial_approval', 'Wajib persetujuan admin (1 = ya, 0 = tidak)', 1],
  ['trial_students', 'Kuota murid seluruh akun (kumulatif)', 10000],
  ['trial_submissions', 'Kiriman murid per bulan', 100000],
  ['trial_docs', 'Batas cadangan cloud', 1000],
  ['trial_mb', 'Penyimpanan berkas (MB)', 20480],
  ['trial_cap_classes', 'Batas kelas Hadir', 1000],
  ['trial_month_attendance_sessions', 'Sesi presensi per bulan', 100000],
  ['trial_month_journals', 'Jurnal mengajar per bulan', 100000],
  ['trial_month_finances', 'Catatan kas per bulan', 100000],
];

type Stats = { configured?: boolean; cfg: Record<string, number>; accounts: number; with_students: number; students_full: number; students_total: number; sessions_month: number; records_total: number; pending: number; unverified?: number; converted: number; submit_accounts: number; submit_total: number };

export function EduTrial({ onDone }: { onDone: (m: string) => void }) {
  const d = useLoad<Stats>(() => api('edu/trial'), []);
  const [k, setK] = useState(''), [val, setVal] = useState(''), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const s = d.data, cfg = s?.cfg || {};
  const kpi = (label: string, v: number | string) => <div key={label}><dt>{label}</dt><dd className="mono">{typeof v === 'number' ? v.toLocaleString('id-ID') : v}</dd></div>;
  return (<section className="box" id="edu-trial"><h3><Icon n="users" />PRO Gratis</h3>
    <p className="dim">Akun baru tanpa riwayat langganan mendapat PRO Gratis: langsung untuk email sch.id dan belajar.id yang terverifikasi, setelah disetujui admin untuk email lain. Satu alamat email hanya untuk satu akun. Kuota murid berlaku sekali untuk seluruh akun: menghapus murid tidak mengembalikan kuota. Kiriman, sesi presensi, jurnal, dan kas dibatasi per bulan kalender WIB. Bila penuh, guru tetap bisa membuka, mengubah, dan mengekspor data lama; menambah data baru dikunci sampai membayar. Setiap perubahan pengaturan dicatat di audit.</p>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!s && !d.err && <SkelTable cols={3} rows={2} />}
    {s && <>
      <dl className="sp-info">
        {kpi('Menunggu persetujuan', s.pending)}
        {s.unverified !== undefined && kpi('Belum verifikasi email', s.unverified)}
        {kpi('Akun tanpa langganan', s.accounts)}
        {kpi('PRO Gratis memakai Hadir', s.with_students)}
        {kpi('Kuota murid penuh', s.students_full)}
        {kpi('Total murid PRO Gratis', s.students_total)}
        {kpi('Sesi presensi bulan ini', s.sessions_month)}
        {kpi('Baris presensi tersimpan', s.records_total)}
        {kpi('Akun dengan kiriman murid', s.submit_accounts)}
        {kpi('Total kiriman tercatat', s.submit_total)}
        {kpi('Pernah PRO Gratis lalu membayar', s.converted)}
      </dl>
      <Pending onDone={m => { d.reload(); onDone(m); }} />
      <div className="tbl"><table><thead><tr><th>Pengaturan</th><th>Nilai</th><th><span className="sr-only">Ubah</span></th></tr></thead><tbody>
        {KEYS.map(([key, label]) => <tr key={key}><td>{label}</td><td className="mono">{cfg[key] ?? '—'}</td><td><button type="button" className="btn danger" onClick={() => { setK(key); setVal(String(cfg[key] ?? '')); setWhy(''); setErr(''); }}>Ubah</button></td></tr>)}
      </tbody></table></div>
      {k && <form className="form" onSubmit={async e => {
        e.preventDefault(); setErr('');
        const max = KEYS.find(x => x[0] === k)?.[2] || 0, n = Number(val);
        if (!Number.isInteger(n) || n < 0 || n > max) { setErr(`Isi angka 0–${max.toLocaleString('id-ID')}.`); return; }
        if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
        if (!confirm(`Ubah ${KEYS.find(x => x[0] === k)?.[1]}: ${cfg[k] ?? '—'} → ${n}?\nBerlaku untuk semua akun PRO Gratis (tembolok hak akses dihapus).`)) return;
        setBusy(true);
        try { await trial('cfg_set', { key: k, value: n, reason: why.trim() }); setK(''); d.reload(); onDone('Pengaturan PRO Gratis diperbarui.'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
      }}>
        <p className="wide"><b>{KEYS.find(x => x[0] === k)?.[1]}</b></p>
        <div className="fld"><label htmlFor="tr-val">Nilai baru</label><input id="tr-val" type="number" min={0} value={val} onChange={e => setVal(e.target.value)} /></div>
        <div className="fld wide"><label htmlFor="tr-why">Alasan (wajib, tercatat di audit)</label><input id="tr-why" maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="foot"><button className="btn danger" disabled={busy}>Simpan perubahan</button><button type="button" className="btn" onClick={() => setK('')}>Batal</button></div>
      </form>}
    </>}
  </section>);
}

type Wait = { user_id: string; email: string; name: string; created_at: string; last_sign_in_at: string | null };

function Pending({ onDone }: { onDone: (m: string) => void }) {
  const d = useLoad<{ users: Wait[] }>(() => trial('pending', {}), []);
  const [curang, setCurang] = useState(false), [rej, setRej] = useState(''), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const list = d.data?.users || [];
  const act = async (kind: 'approve' | 'reject', w: Wait) => {
    setErr('');
    if (kind === 'reject' && why.trim().length < 5) { setErr('Isi alasan penolakan minimal 5 karakter.'); return; }
    if (kind === 'reject' && !confirm(curang ? `Tolak dan blokir ${w.email}? Email ini tidak bisa masuk atau mendaftar lagi sampai blokirnya dibuka admin.` : `Tolak PRO Gratis untuk ${w.email}? Akun masih bisa masuk dan membeli paket berbayar.`)) return;
    setBusy(true);
    try { await trial(kind, { user_id: w.user_id, reason: why.trim() }); const pesan = kind === 'reject' && curang ? await blokir({ user_id: w.user_id }, why.trim()) : ''; setRej(''); setCurang(false); setWhy(''); d.reload(); onDone(pesan || (kind === 'approve' ? `PRO Gratis ${w.email} disetujui.` : `PRO Gratis ${w.email} ditolak.`)); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  if (d.err) return <p className="err" role="alert">{d.err}</p>;
  if (!d.data) return <SkelTable cols={3} rows={2} />;
  return (<div className="sp-add">
    <h4>Menunggu persetujuan ({list.length.toLocaleString('id-ID')}{list.length >= 100 ? '+' : ''})</h4>
    {!list.length ? <p className="dim">Tidak ada pendaftar yang menunggu.</p> : <div className="tbl"><table><thead><tr><th>Akun</th><th>Daftar</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
      {list.map(w => <tr key={w.user_id}><td><b>{w.email}</b>{w.name && <span className="dim"> · {w.name}</span>}</td><td className="mono">{new Date(w.created_at).toLocaleDateString('id-ID')}</td>
        <td><div className="acts"><button type="button" className="btn pri" disabled={busy} onClick={() => void act('approve', w)}>Setujui</button><button type="button" className="btn danger" disabled={busy} onClick={() => { setRej(rej === w.user_id ? '' : w.user_id); setWhy(''); setCurang(false); setErr(''); }}>Tolak</button></div>
          {rej === w.user_id && <form className="form" onSubmit={e => { e.preventDefault(); void act('reject', w); }}>
            <div className="fld wide"><label htmlFor={'rj-' + w.user_id}>Alasan penolakan (wajib, tercatat di audit)</label><input id={'rj-' + w.user_id} maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
            <CentangBlokir id={'cb-' + w.user_id} nilai={curang} ubah={setCurang} />
            <div className="foot"><button className="btn danger" disabled={busy}>{curang ? 'Tolak dan blokir' : 'Tolak PRO Gratis'}</button></div>
          </form>}</td></tr>)}
    </tbody></table></div>}
    {err && <p className="err" role="alert">{err}</p>}
  </div>);
}

type Act = { classes: number; attendance_sessions: number; journals: number; finances: number; attendance_sessions_total: number; attendance_records_total: number; grades_total: number; journals_total: number; finances_total: number };
type Use = { review: { status: string; actor: string; reason: string | null; at: string } | null; students_used: number; students_now: number; trial: boolean; submissions_total: number; activity: Act; log: { app: string; delta: number; at: string }[] };

export function TrialUser({ id, onDone }: { id: string; onDone: (m: string) => void }) {
  const d = useLoad<Use>(() => trial('usage', { user_id: id }), [id]);
  const [amt, setAmt] = useState('1'), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const u = d.data, a = u?.activity;
  if (d.err) return <p className="err" role="alert">{d.err}</p>;
  if (!u || !a) return null;
  return (<details className="sp-add"><summary>PRO Gratis: {u.students_used} kuota murid terpakai ({u.students_now} terdaftar){u.trial ? '' : ' · akun tidak lagi PRO Gratis'}{u.review ? ` · ${u.review.status === 'approved' ? 'disetujui' : 'ditolak'} ${new Date(u.review.at).toLocaleDateString('id-ID')}` : ''}</summary>
    <dl className="sp-info">
      <div><dt>Kelas</dt><dd className="mono">{a.classes}</dd></div>
      <div><dt>Sesi presensi bulan ini / total</dt><dd className="mono">{a.attendance_sessions} / {a.attendance_sessions_total}</dd></div>
      <div><dt>Baris presensi</dt><dd className="mono">{a.attendance_records_total}</dd></div>
      <div><dt>Nilai</dt><dd className="mono">{a.grades_total}</dd></div>
      <div><dt>Jurnal bulan ini / total</dt><dd className="mono">{a.journals} / {a.journals_total}</dd></div>
      <div><dt>Kas bulan ini / total</dt><dd className="mono">{a.finances} / {a.finances_total}</dd></div>
      <div><dt>Kiriman murid tercatat</dt><dd className="mono">{u.submissions_total}</dd></div>
    </dl>
    {u.log.length > 0 && <div className="tbl"><table><thead><tr><th>Waktu</th><th>Asal</th><th>Perubahan</th></tr></thead><tbody>
      {u.log.map((l, i) => <tr key={i}><td className="mono">{new Date(l.at).toLocaleString('id-ID')}</td><td>{l.app === 'admin' ? 'Pemulihan admin' : l.app === 'hadir' ? 'Hadir' : l.app}</td><td className="mono">{l.delta > 0 ? '+' : ''}{l.delta}</td></tr>)}
    </tbody></table></div>}
    <form className="form" onSubmit={async e => {
      e.preventDefault(); setErr('');
      const n = Number(amt);
      if (!Number.isInteger(n) || n < 1 || n > 1000) { setErr('Jumlah 1–1000.'); return; }
      if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
      if (!confirm(`Kembalikan ${n} kuota murid untuk akun ini?`)) return;
      setBusy(true);
      try { await trial('restore', { user_id: id, amount: n, reason: why.trim() }); setWhy(''); d.reload(); onDone(`${n} kuota murid dikembalikan.`); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
    }}>
      <p className="wide dim">Gunakan bila guru tidak sengaja menghapus murid. Pemulihan tercatat di audit.</p>
      <div className="fld"><label htmlFor={'ta-' + id}>Jumlah kuota murid</label><input id={'ta-' + id} type="number" min={1} max={1000} value={amt} onChange={e => setAmt(e.target.value)} /></div>
      <div className="fld wide"><label htmlFor={'tw-' + id}>Alasan (wajib, tercatat di audit)</label><input id={'tw-' + id} maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="btn danger" disabled={busy}>Kembalikan kuota</button></div>
    </form>
  </details>);
}
