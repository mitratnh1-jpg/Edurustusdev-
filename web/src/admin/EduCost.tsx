import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { useLoad, fmt } from './util';
import { SkelStats } from './Skel';
import { Icon } from './icons';

type Month = { month: string; revenue: number; orders: number; new: number; active_start: number; active_end: number; churned: number };
type PlanRep = { plan: string; name: string; kind: string; seats: number; monthly_price: number; revenue_12m: number; active: number; mrr: number; seats_used_avg: number | null };
type Reports = { configured: boolean; months?: Month[]; by_plan?: PlanRep[]; mrr?: number; paying?: number };
type Cfg = { usd_idr: number; workers_usd: number; db_usd: number; r2_free_gb: number; r2_gb_usd: number; d1_free_gb: number; d1_gb_usd: number };
type Snap = { day: string; r2_bytes: number; files: number; doc_bytes: number; docs: number; users: number; collectors: number; attempts_30d: number; submissions_month: number; attempt_bytes?: number; orphans?: number; missing?: number };
type BiayaRuang = { sesi: number; murid: number; respons: number; gbs: number; req: number };
type Costs = { ready: boolean; cached?: boolean; cfg?: Cfg; now?: Snap; estimate?: { d1_pct?: number; r2_usd: number; d1_usd: number; fixed_usd: number; total_usd: number; total_idr: number; per_gb_idr: number }; history?: Snap[]; top?: { uid: string; bytes: number; items: number }[]; per_user_bytes?: number; live?: BiayaRuang | null; ruang?: BiayaRuang | null };
type Recon = { apply: boolean; scanned: number; orphans: string[]; deleted: number; missing: string[]; done: boolean };

const rp = (n: number) => 'Rp' + Math.round(Number(n || 0)).toLocaleString('id-ID');
const num = (n: number) => Number(n || 0).toLocaleString('id-ID');
const size = (n: number) => n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2).replace('.', ',') + ' GB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
const pct = (a: number, b: number) => b ? (100 * a / b).toFixed(1).replace('.', ',') + '%' : '—';
const mon = (m: string) => new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });

type RuangNusa = { aktif: boolean; harian: number; hari_ini: number };

function AturRuangNusantara() {
  const d = useLoad<{ ruang_nusantara: RuangNusa }>(() => api('game/overview'), []);
  const [harian, setHarian] = useState<number | null>(null), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const r = d.data?.ruang_nusantara;
  const simpan = async (isi: Partial<Pick<RuangNusa, 'aktif' | 'harian'>>, kata: string) => {
    if (!r) return;
    setBusy(true); setErr(''); setMsg('');
    try { await api('game/config', { method: 'POST', json: { ruang_nusantara: { aktif: r.aktif, harian: r.harian, ...isi } } }); setHarian(null); setMsg(kata); d.reload(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return <details className="sp-add"><summary>Ruang Nusantara (Main Bersama){r ? r.aktif ? ': menyala' : ': mati' : ''}</summary>
    {d.err && <p className="err" role="alert">{d.err}</p>}
    {r && <form className="form" onSubmit={e => { e.preventDefault(); void simpan({ harian: harian ?? r.harian }, 'Batas harian disimpan.'); }}>
      <p className="dim">Hari ini {num(r.hari_ini)} dari {num(r.harian)} ruang sudah dimulai di seluruh situs. Batas ini menahan tagihan: 20 ruang per hari selama 90 menit penuh masih kira-kira sebesar kuota Durable Object bulanan yang termasuk paket Workers berbayar.</p>
      <div className="fld"><label htmlFor="rn-harian">Batas ruang per hari</label><input id="rn-harian" type="number" min={0} max={1000} value={harian ?? r.harian} onChange={e => setHarian(Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))))} /></div>
      <div className="foot"><button className="btn pri" disabled={busy || harian === null || harian === r.harian}>Simpan batas</button>
        <button type="button" className={r.aktif ? 'btn danger' : 'btn'} disabled={busy} onClick={() => void simpan({ aktif: !r.aktif }, r.aktif ? 'Main Bersama dimatikan. Ruang yang sedang berjalan tetap selesai.' : 'Main Bersama dinyalakan.')}>{r.aktif ? 'Matikan Main Bersama' : 'Nyalakan Main Bersama'}</button></div>
    </form>}
    {err && <p className="err" role="alert">{err}</p>}
    {msg && <p className="ok" role="status">{msg}</p>}
  </details>;
}

