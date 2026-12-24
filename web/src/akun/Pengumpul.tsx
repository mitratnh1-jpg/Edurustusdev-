import { useEffect, useMemo, useState } from 'react';
import { api, apiJson, db, jam, type Ent } from './lib';
import { cocokkan, kelasHadir, kolomList, muridHadir, nilaiDi, nilaiHadir, norm, simpan, sinkronOtomatis, skor, terapkan, type Kelas, type Link, type Murid, type Nilai } from './nilaiHadir';
import { semuaHasil } from './hasil';
import { Skeleton } from './Skel';

type Col = { id: string; label: string; active: number; created_at: string; results: number; quizzes: number };
type Res = { id: string; kind: 'quiz' | 'worksheet' | 'materi'; quiz_id: string; title: string; name: string; cls: string; num: string; status: string; created_at: string; result: Record<string, any> | null; kembar?: boolean };

const url = (id: string) => window.location.origin + '/api/edu/q/' + id;
const csvCell = (v: unknown) => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /^[=+\-@\t\r]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`; };

const TandaKembar = () => <span className="mt-1 block w-fit rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">Perlu dicek: nama sama</span>;

function KeHadir({ c, rows, title }: { c: Col; rows: Res[]; title: string }) {
  const r0 = rows[0], kind = r0.kind, ref = r0.quiz_id;
  const [kelas, setKelas] = useState<Kelas[] | null>(null);
  const [kid, setKid] = useState('');
  const [kolom, setKolom] = useState('f0');
  const [auto, setAuto] = useState(false);
  const [timpa, setTimpa] = useState(false);
  const [murid, setMurid] = useState<Murid[]>([]);
  const [nilai, setNilai] = useState<Nilai[]>([]);
  const [pilih, setPilih] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let ok = true;
    Promise.all([kelasHadir(db()), apiJson<{ links: Link[] }>('links').catch(() => ({ links: [] as Link[] }))]).then(([k, { links }]) => {
      if (!ok) return;
      setKelas(k);
      const l = links.find(x => x.kind === kind && x.ref === ref);
      if (l && k.some(x => x.id === l.class_id)) { setKid(l.class_id); setKolom(l.kolom); setAuto(!!l.auto); return; }
      const cnt = new Map<string, number>(); rows.forEach(r => cnt.set(norm(r.cls), (cnt.get(norm(r.cls)) || 0) + 1));
      const best = [...k].sort((a, b) => (cnt.get(norm(b.nama)) || 0) - (cnt.get(norm(a.nama)) || 0))[0];
      if (best && cnt.get(norm(best.nama))) setKid(best.id);
    }).catch(e => ok && setMsg(e.message));
    return () => { ok = false; };
  }, [kind, ref]);
  const muat = (id: string) => Promise.all([muridHadir(db(), id), nilaiHadir(db(), id)]).then(([m, n]) => { setMurid(m); setNilai(n); return m; });
  const kirim = useMemo(() => { const k = kelas?.find(x => x.id === kid); return rows.filter(r => !k || !r.cls || norm(r.cls) === norm(k.nama)); }, [rows, kid, kelas]);
  useEffect(() => { if (!kid) { setMurid([]); setNilai([]); return; } muat(kid).then(m => setPilih(cocokkan(kirim.filter(r => !r.kembar), m))).catch(e => setMsg(e.message)); }, [kid, kirim]);
  if (!kelas) return msg ? <p className="mt-4 text-sm text-neutral-700">{msg}</p> : null;
  if (!kelas.length) return <p className="mt-4 rt-card-sand p-3 text-sm">Buat kelas dan daftar murid di Hadir dulu agar nilai kegiatan ini bisa masuk ke buku nilai Hadir.</p>;
  const k = kelas.find(x => x.id === kid), kolomOpt = k ? kolomList(k) : [];
  const nb = new Map(nilai.map(g => [g.student_id, g]));
  const pasang = kirim.filter(r => pilih[r.id] && skor(r) != null).map(r => [pilih[r.id], skor(r) as number] as [string, number]);
  const ubah = terapkan(nilai, pasang, kolom, timpa);
  const simpanLink = (a: boolean, sync = '') => apiJson('links', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, ref, collector: c.id, title, class_id: kid, class_name: k?.nama || '', kolom, auto: a, synced_at: sync }) });
  const go = async () => {
    if (!k) return;
    if (timpa && ubah.some(g => nilaiDi(nb.get(g.student_id), kolom) != null) && !confirm('Sebagian murid sudah punya nilai di kolom ini. Timpa dengan nilai dari kegiatan ini?')) return;
    setBusy(true); setMsg('');
    try {
      const { data } = await db().auth.getSession(); const uid = data.session?.user.id || '';
      await simpan(db(), uid, k.id, ubah);
      await simpanLink(auto, new Date().toISOString());
      await muat(k.id);
      setMsg(ubah.length ? `${ubah.length} nilai masuk ke Hadir, kelas ${k.nama}.` : 'Tidak ada nilai baru untuk dimasukkan.');
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const ganti = async (a: boolean) => { setAuto(a); if (!k) return; try { await simpanLink(a); setMsg(a ? 'Nilai baru kegiatan ini akan masuk ke Hadir dengan sendirinya.' : 'Pemasukan otomatis dimatikan.'); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } };
  return (
    <section className="mt-4 rounded-xl border border-[#e5e0da] bg-[#f4f1ee] p-4" aria-labelledby={`kh-${ref}`}>
      <h4 id={`kh-${ref}`} className="font-semibold">Masukkan ke nilai Hadir</h4>
      <p className="mt-1 text-sm text-neutral-700">Nama murid dicocokkan dengan daftar di Hadir. Periksa pilihan di kolom Murid di Hadir, lalu tekan tombol masukkan.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="block text-sm"><span className="rt-label">Kelas di Hadir</span>
          <select className="rt-input mt-1" value={kid} onChange={e => setKid(e.target.value)}>
            <option value="">Pilih kelas</option>
            {kelas.map(x => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select></label>
        <label className="block text-sm"><span className="rt-label">Kolom nilai</span>
          <select className="rt-input mt-1" value={kolom} disabled={!k} onChange={e => setKolom(e.target.value)}>
            {kolomOpt.map(o => <option key={o.v} value={o.v}>{o.t}</option>)}
          </select></label>
      </div>
      {k && <>
        <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={auto} onChange={e => ganti(e.target.checked)} /><span>Masukkan otomatis setiap ada nilai baru. Berjalan saat Anda membuka Ruang pengumpulan atau Hadir, hanya untuk nama yang sama persis dan kolom yang masih kosong.</span></label>
        <label className="mt-2 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={timpa} onChange={e => setTimpa(e.target.checked)} /><span>Timpa nilai yang sudah terisi di kolom ini</span></label>
        <div className="relative mt-3 overflow-x-auto" role="region" aria-label="Tabel hasil murid" tabIndex={0}>
          <table className="w-full text-sm min-w-[520px]">
            <thead><tr className="text-left rt-label"><th className="py-2 pr-3">Nama di kiriman</th><th className="pr-3">Nilai</th><th className="pr-3">Murid di Hadir</th><th>Nilai di Hadir</th></tr></thead>
            <tbody className="divide-y divide-[#e5e0da]">
              {kirim.slice(0, 300).map(r => (
                <tr key={r.id}>
                  <td className="py-2 pr-3">{r.name}{r.cls ? <span className="text-neutral-600"> · {r.cls}</span> : null}{r.kembar && <TandaKembar />}</td>
                  <td className="pr-3 font-semibold">{skor(r) ?? 'Dinilai guru'}</td>
                  <td className="pr-3"><select className="rt-input !py-1" aria-label={`Murid di Hadir untuk ${r.name}`} value={pilih[r.id] || ''} onChange={e => setPilih({ ...pilih, [r.id]: e.target.value })}>
                    <option value="">Lewati</option>
                    {murid.map(m => <option key={m.id} value={m.id}>{m.no ? m.no + '. ' : ''}{m.nama}</option>)}
                  </select></td>
                  <td>{pilih[r.id] ? nilaiDi(nb.get(pilih[r.id]), kolom) ?? 'kosong' : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="rt-btn rt-btn-sm rt-btn-primary mt-3" disabled={busy || !ubah.length} onClick={go}>{busy ? 'Memasukkan…' : `Masukkan ${ubah.length} nilai ke Hadir`}</button>
      </>}
      {msg && <p role="status" className="mt-2 text-sm text-neutral-800">{msg}</p>}
    </section>
  );
}

const lepasKembar = (a: Res[], r: Res) => {
  const sama = (x: Res) => x.kind === r.kind && x.quiz_id === r.quiz_id && norm(x.name) === norm(r.name) && norm(x.cls) === norm(r.cls);
  return a.filter(sama).length > 1 ? a : a.map(x => x.kembar && sama(x) ? { ...x, kembar: undefined } : x);
};

function Hasil({ c }: { c: Col }) {
  const [all, setAll] = useState<Res[] | null>(null);
  const [err, setErr] = useState('');
  const [judul, setJudul] = useState('');
  const [kls, setKls] = useState('');
  const [buka, setBuka] = useState('');
  const [kabar, setKabar] = useState('');
  const [mandek, setMandek] = useState<Res[]>([]);
  const [termuat, setTermuat] = useState(0);
  useEffect(() => { semuaHasil<Res>(apiJson, c.id, { semua: '1' }, setTermuat).then(d => { setAll(d.filter(r => r.status !== 'issued')); setMandek(d.filter(r => r.status === 'issued')); }).catch(e => setErr(e.message)); }, [c.id]);
  const ulang = async (r: Res) => {
    const mulai = r.status === 'issued';
    if (!confirm(mulai ? `Beri ${r.name} kesempatan memulai kuis lagi? Pengerjaan yang belum dikirim di perangkatnya tidak bisa dikumpulkan lagi.` : `Beri ${r.name} kesempatan mengerjakan lagi? Nilai yang sekarang tidak dihitung lagi dan hilang dari daftar ini. Unduh CSV dulu bila masih diperlukan.`)) return;
    setBuka(r.id); setKabar('');
    try {
      await apiJson(`collectors/${c.id}/ulang`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id }) });
      setAll(a => a && lepasKembar(a.filter(x => x.id !== r.id), r)); setMandek(a => a.filter(x => x.id !== r.id));
      setKabar(`${r.name} sudah bisa mengerjakan lagi lewat tautan yang sama.`);
    } catch (e) { setKabar(e instanceof Error ? e.message : String(e)); }
    setBuka('');
  };
  const kk = (v: string) => (v || '').trim().toUpperCase().replace(/\s+/g, ' ') || '-';
  const jj = (r: Res) => r.kind + '|' + r.quiz_id;
  const daftarJudul = all ? [...new Map(all.map(r => [jj(r), (r.kind === 'quiz' ? 'Kuis' : r.kind === 'materi' ? 'Materi' : 'Lembar kerja') + ': ' + (r.title || 'Tanpa judul')])).entries()] : [];
  const daftarKelas = all ? [...new Set(all.filter(r => !judul || jj(r) === judul).map(r => kk(r.cls)))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true })) : [];
  const rows = all ? all.filter(r => (!judul || jj(r) === judul) && (!kls || kk(r.cls) === kls)) : null;
  const belum = mandek.filter(r => (!judul || jj(r) === judul) && (!kls || kk(r.cls) === kls));
  const csv = () => {
    if (!rows || !rows.length) return;
    const head = ['waktu', 'jenis', 'judul', 'nama', 'kelas', 'nomor', 'nilai', 'benar', 'salah', 'kosong', 'menunggu_dinilai', 'status', 'durasi_detik', 'peringatan', 'perlu_dicek', 'jawaban'];
    const body = rows.map(r => { const x = r.result || {}; return [jam(r.created_at), r.kind === 'quiz' ? 'Kuis' : r.kind === 'materi' ? 'Materi' : 'Lembar kerja', r.title, r.name, r.cls, r.num, x.score, x.correct, x.wrong, x.unanswered ?? '', x.manual_pending ?? x.pending ?? '', r.status, x.duration_seconds, x.warnings ?? '', r.kembar ? 'Nama sama dari perangkat lain' : '', x.answers || x.rows || ''].map(csvCell).join(','); });
    const blob = new Blob(['﻿' + [head.join(','), ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hasil-${(judul ? (all?.find(r => jj(r) === judul)?.title || 'kegiatan') : c.label).replace(/[^\w-]+/g, '-').toLowerCase()}${kls ? '-' + kls.replace(/[^\w-]+/g, '-').toLowerCase() : ''}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (err) return <p role="alert" className="text-sm text-red-800 mt-3">{err}</p>;
  if (!rows || !all) return <div className="mt-3">{termuat > 0 && <p role="status" className="mb-2 text-sm text-neutral-700">Memuat kiriman, {termuat} sudah siap…</p>}<Skeleton /></div>;
  if (!all.length && !mandek.length) return <p className="mt-3 text-sm text-neutral-700">Belum ada kiriman murid.</p>;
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
      {rows.some(r => r.kembar) && <p role="note" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"><b>Ada kiriman dengan nama dan kelas yang sama dari perangkat berbeda.</b> Tanyakan ke murid mana yang benar, lalu tekan Beri kesempatan lagi pada kiriman yang salah untuk menghapusnya dari daftar. Nilai yang ditandai tidak ikut masuk otomatis ke Hadir.</p>}
      <div className="relative mt-3 overflow-x-auto" role="region" aria-label="Tabel hasil murid" tabIndex={0}>
        <table className="w-full text-sm min-w-[720px]">
          <thead><tr className="text-left rt-label"><th className="py-2 pr-3">Nama</th><th className="pr-3">Kelas</th><th className="pr-3">Judul</th><th className="pr-3">Nilai</th><th className="pr-3">Status</th><th className="pr-3">Waktu</th><th><span className="sr-only">Tindakan</span></th></tr></thead>
          <tbody className="divide-y divide-[#e5e0da]">
            {rows.slice(0, 300).map(r => (
              <tr key={r.id}>
                <td className="py-2 pr-3">{r.name}{r.kembar && <TandaKembar />}</td><td className="pr-3">{r.cls}</td><td className="pr-3">{r.title}</td>
                <td className="pr-3 font-semibold">{r.result?.score ?? (r.result?.manual_pending ? 'Dinilai guru' : '-')}</td>
                <td className="pr-3">{r.kind === 'worksheet' ? 'Lembar kerja' : r.kind === 'materi' ? 'Materi' : r.status.replace('_late', ' (terlambat)').replace('auto_submitted', 'otomatis').replace('submitted', 'terkirim').replace('timeout', 'waktu habis')}</td>
                <td className="pr-3">{jam(r.created_at)}</td>
                <td><button type="button" className="rt-btn rt-btn-sm rt-btn-danger whitespace-nowrap" disabled={buka === r.id} aria-label={`Beri ${r.name} kesempatan lagi`} onClick={() => ulang(r)}>Beri kesempatan lagi</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 300 && <p className="mt-2 text-xs text-neutral-600">Tabel menampilkan 300 kiriman terbaru. CSV berisi semuanya ({rows.length}).</p>}
      </div>
      {kabar && <p role="status" className="mt-2 text-sm text-neutral-800">{kabar}</p>}
      {belum.length > 0 && (
        <details className="mt-4 rounded-xl border border-[#e5e0da] bg-[#f4f1ee] p-3">
          <summary className="cursor-pointer font-semibold">Sudah mulai, belum mengumpulkan ({belum.length})</summary>
          <p className="mt-2 text-sm text-neutral-700">Murid di daftar ini sudah membuka kuis, tetapi jawabannya belum sampai. Minta mereka membuka tautan yang sama di perangkat yang sama, lalu menekan Lanjutkan. Bila itu tidak bisa, beri kesempatan memulai lagi. Daftar ini menampilkan dua hari terakhir.</p>
          <ul className="mt-2 divide-y divide-[#e5e0da]">
            {belum.slice(0, 200).map(r => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words"><b>{r.name}</b>{r.cls ? ` · ${r.cls}` : ''} · {r.title} · mulai {jam(r.created_at)}</span>
                <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" disabled={buka === r.id} aria-label={`Beri ${r.name} kesempatan mulai lagi`} onClick={() => ulang(r)}>Beri kesempatan lagi</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {judul && rows.length > 0 ? <KeHadir key={judul} c={c} rows={rows} title={rows[0].title} /> : <p className="mt-3 text-xs text-neutral-600">Pilih satu kegiatan untuk memasukkan nilainya ke Hadir.</p>}
    </div>
  );
}

export default function Pengumpul({ ent }: { ent: Ent }) {
  const [cols, setCols] = useState<Col[] | null>(null);
  const [open, setOpen] = useState('');
  const [err, setErr] = useState('');
  const load = () => apiJson<{ collectors: Col[] }>('collectors').then(d => { setCols(d.collectors); if (d.collectors.length === 1) setOpen(d.collectors[0].id); }).catch(e => setErr(e.message));
  const [sync, setSync] = useState('');
  useEffect(() => { load(); db().auth.getSession().then(({ data }) => { const uid = data.session?.user.id; if (uid) sinkronOtomatis(db(), uid, apiJson).then(n => { if (n) setSync(`${n} nilai baru masuk otomatis ke Hadir.`); }).catch(() => { }); }); }, []);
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
      {sync && <p role="status" className="text-sm text-emerald-800">{sync}</p>}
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
