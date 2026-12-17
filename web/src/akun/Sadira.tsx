import { useCallback, useEffect, useRef, useState } from 'react';
import { newKey, rp, rpc, tgl, type Me } from './lib';
import { Pay, STATUS } from './Bayar';
import { Skeleton } from './Skel';

type SOrder = { order_id: string; reference: string; school_id: string; school_name: string; quantity: number; unique_code: number; total_amount: number; status: string; sender_name: string | null; review_note: string | null; created_at: string; expires_at: string };
type Bill = { unit_price: number; free_left?: number; schools: { school_id: string; name: string; balance: number }[]; orders: SOrder[] };

const PANEL = '/tools/sadira/pro/';

function Wrap({ children, link = true }: { children: React.ReactNode; link?: boolean }) {
  return (
    <section id="sadira" className="rt-card p-5 scroll-mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">SADIRA PRO · antrean rapor</h2>
        {link && <a href={PANEL} className="rt-btn rt-btn-sm">Buka panel SADIRA PRO</a>}
      </div>
      <p className="mt-1 text-sm text-neutral-700">Paket PRO terkelola. Satu kuota dipakai untuk satu sesi antrean pengambilan rapor satu kelas. Kuota milik sekolah dan berkurang saat sesi dibuat.</p>
      {children}
    </section>
  );
}

