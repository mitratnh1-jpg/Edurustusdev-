import { useEffect, useState } from 'react';
import { api, apiJson, jam, type Ent } from './lib';
import { Skeleton } from './Skel';

type Col = { id: string; label: string; active: number; created_at: string; results: number; quizzes: number };
type Res = { id: string; kind: 'quiz' | 'worksheet' | 'materi'; quiz_id: string; title: string; name: string; cls: string; num: string; status: string; created_at: string; result: Record<string, any> | null };

const url = (id: string) => window.location.origin + '/api/edu/q/' + id;
const csvCell = (v: unknown) => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /^[=+\-@\t\r]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`; };

function Hasil({ c }: { c: Col }) {
  const [all, setAll] = useState<Res[] | null>(null);
  const [err, setErr] = useState('');
  const [judul, setJudul] = useState('');
  const [kls, setKls] = useState('');
  useEffect(() => { apiJson<{ results: Res[] }>(`collectors/${c.id}/results`).then(d => setAll(d.results)).catch(e => setErr(e.message)); }, [c.id]);
  const kk = (v: string) => (v || '').trim().toUpperCase().replace(/\s+/g, ' ') || '-';
  const jj = (r: Res) => r.kind + '|' + r.quiz_id;
  const daftarJudul = all ? [...new Map(all.map(r => [jj(r), (r.kind === 'quiz' ? 'Kuis' : r.kind === 'materi' ? 'Materi' : 'Lembar kerja') + ': ' + (r.title || 'Tanpa judul')])).entries()] : [];
  const daftarKelas = all ? [...new Set(all.filter(r => !judul || jj(r) === judul).map(r => kk(r.cls)))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true })) : [];
  const rows = all ? all.filter(r => (!judul || jj(r) === judul) && (!kls || kk(r.cls) === kls)) : null;
  const csv = () => {
    if (!rows || !rows.length) return;
    const head = ['waktu', 'jenis', 'judul', 'nama', 'kelas', 'nomor', 'nilai', 'benar', 'salah', 'kosong', 'menunggu_dinilai', 'status', 'durasi_detik', 'peringatan', 'jawaban'];
    const body = rows.map(r => { const x = r.result || {}; return [jam(r.created_at), r.kind === 'quiz' ? 'Kuis' : r.kind === 'materi' ? 'Materi' : 'Lembar kerja', r.title, r.name, r.cls, r.num, x.score, x.correct, x.wrong, x.unanswered ?? '', x.manual_pending ?? x.pending ?? '', r.status, x.duration_seconds, x.warnings ?? '', x.answers || x.rows || ''].map(csvCell).join(','); });
    const blob = new Blob(['﻿' + [head.join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hasil-${(judul ? (all?.find(r => jj(r) === judul)?.title || 'kegiatan') : c.label).replace(/[^\w-]+/g, '-').toLowerCase()}${kls ? '-' + kls.replace(/[^\w-]+/g, '-').toLowerCase() : ''}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (err) return <p role="alert" className="text-sm text-red-800 mt-3">{err}</p>;
  if (!rows || !all) return <div className="mt-3"><Skeleton /></div>;
  if (!all.length) return <p className="mt-3 text-sm text-neutral-700">Belum ada kiriman murid.</p>;
  return (
    <div className="mt-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-sm"><span className="rt-label">Kegiatan</span>
          <select className="rt-input mt-1" value={judul} onChange={e => { setJudul(e.target.value); setKls(''); }}>
            <option value="">Semua kegiatan ({all.length})</option>
            {daftarJudul.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select></label>
        <label className="block text-sm"><span className="rt-label">Kelas</span>
          <select className="rt-input mt-1" value={kls} onChange={e => setKls(e.target.value)}>
            <option value="">Semua kelas</option>
            {daftarKelas.map(k => <option key={k} value={k}>{k === '-' ? 'Tanpa kelas' : 'Kelas ' + k}</option>)}
          </select></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={csv}>Unduh CSV (buka di Excel/Spreadsheet)</button>
        <span className="text-xs text-neutral-600">{rows.length} kiriman ditampilkan. PDF dan Excel per kegiatan ada di Rekap studio.</span>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-left rt-label"><th className="py-2 pr-3">Nama</th><th className="pr-3">Kelas</th><th className="pr-3">Judul</th><th className="pr-3">Nilai</th><th className="pr-3">Status</th><th>Waktu</th></tr></thead>
          <tbody className="divide-y divide-[#e5e0da]">
            {rows.slice(0, 300).map(r => (
              <tr key={r.id}>
                <td className="py-2 pr-3">{r.name}</td><td className="pr-3">{r.cls}</td><td className="pr-3">{r.title}</td>
                <td className="pr-3 font-semibold">{r.result?.score ?? (r.result?.manual_pending ? 'Dinilai guru' : '-')}</td>
                <td className="pr-3">{r.kind === 'worksheet' ? 'Lembar kerja' : r.kind === 'materi' ? 'Materi' : r.status.replace('_late', ' (terlambat)').replace('auto_submitted', 'otomatis').replace('submitted', 'terkirim').replace('timeout', 'waktu habis')}</td>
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
  const [open, setOpen] = useState('');
  const [err, setErr] = useState('');
  const load = () => apiJson<{ collectors: Col[] }>('collectors').then(d => { setCols(d.collectors); if (d.collectors.length === 1) setOpen(d.collectors[0].id); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const act = async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } };
  const auto = (c: Col) => c.label === 'Pengumpul otomatis';
  const urut = cols ? [...cols].sort((a, b) => Number(auto(b)) - Number(auto(a))) : null;
  return (
    <div className="space-y-4">
      <section className="rt-card p-5">
        <h2 className="text-lg font-semibold">Ruang pengumpulan hasil murid</h2>
        <p className="mt-1 text-sm text-neutral-700">Semua hasil murid dari kuis, lembar kerja, dan materi PRO masuk ke sini dengan sendirinya. Tidak perlu membuat pengumpul, menyalin alamat, atau memasang Apps Script.</p>
        <ol className="mt-3 list-decimal pl-5 text-sm space-y-1 text-neutral-700">
          <li>Buat kuis, lembar kerja, atau materi di studio PRO.</li>
          <li>Tekan <b>Buat tautan murid</b>, lalu bagikan tautan atau QR-nya.</li>
          <li>Begitu murid selesai, nilainya muncul di sini dan di Rekap studio. Pilih kegiatan dan kelas untuk memisahkan hasil.</li>
        </ol>
        <p className="mt-2 text-xs text-neutral-600">Untuk kuis, nilai dihitung di server dan kunci jawaban tidak dikirim ke perangkat murid. Jawaban murid disimpan 180 hari.</p>
        {ent.status !== 'active' && <p className="mt-3 text-sm rt-card-sand p-3">Pengumpulan otomatis aktif bersama paket PRO.</p>}
      </section>
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      {!urut ? <Skeleton /> : !urut.length ? <p className="rt-card p-5 text-sm text-neutral-700">Belum ada hasil. Ruang ini terisi otomatis setelah Anda membuat tautan murid pertama di studio PRO.</p> : urut.map(c => (
        <article key={c.id} className="rt-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold">{auto(c) ? 'Semua hasil murid' : c.label} {!c.active && <span className="rt-pill ml-1">Nonaktif</span>}</h3>
              <p className="text-sm text-neutral-600">{c.results} kiriman{c.quizzes ? ` · ${c.quizzes} kuis` : ''}{auto(c) ? ' · dibuat otomatis' : ' · pengumpul lama'} · sejak {jam(c.created_at)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? '' : c.id)}>{open === c.id ? 'Tutup hasil' : 'Lihat hasil'}</button>
              <button type="button" className={'rt-btn rt-btn-sm' + (c.active ? ' rt-btn-danger' : '')} onClick={() => { if (!c.active || confirm('Hentikan penerimaan hasil? Murid tidak bisa mengirim sampai diaktifkan lagi.')) act(() => api(`collectors/${c.id}/active`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !c.active }) })); }}>{c.active ? 'Hentikan penerimaan' : 'Terima hasil lagi'}</button>
              <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => { if (confirm(`Hapus ${auto(c) ? 'semua hasil murid' : '"' + c.label + '"'}? Tautan murid yang memakainya tidak bisa mengirim nilai lagi sampai tautan diperbarui. Unduh CSV dulu bila perlu.`)) act(() => api(`collectors/${c.id}`, { method: 'DELETE' })); }}>Hapus</button>
            </div>
          </div>
          {open === c.id && <Hasil c={c} />}
        </article>
      ))}
    </div>
  );
}
