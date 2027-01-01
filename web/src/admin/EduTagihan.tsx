import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { fmt } from './util';
import { Icon } from './icons';
import { Lipat } from './EduBagian';
import { blokir, CentangBlokir } from './Blokir';

export type Order = { order_id: string; reference: string; plan_name: string; email: string; school_name: string | null; base_amount: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; transfer_date: string | null; review_note: string | null; created_at: string; expires_at: string; verified_at: string | null; submitted_at?: string | null; klaim_lama?: number };
export const ORDER: Record<string, string> = { pending: 'Menunggu transfer', submitted: 'Menunggu verifikasi', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan', expired: 'Kedaluwarsa' };
export const rp = (n: number) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
export const act = (action: string, args: Row) => api('edu', { method: 'POST', json: { action, args } });

export function OrderCard({ o, onDone }: { o: Order; onDone: (m: string) => void }) {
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

export function Grant({ onDone, plans }: { onDone: (m: string) => void; plans: { code: string; name: string; seats: number }[] }) {
  const [email, setEmail] = useState(''), [plan, setPlan] = useState('guru'), [days, setDays] = useState(30), [note, setNote] = useState(''), [key, setKey] = useState(newKey), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (<Lipat ikon="award" judul="Beri paket tanpa pembayaran">
    <p className="sp-warn">Untuk paket berbayar seperti PRO Guru, bukan PRO Gratis. Akun yang pernah memakai paket berbayar tidak bisa kembali ke PRO Gratis. Pendaftar PRO Gratis disetujui di menu Perlu tindakan.</p>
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
  </Lipat>);
}
