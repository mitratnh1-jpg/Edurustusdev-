import { LiveRoom, handleLive, handleLiveWs } from '__LIVE__';
export { LiveRoom };
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
export default {
  async fetch(req: Request, env: any): Promise<Response> {
    const u = new URL(req.url);
    if (u.pathname === '/t/init') {
      const b: any = await req.json();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS edu_live (id TEXT PRIMARY KEY, uid TEXT NOT NULL, code TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', qn INTEGER NOT NULL DEFAULT 0, cap INTEGER NOT NULL DEFAULT 40, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, ended_at INTEGER, peak INTEGER NOT NULL DEFAULT 0, responses INTEGER NOT NULL DEFAULT 0, stats TEXT, summary TEXT)").run();
      await env.DB.prepare('INSERT OR REPLACE INTO edu_live (id, uid, code, title, qn, cap, created_at, expires_at) VALUES (?,?,?,?,?,?,?,?)').bind(b.id, 'u', b.code, b.judul, b.qs.length, b.cap, Date.now(), Date.now() + 5400000).run();
      const st = env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName('live:' + b.code));
      return st.fetch('https://live/init', { method: 'POST', body: JSON.stringify({ ...b, hh: await sha(b.kunci), exp: Date.now() + (b.ms || 5400000) }) });
    }
    if (u.pathname === '/t/row') return Response.json(await env.DB.prepare('SELECT * FROM edu_live WHERE id = ?').bind(u.searchParams.get('id')).first());
    if (u.pathname === '/t/tabel') { await env.DB.prepare(u.searchParams.get('rusak') === '1' ? 'ALTER TABLE edu_live RENAME TO edu_live_x' : 'ALTER TABLE edu_live_x RENAME TO edu_live').run(); return new Response('ok'); }
    if (u.pathname === '/t/end') { const st = env.LIVE_ROOM.get(env.LIVE_ROOM.idFromName('live:' + u.searchParams.get('code'))); return st.fetch('https://live/end', { method: 'POST' }); }
    if (u.pathname.startsWith('/t/api/live')) return handleLive(req, env, 'guru-uji', { status: 'active', trial: false, features: ['learning-media-studio', 'lesson-planner'] } as never, u.pathname.slice(11).split('/').filter(Boolean));
    if (u.pathname.startsWith('/api/live/')) return handleLiveWs(req, env, u.pathname.slice(10).toUpperCase());
    return new Response('nf', { status: 404 });
  },
};
