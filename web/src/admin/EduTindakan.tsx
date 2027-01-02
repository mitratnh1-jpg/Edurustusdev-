import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { tglPanjang } from '../lib/tanggal';
import { SkelTable } from './Skel';
import { Icon } from './icons';
import { Baris, Kotak, Lipat, lalu } from './EduBagian';
import { blokir, CentangBlokir } from './Blokir';
import { EduLapor } from './EduLapor';
import { OrderCard, rp, type Order } from './EduTagihan';

export type UserRow = { user_id: string; email: string; name: string; sekolah?: string | null; verified?: boolean; provider: string; created_at: string; last_sign_in_at: string | null; state: string; plan_name: string | null; valid_until: string | null; classes: number; students: number; paid_total: number; schools: string | null; sadira: string; sadira_free_used: number; tier?: string | null; source?: string | null };
export type UserList = { total: number; page: number; limit: number; all: number; counts: Record<string, number>; tiers?: Record<string, number>; rows: UserRow[] };
type Wait = { user_id: string; email: string; name: string; created_at: string; sekolah?: string | null; verified?: boolean };

const OTOMATIS = /@(([a-z0-9-]+\.)+sch\.id|([a-z0-9-]+\.)*belajar\.id)$/i;
const KEADAAN: Record<string, string> = { trial: 'PRO Gratis', rejected: 'Ditolak', free: 'Free', suspended: 'Ditangguhkan', paid: 'Berlangganan', ended: 'Paket berakhir' };
const masuk = (provider?: string) => provider === 'google' ? 'Google, ' : provider ? 'Tautan email, ' : '';
const trial = (action: string, args: Row) => api('edu/trial', { method: 'POST', json: { action, args } });
const TERBARU = 5;

function Pendaftar({ segar, onDone, lihat }: { segar: number; onDone: (m: string) => void; lihat: (u: UserRow) => void }) {
  const d = useLoad<{ users: Wait[] }>(() => trial('pending', {}), [segar]);
  const a = useLoad<{ result: UserList }>(() => api('edu/users', { method: 'POST', json: { action: 'list', args: { q: '', state: 'all', page: 0 } } }), [segar]);
  const [tolak, setTolak] = useState(''), [curang, setCurang] = useState(false), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState('');
  const tunggu = d.data?.users || [], semua = a.data?.result?.rows || [], penuh = tunggu.length >= 100;
  const cara = new Map(semua.map(u => [u.user_id, u.provider])), idTunggu = new Set(tunggu.map(w => w.user_id));
  const belum = d.data && !penuh ? semua.filter(u => u.state === 'pending' && !idTunggu.has(u.user_id)) : [], idBelum = new Set(belum.map(u => u.user_id));
  const baru = semua.filter(u => !idTunggu.has(u.user_id) && !idBelum.has(u.user_id)).slice(0, TERBARU);
  const label = (u: UserRow) => u.state === 'pending' ? 'Menunggu' : u.state === 'trial' && (u.sekolah || OTOMATIS.test(u.email)) ? 'Aktif otomatis' : u.state === 'trial' && !u.last_sign_in_at ? 'Disetujui, belum masuk' : u.plan_name && u.state !== 'trial' ? u.plan_name : KEADAAN[u.state] || u.state;
  const putus = async (kind: 'approve' | 'reject', w: Wait, siap: boolean) => {
    setErr('');
    if (kind === 'reject' && why.trim().length < 5) { setErr('Isi alasan penolakan minimal 5 karakter.'); return; }
    if (kind === 'reject' && !confirm(curang ? `Tolak dan blokir ${w.email}? Email ini tidak bisa masuk atau mendaftar lagi sampai blokirnya dibuka admin.` : `Tolak PRO Gratis untuk ${w.email}? Akun masih bisa masuk dan membeli paket berbayar.`)) return;
    setBusy(w.user_id);
    try {
      await trial(kind, { user_id: w.user_id, reason: kind === 'reject' ? why.trim() : '' });
      const pesan = kind === 'reject' && curang ? await blokir({ user_id: w.user_id }, why.trim()) : '';
      setTolak(''); setCurang(false); setWhy('');
      onDone(pesan || (kind === 'approve' ? `PRO Gratis ${w.email} disetujui.${siap || w.verified ? '' : ' Aktif setelah guru membuka tautan di emailnya.'}` : `PRO Gratis ${w.email} ditolak.`));
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(''); }
  };
  const baris = (w: Wait, siap: boolean) => (<Baris key={w.user_id} tanda={siap} judul={w.name || w.email} rinci={[w.name ? w.email : '', w.sekolah ? `Mengajar di ${w.sekolah}` : '', <span title={fmt(w.created_at)}>{masuk(cara.get(w.user_id))}{lalu(w.created_at)}</span>, siap ? '' : w.verified ? 'Aktif setelah guru masuk dan mengisi nama sekolah.' : 'Bisa disetujui sekarang. Aktif setelah guru membuka tautan di emailnya.']} status={siap ? 'Menunggu' : w.verified ? 'Belum mengisi sekolah' : 'Belum verifikasi email'} warna={siap ? 'tunggu' : undefined} aksi={<>
        <button type="button" className="btn danger" disabled={!!busy} aria-expanded={tolak === w.user_id} aria-label={'Tolak ' + w.email} onClick={() => { setTolak(tolak === w.user_id ? '' : w.user_id); setWhy(''); setCurang(false); setErr(''); }}>Tolak</button>
        <button type="button" className="btn pri" disabled={!!busy} aria-label={'Setujui ' + w.email} onClick={() => void putus('approve', w, siap)}>{busy === w.user_id && tolak !== w.user_id ? 'Menyimpan…' : 'Setujui'}</button></>}>
        {tolak === w.user_id && <form className="form" onSubmit={e => { e.preventDefault(); void putus('reject', w, siap); }}>
          <div className="fld wide"><label htmlFor={'rj-' + w.user_id}>Alasan penolakan (wajib, tercatat di audit)</label><input id={'rj-' + w.user_id} autoFocus maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
          <CentangBlokir id={'cb-' + w.user_id} nilai={curang} ubah={setCurang} />
          <div className="foot"><button className="btn danger" disabled={!!busy}>{curang ? 'Tolak dan blokir' : 'Tolak PRO Gratis'}</button></div>
        </form>}
  </Baris>);
  return (<Kotak id="edu-pendaftar" judul="Pendaftar baru" jumlah={tunggu.length} tautan={['Lihat semua', '#/edu_pro/pengguna']}>
    {(d.err || a.err) && <p className="err pro-pesan" role="alert">{d.err || a.err}</p>}
    {!d.data && !d.err && <div className="pro-pesan"><SkelTable cols={3} rows={2} /></div>}
    {err && <p className="err pro-pesan" role="alert">{err}</p>}
    {d.data && <ul className="pro-daftar">
      {tunggu.map(w => baris(w, true))}
      {belum.map(w => baris(w, false))}
      {baru.map(u => <Baris key={u.user_id} judul={u.name || u.email} rinci={[u.name ? u.email : '', u.sekolah ? `Mengajar di ${u.sekolah}` : '', <span title={fmt(u.created_at)}>{masuk(u.provider)}{lalu(u.created_at)}</span>]} status={label(u)} warna={u.state === 'trial' || u.state === 'paid' ? 'aktif' : undefined} aksi={<button type="button" className="btn" aria-label={'Detail ' + u.email} onClick={() => lihat(u)}>Detail</button>} />)}
    </ul>}
    {d.data && !tunggu.length && !belum.length && !baru.length && a.data && <p className="dim pro-pesan">Belum ada pendaftar.</p>}
    {penuh && <p className="dim pro-pesan">Menampilkan 100 pendaftar terbaru yang menunggu. Sisanya muncul setelah ini diputuskan.</p>}
  </Kotak>);
}

