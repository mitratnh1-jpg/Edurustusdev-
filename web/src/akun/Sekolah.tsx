import { useState } from 'react';
import { rpc, type Me, type School } from './lib';
import { APP_NOTE } from '../lib/appMode';

function Kelola({ s, reload }: { s: School; reload: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const used = s.seats.length + s.invites.length;
  const remove = async (em: string) => {
    if (!confirm('Lepas ' + em + ' dari ' + s.name + '?')) return;
    try { await rpc('edu_seat_remove', { p_school_id: s.school_id, p_email: em }); await reload(); } catch (e) { setMsg({ t: 'err', s: e instanceof Error ? e.message : String(e) }); }
  };
  return (
    <article className="rt-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">{s.name}</h3>
        <span className="rt-label">{used} / {s.capacity} kursi terpakai</span>
      </div>
      <ul className="mt-3 divide-y divide-[#e5e0da]">
        {s.seats.map(x => (
          <li key={x.email} className="py-2 flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 [overflow-wrap:anywhere]">{x.email}{x.owner && <span className="rt-pill ml-2">Pemilik</span>}</span>
            {!x.owner && <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => remove(x.email)}>Lepas</button>}
          </li>
        ))}
        {s.invites.map(em => (
          <li key={em} className="py-2 flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 [overflow-wrap:anywhere]">{em} <span className="text-neutral-600">· menunggu guru masuk pertama kali</span></span>
            <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => remove(em)}>Batalkan</button>
          </li>
        ))}
      </ul>
      {s.capacity <= 1
        ? <p className="mt-3 text-sm text-neutral-700">Kursi guru terbuka setelah paket sekolah untuk sekolah ini aktif.</p>
        : (
          <form className="mt-3 flex flex-col sm:flex-row gap-2" onSubmit={async e => {
            e.preventDefault(); setBusy(true); setMsg(null);
            try {
              const r = await rpc<{ added?: boolean; invited?: boolean }>('edu_seat_invite', { p_school_id: s.school_id, p_email: email });
              setMsg({ t: 'ok', s: r.added ? 'Guru ditambahkan. Paket langsung berlaku di akunnya.' : 'Undangan disimpan. Paket berlaku saat guru masuk pertama kali dengan email ini.' });
              setEmail(''); await reload();
            } catch (err) { setMsg({ t: 'err', s: err instanceof Error ? err.message : String(err) }); }
            setBusy(false);
          }}>
            <label htmlFor={'inv' + s.school_id} className="sr-only">Email guru</label>
            <input id={'inv' + s.school_id} type="email" className="rt-input" placeholder="Email akun guru (Google atau email)" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="rt-btn rt-btn-primary" disabled={busy || used >= s.capacity}>Tambah guru</button>
          </form>
        )}
      {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={`mt-2 text-sm ${msg.t === 'err' ? 'text-red-800' : 'text-sky-900'}`}>{msg.s}</p>}
    </article>
  );
}

export default function Sekolah({ me, reload, goPaket }: { me: Me; reload: (fresh?: boolean) => Promise<void>; goPaket?: () => void }) {
  const r = () => reload(true);
  return (
    <div className="space-y-4">
      {me.memberships.length > 0 && <p className="rt-card-sand p-4 text-sm">Anda terdaftar sebagai guru di: <b>{me.memberships.join(', ')}</b>. Paket sekolah otomatis berlaku di akun ini.</p>}
      {me.schools.length === 0 && !goPaket
        ? (!me.memberships.length && <p className="rt-card p-5 text-sm text-neutral-700">Belum ada sekolah yang terhubung ke akun ini.</p>)
        : me.schools.length === 0
        ? (
          <section className="rt-card p-5">
            <h2 className="text-lg font-semibold">Paket untuk sekolah</h2>
            <p className="mt-2 text-sm text-neutral-700">Paket PRO Sekolah 20 memberi kursi PRO untuk 20 guru. Setiap guru tetap memakai akun dan datanya sendiri; pemilik paket hanya mengatur siapa yang mendapat kursi.</p>
            {goPaket ? <button type="button" className="rt-btn rt-btn-primary mt-3" onClick={goPaket}>Lihat paket sekolah</button> : <p className="mt-3 text-sm text-neutral-700">{APP_NOTE}</p>}
          </section>
        )
        : me.schools.map(s => <Kelola key={s.school_id} s={s} reload={r} />)}
    </div>
  );
}
