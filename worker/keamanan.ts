import { type Env, type Row, clientIp, json, nowIso, salahKode } from './util';

type Jenis = 'akses' | 'sering' | 'tebak' | 'pindai';
type Jejak = { mulai: number; akhir: number; n: number; belum: Record<Jenis, number>; kirim: number; jalur: string; negara: string };

const JENDELA = 10 * 60e3, JEDA = 60e3, MAKS_IP = 2000, MAKS_KIRIM = 20, SIMPAN_HARI = 30;
const PINDAI = /\.(php\d?|env|git|svn|sql|bak|aspx?|jsp|cgi|ini)($|[/.])|\/(wp-|wordpress|phpmyadmin|xmlrpc|cgi-bin|vendor\/|actuator|\.(aws|ssh|vscode|ds_store))/i;
const nol = (): Record<Jenis, number> => ({ akses: 0, sering: 0, tebak: 0, pindai: 0 });
const SKEMA = [
  'CREATE TABLE IF NOT EXISTS keamanan_jam (jam TEXT PRIMARY KEY, akses INTEGER NOT NULL DEFAULT 0, sering INTEGER NOT NULL DEFAULT 0, tebak INTEGER NOT NULL DEFAULT 0, pindai INTEGER NOT NULL DEFAULT 0)',
  "CREATE TABLE IF NOT EXISTS keamanan_ip (jam TEXT NOT NULL, ip TEXT NOT NULL, akses INTEGER NOT NULL DEFAULT 0, sering INTEGER NOT NULL DEFAULT 0, tebak INTEGER NOT NULL DEFAULT 0, pindai INTEGER NOT NULL DEFAULT 0, negara TEXT NOT NULL DEFAULT '', jalur TEXT NOT NULL DEFAULT '', terakhir TEXT NOT NULL, PRIMARY KEY (jam, ip))",
];

let jejak = new Map<string, Jejak>(), total = nol(), totalKirim = 0, siap = false, menit = 0, terkirim = 0;
export const lupakan = () => { jejak = new Map(); total = nol(); totalKirim = 0; siap = false; menit = 0; terkirim = 0; };

export function jaringan(ip: string): string {
  if (!ip.includes(':')) return /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) ? ip : '';
  if (!/^[0-9a-f:.]{2,45}$/i.test(ip)) return '';
  const [kiri, kanan] = ip.toLowerCase().split('::'), a = kiri ? kiri.split(':') : [], b = kanan ? kanan.split(':') : [];
  const penuh = kanan === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return penuh.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

export function jalurAman(p: string): string {
  if (PINDAI.test(p)) return p.replace(/[^\x21-\x7e]/g, '').slice(0, 80);
  const s = p.split('/').filter(Boolean);
  return '/' + s.slice(0, 3).map((x, i) => i === 0 || (s[0] === 'api' && /^[a-z_-]{1,16}$/.test(x)) ? x.replace(/[^\x21-\x7e]/g, '').slice(0, 24) : '…').join('/');
}

export function jenisTolak(req: Request, status: number, p: string): Jenis | null {
  if (salahKode.has(req)) return 'tebak';
  if (status === 429) return 'sering';
  if (status === 401 || status === 403) return 'akses';
  return status === 404 && PINDAI.test(p) ? 'pindai' : null;
}

async function simpan(env: Env, st: [string, unknown[]][]): Promise<void> {
  if (!siap) { await env.DB.batch(SKEMA.map(s => env.DB.prepare(s))); siap = true; }
  await env.DB.batch(st.map(([s, a]) => env.DB.prepare(s).bind(...a)));
}

