import { api } from './api';
import { useLoad, fmt } from './util';
import { SkelStats } from './Skel';
import { Icon } from './icons';

type Alert = { level: 'ok' | 'warn' | 'crit'; area: string; text: string };
type D1 = { size_bytes: number; limit_bytes: number; pct: number | null; attempts: number; attempts_24h: number; attempts_open: number; game_sessions: number; game_sessions_24h: number; rooms_active: number; link_sessions_24h: number; docs: number; docs_inline: number; pages: number };
type Db = { configured: boolean; error?: string; db_bytes?: number; limit_bytes?: number; connections?: number; max_connections?: number; longest_query_s?: number; cache_hit?: number | null; deadlocks?: number; users_total?: number; signups_24h?: number; tables?: { name: string; bytes: number; rows: number }[] };
type Cf = { configured: boolean; cached?: boolean; workers?: { requests?: number; errors?: number; subrequests?: number; cpu_p99_us?: number }; d1?: { read_queries?: number; write_queries?: number; rows_read?: number; rows_written?: number }; d1_size_bytes?: number | null; r2?: { objects: number; bytes: number }; errors?: string[] };
type Health = { checked_at: string; level: 'ok' | 'warn' | 'crit'; alerts: Alert[]; d1: D1; database: Db; cloudflare: Cf };

const num = (n?: number | null) => n == null || n < 0 ? '—' : Number(n).toLocaleString('id-ID');
const big = (n?: number | null) => n != null && n >= 1e6 ? Number(n).toLocaleString('id-ID', { notation: 'compact', maximumFractionDigits: 1 }) : num(n);
const size = (n?: number | null) => !n ? '—' : n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2).replace('.', ',') + ' GB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
const pc = (a: number, b: number) => b ? (100 * a / b).toFixed(1).replace('.', ',') + '%' : '—';
const LEVEL = { ok: 'Sehat', warn: 'Perlu dipantau', crit: 'Perlu tindakan' };