function Buy({ bill, done }: { bill: Bill; done: () => Promise<void> }) {
  const [school, setSchool] = useState(bill.schools[0]?.school_id || '');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(newKey());
  const okQty = Number.isInteger(qty) && qty >= 1 && qty <= 20;
  return (
    <form className="mt-4 grid sm:grid-cols-[1fr_140px_auto] gap-3 items-end" onSubmit={async e => {
      e.preventDefault(); if (!okQty) return setMsg('Jumlah penggunaan harus 1–20.');
      setBusy(true); setMsg('');
      try { await rpc('teacher_payment_create', { p_school_id: school, p_quantity: qty, p_idempotency_key: key.current }); key.current = newKey(); await done(); }
      catch (err) { setMsg(err instanceof Error ? err.message : String(err)); }
      setBusy(false);
    }}>
      <div>
        <label htmlFor="sd-sk" className="text-sm font-medium">Sekolah</label>
        <select id="sd-sk" className="rt-input mt-1" value={school} onChange={e => setSchool(e.target.value)}>
          {bill.schools.map(s => <option key={s.school_id} value={s.school_id}>{s.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="sd-q" className="text-sm font-medium">Jumlah penggunaan</label>
        <input id="sd-q" type="number" min={1} max={20} inputMode="numeric" className="rt-input mt-1" value={qty} onChange={e => setQty(Math.floor(Number(e.target.value)))} />
      </div>
      <button className="rt-btn rt-btn-primary" disabled={busy}>{busy ? 'Membuat tagihan…' : 'Beli kuota'}</button>
      <p className="sm:col-span-3 text-xs text-neutral-600" aria-live="polite">{okQty ? `Total ${rp(qty * bill.unit_price)} ditambah kode unik agar transfer mudah dicocokkan.` : 'Isi jumlah 1–20.'}</p>
      {msg && <p role="alert" className="sm:col-span-3 text-sm text-red-800">{msg}</p>}
    </form>
  );
}

function Active() {
  const [bill, setBill] = useState<Bill | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    setErr('');
    try { setBill(await rpc<Bill>('teacher_billing')); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <Wrap><p role="alert" className="mt-3 text-sm text-red-800">{err} <button type="button" className="underline" onClick={load}>Coba lagi</button></p></Wrap>;
  if (!bill) return <Wrap><div className="mt-3"><Skeleton /></div></Wrap>;
  const open = bill.orders.filter(o => o.status === 'pending' || o.status === 'submitted');
  const past = bill.orders.filter(o => o.status !== 'pending' && o.status !== 'submitted');
  return (
    <Wrap>
      {bill.schools.length === 0
        ? <p className="mt-3 text-sm text-neutral-700">Belum ada kelas yang ditugaskan kepada Anda. Hubungi Admin Pusat SADIRA.</p>
        : <>
            {(bill.free_left || 0) > 0 && <p role="status" className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"><b>Sesi pertama gratis.</b> Sesi antrean pertama yang Anda buat di panel SADIRA PRO tidak memotong kuota sekolah.</p>}
            <ul className="mt-4 grid sm:grid-cols-3 gap-3">
              {bill.schools.map(s => <li key={s.school_id} className="rt-card-sand p-3"><p className="text-2xl font-semibold">{s.balance}</p><p className="text-xs text-neutral-700">Sisa kuota · {s.name}</p></li>)}
            </ul>
            <Buy bill={bill} done={load} />
          </>}
      {open.map(o => {
        const [label, cls] = STATUS[o.status] || STATUS.pending;
        return (
          <article key={o.order_id} className="mt-5 border-t border-[#e5e0da] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{o.quantity} penggunaan · {o.school_name} <span className="font-mono text-xs text-neutral-600">{o.reference}</span></h3>
              <span className={`text-xs border rounded px-2 py-1 ${cls}`}>{label}</span>
            </div>
            {o.status === 'pending' && <Pay o={o} reload={load} fn="teacher_payment_submit" />}
            {o.status === 'submitted' && <p className="mt-2 text-sm text-neutral-700">Konfirmasi transfer {rp(o.total_amount)} dari {o.sender_name} sudah diterima. Kuota bertambah setelah admin mencocokkan mutasi.</p>}
            {o.status === 'pending' && <button type="button" className="rt-btn rt-btn-sm rt-btn-danger mt-3" onClick={async () => { if (confirm('Batalkan tagihan ' + o.reference + '? Jangan batalkan bila sudah transfer.')) { try { await rpc('teacher_payment_cancel', { p_order_id: o.order_id }); await load(); } catch (e) { alert(e instanceof Error ? e.message : String(e)); } } }}>Batalkan tagihan</button>}
          </article>
        );
      })}
      {past.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold">Riwayat tagihan SADIRA PRO</summary>
          <ul className="mt-2 divide-y divide-[#e5e0da] text-sm">
            {past.map(o => <li key={o.order_id} className="py-2 flex flex-wrap justify-between gap-2"><span><span className="font-mono">{o.reference}</span> · {o.quantity} penggunaan · {rp(o.total_amount)}</span><span className="text-neutral-700">{o.status === 'paid' ? 'Lunas, kuota bertambah' : (STATUS[o.status] || STATUS.pending)[0]}{o.review_note ? ': ' + o.review_note : ''} · {tgl(o.created_at)}</span></li>)}
          </ul>
        </details>
      )}
    </Wrap>
  );
}

export default function Sadira({ me }: { me: Me }) {
  const s = me.sadira || { status: 'none', price: 20000 };
  if (s.status === 'active') return <Active />;
  const text = s.status === 'pending' ? 'Pendaftaran SADIRA PRO Anda sedang diverifikasi Admin Pusat. Kuota bisa dibeli di sini setelah akun aktif.'
    : s.status === 'suspended' ? 'Akses SADIRA PRO untuk akun ini ditangguhkan Admin Pusat.'
    : s.status === 'admin' ? 'Anda masuk sebagai Admin Pusat SADIRA. Kelola sekolah, guru, dan verifikasi di panel SADIRA PRO.'
    : 'Daftarkan diri sebagai guru SADIRA PRO dengan akun ini. Setelah diverifikasi dan ditugaskan ke kelas, sesi pertama Anda gratis; kuota berikutnya dibeli di halaman ini.';
  return (
    <Wrap link={s.status !== 'none'}>
      <p className="mt-3 text-sm text-neutral-800">{text}</p>
      {s.status === 'none' && <a href={PANEL} className="rt-btn rt-btn-primary mt-3">Daftar SADIRA PRO</a>}
    </Wrap>
  );
}
