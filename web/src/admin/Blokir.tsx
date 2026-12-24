import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelTable } from './Skel';
import { Icon } from './icons';

export const aturan = (action: string, args: Row) => api('edu/aturan', { method: 'POST', json: { action, args } });

export async function blokir(target: { user_id: string } | { order_id: string }, reason: string): Promise<string> {
  const r = (await aturan('blokir', { ...target, reason }))?.result || {};
  return `${r.email} diblokir. Email ini tidak bisa masuk atau mendaftar lagi.`;
}

export function CentangBlokir({ id, nilai, ubah }: { id: string; nilai: boolean; ubah: (v: boolean) => void }) {
  return (<label className="cek wide" htmlFor={id}><input id={id} type="checkbox" checked={nilai} onChange={e => ubah(e.target.checked)} /><span>Ada indikasi kecurangan: blokir email ini sehingga tidak bisa masuk atau mendaftar lagi</span></label>);
}

type Baris = { sidik: string; email: string; user_id: string | null; actor: string; reason: string; at: string };

export function DaftarBlokir({ onDone }: { onDone: (m: string) => void }) {
  const d = useLoad<{ result: { rows: Baris[] } }>(() => aturan('blokir_daftar', {}), []);
  const [buka, setBuka] = useState(''), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const rows = d.data?.result?.rows || [], terpilih = rows.find(b => b.sidik === buka);
  const lepas = async (b: Baris) => {
    setErr('');
    if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
    if (!confirm(`Buka blokir ${b.email}? Email ini bisa masuk dan mendaftar lagi.`)) return;
    setBusy(true);
    try {
      await aturan('buka_blokir', { sidik: b.sidik, reason: why.trim() });
      setBuka(''); setWhy(''); d.reload();
      onDone(`Blokir ${b.email} dibuka.`);
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (<section className="box" id="edu-blokir"><h3><Icon n="shield" />Email yang diblokir</h3>
    <p className="dim">Pemblokiran dipakai bila ada indikasi kecurangan. Email tidak bisa masuk, mendaftar ulang, atau dipakai sebagai email baru akun lain, termasuk variasi titik dan tanda tambah di Gmail. Data akun tidak dihapus. Untuk memblokir, buka detail pelanggan atau centang pilihan blokir saat menolak pembayaran.</p>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {!d.data && !d.err && <SkelTable cols={4} rows={2} />}
    {d.data && (rows.length ? <div className="tbl"><table><thead><tr><th>Email</th><th>Alasan</th><th>Oleh</th><th>Waktu</th><th><span className="sr-only">Aksi</span></th></tr></thead><tbody>
      {rows.map(b => <tr key={b.sidik}><td><b>{b.email}</b>{!b.user_id && <><br /><span className="dim">akun sudah dihapus</span></>}</td><td>{b.reason}</td><td>{b.actor}</td><td>{fmt(b.at)}</td>
        <td><button type="button" className="btn" disabled={busy} aria-expanded={buka === b.sidik} onClick={() => { setBuka(buka === b.sidik ? '' : b.sidik); setWhy(''); setErr(''); }}>Buka blokir</button></td></tr>)}
    </tbody></table></div> : <p className="dim">Belum ada email yang diblokir.</p>)}
    {terpilih && <form className="form" onSubmit={e => { e.preventDefault(); void lepas(terpilih); }}>
      <p className="wide"><b>Buka blokir {terpilih.email}</b></p>
      <div className="fld wide"><label htmlFor="bb-why">Alasan (wajib, tercatat di audit)</label><input id="bb-why" maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
      <div className="foot"><button className="btn pri" disabled={busy}>Izinkan email ini lagi</button></div>
    </form>}
    {err && <p className="err" role="alert">{err}</p>}
  </section>);
}
