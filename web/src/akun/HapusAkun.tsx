import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, clearHint, db, type Me } from './lib';
import TombolEkspor from './Ekspor';

export function AkunTerhapus() {
  return (
    <main className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-semibold">Akun sudah dihapus</h1>
      <p className="mt-3 text-neutral-700">Akun dan data cloud Anda sudah dihapus permanen. Data yang tersimpan di peramban perangkat ini tetap ada sampai Anda menghapusnya lewat tombol Hapus data di tiap aplikasi.</p>
      <button type="button" className="rt-btn rt-btn-primary mt-4" onClick={() => window.location.replace('/akun/')}>Selesai</button>
    </main>
  );
}

export default function HapusAkun({ me, close, onDone }: { me: Me | null; close: () => void; onDone: () => void }) {
  const [txt, setTxt] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const owner = !!me?.schools.some(s => s.seats.some(x => x.owner && x.email === me.email));
  const paid = me?.entitlement.status === 'active' && !me.entitlement.trial;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) close(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [busy, close]);
  const run = async () => {
    setBusy(true); setErr('');
    try {
      await api('account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'HAPUS' }) });
      clearHint(); onDone();
      await db().auth.signOut({ scope: 'local' }).catch(() => undefined);
    } catch (x) { setErr(x instanceof Error ? x.message : String(x)); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 p-2 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="hapus-akun-judul">
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 shadow-xl">
        <button type="button" aria-label="Tutup" disabled={busy} onClick={close} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"><X className="h-5 w-5" aria-hidden="true" /></button>
        <h2 id="hapus-akun-judul" className="pr-10 text-lg font-semibold">Hapus akun</h2>
        <p className="mt-3 text-sm text-neutral-700">Akun <b className="break-all">{me?.email}</b> dihapus permanen dan tidak bisa dipulihkan. Yang ikut terhapus:</p>
        <ul className="mt-2 list-disc pl-5 text-sm text-neutral-700 space-y-1">
          <li>Kelas, murid, presensi, jurnal, nilai, dan kas di Hadir.</li>
          <li>Cadangan cloud, berkas, ruang pengumpulan, dan jawaban murid.</li>
          <li>Riwayat tagihan, hak akses, dan data SADIRA PRO milik akun ini.</li>
        </ul>
        {paid && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Hak akses berbayar yang masih aktif ikut berakhir tanpa pengembalian dana.</p>}
        {owner && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Anda pemilik paket sekolah. Kursi guru lain di sekolah itu ikut berakhir.</p>}
        <p className="mt-3 text-sm text-neutral-700">Ekspor berisi data Hadir, isi cadangan cloud, jawaban murid, dan berkas unggahan dalam satu berkas ZIP. Tunggu sampai muncul tulisan Selesai.</p>
        <div className="mt-2"><TombolEkspor label="Unduh ekspor data dulu" kelas="rt-btn rt-btn-sm" mati={busy} /></div>
        <label htmlFor="hapus-konfirmasi" className="mt-4 block text-sm font-medium">Ketik <b>HAPUS</b> untuk mengonfirmasi</label>
        <input id="hapus-konfirmasi" className="rt-input mt-1" autoComplete="off" value={txt} onChange={e => setTxt(e.target.value)} disabled={busy} />
        {err && <p role="alert" className="mt-2 text-sm text-red-800">{err}</p>}
        <button type="button" className="mt-4 w-full rounded-xl bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50" disabled={busy || txt.trim().toUpperCase() !== 'HAPUS'} onClick={run}>{busy ? 'Menghapus...' : 'Hapus akun permanen'}</button>
      </div>
    </div>
  );
}