function Bayar({ orders, usang, onDone }: { orders: Order[]; usang: number; onDone: (m: string) => void }) {
  const [buka, setBuka] = useState('');
  return (<Kotak id="edu-bayar" judul="Pembayaran menunggu" jumlah={orders.length} tautan={['Lihat semua', '#/edu_pro/pembayaran']}>
    {orders.length ? <ul className="pro-daftar">
      {orders.map(o => <Baris key={o.order_id} judul={rp(o.total_amount)} rinci={[`${o.plan_name}. Pengirim: ${o.sender_name || 'belum diisi'}`, `${o.school_name || o.email}${o.transfer_date ? ', transfer ' + tglPanjang(o.transfer_date) : ''}`]} status="Cek mutasi" warna="tunggu"
        aksi={<button type="button" className="btn pri" aria-expanded={buka === o.order_id} aria-label={(buka === o.order_id ? 'Tutup ' : 'Periksa ') + o.reference} onClick={() => setBuka(buka === o.order_id ? '' : o.order_id)}>{buka === o.order_id ? 'Tutup' : 'Periksa'}</button>}>
        {buka === o.order_id && <OrderCard o={o} onDone={onDone} />}
      </Baris>)}
    </ul> : <p className="dim pro-pesan">Tidak ada pembayaran yang menunggu.</p>}
    {usang > 0 && <p className="pro-pesan pro-usang"><Icon n="alert" />{usang} tagihan dilapor transfer lalu kedaluwarsa. <a href="#/edu_pro/pembayaran">Cocokkan dengan mutasi</a></p>}
  </Kotak>);
}

export function EduTindakan({ segar, orders, usang, laporan, onDone, lihat }: { segar: number; orders: Order[]; usang: number; laporan: number; onDone: (m: string) => void; lihat: (u: UserRow) => void }) {
  return (<>
    <Pendaftar segar={segar} onDone={onDone} lihat={lihat} />
    <Bayar orders={orders} usang={usang} onDone={onDone} />
    <Lipat id="edu-lapor" ikon="shield" judul="Laporan halaman murid" jumlah={laporan}><EduLapor baru={laporan} onDone={onDone} /></Lipat>
  </>);
}
