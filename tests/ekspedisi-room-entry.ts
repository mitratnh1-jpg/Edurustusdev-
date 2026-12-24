import { EkspedisiRoom, bukaRuang, handleEkspedisi, perintahRuang, ensureRuang } from '__RUANG__';
export { EkspedisiRoom };
export default {
  async fetch(req: Request, env: any): Promise<Response> {
    const u = new URL(req.url);
    if (u.pathname === '/t/buka') {
      const b: any = await req.json();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS edu_game_rooms (id TEXT PRIMARY KEY, uid TEXT NOT NULL, status TEXT NOT NULL, ended_at TEXT)").run();
      await env.DB.prepare('INSERT OR REPLACE INTO edu_game_rooms (id, uid, status) VALUES (?,?,?)').bind(b.id, 'u', 'waiting').run();
      const r = await bukaRuang(env, { uid: 'u', judul: 'Uji', cap: 40, misi: [], daftar: [], aturan: {}, ...b, exp: Date.now() + (b.ms || 5400000) });
      return r ? Response.json(r) : new Response('gagal', { status: 503 });
    }
    if (u.pathname === '/t/perintah') return Response.json(await perintahRuang(env, String(u.searchParams.get('hash')), u.searchParams.get('p') as never));
    if (u.pathname === '/t/baris') { await ensureRuang(env); return Response.json({ hasil: await env.DB.prepare('SELECT * FROM edu_game_room_hasil WHERE room_id = ?').bind(u.searchParams.get('id')).first(), ruang: await env.DB.prepare('SELECT * FROM edu_game_rooms WHERE id = ?').bind(u.searchParams.get('id')).first() }); }
    if (u.pathname === '/t/tabel') { await env.DB.prepare(u.searchParams.get('rusak') === '1' ? 'ALTER TABLE edu_game_rooms RENAME TO edu_game_rooms_x' : 'ALTER TABLE edu_game_rooms_x RENAME TO edu_game_rooms').run(); return new Response('ok'); }
    if (u.pathname.startsWith('/api/ekspedisi/')) return handleEkspedisi(req, env, u.pathname.slice(15).toUpperCase());
    return new Response('nf', { status: 404 });
  },
};
