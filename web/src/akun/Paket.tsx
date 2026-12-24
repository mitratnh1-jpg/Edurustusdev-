import { useEffect } from 'react';
import { batasMurid, ketTahunan, PERIODS, rp, rpc, tgl, type Cloud, type Me, type Order } from './lib';
import { Pay, STATUS } from './Bayar';
import { Catalog } from './Cart';
import Sadira from './Sadira';

const what = (o: Order) => o.items.map(i => `${i.name} · ${PERIODS.find(p => p.id === i.period)?.label || i.months + ' bulan'}${i.school_name ? ' · ' + i.school_name : ''}`).join(', ') || 'Paket Rutusdev Edu';

export default function Paket({ me, reload, pick, onPaid }: { me: Me; cloud: Cloud | null; reload: (fresh?: boolean) => Promise<void>; pick?: string; onPaid: () => void }) {
  useEffect(() => {
    if (!pick) return;
    const t = setTimeout(() => document.getElementById(pick === 'sadira' ? 'sadira' : 'plan-' + pick)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => clearTimeout(t);
  }, [pick]);
  const e = me.entitlement;
  const r = () => reload(true);
  const open = me.orders.filter(o => o.status === 'pending' || o.status === 'submitted');
  return (
    <div className="space-y-5">
      {open.length > 0 && (
        <section id="tagihan" className="rt-card p-5">
          <h2 className="text-lg font-semibold">Tagihan berjalan</h2>
          {open.map(o => {
            const [label, cls] = STATUS[o.status] || STATUS.pending;
            return (
              <article key={o.order_id} className="mt-4 border-t border-[#e5e0da] pt-4 first:border-0 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold min-w-0">{what(o)} <span className="font-mono text-xs text-neutral-600">{o.reference}</span></h3>
                  <span className={`text-xs border rounded px-2 py-1 ${cls}`}>{label}</span>
                </div>
                {me.plans.filter(p => batasMurid(p) && o.items.some(i => i.plan === p.code)).map(p => <p key={p.code} className="mt-1 text-sm text-neutral-700">{p.name}: {batasMurid(p).replace(/^./, c => c.toLowerCase())}</p>)}
                {o.status === 'pending' && <Pay o={o} reload={async () => { await r(); onPaid(); }} />}
                {o.status === 'submitted' && <p className="mt-2 text-sm text-neutral-700">Konfirmasi transfer {rp(o.total_amount)} dari {o.sender_name} sudah diterima. {e.provisional ? `Akses sementara aktif sampai ${tgl(new Date(new Date(o.submitted_at || o.created_at).getTime() + 7 * 864e5).toISOString())} atau sampai admin selesai memverifikasi mutasi. Bila transfer tidak ditemukan, akses sementara dicabut.` : me.sementara_habis ? 'Aplikasi terbuka setelah admin memverifikasi mutasi. Akses sementara hanya diberikan sekali sampai ada pembayaran yang disetujui.' : 'Aplikasi terbuka setelah admin memverifikasi mutasi.'}</p>}
                {o.status === 'pending' && <button type="button" className="rt-btn rt-btn-sm rt-btn-danger mt-3" onClick={async () => { if (confirm('Batalkan tagihan ' + o.reference + '?')) { try { await rpc('edu_order_cancel', { p_order_id: o.order_id }); await r(); } catch (err) { alert(err instanceof Error ? err.message : String(err)); } } }}>Batalkan tagihan</button>}
              </article>
            );
          })}
        </section>
      )}

      <section aria-labelledby="pilih" className="space-y-3">
        <h2 id="pilih" className="text-lg font-semibold">{e.status === 'none' || e.trial ? 'Pilih paket berbayar' : 'Tambah, perpanjang, atau ganti paket'}</h2>
        <p className="text-sm text-neutral-700">Masukkan paket ke keranjang, pilih periode 3, 6, atau 12 bulan, lalu checkout dan bayar sekali lewat transfer bank. {ketTahunan(me.plans, me)} Perpanjangan menambah masa aktif dari tanggal berakhir paket yang sama.</p>
        <Catalog plans={me.plans} pick={pick} ent={e} sadiraLabel="Ke bagian SADIRA PRO" sadiraPrice={me.sadira?.price} onSadira={() => document.getElementById('sadira')?.scrollIntoView({ behavior: 'smooth' })} />
      </section>

      <Sadira me={me} />

      {me.orders.some(o => o.status !== 'pending' && o.status !== 'submitted') && (
        <details className="rt-card p-5">
          <summary className="cursor-pointer font-semibold">Riwayat tagihan</summary>
          <ul className="mt-3 divide-y divide-[#e5e0da] text-sm">
            {me.orders.filter(o => o.status !== 'pending' && o.status !== 'submitted').map(o => (
              <li key={o.order_id} className="py-2 flex flex-wrap justify-between gap-2">
                <span><span className="font-mono">{o.reference}</span> · {what(o)} · {rp(o.total_amount)}</span>
                <span className="text-neutral-700">{(STATUS[o.status] || STATUS.pending)[0]}{o.review_note ? ': ' + o.review_note : ''} · {tgl(o.created_at)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