export function EduHealth() {
  const d = useLoad<Health>(() => api('edu/health'), []);
  const h = d.data;
  if (d.err) return <section className="box"><h3><Icon n="cpu" />Kesehatan server</h3><p className="err" role="alert">{d.err}</p></section>;
  if (!h) return <SkelStats n={4} />;
  const d1Size = h.cloudflare.d1_size_bytes || h.d1.size_bytes, db = h.database, cf = h.cloudflare;
  const k: [string, string, string, boolean][] = [
    ['Status', LEVEL[h.level], `diperiksa ${fmt(h.checked_at)}`, h.level !== 'ok'],
    ['D1 terpakai', size(d1Size), d1Size ? `${pc(d1Size, h.d1.limit_bytes)} dari batas ${size(h.d1.limit_bytes)}` : 'ukuran belum terbaca', d1Size / h.d1.limit_bytes >= 0.7],
    ['Aktivitas murid 24 jam', num(h.d1.attempts_24h + h.d1.game_sessions_24h + h.d1.link_sessions_24h), `${num(h.d1.attempts_24h)} kuis/lembar · ${num(h.d1.game_sessions_24h + h.d1.link_sessions_24h)} sesi game · ${num(h.d1.rooms_active)} ruang aktif`, false],
    ['Kuis dimulai belum dikirim', num(h.d1.attempts_open), 'pengerjaan yang masih berjalan', h.d1.attempts_open > 5000],
  ];
  if (db.configured && !db.error) k.push(
    ['Database cloud', size(db.db_bytes), `${db.limit_bytes ? `${pc(db.db_bytes || 0, db.limit_bytes)} dari batas ${size(db.limit_bytes)} · ` : ''}${num(db.users_total)} akun · ${num(db.signups_24h)} baru 24 jam`, !!db.limit_bytes && (db.db_bytes || 0) / db.limit_bytes >= 0.7],
    ['Koneksi database cloud', `${num(db.connections)} / ${num(db.max_connections)}`, `kueri terlama ${num(db.longest_query_s)} detik · cache ${db.cache_hit == null ? '—' : (db.cache_hit * 100).toFixed(1).replace('.', ',') + '%'}`, !!db.max_connections && (db.connections || 0) / db.max_connections >= 0.8],
  );
  if (cf.configured && cf.workers) k.push(
    ['Permintaan Worker 24 jam', big(cf.workers.requests), `${num(cf.workers.errors)} gagal (${pc(cf.workers.errors || 0, cf.workers.requests || 0)}) · CPU p99 ${cf.workers.cpu_p99_us ? (cf.workers.cpu_p99_us / 1000).toFixed(1).replace('.', ',') + ' ms' : '—'}`, (cf.workers.requests || 0) > 1000 && (cf.workers.errors || 0) / (cf.workers.requests || 1) > 0.02],
    ['Kueri D1 24 jam', big((cf.d1?.read_queries || 0) + (cf.d1?.write_queries || 0)), `${big(cf.d1?.rows_read)} baris dibaca · ${big(cf.d1?.rows_written)} ditulis`, false],
    ['R2', size(cf.r2?.bytes), `${num(cf.r2?.objects)} objek`, false],
  );
  return (<section className="box" id="edu-health"><h3><Icon n="cpu" />Kesehatan server</h3>
    <div className="kpis">{k.map(([l, v, s, bad]) => <div className={'kpi' + (bad ? ' kpi-bahaya' : '')} key={l}><div className="kh"><small>{l}</small></div><b>{v}</b><span>{s}</span></div>)}</div>
    {h.alerts.length > 0 && <ul className="health-alerts">{h.alerts.map((a, i) => <li key={i} className={'banner health-' + a.level}><b>{a.area}:</b> {a.text}</li>)}</ul>}
    {!db.configured && <p className="dim">Database cloud belum dihubungkan ke Worker.</p>}
    {db.error && <p className="err" role="alert">Database cloud: {db.error} Pastikan migrasi 20270103000000_edu_keamanan_skala sudah dijalankan.</p>}
    {!cf.configured && <p className="dim">Analitik Cloudflare belum aktif. Buat API token dengan izin Account Analytics: Read, lalu jalankan <code>npx wrangler secret put CF_ANALYTICS_TOKEN</code> dan <code>npx wrangler secret put CF_ACCOUNT_ID</code>.</p>}
    {(cf.errors || []).length > 0 && <p className="err" role="alert">Analitik Cloudflare sebagian gagal: {(cf.errors || []).join(' · ')}</p>}
    {(db.tables || []).length > 0 && <details className="sp-add"><summary>Tabel terbesar di database cloud</summary>
      <div className="tbl"><table><thead><tr><th>Tabel</th><th>Ukuran</th><th>Baris</th></tr></thead><tbody>
        {(db.tables || []).map(t => <tr key={t.name}><td className="mono">{t.name}</td><td>{size(t.bytes)}</td><td>{num(t.rows)}</td></tr>)}
      </tbody></table></div></details>}
    <details className="sp-add"><summary>Isi D1</summary>
      <div className="tbl"><table><tbody>
        <tr><td>Jawaban kuis dan lembar</td><td>{num(h.d1.attempts)}</td></tr>
        <tr><td>Sesi game</td><td>{num(h.d1.game_sessions)}</td></tr>
        <tr><td>Cadangan (isi lama masih di D1)</td><td>{num(h.d1.docs)} ({num(h.d1.docs_inline)})</td></tr>
        <tr><td>Tautan murid /s/</td><td>{num(h.d1.pages)}</td></tr>
      </tbody></table></div></details>
    <p className="dim">Panel ini membaca D1 dan database cloud langsung, serta analitik Cloudflare 24 jam terakhir (disimpan 5 menit). Peringatan harian dikirim ke lonceng notifikasi setiap pukul 02.00 WIB bila ada yang perlu ditangani. Tagihan, egress, dan kuota akun database cloud tetap dipantau di dasbor penyedia: pasang batas belanja dan notifikasi pemakaian di sana.</p>
  </section>);
}
