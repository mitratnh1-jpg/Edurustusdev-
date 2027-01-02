import { useState, type FormEvent } from 'react';
import { rpc } from './lib';

const CONTOH = 'Tulis nama sekolah lengkap, misalnya SMP Negeri 1 Contoh.';

export function AsalSekolah({ reload }: { reload: () => Promise<void> }) {
  const [nama, setNama] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const kirim = async (e: FormEvent) => {
    e.preventDefault();
    const n = nama.replace(/\s+/g, ' ').trim();
    if (n.length < 5 || (n.match(/\p{L}/gu) || []).length < 4) { setErr(CONTOH); document.getElementById('asal-sekolah')?.focus(); return; }
    setErr(''); setBusy(true);
    try { await rpc('edu_isi_sekolah', { p_sekolah: n }); await reload(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } finally { setBusy(false); }
  };
  return (
    <section aria-labelledby="asal-judul" className="rt-card p-5 border-2 !border-[#0369A1]">
      <h2 id="asal-judul" className="text-lg font-semibold">Anda mengajar di sekolah mana?</h2>
      <p className="mt-1 text-sm text-neutral-700">Cukup diisi sekali. Akses gratis biasanya langsung aktif; bila jatah hari ini penuh, admin memeriksanya dulu.</p>
      <form className="mt-4" noValidate onSubmit={kirim}>
        <label htmlFor="asal-sekolah" className="text-sm font-medium">Nama sekolah atau madrasah</label>
        <input id="asal-sekolah" className="rt-input mt-1" maxLength={120} autoComplete="organization" required placeholder="SMP Negeri 1 Contoh" value={nama} aria-invalid={!!err} aria-describedby={err ? 'asal-galat asal-ket' : 'asal-ket'} onChange={e => setNama(e.target.value)} />
        {err && <p id="asal-galat" role="alert" className="mt-1 text-sm text-red-800">{err}</p>}
        <p id="asal-ket" className="mt-1 text-xs text-neutral-700">Hanya dilihat admin Rutusdev Edu untuk memastikan akun ini milik guru.</p>
        <button type="submit" className="rt-btn rt-btn-primary mt-4 w-full sm:w-auto" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim nama sekolah'}</button>
      </form>
    </section>
  );
}
