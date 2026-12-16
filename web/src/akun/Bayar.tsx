import { useState } from 'react';
import { BANK, copy, rp, rpc, tgl } from './lib';

export const STATUS: Record<string, [string, string]> = {
  pending: ['Menunggu transfer', 'bg-amber-50 text-amber-900 border-amber-200'],
  submitted: ['Menunggu verifikasi admin', 'bg-sky-50 text-sky-900 border-sky-200'],
  paid: ['Lunas, paket aktif', 'bg-emerald-50 text-emerald-900 border-emerald-200'],
  rejected: ['Ditolak', 'bg-red-50 text-red-900 border-red-200'],
  cancelled: ['Dibatalkan', 'bg-neutral-100 text-neutral-700 border-neutral-200'],
  expired: ['Kedaluwarsa', 'bg-neutral-100 text-neutral-700 border-neutral-200'],
};

export type PayOrder = { order_id: string; total_amount: number; unique_code: number; expires_at: string };

export function Pay({ o, reload, fn = 'edu_order_submit' }: { o: PayOrder; reload: () => Promise<void>; fn?: string }) {
  const [sender, setSender] = useState('');
  const [date, setDate] = useState(() => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const c = async (k: string, v: string) => { if (await copy(v)) { setCopied(k); setTimeout(() => setCopied(''), 1500); } };
  return (
    <div className="mt-3 space-y-3">
      <dl className="grid sm:grid-cols-2 gap-2 text-sm">
        <div className="rt-card-sand p-3"><dt className="rt-label">Transfer persis</dt><dd className="text-xl font-semibold mt-1">{rp(o.total_amount)} <button type="button" className="rt-btn rt-btn-sm ml-1" onClick={() => c('n', String(o.total_amount))}>{copied === 'n' ? 'Tersalin' : 'Salin'}</button></dd><dd className="text-xs text-neutral-600 mt-1">Tiga angka terakhir ({o.unique_code}) adalah kode unik agar pembayaran mudah dicocokkan.</dd></div>
        <div className="rt-card-sand p-3"><dt className="rt-label">{BANK.name} a.n. {BANK.holder}</dt><dd className="text-xl font-semibold mt-1 font-mono">{BANK.account} <button type="button" className="rt-btn rt-btn-sm ml-1" onClick={() => c('r', BANK.account)}>{copied === 'r' ? 'Tersalin' : 'Salin'}</button></dd><dd className="text-xs text-neutral-600 mt-1">Bayar sebelum {tgl(o.expires_at)}.</dd></div>
      </dl>
      <form className="grid sm:grid-cols-[1fr_auto_auto] gap-2 items-end" onSubmit={async e => {
        e.preventDefault(); setBusy(true); setMsg('');
        try { await rpc(fn, { p_order_id: o.order_id, p_sender_name: sender, p_transfer_date: date }); await reload(); }
        catch (err) { setMsg(err instanceof Error ? err.message : String(err)); }
        setBusy(false);
      }}>
        <div><label htmlFor={'sn' + o.order_id} className="text-sm font-medium">Nama pemilik rekening pengirim</label><input id={'sn' + o.order_id} className="rt-input mt-1" maxLength={80} value={sender} onChange={e => setSender(e.target.value)} /></div>
        <div><label htmlFor={'dt' + o.order_id} className="text-sm font-medium">Tanggal transfer</label><input id={'dt' + o.order_id} type="date" className="rt-input mt-1" value={date} onChange={e => setDate(e.target.value)} /></div>
        <button className="rt-btn rt-btn-primary" disabled={busy}>Saya sudah transfer</button>
      </form>
      {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
    </div>
  );
}