export function catatTolakan(req: Request, env: Env, ctx: ExecutionContext, p: string, status: number): void {
  const jenis = jenisTolak(req, status, p);
  if (!jenis) return;
  const kini = Date.now(), jam = new Date(kini).toISOString().slice(0, 13), st: [string, unknown[]][] = [];
  total[jenis]++;
  if (kini - totalKirim >= JEDA) {
    st.push(['INSERT INTO keamanan_jam (jam, akses, sering, tebak, pindai) VALUES (?,?,?,?,?) ON CONFLICT(jam) DO UPDATE SET akses = akses + excluded.akses, sering = sering + excluded.sering, tebak = tebak + excluded.tebak, pindai = pindai + excluded.pindai', [jam, total.akses, total.sering, total.tebak, total.pindai]]);
    total = nol(); totalKirim = kini;
  }
  const ip = jaringan(clientIp(req));
  if (ip) {
    let e = jejak.get(ip);
    if (!e || kini - (e.kirim ? e.akhir : e.mulai) > JENDELA) {
      if (!e && jejak.size >= MAKS_IP) jejak.clear();
      e = { mulai: kini, akhir: kini, n: 0, belum: nol(), kirim: 0, jalur: '', negara: '' };
      jejak.set(ip, e);
    }
    e.n++; e.belum[jenis]++; e.akhir = kini; e.jalur = jalurAman(p);
    const c = String((req as Request & { cf?: { country?: string } }).cf?.country || '').toUpperCase();
    e.negara = /^[A-Z0-9]{2}$/.test(c) ? c : '';
    if (kini - menit >= JEDA) { menit = kini; terkirim = 0; }
    const batas = Math.max(5, Number(env.BATAS_CURIGA) || 20);
    if (e.n >= batas && kini - e.kirim >= JEDA && terkirim < MAKS_KIRIM) {
      const b = e.belum;
      st.push(['INSERT INTO keamanan_ip (jam, ip, akses, sering, tebak, pindai, negara, jalur, terakhir) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(jam, ip) DO UPDATE SET akses = akses + excluded.akses, sering = sering + excluded.sering, tebak = tebak + excluded.tebak, pindai = pindai + excluded.pindai, negara = excluded.negara, jalur = excluded.jalur, terakhir = excluded.terakhir', [jam, ip, b.akses, b.sering, b.tebak, b.pindai, e.negara, e.jalur, nowIso()]]);
      e.belum = nol(); e.kirim = kini; terkirim++;
    }
  }
  if (st.length) ctx.waitUntil(simpan(env, st).catch(x => console.error('keamanan', x instanceof Error ? x.message : 'x')));
}

const sejak = (jam: number) => new Date(Date.now() - jam * 36e5).toISOString().slice(0, 13);
const JML = 'akses + sering + tebak + pindai';

export async function bersihKeamanan(env: Env): Promise<void> {
  for (const t of ['keamanan_ip', 'keamanan_jam']) await env.DB.prepare(`DELETE FROM ${t} WHERE jam < ?`).bind(sejak(SIMPAN_HARI * 24)).run().catch(() => undefined);
}

export async function peringatanKeamanan(env: Env): Promise<{ level: 'warn'; area: string; text: string }[]> {
  const [j, i] = await Promise.all([
    env.DB.prepare(`SELECT jam, ${JML} AS jumlah FROM keamanan_jam WHERE jam >= ? ORDER BY jumlah DESC LIMIT 1`).bind(sejak(24)).first<Row>().catch(() => null),
    env.DB.prepare(`SELECT ip, SUM(${JML}) AS jumlah FROM keamanan_ip WHERE jam >= ? GROUP BY ip ORDER BY jumlah DESC LIMIT 1`).bind(sejak(24)).first<Row>().catch(() => null),
  ]);
  const out: { level: 'warn'; area: string; text: string }[] = [], n = (x: unknown) => Number(x).toLocaleString('id-ID');
  if (Number(j?.jumlah) >= 1000) out.push({ level: 'warn', area: 'Keamanan', text: `${n(j!.jumlah)} permintaan ditolak dalam satu jam. Buka Laporan, bagian Keamanan.` });
  if (Number(i?.jumlah) >= 500) out.push({ level: 'warn', area: 'Keamanan', text: `Satu jaringan ditolak ${n(i!.jumlah)} kali dalam 24 jam. Buka Laporan, bagian Keamanan.` });
  return out;
}

export async function laporanKeamanan(env: Env): Promise<Response> {
  const kosong = { results: [] as Row[] };
  const [jam, ip] = await Promise.all([
    env.DB.prepare('SELECT jam, akses, sering, tebak, pindai FROM keamanan_jam WHERE jam >= ? ORDER BY jam DESC').bind(sejak(24)).all<Row>().catch(() => kosong),
    env.DB.prepare(`SELECT ip, SUM(akses) AS akses, SUM(sering) AS sering, SUM(tebak) AS tebak, SUM(pindai) AS pindai, SUM(${JML}) AS jumlah, negara, jalur, MAX(terakhir) AS terakhir FROM keamanan_ip WHERE jam >= ? GROUP BY ip ORDER BY jumlah DESC LIMIT 50`).bind(sejak(SIMPAN_HARI * 24)).all<Row>().catch(() => kosong),
  ]);
  return json({ jam: jam.results || [], ip: ip.results || [], batas: Math.max(5, Number(env.BATAS_CURIGA) || 20), hari: SIMPAN_HARI }, 200, { 'Cache-Control': 'no-store' });
}
