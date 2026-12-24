// Traffic pengunjung: dari mana (sumber) dan lokasi (negara/provinsi/kota). Hanya hitungan agregat per hari.
import { type Env, type Row, json, originOf, clientIp, clip, readText } from './util';
import { okOrigin } from './app-host';

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python/i;
const NAMED: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$|^google$|googlequicksearchbox/, 'Google'], [/(^|\.)bing\.com$|^bing$/, 'Bing'], [/duckduckgo/, 'DuckDuckGo'], [/(^|\.)yahoo\./, 'Yahoo'],
  [/facebook|(^|\.)fb\.(com|me)$|^fb$/, 'Facebook'], [/instagram|^ig$/, 'Instagram'], [/tiktok/, 'TikTok'], [/youtube|^youtu\.be$/, 'YouTube'],
  [/whatsapp|^wa(\.me)?$/, 'WhatsApp'], [/telegram|^t\.me$/, 'Telegram'], [/^(t\.co|x\.com|twitter(\.com)?)$/, 'X (Twitter)'], [/chatgpt|openai/, 'ChatGPT'],
];
export function sourceName(raw: string): string {
  const h = raw.toLowerCase().replace(/^www\./, '').slice(0, 60);
  if (!h || !/^[a-z0-9._-]+$/.test(h)) return 'Langsung';
  return NAMED.find(([re]) => re.test(h))?.[1] || h;
}
const wibDay = (ago = 0) => new Date(Date.now() + 7 * 36e5 - ago * 864e5).toISOString().slice(0, 10);

const VISIT_ROWS_PER_DAY = 20000;

async function countVisit(env: Env, day: string, country: string, region: string, city: string, source: string, path: string): Promise<void> {
  const up = await env.DB.prepare('UPDATE visit_counts SET n = n + 1 WHERE day = ? AND country = ? AND region = ? AND city = ? AND source = ? AND path = ?')
    .bind(day, country, region, city, source, path).run();
  if (up.meta.changes) return;
  await env.DB.prepare('INSERT INTO visit_counts (day, country, region, city, source, path, n) SELECT ?,?,?,?,?,?,1 WHERE (SELECT COUNT(*) FROM visit_counts WHERE day = ?) < ? ON CONFLICT(day, country, region, city, source, path) DO UPDATE SET n = n + 1')
    .bind(day, country, region, city, source, path, day, VISIT_ROWS_PER_DAY).run();
}

export async function handleVisit(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!okOrigin(env, req, req.headers.get('Origin'))) return json({ error: 'origin' }, 403);
  if (env.RATE_LIMITER_EVENT && !(await env.RATE_LIMITER_EVENT.limit({ key: 'v:' + clientIp(req) })).success) return json({ error: 'rate' }, 429);
  const t = await readText(req, 1800); if (t === null || t.length > 600) return json({ error: 'size' }, 413);
  let d: any; try { d = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
  const path = String(d?.p || '');
  if (!/^\/[A-Za-z0-9\-_./]{0,120}$/.test(path) || /^\/(admin|api)(\/|$)/.test(path)) return json({ error: 'invalid' }, 400);
  const done = new Response(null, { status: 204 });
  if (BOT.test(req.headers.get('User-Agent') || '')) return done;
  const cf = (req as Request & { cf?: { country?: string; region?: string; city?: string } }).cf || {};
  const source = d.u ? sourceName(String(d.u)) : d.i === true ? '' : sourceName(String(d.r || ''));
  ctx.waitUntil(countVisit(env, wibDay(), clip(cf.country, 2).toUpperCase(), clip(cf.region, 80), clip(cf.city, 80), source, path).catch(e => console.error('visit', e instanceof Error ? e.message : e)));
  return done;
}

export async function trafficReport(env: Env, days: number) {
  const since = wibDay(days - 1);
  const q = async (sql: string) => (await env.DB.prepare(sql).bind(since).all<Row>()).results || [];
  const W = 'FROM visit_counts WHERE day >= ?', VIS = "SUM(CASE WHEN source <> '' THEN n ELSE 0 END)";
  try {
    const [total, daily, countries, regions, cities, sources, pages] = await Promise.all([
      q(`SELECT COALESCE(SUM(n),0) AS views, COALESCE(${VIS},0) AS visits, COUNT(DISTINCT NULLIF(country,'')) AS countries, COUNT(DISTINCT NULLIF(city,'')) AS cities ${W}`),
      q(`SELECT day, SUM(n) AS views, ${VIS} AS visits ${W} GROUP BY day ORDER BY day`),
      q(`SELECT country, SUM(n) AS n ${W} GROUP BY country ORDER BY n DESC LIMIT 8`),
      q(`SELECT country, region, SUM(n) AS n ${W} AND region <> '' GROUP BY country, region ORDER BY n DESC LIMIT 8`),
      q(`SELECT country, city, SUM(n) AS n ${W} AND city <> '' GROUP BY country, city ORDER BY n DESC LIMIT 8`),
      q(`SELECT source, SUM(n) AS n ${W} AND source <> '' GROUP BY source ORDER BY n DESC LIMIT 8`),
      q(`SELECT path, SUM(n) AS n ${W} GROUP BY path ORDER BY n DESC LIMIT 8`),
    ]);
    const map = new Map(daily.map(r => [r.day, r]));
    const series = Array.from({ length: days }, (_, i) => { const day = wibDay(days - 1 - i); return { day, views: map.get(day)?.views || 0, visits: map.get(day)?.visits || 0 }; });
    return { ready: true, days, total: total[0], series, countries, regions, cities, sources, pages };
  } catch (e) {
    if (e instanceof Error && /no such table/i.test(e.message)) return { ready: false };
    throw e;
  }
}