function Bars({ rows, fmtv }: { rows: [string, number][]; fmtv: (n: number) => string }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return <div>{rows.map(([k, n]) => <div className="hb" key={k}><span>{k}</span><div><i style={{ width: `${Math.max(2, 100 * n / max)}%` }} /></div><b>{fmtv(n)}</b></div>)}</div>;
}

export function EduReports() {
  const d = useLoad<Reports>(() => api('edu/reports'), []);
  const r = d.data;
  if (d.err) return <section className="box"><h3><Icon n="trend" />Pendapatan dan retensi</h3><p className="err" role="alert">{d.err}</p></section>;
  if (!r) return <SkelStats n={3} />;
  if (!r.configured || !r.months) return null;
  const last = r.months[r.months.length - 1], m3 = r.months.slice(-3);
  const churn3 = m3.reduce((a, m) => a + m.churned, 0), base3 = m3.reduce((a, m) => a + m.active_start, 0);
  const arpu = r.paying ? (r.mrr || 0) / r.paying : 0;
  const k: [string, string, string][] = [
    ['MRR', rp(r.mrr || 0), `${r.paying || 0} pelanggan berbayar`],
    ['ARPU bulanan', rp(arpu), 'MRR ÷ pelanggan berbayar'],
    ['Pendapatan bulan ini', rp(last.revenue), `${last.orders} tagihan lunas`],
    ['Churn 3 bulan', pct(churn3, base3), `${churn3} berhenti · retensi ${base3 ? pct(base3 - churn3, base3) : '—'}`],
  ];
  return (<section className="box" id="edu-reports"><h3><Icon n="trend" />Pendapatan dan retensi</h3>
    <div className="kpis">{k.map(([l, v, s]) => <div className="kpi" key={l}><div className="kh"><small>{l}</small></div><b>{v}</b><span>{s}</span></div>)}</div>
    <h4>Pendapatan 12 bulan</h4>
    <Bars rows={r.months.map(m => [mon(m.month), m.revenue])} fmtv={rp} />
    <div className="tbl"><table><thead><tr><th>Bulan</th><th>Pendapatan</th><th>Lunas</th><th>Baru</th><th>Aktif awal</th><th>Aktif akhir</th><th>Berhenti</th><th>Churn</th></tr></thead><tbody>
      {[...r.months].reverse().map(m => <tr key={m.month}><td>{mon(m.month)}</td><td className="mono">{rp(m.revenue)}</td><td>{m.orders}</td><td>{m.new}</td><td>{m.active_start}</td><td>{m.active_end}</td><td>{m.churned}</td><td>{pct(m.churned, m.active_start)}</td></tr>)}
    </tbody></table></div>
    <p className="dim">Berhenti = pemegang paket (guru atau sekolah) yang masa aktif terakhirnya jatuh di bulan itu dan belum memperpanjang sampai hari ini. Pendapatan dihitung dari tagihan lunas termasuk kode unik.</p>
  </section>);
}

