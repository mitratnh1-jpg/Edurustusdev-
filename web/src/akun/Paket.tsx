import { useRef, useState } from 'react';
import { BANK, copy, newKey, rp, rpc, tgl, ukuran, type Cloud, type Me, type Order, type Plan } from './lib';

const STATUS: Record<string, [string, string]> = {
  pending: ['Menunggu transfer', 'bg-amber-50 text-amber-900 border-amber-200'],
  submitted: ['Menunggu verifikasi admin', 'bg-sky-50 text-sky-900 border-sky-200'],
  paid: ['Lunas, paket aktif', 'bg-emerald-50 text-emerald-900 border-emerald-200'],
  rejected: ['Ditolak', 'bg-red-50 text-red-900 border-red-200'],
  cancelled: ['Dibatalkan', 'bg-neutral-100 text-neutral-700 border-neutral-200'],
  expired: ['Kedaluwarsa', 'bg-neutral-100 text-neutral-700 border-neutral-200'],
};

function Bar({ label, used, max, fmt = (n: number) => String(n) }: { label: string; used: number; max: number; fmt?: (n: number) => string }) {
  const pct = max > 0 ? Math.min(100, Math.round(used / max * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><span className="text-neutral-700">{fmt(used)} / {max > 0 ? fmt(max) : '-'}</span></div>
      <div className="mt-1 h-2 rounded-full bg-neutral-200" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-2 rounded-full ${pct >= 90 ? 'bg-red-600' : 'bg-[#0369A1]'}`} style={{ width: pct + '%' }} />
      </div>
    </div>
  );
}

function Buy({ plan, me, reload }: { plan: Plan; me: Me; reload: () => Promise<void> }) {
  const [period, setPeriod] = useState<'semester' | 'year'>('year');
  const [school, setSchool] = useState(me.schools[0]?.school_id || '');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(newKey());
  const multi = plan.seats > 1;
  return (
    <form className="mt-4 space-y-3" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setMsg('');
      try {
        await rpc('edu_order_create', { p_plan: plan.code, p_period: period, p_school_id: multi && school ? school : null, p_school_name: multi && !school ? name : null, p_idempotency_key: key.current });
        key.current = newKey(); await reload();
        document.getElementById('tagihan')?.scrollIntoView({ behavior: 'smooth' });
      } catch (err) { setMsg(err instanceof Error ? err.message : String(err)); }
      setBusy(false);
    }}>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Periode</legend>
        {(['semester', 'year'] as const).map(p => (
          <label key={p} className={`rt-tab cursor-pointer ${period === p ? '!bg-[#080B14] !text-white' : ''}`}>
            <input type="radio" name={'per-' + plan.code} className="sr-only" checked={period === p} onChange={() => setPeriod(p)} />
            {p === 'semester' ? `6 bulan · ${rp(plan.semester_price)}` : `12 bulan · ${rp(plan.year_price)}`}
          </label>
        ))}
      </fieldset>
      {multi && (
        <div>
          <label htmlFor={'sk-' + plan.code} className="text-sm font-medium">Sekolah</label>
          {me.schools.length > 0 && (
            <select id={'sk-' + plan.code} className="rt-input mt-1" value={school} onChange={e => setSchool(e.target.value)}>
              {me.schools.map(s => <option key={s.school_id} value={s.school_id}>{s.name}</option>)}
              <option value="">Sekolah baru…</option>
            </select>
          )}
          {!school && <input id={me.schools.length ? undefined : 'sk-' + plan.code} className="rt-input mt-2" maxLength={120} placeholder="Nama sekolah, misalnya SMK Negeri 1 Contoh" value={name} onChange={e => setName(e.target.value)} />}
        </div>
      )}
      {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
      <button className="rt-btn rt-btn-primary w-full" disabled={busy}>{busy ? 'Membuat tagihan…' : 'Buat tagihan'}</button>
    </form>
  );
}

function Pay({ o, reload }: { o: Order; reload: () => Promise<void> }) {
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
        try { await rpc('edu_order_submit', { p_order_id: o.order_id, p_sender_name: sender, p_transfer_date: date }); await reload(); }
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

export default function Paket({ me, cloud, reload }: { me: Me; cloud: Cloud | null; reload: (fresh?: boolean) => Promise<void> }) {
  const e = me.entitlement, u = cloud?.usage;
  const r = () => reload(true);
  const open = me.orders.filter(o => o.status === 'pending' || o.status === 'submitted');
  return (
    <div className="space-y-5">
      <section className="rt-card p-5">
        <h2 className="text-lg font-semibold">Pemakaian</h2>
        {e.status === 'none'
          ? <p className="mt-2 text-sm text-neutral-700">Belum ada paket PRO. Studio tetap bisa dipakai gratis; data tersimpan di perangkat Anda.</p>
          : <div className="mt-3 grid sm:grid-cols-3 gap-4">
              <Bar label="Cadangan cloud" used={u?.docs || 0} max={e.docs_limit} />
              <Bar label="Penyimpanan" used={(u?.doc_bytes || 0) + (u?.file_bytes || 0)} max={e.storage_mb * 1048576} fmt={ukuran} />
              <Bar label="Kiriman murid bulan ini" used={u?.submissions_month || 0} max={e.submissions_month} />
            </div>}
      </section>

      {open.length > 0 && (
        <section id="tagihan" className="rt-card p-5">
          <h2 className="text-lg font-semibold">Tagihan berjalan</h2>
          {open.map(o => {
            const p = me.plans.find(x => x.code === o.plan), [label, cls] = STATUS[o.status] || STATUS.pending;
            return (
              <article key={o.order_id} className="mt-4 border-t border-[#e5e0da] pt-4 first:border-0 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{p?.name || o.plan} · {o.months} bulan <span className="font-mono text-xs text-neutral-600">{o.reference}</span></h3>
                  <span className={`text-xs border rounded px-2 py-1 ${cls}`}>{label}</span>
                </div>
                {o.status === 'pending' && <Pay o={o} reload={r} />}
                {o.status === 'submitted' && <p className="mt-2 text-sm text-neutral-700">Konfirmasi transfer {rp(o.total_amount)} dari {o.sender_name} sudah diterima. Admin akan memeriksa mutasi rekening; paket aktif otomatis setelah diverifikasi.</p>}
                <button type="button" className="rt-btn rt-btn-sm rt-btn-danger mt-3" onClick={async () => { if (confirm('Batalkan tagihan ' + o.reference + '?')) { try { await rpc('edu_order_cancel', { p_order_id: o.order_id }); await r(); } catch (err) { alert(err instanceof Error ? err.message : String(err)); } } }}>Batalkan tagihan</button>
              </article>
            );
          })}
        </section>
      )}

      <section aria-labelledby="pilih" className="space-y-3">
        <h2 id="pilih" className="text-lg font-semibold">{e.status === 'none' ? 'Pilih paket' : 'Perpanjang atau ganti paket'}</h2>
        <p className="text-sm text-neutral-700">Bayar per 6 atau 12 bulan lewat transfer bank. Paket 12 bulan dihitung 10 bulan. Perpanjangan menambah masa aktif dari tanggal berakhir paket yang sama.</p>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {me.plans.map(p => (
            <article key={p.code} className={`rt-card p-5 flex flex-col ${e.plan === p.code ? 'ring-2 ring-[#0369A1]' : ''}`}>
              <p className="rt-label">{p.seats > 1 ? `${p.seats} guru` : '1 guru'}</p>
              <h3 className="text-lg font-semibold mt-1">{p.name}</h3>
              <p className="mt-1"><span className="text-2xl font-semibold">{rp(p.monthly_price)}</span><span className="text-sm text-neutral-600">/bulan</span></p>
              <ul className="mt-3 space-y-1 text-sm text-neutral-700 list-disc pl-5">
                <li>Semua studio: cadangan cloud {p.docs_limit} berkas per guru</li>
                <li>Penyimpanan {p.storage_mb >= 1024 ? p.storage_mb / 1024 + ' GB' : p.storage_mb + ' MB'} per guru</li>
                <li>{p.submissions_month} kiriman kuis/lembar kerja murid per bulan</li>
                {p.features.includes('hadir') ? <li>Hadir: kelas tanpa batas</li> : <li>Hadir: 2 kelas (gratis)</li>}
                {p.seats > 1 && <li>Undang guru lewat email; data tiap guru terpisah</li>}
              </ul>
              <div className="mt-auto"><Buy plan={p} me={me} reload={r} /></div>
            </article>
          ))}
        </div>
        <p className="text-xs text-neutral-600">SADIRA PRO dibayar terpisah per sesi antrean rapor di halaman SADIRA PRO.</p>
      </section>

      {me.orders.some(o => o.status !== 'pending' && o.status !== 'submitted') && (
        <details className="rt-card p-5">
          <summary className="cursor-pointer font-semibold">Riwayat tagihan</summary>
          <ul className="mt-3 divide-y divide-[#e5e0da] text-sm">
            {me.orders.filter(o => o.status !== 'pending' && o.status !== 'submitted').map(o => (
              <li key={o.order_id} className="py-2 flex flex-wrap justify-between gap-2">
                <span><span className="font-mono">{o.reference}</span> · {me.plans.find(x => x.code === o.plan)?.name || o.plan} · {rp(o.total_amount)}</span>
                <span className="text-neutral-700">{(STATUS[o.status] || STATUS.pending)[0]}{o.review_note ? ': ' + o.review_note : ''} · {tgl(o.created_at)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
