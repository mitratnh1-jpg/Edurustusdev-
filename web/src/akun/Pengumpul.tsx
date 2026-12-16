import { useEffect, useState } from 'react';
import { api, apiJson, copy, jam, type Ent } from './lib';
import { Skeleton } from './Skel';

type Col = { id: string; label: string; active: number; created_at: string; results: number; quizzes: number };
type Res = { id: string; kind: 'quiz' | 'worksheet'; quiz_id: string; title: string; name: string; cls: string; num: string; status: string; created_at: string; result: Record<string, any> | null };

const url = (id: string) => window.location.origin + '/api/edu/q/' + id;
const csvCell = (v: unknown) => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /^[=+\-@\t\r]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`; };

function Token({ id, token, onClose }: { id: string; token: string; onClose: () => void }) {
  const [c, setC] = useState('');
  const cp = async (k: string, v: string) => { if (await copy(v)) { setC(k); setTimeout(() => setC(''), 1500); } };
  return (
    <div className="rt-card p-5 border-sky-300 relative">
      <button type="button" aria-label="Tutup" onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold">×</button>
      <h3 className="font-semibold pr-10">Simpan dua data ini sekarang</h3>
      <p className="text-sm text-neutral-700 mt-1">Token admin hanya ditampilkan sekali. Bila hilang, buat token baru.</p>
      <dl className="mt-3 space-y-3 text-sm">
        <div><dt className="rt-label">Alamat pengumpul</dt><dd className="mt-1 flex gap-2"><code className="rt-input !py-2 break-all">{url(id)}</code><button type="button" className="rt-btn rt-btn-sm" onClick={() => cp('u', url(id))}>{c === 'u' ? 'Tersalin' : 'Salin'}</button></dd></div>
        <div><dt className="rt-label">Token admin (khusus Quiz Studio)</dt><dd className="mt-1 flex gap-2"><code className="rt-input !py-2 break-all">{token}</code><button type="button" className="rt-btn rt-btn-sm" onClick={() => cp('t', token)}>{c === 't' ? 'Tersalin' : 'Salin'}</button></dd></div>
      </dl>
      <ol className="mt-3 list-decimal pl-5 text-sm space-y-1">
        <li><b>Quiz Studio:</b> pilih mode Connected, tempel alamat pengumpul dan token admin, tekan <b>Uji koneksi</b>, lalu <b>Daftarkan kuis</b>. Tidak perlu Apps Script.</li>
        <li><b>Worksheet Studio:</b> pilih jenis <b>Pro Cloud</b>, lalu di langkah Kirim tekan <b>Buat pengumpul untuk lembar ini</b>, atau tempel alamat pengumpul ini di kolom <b>Alamat pengumpul cloud</b>.</li>
      </ol>
    </div>
  );
}

function Hasil({ c }: { c: Col }) {
  const [rows, setRows] = useState<Res[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { apiJson<{ results: Res[] }>(`collectors/${c.id}/results`).then(d => setRows(d.results)).catch(e => setErr(e.message)); }, [c.id]);
  const csv = () => {
    if (!rows) return;
    const head = ['waktu', 'jenis', 'judul', 'nama', 'kelas', 'nomor', 'nilai', 'benar', 'salah', 'kosong', 'menunggu_dinilai', 'status', 'durasi_detik', 'peringatan', 'jawaban'];
    const body = rows.map(r => { const x = r.result || {}; return [jam(r.created_at), r.kind === 'quiz' ? 'Kuis' : 'Lembar kerja', r.title, r.name, r.cls, r.num, x.score, x.correct, x.wrong, x.unanswered ?? '', x.manual_pending ?? x.pending ?? '', r.status, x.duration_seconds, x.warnings ?? '', x.answers || x.rows || ''].map(csvCell).join(','); });
    const blob = new Blob(['﻿' + [head.join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hasil-${c.label.replace(/[^\w-]+/g, '-').toLowerCase()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (err) return <p role="alert" className="text-sm text-red-800 mt-3">{err}</p>;
  if (!rows) return <div className="mt-3"><Skeleton /></div>;
  if (!rows.length) return <p className="mt-3 text-sm text-neutral-700">Belum ada kiriman murid.</p>;
  return (
    <div className="mt-3">
      <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={csv}>Unduh CSV (buka di Excel/Spreadsheet)</button>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-left rt-label"><th className="py-2 pr-3">Nama</th><th className="pr-3">Kelas</th><th className="pr-3">Judul</th><th className="pr-3">Nilai</th><th className="pr-3">Status</th><th>Waktu</th></tr></thead>
          <tbody className="divide-y divide-[#e5e0da]">
            {rows.slice(0, 300).map(r => (
              <tr key={r.id}>
                <td className="py-2 pr-3">{r.name}</td><td className="pr-3">{r.cls}</td><td className="pr-3">{r.title}</td>
                <td className="pr-3 font-semibold">{r.result?.score ?? (r.result?.manual_pending ? 'Dinilai guru' : '-')}</td>
                <td className="pr-3">{r.kind === 'worksheet' ? 'Lembar kerja' : r.status.replace('_late', ' (terlambat)').replace('auto_submitted', 'otomatis').replace('submitted', 'terkirim').replace('timeout', 'waktu habis')}</td>
                <td>{jam(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 300 && <p className="mt-2 text-xs text-neutral-600">Tabel menampilkan 300 kiriman terbaru. CSV berisi semuanya ({rows.length}).</p>}
      </div>
    </div>
  );
}

export default function Pengumpul({ ent }: { ent: Ent }) {
  const [cols, setCols] = useState<Col[] | null>(null);
  const [label, setLabel] = useState('');
  const [fresh, setFresh] = useState<{ id: string; token: string } | null>(null);
  const [open, setOpen] = useState('');
  const [err, setErr] = useState('');
  const load = () => apiJson<{ collectors: Col[] }>('collectors').then(d => setCols(d.collectors)).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const act = async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } };
  return (
    <div className="space-y-4">
      <section className="rt-card p-5">
        <h2 className="text-lg font-semibold">Pengumpul hasil kuis dan lembar kerja</h2>
        <p className="mt-1 text-sm text-neutral-700">Pengganti Google Apps Script: murid mengerjakan kuis atau lembar kerja, dan hasilnya masuk ke sini. Untuk kuis, nilai dihitung di server dan kunci jawaban tidak dikirim ke perangkat murid; lembar kerja mengirim nilai dari lembar murid. Jawaban murid disimpan 180 hari.</p>
        {ent.status !== 'active'
          ? <p className="mt-3 text-sm rt-card-sand p-3">Membuat pengumpul baru butuh paket PRO aktif.</p>
          : (
            <form className="mt-3 flex flex-col sm:flex-row gap-2" onSubmit={e => { e.preventDefault(); act(async () => { const r = await apiJson<{ id: string; admin_token: string }>('collectors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label }) }); setFresh({ id: r.id, token: r.admin_token }); setLabel(''); }); }}>
              <label htmlFor="lbl" className="sr-only">Nama pengumpul</label>
              <input id="lbl" className="rt-input" maxLength={80} placeholder="Nama, misalnya Kelas 7A Semester Ganjil" value={label} onChange={e => setLabel(e.target.value)} />
              <button className="rt-btn rt-btn-primary">Buat pengumpul</button>
            </form>
          )}
      </section>
      {fresh && <Token id={fresh.id} token={fresh.token} onClose={() => setFresh(null)} />}
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      {!cols ? <Skeleton /> : cols.map(c => (
        <article key={c.id} className="rt-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold">{c.label} {!c.active && <span className="rt-pill ml-1">Nonaktif</span>}</h3>
              <p className="text-sm text-neutral-600">{c.quizzes} kuis terdaftar · {c.results} kiriman · dibuat {jam(c.created_at)}</p>
              <p className="mt-1 text-xs font-mono break-all text-neutral-700">{url(c.id)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rt-btn rt-btn-sm" onClick={() => copy(url(c.id))}>Salin alamat</button>
              <button type="button" className="rt-btn rt-btn-sm" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? '' : c.id)}>{open === c.id ? 'Tutup hasil' : 'Lihat hasil'}</button>
              <button type="button" className="rt-btn rt-btn-sm" onClick={() => act(() => api(`collectors/${c.id}/active`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !c.active }) }))}>{c.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button type="button" className="rt-btn rt-btn-sm" onClick={() => { if (confirm('Buat token admin baru? Token lama tidak berlaku lagi.')) act(async () => { const r = await apiJson<{ admin_token: string }>(`collectors/${c.id}/token`, { method: 'POST' }); setFresh({ id: c.id, token: r.admin_token }); }); }}>Token baru</button>
              <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => { if (confirm(`Hapus "${c.label}" beserta semua hasilnya? Unduh CSV dulu bila perlu.`)) act(() => api(`collectors/${c.id}`, { method: 'DELETE' })); }}>Hapus</button>
            </div>
          </div>
          {open === c.id && <Hasil c={c} />}
        </article>
      ))}
    </div>
  );
}