export function EduCosts({ plans, teachers, openUser }: { plans: { code: string; name: string; seats: number; kind: string; monthly_price: number; storage_mb: number }[]; teachers: number; openUser: (uid: string) => void }) {
  const [fresh, setFresh] = useState(0);
  const d = useLoad<Costs>(() => api(fresh ? 'edu/costs-fresh' : 'edu/costs'), [fresh]);
  const rep = useLoad<Reports>(() => api('edu/reports'), []);
  const [cfg, setCfg] = useState<Partial<Cfg>>({}), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const [recon, setRecon] = useState<Recon | null>(null), [integ, setInteg] = useState<Row | null>(null);
  const c = d.data;
  if (d.err) return <section className="box"><h3><Icon n="wallet" />Biaya operasional</h3><p className="err" role="alert">{d.err}</p></section>;
  if (!c) return <SkelStats n={4} />;
  if (!c.ready || !c.now || !c.estimate || !c.cfg) return <section className="box"><h3><Icon n="wallet" />Biaya operasional</h3><p className="banner">Tabel metrik belum ada. Jalankan migrasi D1 0028 (<code>npm run d1:migrate</code>), lalu muat ulang.</p></section>;
  const e = c.estimate, n = c.now, cf = { ...c.cfg, ...cfg }, mrr = rep.data?.mrr || 0, rate = cf.usd_idr;
  const fixedIdr = e.fixed_usd * rate, seatsTotal = Math.max(1, teachers), perUser = c.per_user_bytes || 0;
  const d1p = Math.round((e.d1_pct || 0) * 1000) / 10;
  const k: [string, string, string][] = [
    ['Perkiraan biaya bulan ini', rp(e.total_idr), `$${e.total_usd.toFixed(2)} · tetap $${e.fixed_usd}`],
    ['Margin kotor', mrr ? rp(mrr - e.total_idr) : '—', mrr ? `${pct(mrr - e.total_idr, mrr)} dari MRR ${rp(mrr)}` : 'MRR belum tersedia'],
    ['Penyimpanan R2', size(n.r2_bytes), `${num(n.files)} berkas · ${e.r2_usd ? '$' + e.r2_usd.toFixed(2) : 'dalam kuota gratis'}`],
    ['Data di D1', size(n.doc_bytes + (n.attempt_bytes || 0)), `${num(n.docs)} cadangan ${size(n.doc_bytes)} · jawaban murid ${size(n.attempt_bytes || 0)} · ${e.d1_usd ? '$' + e.d1_usd.toFixed(2) : 'dalam kuota gratis'}`],
    ['Kapasitas D1', `${d1p.toLocaleString('id-ID')}%`, d1p >= 60 ? 'Mendekati batas 10 GB per database. Turunkan masa simpan jawaban atau pindahkan data lama.' : 'dari batas 10 GB per database (cadangan + jawaban murid)'],
    ['Guru dengan data', num(n.users), `rata-rata ${size(perUser)} per guru`],
    ...([['Interaksi Kelas (30 hari)', c.live], ['Ruang Nusantara (30 hari)', c.ruang]] as [string, BiayaRuang | null | undefined][]).flatMap(([n, r]) => r ? [[n, num(r.sesi) + ' sesi', `${num(r.murid)} murid · ${num(r.respons)} respons · ±${num(Math.round(r.gbs))} GB-s · $${(r.gbs / 1e6 * 12.5 + r.req / 1e6 * 0.15).toFixed(4)} di atas kuota`] as [string, string, string]] : []),
    ['Kiriman murid', num(n.submissions_month), `bulan ini · ${num(n.attempts_30d)} jawaban 30 hari · ${num(n.collectors)} pengumpul`],
  ];
  const bundles = plans.filter(p => p.kind !== 'app' || p.code === 'hadir' || p.code === 'lesson');
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); setMsg(''); try { await f(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return (<section className="box" id="edu-costs"><h3><Icon n="wallet" />Biaya operasional</h3>
    <div className="kpis">{k.map(([l, v, s]) => <div className={'kpi' + (l === 'Kapasitas D1' && d1p >= 60 ? ' kpi-bahaya' : '')} key={l}><div className="kh"><small>{l}</small></div><b>{v}</b><span>{s}</span></div>)}</div>
    <p className="dim">{c.cached ? 'Angka dari catatan harian (cron 02.00 WIB) agar panel tidak memindai seluruh tabel tiap dibuka. ' : 'Angka dihitung langsung. '}<button type="button" className="btn" disabled={busy} onClick={() => setFresh(x => x + 1)}>Hitung ulang sekarang</button></p>
    <p className="dim">Perkiraan memakai pemakaian nyata R2 dan D1 (cadangan dan jawaban murid) serta asumsi tarif di bawah. Operasi R2 kelas A/B, request Worker, dan egress database cloud tidak terukur dari Worker: periksa mingguan di dasbor Cloudflare dan database cloud.</p>
    {(c.history || []).length > 1 && <><h4>Penyimpanan 90 hari (R2 + D1)</h4><Bars rows={(c.history || []).filter((_, i, a) => a.length <= 15 || i % Math.ceil(a.length / 15) === 0 || i === a.length - 1).map(h => [h.day.slice(5), h.r2_bytes + h.doc_bytes + (h.attempt_bytes || 0)])} fmtv={size} /></>}

    <h4>Evaluasi harga per kursi</h4>
    <div className="tbl"><table><thead><tr><th>Paket</th><th>Harga/kursi/bln</th><th>Biaya tetap/kursi</th><th>Penyimpanan rata-rata</th><th>Penyimpanan penuh</th><th>Margin terburuk</th></tr></thead><tbody>
      {bundles.map(p => {
        const per = p.monthly_price / p.seats, fix = fixedIdr / seatsTotal, avg = perUser / 1024 ** 3 * e.per_gb_idr, full = p.storage_mb / 1024 * e.per_gb_idr;
        return <tr key={p.code}><td>{p.name}</td><td className="mono">{rp(per)}</td><td className="mono">{rp(fix)}</td><td className="mono">{rp(avg)}</td><td className="mono">{rp(full)}</td><td className="mono">{rp(per - fix - full)} ({pct(per - fix - full, per)})</td></tr>;
      })}
    </tbody></table></div>
    <p className="dim">Biaya tetap dibagi rata ke {num(seatsTotal)} guru ber-PRO saat ini; makin banyak guru, makin kecil. "Penyimpanan penuh" menganggap guru memakai seluruh kuota paket.</p>

    {(c.top || []).length > 0 && <details className="sp-add"><summary>10 akun dengan penyimpanan terbesar</summary>
      <div className="tbl"><table><thead><tr><th>Akun</th><th>Ukuran</th><th>Item</th><th><span className="sr-only">Buka</span></th></tr></thead><tbody>
        {(c.top || []).map(t => <tr key={t.uid}><td className="mono">{t.uid.slice(0, 8)}…</td><td>{size(t.bytes)}</td><td>{t.items}</td><td><button type="button" className="btn" onClick={() => openUser(t.uid)}>Detail</button></td></tr>)}
      </tbody></table></div></details>}

    <details className="sp-add"><summary>Asumsi tarif</summary>
      <form className="form" onSubmit={e2 => { e2.preventDefault(); void run(async () => { await api('edu/cost_config', { method: 'POST', json: cfg }); setCfg({}); setMsg('Asumsi tarif disimpan.'); d.reload(); }); }}>
        {([['usd_idr', 'Kurs Rp per USD'], ['workers_usd', 'Workers Paid (USD/bln)'], ['db_usd', 'Paket database cloud (USD/bln)'], ['r2_gb_usd', 'R2 per GB-bulan (USD)'], ['r2_free_gb', 'R2 gratis (GB)'], ['d1_gb_usd', 'D1 per GB-bulan (USD)'], ['d1_free_gb', 'D1 termasuk (GB)']] as [keyof Cfg, string][]).map(([key, l]) =>
          <div className="fld" key={key}><label htmlFor={'cc-' + key}>{l}</label><input id={'cc-' + key} type="number" min={0} step="any" value={cf[key]} onChange={x => setCfg(o => ({ ...o, [key]: Number(x.target.value) }))} /></div>)}
        <div className="foot"><button className="btn pri" disabled={busy}>Simpan asumsi</button></div>
      </form></details>

    <AturRuangNusantara />

    <h4>Rekonsiliasi berkas R2</h4>
    <p className="dim">Cron harian memeriksa 5.000 objek per hari dan menghapus objek R2 tanpa catatan berkas yang berumur lebih dari 24 jam. Baris berkas yang objeknya hilang hanya dilaporkan.</p>
    <div className="foot">
      <button type="button" className="btn" disabled={busy} onClick={() => void run(async () => setRecon(await api('edu/reconcile', { method: 'POST', json: { apply: false } })))}>Periksa sekarang (tanpa hapus)</button>
      <button type="button" className="btn danger" disabled={busy || !recon || recon.apply || !recon.orphans.length} onClick={() => { if (confirm(`Hapus objek yatim yang berumur lebih dari 24 jam (${recon?.orphans.length} ditemukan)?`)) void run(async () => setRecon(await api('edu/reconcile', { method: 'POST', json: { apply: true } }))); }}>Hapus objek yatim</button>
      <button type="button" className="btn" disabled={busy} onClick={() => void run(async () => setInteg(await api('edu/integrity')))}>Cek integritas database</button>
    </div>
    {recon && <p role="status" className={recon.orphans.length || recon.missing.length ? 'err' : 'ok'}>{num(recon.scanned)} objek diperiksa{recon.done ? '' : ' (sebagian, ulangi untuk sisanya)'} · {recon.orphans.length} yatim{recon.apply ? `, ${recon.deleted} dihapus` : ''} · {recon.missing.length} baris tanpa objek{recon.missing.length ? ': ' + recon.missing.slice(0, 5).join(', ') : ''}</p>}
    {integ && <dl className="sp-info">{Object.entries(integ).filter(([key]) => !['configured', 'counts', 'checked_at'].includes(key)).map(([key, v]) => <div key={key}><dt>{key.replace(/_/g, ' ')}</dt><dd className="mono">{String(v)}</dd></div>)}{integ.checked_at && <div><dt>diperiksa</dt><dd>{fmt(String(integ.checked_at))}</dd></div>}</dl>}
    {err && <p className="err" role="alert">{err}</p>}
    {msg && <p className="ok" role="status">{msg}</p>}
  </section>);
}
