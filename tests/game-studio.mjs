import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const MIG = fileURLToPath(new URL('../migrations', import.meta.url));
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON;');
for (const f of ['0001_init', '0025_edu_pro_cloud', '0028_edu_biaya', '0029_edu_biaya_jawaban', '0031_edu_nilai_hadir', '0034_game_studio', '0035_game_studio_genres', '0036_game_studio_3d', '0037_game_studio_paket', '0038_game_studio_tautan_pro', '0039_game_studio_katalog_rapi', '0041_game_studio_kart', '0042_game_studio_jatah_kelas', '0043_game_studio_indeks_kinerja', '0044_game_studio_free_2d']) {
  db.exec(fs.readFileSync(`${MIG}/${f}.sql`, 'utf8'));
}

const conv = (a) => a.map(x => (x instanceof ArrayBuffer ? new Uint8Array(x) : x));
const stmt = (sql, args = []) => ({
  sql,
  args,
  bind(...a) { return stmt(sql, a); },
  async all() { return { results: db.prepare(sql).all(...conv(args)), meta: {} }; },
  async first() { return db.prepare(sql).get(...conv(args)) ?? null; },
  async run() {
    const r = db.prepare(sql).run(...conv(args));
    return { meta: { changes: Number(r.changes) } };
  },
});

const hitung = { baca: 0, tulis: 0 };
const DB = {
  prepare: (s) => { if (/^\s*select/i.test(s)) hitung.baca++; else hitung.tulis++; return stmt(s); },
  async batch(list) {
    db.exec('BEGIN');
    try {
      const out = list.map(s => (
        /^\s*select/i.test(s.sql)
          ? { results: db.prepare(s.sql).all(...conv(s.args)) }
          : (() => {
              const r = db.prepare(s.sql).run(...conv(s.args));
              return { results: [], meta: { changes: Number(r.changes) } };
            })()
      ));
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  },
};

const URLDB = 'https://abcdefghijklmnopqrst.supabase.co';
const env = {
  DB,
  MEDIA: { async get() { return null; }, async put() {}, async delete() {}, async list() { return { objects: [], truncated: false }; } },
  ASSETS: { fetch: async () => new Response('asset') },
  ALLOWED_ORIGIN: 'http://localhost:8787',
  SADIRA_DB_URL: URLDB,
  SADIRA_DB_SECRET: 'sb_secret_abcdefghijklmnopqrstuvwxyz',
};
const ctx = { waitUntil: (p) => p };
const BUILD = process.env.SMOKE_BUILD;
const { default: worker } = await import(BUILD + '/worker/index.js');
const { gameCleanup, handleGameAdmin, resetGameCache } = await import(BUILD + '/worker/game.js');

const U_FREE = '11111111-1111-4111-8111-111111111111';
const U_SOLO = '22222222-2222-4222-8222-222222222222';
const U_CLASS = '33333333-3333-4333-8333-333333333333';
const U_TRIAL = '44444444-4444-4444-8444-444444444444';
const U_PRO = '55555555-5555-4555-8555-555555555555';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const makeJwt = (sub) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, iss: URLDB + '/auth/v1', email: sub.slice(0, 4) + '@x.id' })}.c2lnbmF0dXJl`;
const T_FREE = makeJwt(U_FREE);
const T_SOLO = makeJwt(U_SOLO);
const T_CLASS = makeJwt(U_CLASS);
const T_TRIAL = makeJwt(U_TRIAL);
const T_PRO = makeJwt(U_PRO);

const ents = {
  [U_FREE]: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0 },
  [U_SOLO]: { status: 'active', plan: 'gamesolo', features: ['game_studio_solo'], docs_limit: 5, storage_mb: 100, submissions_month: 300 },
  [U_CLASS]: { status: 'active', plan: 'gameclass', features: ['game_studio_solo', 'game_studio_class'], docs_limit: 5, storage_mb: 200, submissions_month: 600 },
  [U_TRIAL]: { status: 'active', plan: 'trial', trial: true, features: ['assessment-studio', 'hadir', 'learning-media-studio', 'lesson-planner', 'quiz-studio', 'studio', 'worksheet-studio'], docs_limit: 2, storage_mb: 20, submissions_month: 60 },
  [U_PRO]: { status: 'active', plan: 'guru', features: ['assessment-studio', 'hadir', 'learning-media-studio', 'lesson-planner', 'quiz-studio', 'studio', 'worksheet-studio'], docs_limit: 20, storage_mb: 1024, submissions_month: 1200 },
};

globalThis.fetch = async (u, init = {}) => {
  const s = String(u);
  if (s === URLDB + '/auth/v1/user') {
    const t = (init.headers?.Authorization || '').slice(7);
    if (t === T_FREE) return Response.json({ id: U_FREE, email: 'free@x.id' });
    if (t === T_SOLO) return Response.json({ id: U_SOLO, email: 'solo@x.id' });
    if (t === T_CLASS) return Response.json({ id: U_CLASS, email: 'class@x.id' });
    if (t === T_TRIAL) return Response.json({ id: U_TRIAL, email: 'trial@x.id' });
    if (t === T_PRO) return Response.json({ id: U_PRO, email: 'pro@x.id' });
    return new Response('{}', { status: 401 });
  }
  if (s === URLDB + '/rest/v1/rpc/server_edu') {
    const b = JSON.parse(init.body);
    if (b.p_action === 'entitlement') return Response.json(ents[b.p_args.user_id] || ents[U_FREE]);
    return Response.json({ ok: true });
  }
  return new Response('unmocked', { status: 599 });
};

const call = (path, init = {}) => worker.fetch(new Request('http://localhost:8787' + path, init), env, ctx);
const auth = (t, extra = {}) => ({ Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...extra });
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

const sampleGamePayload = (title = 'Matematika 1', template_id = 'tpl-hutan') => ({
  template_id,
  title,
  subject: 'Matematika',
  duration_min: 20,
  config: {
    theme: 'hutan',
    worldWidth: 2200,
    missions: [
      { id: 'm1', title: 'Pos 1', kind: 'mcq', prompt: 'Berapa 2 + 2?', options: ['3', '4', '5', '6'], correctIndex: 1, points: 100, explanation: '2 + 2 = 4', x: 480, y: 520 },
      { id: 'm2', title: 'Pos 2', kind: 'tf', prompt: 'Segitiga punya 3 sisi.', options: ['Benar', 'Salah'], correctIndex: 0, points: 100, explanation: 'Benar.', x: 920, y: 520 },
    ],
    stars: [
      { id: 's1', x: 300, y: 400, value: 10 },
      { id: 's2', x: 600, y: 400, value: 10 },
    ],
  },
});

db.prepare("UPDATE edu_game_templates SET config_json = ? WHERE id = 'tpl-hutan'").run(JSON.stringify(sampleGamePayload().config));
let r = await call('/api/game/templates');
let j = await r.json();
const tplHutan = j.templates.find(t => t.id === 'tpl-hutan');
ok(r.status === 200 && tplHutan && tplHutan.config.missions.length === 2 && !('correctIndex' in tplHutan.config.missions[0]) && !('explanation' in tplHutan.config.missions[0]), 'template disanitasi tanpa correctIndex dan explanation');

const withGenre = (payload, genre) => ({ ...payload, config: { ...payload.config, genre } });
const racePayload = (title) => withGenre(sampleGamePayload(title, 'tpl-race-english'), 'quiz-racing');
const islandPayload = (title) => withGenre(sampleGamePayload(title, 'tpl-island-3d'), 'mystery-island-3d');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify(sampleGamePayload('Free Platform')) });
ok(r.status === 402, 'Paket Free tidak bisa menyimpan game di server (402)');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify(racePayload('Free Race')) });
ok(r.status === 402, 'Paket Free tidak memakai server walau game Quiz Racing');

r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify({ gameId: 'apa-saja' }) });
ok(r.status === 402, 'Paket Free tidak bisa memulai sesi di server');

r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify({ gameId: 'apa-saja', duration_min: 30 }) });
ok(r.status === 402, 'Free ditolak membuat ruang Class Multiplayer (402)');

r = await call('/api/game/me', { headers: auth(T_FREE) });
j = await r.json();
ok(j.tier === 'free' && j.limits.games === 0 && j.limits.monthly_sessions === 0 && JSON.stringify(j.limits.genres) === '["platform","sort-match","mystery-escape","quiz-racing"]', 'Paket Free: 0 game dan 0 sesi di server, semua game 2D di peramban, tanpa game 3D');
ok(db.prepare('SELECT COUNT(*) AS n FROM edu_games WHERE uid = ?').get(U_FREE).n === 0 && db.prepare('SELECT COUNT(*) AS n FROM edu_game_usage WHERE uid = ?').get(U_FREE).n === 0, 'tidak ada data Paket Free yang tersimpan di D1');

r = await call('/api/game/me', { headers: auth(T_TRIAL) });
j = await r.json();
ok(j.tier === 'terbatas' && j.limits.multiplayer === false && !j.limits.genres.includes('mystery-island-3d') && j.limits.genres.length === 4, 'PRO Gratis dibaca sebagai PRO Terbatas: 4 game 2D, tanpa ruang kelas');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify(sampleGamePayload('Trial Platform')) });
j = await r.json();
ok(r.status === 201, 'PRO Terbatas dapat membuat game 2D');
const trialGameId = j.id;

r = await call('/api/game/games', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify(islandPayload('Trial 3D')) });
ok(r.status === 402, 'PRO Terbatas ditolak membuat Mystery Island 3D');

r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify({ gameId: trialGameId, duration_min: 30 }) });
ok(r.status === 402, 'PRO Terbatas ditolak membuat ruang kelas');

r = await call('/api/game/me', { headers: auth(T_PRO) });
j = await r.json();
ok(j.tier === 'pro' && j.limits.multiplayer === true && j.limits.genres.length === 6 && j.limits.games === 10, 'Paket PRO membuka semua game dan ruang kelas');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(islandPayload('Pro 3D')) });
j = await r.json();
ok(r.status === 201, 'Paket PRO dapat membuat Mystery Island 3D');
r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: j.id, duration_min: 30 }) });
j = await r.json();
ok(r.status === 201 && j.max_players === 40, 'Paket PRO dapat membuat ruang kelas 40 murid');
if (j.code) await call(`/api/game/rooms/${j.code}/finish`, { method: 'POST', headers: auth(T_PRO) });


r = await call('/api/game/games', { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify(sampleGamePayload('Solo Game 1', 'tpl-bengkel')) });
j = await r.json();
const soloGameId = j.id;
ok(r.status === 201, 'Solo dapat memakai template Solo');

r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify({ gameId: soloGameId }) });
j = await r.json();
const soloSessionId = j.sessionId;
ok(r.status === 201 && !('correctIndex' in j.config.missions[0]), 'solo/start tidak mengirim correctIndex ke klien');

r = await call(`/api/game/solo/${soloSessionId}/progress`, { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify({ type: 'answer', missionId: 'm1', answerIndex: 1, score: 9999 }) });
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.feedback?.correct === true, 'solo/progress memvalidasi jawaban di server dan mengabaikan skor palsu');

r = await call(`/api/game/solo/${soloSessionId}/progress`, { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify({ type: 'finish' }) });
ok(r.status === 200, 'solo/progress finish berhasil menyimpan hasil');

r = await call('/api/game/results', { headers: auth(T_SOLO) });
j = await r.json();
ok(j.results.length === 1 && j.results[0].score === 100, 'hasil Solo tercatat di edu_game_results');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(sampleGamePayload('Class Game 1', 'tpl-hutan')) });
const classGameId = (await r.json()).id;
r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: classGameId, duration_min: 60 }) });
j = await r.json();
const roomCode = j.code;
ok(r.status === 201 && /^[A-HJ-NP-Z2-9]{8}$/.test(roomCode), 'guru Class membuat ruang berkode 8 karakter');

r = await call('/api/game/rooms/ZZZZ9999');
ok(r.status === 404, 'kode ruang salah mengembalikan 404');

const joinBatch = await Promise.all(
  Array.from({ length: 41 }, (_, idx) => call(`/api/game/rooms/${roomCode}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname: `Murid${idx + 1}`, avatar: 'penjelajah' }),
  })),
);
const joined200 = joinBatch.filter(x => x.status === 201);
const joined409 = joinBatch.filter(x => x.status === 409);
ok(joined200.length === 40 && joined409.length === 1, 'kapasitas 40 murid ditegakkan atomik saat 41 permintaan bersamaan');

const firstStudent = await joined200[0].json();
ok(!('correctIndex' in firstStudent.config.missions[0]), 'rooms/:code/join tidak mengirim correctIndex');

const secondStudent = await joined200[1].json();
const monthNow = new Date().toISOString().slice(0, 7);
const usageBeforeResume = db.prepare('SELECT class_sessions FROM edu_game_usage WHERE uid = ? AND month = ?').get(U_CLASS, monthNow);
r = await call(`/api/game/rooms/${roomCode}/join`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nickname: 'Murid2', resumeToken: secondStudent.token }),
});
j = await r.json();
const usageAfterResume = db.prepare('SELECT class_sessions FROM edu_game_usage WHERE uid = ? AND month = ?').get(U_CLASS, monthNow);
ok(r.status === 200 && j.resumed === true && usageBeforeResume.class_sessions === usageAfterResume.class_sessions, 'resumeToken menyambungkan ulang murid tanpa menambah kuota');

r = await call(`/api/game/rooms/${roomCode}/progress`, {
  method: 'POST',
  headers: auth(firstStudent.token),
  body: JSON.stringify({ type: 'answer', missionId: 'm1', answerIndex: 1, score: 50000 }),
});
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.feedback?.correct === true, 'jawaban murid divalidasi server dan manipulasi skor ditolak');

r = await call(`/api/game/rooms/${roomCode}/progress`, {
  method: 'POST',
  headers: auth(firstStudent.token),
  body: JSON.stringify({ type: 'finish' }),
});
ok(r.status === 200, 'murid selesai bermain');

r = await call(`/api/game/rooms/${roomCode}/join`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nickname: 'Murid21', avatar: 'cendekia' }),
});
ok(r.status === 201, 'kursi aktif yang selesai dapat dipakai murid ke-21');

r = await call(`/api/game/rooms/${roomCode}/heartbeat`, { method: 'POST', headers: auth(secondStudent.token) });
ok(r.status === 200, 'heartbeat peserta aktif berhasil');

r = await call(`/api/game/rooms/${roomCode}/kick`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ participantId: secondStudent.participantId }),
});
ok(r.status === 200, 'guru dapat mengeluarkan murid');

r = await call(`/api/game/rooms/${roomCode}/heartbeat`, { method: 'POST', headers: auth(secondStudent.token) });
ok(r.status === 401, 'murid yang dikeluarkan ditolak pada heartbeat');

db.prepare('UPDATE edu_game_usage SET class_sessions = 600 WHERE uid = ? AND month = ?').run(U_CLASS, monthNow);
r = await call(`/api/game/rooms/${roomCode}/join`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nickname: 'MuridKuotaHabis', avatar: 'ilmuwan' }),
});
ok(r.status === 409, 'join murid baru ditolak saat kuota bulanan Class (600) habis');

r = await call(`/api/game/rooms/${roomCode}/finish`, { method: 'POST', headers: auth(T_CLASS) });
ok(r.status === 200, 'guru menutup ruang');

r = await call(`/api/game/rooms/${roomCode}/join`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ nickname: 'Terlambat', avatar: 'teknisi' }),
});
ok(r.status === 410, 'murid tidak bisa masuk setelah ruang ditutup');

r = await call('/api/game/links', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify({ gameId: 'x' }) });
ok(r.status === 402, 'Paket Free tidak bisa membuat tautan tugas PRO');

r = await call('/api/game/links', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify({ gameId: trialGameId }) });
ok(r.status === 201, 'PRO Terbatas dapat membuat 1 tautan tugas');
r = await call('/api/game/links', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify({ gameId: trialGameId }) });
ok(r.status === 409, 'PRO Terbatas ditolak membuat tautan kedua');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(sampleGamePayload('Pro Tautan')) });
const proGameId = (await r.json()).id;
r = await call('/api/game/links', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: proGameId, days: 7, max_sessions: 2, access_code: 'kelas-7a' }) });
j = await r.json();
const linkId = j.id;
let linkToken = j.token;
ok(r.status === 201 && /^[a-z0-9]{32}$/.test(linkToken) && j.max_sessions === 2 && j.has_code === true, 'Paket PRO membuat tautan dengan token 32 karakter, batas murid, dan kode akses');
ok(db.prepare('SELECT COUNT(*) AS n FROM edu_game_links WHERE token_hash = ?').get(linkToken).n === 0, 'token tautan tidak disimpan mentah di D1');

const pub = (action, body, headers = {}) => call(`/api/game/t/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
r = await pub('info', { token: linkToken });
j = await r.json();
ok(r.status === 200 && j.requires_code === true && j.tasks === 2 && !('config' in j), 'info tautan tidak membocorkan soal');
r = await pub('info', { token: 'a'.repeat(32) });
ok(r.status === 404, 'token acak yang salah ditolak');

r = await pub('start', { token: linkToken, nama: 'Budi', kelas: '7A', clientKey: 'perangkat-budi-0001', code: 'SALAH' });
ok(r.status === 403, 'kode akses kelas yang salah ditolak');
r = await pub('start', { token: linkToken, nama: 'Budi', kelas: '7A', code: 'KELAS7A' });
ok(r.status === 400, 'start tanpa kunci perangkat ditolak');
r = await pub('start', { token: linkToken, nama: 'Budi', kelas: '7A', clientKey: 'perangkat-budi-0001', code: 'kelas7a' });
j = await r.json();
const firstToken = j.sessionToken;
ok(r.status === 201 && /^[a-z0-9]{40}$/.test(firstToken) && !('correctIndex' in j.config.missions[0]), 'murid menerima token sesi tanpa kunci jawaban');

r = await pub('start', { token: linkToken, nama: 'Budi', kelas: '7A', clientKey: 'perangkat-budi-0001', code: 'KELAS7A' });
j = await r.json();
const budiToken = j.sessionToken;
ok(r.status === 200 && j.resumed === true && budiToken !== firstToken, 'klik Mulai ulang dari perangkat yang sama melanjutkan sesi, bukan membuat sesi baru');
const prog = (tok, body) => call('/api/game/t/progress', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
r = await prog(firstToken, { type: 'answer', missionId: 'm1', answerIndex: 1 });
ok(r.status === 401, 'token sesi lama tidak berlaku setelah sesi dilanjutkan');

r = await prog(budiToken, { type: 'answer', missionId: 'm1', answerIndex: 1, score: 99999 });
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.feedback?.correct === true, 'jawaban dinilai server dan skor kiriman peramban diabaikan');
r = await prog(budiToken, { type: 'answer', missionId: 'm1', answerIndex: 0 });
j = await r.json();
ok(j.already === true && j.score === 100, 'jawaban ulang untuk soal yang sama tidak mengubah skor');
r = await call('/api/game/t/progress', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + budiToken }, body: JSON.stringify({ type: 'answer', pad: 'x'.repeat(5000) }) });
ok(r.status === 400, 'kiriman di atas batas ukuran ditolak');
r = await prog(budiToken, { type: 'finish' });
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.already === false && j.missions_done === 1, 'selesai menyimpan nilai dari server');
r = await prog(budiToken, { type: 'finish' });
j = await r.json();
ok(r.status === 200 && j.already === true && j.score === 100, 'selesai dua kali tidak membuat hasil ganda');
r = await prog(budiToken, { type: 'answer', missionId: 'm2', answerIndex: 0 });
ok(r.status === 409, 'jawaban setelah selesai ditolak');
r = await pub('start', { token: linkToken, nama: 'Budi', kelas: '7A', clientKey: 'perangkat-budi-0001', code: 'KELAS7A' });
j = await r.json();
ok(j.completed === true && j.result.score === 100, 'perangkat yang sudah selesai melihat hasilnya, tidak mengulang');

r = await pub('start', { token: linkToken, nama: 'Citra', kelas: '7A', clientKey: 'perangkat-citra-0001', code: 'KELAS7A' });
j = await r.json();
let citraToken = j.sessionToken;
ok(r.status === 201, 'murid kedua mendapat sesi sendiri');
r = await pub('start', { token: linkToken, nama: 'Dodi', kelas: '7A', clientKey: 'perangkat-dodi-0001', code: 'KELAS7A' });
ok(r.status === 409, 'batas jumlah murid per tautan ditegakkan');

r = await call(`/api/game/links/${linkId}/report`, { headers: auth(T_PRO) });
j = await r.json();
ok(r.status === 200 && j.sessions.length === 2 && j.link.results_count === 1 && j.monitor.starts_10m === 2 && j.monitor.spike === false, 'laporan guru memuat sesi, hasil, dan pantauan lonjakan');
r = await call(`/api/game/links/${linkId}/report`, { headers: auth(T_CLASS) });
ok(r.status === 404, 'guru lain tidak bisa membuka laporan tautan');
{
  const tulis = () => db.prepare('SELECT total_changes() AS n').get().n;
  const awal = tulis();
  await prog(citraToken, { type: 'answer', missionId: 'm1', answerIndex: 0 });
  const tanpa = tulis() - awal;
  const lagi = tulis();
  await prog(citraToken, { type: 'answer', missionId: 'm2', answerIndex: 1, bantuan: { m1: 3, m2: 500, zz: 4, __proto__: 9, constructor: 2 } });
  const dengan = tulis() - lagi;
  ok(dengan <= tanpa, `catatan bantuan belajar tidak menambah tulisan D1 (${tanpa} lalu ${dengan})`);
  r = await call(`/api/game/links/${linkId}/report`, { headers: auth(T_PRO) });
  j = await r.json();
  const citra = j.sessions.find(x => x.player_name === 'Citra');
  ok(j.soal.length === 2 && j.soal[0].kunci === 1 && JSON.stringify(citra.jawaban) === JSON.stringify({ m1: [0, 0, 3], m2: [1, 0, 20] }), 'laporan memuat soal, jawaban pertama, dan jumlah bantuan yang dibatasi');
  await prog(citraToken, { type: 'answer', missionId: 'm1', answerIndex: 1, ulang: true, bantuan: { m1: 9 } });
  r = await call(`/api/game/links/${linkId}/report`, { headers: auth(T_PRO) });
  ok((await r.json()).sessions.find(x => x.player_name === 'Citra').jawaban.m1[2] === 3, 'mencoba ulang tidak menulis ke D1');
}

{
  const kursi = () => db.prepare('SELECT sessions_count AS n FROM edu_game_links WHERE id = ?').get(linkId).n;
  const semula = kursi();
  const lalu = new Date(Date.now() - 1000).toISOString();
  for (const status of ['running', 'expired']) {
    db.prepare("UPDATE edu_game_link_sessions SET status = ?, expires_at = ? WHERE link_id = ? AND player_name = 'Citra'").run(status, lalu, linkId);
    r = await pub('start', { token: linkToken, nama: 'Citra', kelas: '7A', clientKey: 'perangkat-citra-0001', code: 'KELAS7A' });
    j = await r.json();
    ok(r.status === 200 && j.resumed === true && j.progress.answered_ids.length === 2 && Date.parse(j.expires_at) > Date.now(), `sesi tugas yang habis waktu (${status}) dilanjutkan dengan jawaban lama`);
  }
  citraToken = j.sessionToken;
  r = await prog(citraToken, { type: 'answer', missionId: 'm1', answerIndex: 1, ulang: true });
  ok(r.status === 200, 'token sesi lanjutan berlaku');
  ok(kursi() === semula, 'melanjutkan sesi tidak memakai kursi murid lain');
}

{
  const hitungan = t => db.prepare(t).get(U_TRIAL).n, serentak = (path, body) => Promise.all(Array.from({ length: 6 }, () => call(path, { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify(body) }).then(x => x.status)));
  db.prepare("UPDATE edu_game_links SET status = 'closed' WHERE uid = ?").run(U_TRIAL);
  let st = await serentak('/api/game/links', { gameId: trialGameId });
  ok(st.filter(x => x === 201).length === 1 && hitungan("SELECT COUNT(*) AS n FROM edu_game_links WHERE uid = ? AND status = 'active'") === 1, 'membuat tautan bersamaan tidak melewati batas');
  st = await serentak('/api/game/games', { ...sampleGamePayload('Serentak'), title: 'Serentak' });
  const aktif = hitungan("SELECT COUNT(*) AS n FROM edu_games WHERE uid = ? AND status != 'archived'"), kuotaT = await (await call('/api/game/quota', { headers: auth(T_TRIAL) })).json();
  ok(st.every(x => x === 201 || x === 409) && aktif <= (kuotaT.limits?.games ?? kuotaT.limit?.games ?? 2), `menyimpan game bersamaan tidak melewati batas (${aktif} aktif)`);
  db.prepare("DELETE FROM edu_games WHERE uid = ? AND title = 'Serentak'").run(U_TRIAL);
}

const tugasMisi = Array.from({ length: 20 }, (_, i) => ({ id: `k${i + 1}`, title: `Soal ${i + 1}`, kind: 'mcq', prompt: `Soal nomor ${i + 1}?`, options: ['A', 'B', 'C', 'D'], correctIndex: i % 4, points: 100, explanation: `Pembahasan ${i + 1}`, x: 400, y: 520 }));
r = await call('/api/game/games', { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify({ template_id: 'tpl-hutan', title: 'Kart Tugas', subject: 'IPA', duration_min: 20, config: { genre: 'kart-racing', theme: 'hutan', worldWidth: 2200, missions: tugasMisi, stars: [] } }) });
const tugasGameId = (await r.json()).id;
r = await call('/api/game/links', { method: 'POST', headers: auth(T_SOLO), body: JSON.stringify({ gameId: tugasGameId, days: 7, max_sessions: 5 }) });
const tugasLink = await r.json();
r = await pub('start', { token: tugasLink.token, nama: 'Eka', kelas: '7A', clientKey: 'perangkat-eka-000001' });
j = await r.json();
const ekaToken = j.sessionToken;
ok(r.status === 201 && j.config.missions.every(m => !('correctIndex' in m) && !('explanation' in m)), 'tugas versi 3D menerima soal tanpa kunci dan pembahasan');
r = await prog(ekaToken, { type: 'answer', missionId: 'k1', answerIndex: 0, finish: true });
j = await r.json();
ok(j.ok === true && !j.finished_at && j.missions_done === 1, 'finish pada jawaban diabaikan bila soal belum habis');
hitung.baca = 0; hitung.tulis = 0;
for (let i = 1; i < 19; i++) r = await prog(ekaToken, { type: 'answer', missionId: `k${i + 1}`, answerIndex: i === 5 ? (i + 1) % 4 : i % 4 });
j = await r.json();
console.log(`     beban 18 jawaban: ${hitung.baca} kueri baca, ${hitung.tulis} kueri tulis`);
ok(j.missions_done === 19 && j.wrong_count === 1 && hitung.baca <= 20 && hitung.tulis === 18, 'jawaban memakai satu baca dan satu tulis, isi tautan diambil dari cache');
db.prepare("UPDATE edu_game_link_sessions SET started_at = ? WHERE player_name = 'Eka'").run(new Date(Date.now() - 200_000).toISOString());
r = await prog(ekaToken, { type: 'answer', missionId: 'k20', answerIndex: 3, place: 1, finish: true });
j = await r.json();
ok(r.status === 200 && Boolean(j.finished_at) && j.feedback?.correct === true && j.score === 1960 && j.max_score === 2060, 'jawaban terakhir sekaligus mencatat podium dan menyelesaikan tugas');
r = await prog(ekaToken, { type: 'answer', missionId: 'k20', answerIndex: 0, place: 1, finish: true });
j = await r.json();
ok(r.status === 200 && j.already === true && j.feedback?.correct === true && j.score === 1960 && Boolean(j.finished_at), 'kirim ulang jawaban terakhir setelah koneksi putus tidak mengubah nilai');
r = await prog(ekaToken, { type: 'answer', missionId: 'tidak-ada', answerIndex: 0 });
ok(r.status === 409, 'soal yang tidak dijawab tetap ditolak setelah selesai');
ok(db.prepare('SELECT results_count AS n FROM edu_game_links WHERE id = ?').get(tugasLink.id).n === 1, 'hasil tugas dihitung sekali');
r = await pub('start', { token: tugasLink.token, nama: 'Fajar', kelas: '7A', clientKey: 'perangkat-fajar-00001' });
const fajarToken = (await r.json()).sessionToken;
for (let i = 0; i < 20; i++) r = await prog(fajarToken, { type: 'answer', missionId: `k${i + 1}`, answerIndex: i % 4, place: 1, finish: true });
j = await r.json();
ok(Boolean(j.finished_at) && j.score === 2000, 'podium yang datang terlalu cepat ditolak server');

const eduLink = (t, m, b) => call('/api/edu/links', { method: m, headers: auth(t), body: b ? JSON.stringify(b) : undefined });
const GL = { kind: 'game', ref: linkId, collector: linkId, title: 'Pro Tautan', class_id: '11111111-1111-4111-8111-111111111111', class_name: '7A', kolom: 'f1', auto: true };
r = await eduLink(T_PRO, 'PUT', GL);
ok(r.status === 200, 'tautan tugas game bisa disambungkan ke kolom nilai Hadir');
r = await eduLink(T_PRO, 'PUT', { ...GL, collector: 'a'.repeat(24) });
ok(r.status === 400, 'sambungan nilai game wajib memakai id tautan game itu sendiri');
r = await eduLink(T_CLASS, 'PUT', GL);
ok(r.status >= 400, 'guru lain tidak bisa menyambungkan tautan game milik orang lain ke Hadir');
r = await eduLink(T_PRO, 'GET');
j = await r.json();
ok(j.links.some(l => l.kind === 'game' && l.ref === linkId && l.auto === 1 && l.kolom === 'f1'), 'sambungan nilai game tersimpan dengan pemasukan otomatis');
r = await call('/api/game/me', { headers: auth(T_PRO) });
j = await r.json();
ok(j.usage.link_sessions === 2 && j.limits.links === 10, 'sesi tautan ikut kuota sesi bulanan guru');

r = await call(`/api/game/links/${linkId}/rotate`, { method: 'POST', headers: auth(T_PRO) });
j = await r.json();
const oldLinkToken = linkToken;
linkToken = j.token;
r = await pub('info', { token: oldLinkToken });
const oldInfo = r.status;
r = await pub('info', { token: linkToken });
ok(oldInfo === 404 && r.status === 200, 'buat ulang token mencabut tautan lama');

r = await call(`/api/game/links/${linkId}/close`, { method: 'POST', headers: auth(T_PRO) });
ok(r.status === 200, 'guru menutup tautan');
r = await pub('info', { token: linkToken });
const closedInfo = r.status;
r = await prog(citraToken, { type: 'answer', missionId: 'm1', answerIndex: 1 });
ok(closedInfo === 410 && r.status === 410, 'tautan yang ditutup menolak murid baru dan kiriman sesi berjalan');

r = await call('/api/game/links', { headers: auth(T_PRO) });
j = await r.json();
ok(j.links.length === 1 && j.links[0].status === 'closed' && !('token' in j.links[0]) && j.links[0].token_hint.length <= 5, 'daftar tautan hanya menampilkan petunjuk token');

const oldDate = new Date(Date.now() - 200 * 864e5).toISOString();
db.prepare("INSERT INTO edu_game_rooms (id, game_id, uid, code_hash, code_hint, title, status, max_players, duration_min, config_snapshot, created_at, ended_at, expires_at) VALUES ('rm-old', ?, ?, 'oldhash', 'OLD1••••', 'Lama', 'closed', 20, 60, '{}', ?, ?, ?)").run(classGameId, U_CLASS, oldDate, oldDate, oldDate);
db.prepare("INSERT INTO edu_game_participants (id, room_id, nickname, token_hash, avatar, status, score, missions_done, missions_total, correct_count, wrong_count, joined_at, last_seen_at) VALUES ('p-old', 'rm-old', 'Lama', 'ptokold', 'penjelajah', 'finished', 100, 1, 1, 1, 0, ?, ?)").run(oldDate, oldDate);
db.prepare("INSERT INTO edu_game_sessions (id, game_id, room_id, uid, mode, player_id, player_name, token_hash, status, answered_json, score, correct_count, wrong_count, stars_collected, started_at, finished_at, expires_at) VALUES ('s-old', ?, 'rm-old', ?, 'class', 'p-old', 'Lama', 'stokold', 'completed', '{}', 100, 1, 0, 0, ?, ?, ?)").run(classGameId, U_CLASS, oldDate, oldDate, oldDate);
db.prepare("INSERT INTO edu_game_results (id, game_id, room_id, session_id, uid, mode, player_name, score, max_score, correct_count, wrong_count, missions_done, missions_total, duration_sec, completed_at) VALUES ('r-old', ?, 'rm-old', 's-old', ?, 'class', 'Lama', 100, 200, 1, 0, 1, 1, 60, ?)").run(classGameId, U_CLASS, oldDate);

await gameCleanup(env);
{
  const tua = new Date(Date.now() - 40 * 864e5).toISOString(), baru = new Date(Date.now() - 5 * 864e5).toISOString();
  const isi = db.prepare("INSERT INTO edu_games (id, uid, template_id, title, subject, theme, duration_min, config_json, status, created_at, updated_at) VALUES (?, ?, 'tpl-hutan', 'Arsip', 'Umum', 'hutan', 15, '{}', ?, ?, ?)");
  isi.run('g-arsip-lama', U_CLASS, 'archived', tua, tua); isi.run('g-arsip-baru', U_CLASS, 'archived', tua, baru); isi.run('g-lama-aktif', U_CLASS, 'published', tua, tua); isi.run('g-arsip-berhasil', U_CLASS, 'archived', tua, tua);
  db.prepare("INSERT INTO edu_game_links (id, game_id, uid, token_hash, token_hint, title, config_snapshot, status, max_sessions, created_at, expires_at) VALUES ('l-arsip', 'g-arsip-berhasil', ?, 'hash-arsip', 'x', 'Arsip', '{}', 'closed', 5, ?, ?)").run(U_CLASS, tua, tua);
  await gameCleanup(env);
  const sisa = db.prepare("SELECT id FROM edu_games WHERE id LIKE 'g-%' ORDER BY id").all().map(x => x.id).join();
  ok(sisa === 'g-arsip-baru,g-arsip-berhasil,g-lama-aktif', 'game terhapus lebih dari 30 hari dibersihkan, yang masih punya tautan atau hasil murid dipertahankan');
  db.prepare("DELETE FROM edu_games WHERE id LIKE 'g-%'").run();
}
const leftOldRoom = db.prepare("SELECT COUNT(*) AS n FROM edu_game_rooms WHERE id = 'rm-old'").get().n;
const leftOldPart = db.prepare("SELECT COUNT(*) AS n FROM edu_game_participants WHERE id = 'p-old'").get().n;
const leftOldSess = db.prepare("SELECT COUNT(*) AS n FROM edu_game_sessions WHERE id = 's-old'").get().n;
const leftOldRes = db.prepare("SELECT COUNT(*) AS n FROM edu_game_results WHERE id = 'r-old'").get().n;
const leftFreshRoom = db.prepare('SELECT COUNT(*) AS n FROM edu_game_rooms WHERE id != ? AND uid = ?').get('rm-old', U_CLASS).n;
ok(leftOldRoom === 0 && leftOldPart === 0 && leftOldSess === 0 && leftOldRes === 0 && leftFreshRoom === 1, 'gameCleanup membersihkan data > 180 hari di semua tabel tanpa menghapus data baru');

r = await call('/api/game/catalog');
j = await r.json();
ok(r.status === 200 && Array.isArray(j.genres) && j.genres.length === 6 && j.genres.some(g => g.id === 'mystery-island-3d' && g.enabled && g.is3d), 'katalog multi-genre mengembalikan 6 genre termasuk mystery-island-3d dan kart-racing');

const sortGamePayload = {
  template_id: 'tpl-sort-jaringan',
  title: 'Sortir Perangkat Jaringan',
  subject: 'TKJ',
  duration_min: 15,
  config: {
    genre: 'sort-match',
    theme: 'sekolah',
    worldWidth: 1950,
    sortMode: 'classic',
    sortCategories: ['Hardware', 'Software'],
    sortItems: [
      { id: 'si1', label: 'Router Wi-Fi', categoryIndex: 0, points: 100, explanation: 'Router adalah perangkat keras.' },
      { id: 'si2', label: 'Sistem Operasi Linux', categoryIndex: 1, points: 100, explanation: 'Linux adalah perangkat lunak.' },
    ],
    missions: [],
    stars: [],
  },
};
r = await call('/api/game/games', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(sortGamePayload) });
j = await r.json();
const sortGameId = j.id;
ok(r.status === 201 && Boolean(sortGameId), 'guru Class dapat membuat game Sort & Match');

db.prepare('UPDATE edu_game_usage SET class_sessions = 0 WHERE uid = ? AND month = ?').run(U_CLASS, monthNow);
r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: sortGameId }) });
j = await r.json();
const sortSessionId = j.sessionId;
ok(
  r.status === 201
    && j.config.genre === 'sort-match'
    && j.config.sortItems.length === 2
    && !('categoryIndex' in j.config.sortItems[0])
    && !('explanation' in j.config.sortItems[0]),
  'sort-match menyembunyikan categoryIndex dan explanation dari klien',
);

r = await call(`/api/game/solo/${sortSessionId}/progress`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ type: 'sort', itemId: 'si1', categoryIndex: 0, score: 9999 }),
});
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.feedback?.correct === true, 'sort-match memvalidasi kategori di server dan menolak skor palsu');

r = await call(`/api/game/solo/${sortSessionId}/progress`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ type: 'sort', itemId: 'si1', categoryIndex: 1 }),
});
j = await r.json();
ok(r.status === 200 && j.already === true && j.score === 100, 'sort-match mencegah pengiriman ulang item yang sama');

r = await call(`/api/game/solo/${sortSessionId}/progress`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ type: 'sort', itemId: 'si2', categoryIndex: 0 }),
});
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.wrong_count === 1 && j.feedback?.correct === false, 'sort-match mencatat jawaban salah di server');

r = await call(`/api/game/solo/${sortSessionId}/progress`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ type: 'finish' }),
});
const sortFinish = await r.json();
const sortResRow = db.prepare('SELECT score, max_score, missions_total FROM edu_game_results WHERE session_id = ?').get(sortSessionId);
ok(r.status === 200 && sortFinish.max_score === 200 && sortResRow?.score === 100 && sortResRow?.max_score === 200 && sortResRow?.missions_total === 2, 'sort-match finish mencatat max_score 200 di server');

const islandGamePayload = {
  template_id: 'tpl-island-3d',
  title: 'Pulau Misteri 3D Test',
  subject: 'IPA',
  duration_min: 20,
  config: {
    genre: 'mystery-island-3d',
    theme: 'nusantara',
    worldWidth: 2500,
    islandQuality: 'ringan',
    missions: [
      { id: 'i1', title: 'Dermaga', kind: 'mcq', prompt: 'Utara + Timur adalah?', options: ['Tenggara', 'Timur Laut'], correctIndex: 1, points: 100, hint: 'Antara Utara dan Timur', explanation: 'Timur Laut', x: 480, y: 340 },
    ],
    stars: [],
  },
};
r = await call('/api/game/games', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(islandGamePayload) });
const islandGameId = (await r.json()).id;
ok(r.status === 201 && Boolean(islandGameId), 'guru Class dapat membuat game Mystery Island 3D');

r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: islandGameId }) });
j = await r.json();
const islandSessionId = j.sessionId;
ok(
  r.status === 201
    && j.config.genre === 'mystery-island-3d'
    && j.config.islandQuality === 'ringan'
    && !('correctIndex' in j.config.missions[0])
    && !('explanation' in j.config.missions[0])
    && j.config.missions[0].hint === 'Antara Utara dan Timur',
  'mystery-island-3d menyembunyikan correctIndex/explanation dan mempertahankan hint',
);

r = await call(`/api/game/solo/${islandSessionId}/progress`, {
  method: 'POST',
  headers: auth(T_CLASS),
  body: JSON.stringify({ type: 'answer', missionId: 'i1', answerIndex: 1, score: 9999 }),
});
j = await r.json();
ok(r.status === 200 && j.score === 100 && j.feedback?.correct === true, 'mystery-island-3d memvalidasi checkpoint di server');

{
  const bantu = { prompt: 'Tiga ditambah satu?', options: ['<b>4</b>', '', '3'], correctIndex: 0 };
  const isi = sampleGamePayload('Remedial server');
  isi.config.missions[0] = { ...isi.config.missions[0], prasyarat: bantu, penjelasan: 'Menjumlahkan berarti <script>menggabungkan</script> dua bilangan.', penguatan: { prompt: 'Rusak', options: ['satu'], correctIndex: 3 } };
  let q = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(isi) });
  let d = await q.json();
  const idGame = d.game?.id || d.id;
  q = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: idGame }) });
  d = await q.json();
  ok(q.status === 201 && !('prasyarat' in d.config.missions[0]) && !('penjelasan' in d.config.missions[0]) && !('penguatan' in d.config.missions[0]), 'bahan remedial tidak dikirim bersama soal');
  const sid = d.sessionId;
  const kirim = async body => { const x = await call(`/api/game/solo/${sid}/progress`, { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(body) }); return { st: x.status, j: await x.json() }; };
  let h = await kirim({ type: 'answer', missionId: 'm1', answerIndex: 1, ulang: true });
  ok(h.st === 400 || h.st === 409, 'mencoba ulang ditolak sebelum soal pernah dijawab');
  h = await kirim({ type: 'answer', missionId: 'm1', answerIndex: 0 });
  ok(h.st === 200 && h.j.feedback.correct === false && h.j.feedback.correctIndex === -1 && h.j.feedback.explanation === '', 'jawaban keliru tidak membuka kunci dan pembahasan');
  ok(h.j.feedback.remedial?.prasyarat?.options.length === 2 && h.j.feedback.remedial.prasyarat.correctIndex === 0 && h.j.feedback.remedial.penjelasan.length > 0 && !h.j.feedback.remedial.penguatan, 'bahan remedial dikirim setelah keliru, soal bantu yang rusak dibuang');
  const skor = h.j.score;
  h = await kirim({ type: 'answer', missionId: 'm1', answerIndex: 2, ulang: true });
  ok(h.st === 200 && h.j.feedback.correct === false && h.j.feedback.correctIndex === -1 && h.j.score === skor, 'coba ulang yang keliru tetap tidak membuka kunci');
  h = await kirim({ type: 'answer', missionId: 'm1', answerIndex: 1, ulang: true });
  ok(h.st === 200 && h.j.feedback.correct === true && h.j.feedback.correctIndex === 1 && h.j.feedback.pointsEarned === 0 && h.j.score === skor, 'coba ulang yang benar membuka gerbang tanpa mengubah nilai guru');
  h = await kirim({ type: 'answer', missionId: 'm1', answerIndex: 1 });
  ok(h.j.score === skor, 'jawaban kedua tanpa tanda ulang tidak menambah skor');
}

{
  const isi = sampleGamePayload('Aturan guru');
  isi.config.aturan = { pembahasan: 'misi', petunjuk: '<b>', penalti: 'standar', waktuSoal: 5000, teksBesar: true, acakUlang: true, kurangiGerak: 'ya', jahat: 'x', remedial: 'mati' };
  let q = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(isi) });
  let d = await q.json();
  q = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: d.game?.id || d.id }) });
  d = await q.json();
  ok(q.status === 201 && JSON.stringify(d.config.aturan) === JSON.stringify({ pembahasan: 'misi', teksBesar: true, waktuSoal: 300 }), 'aturan guru disaring: hanya nilai yang dikenal dan bukan bawaan');
}

const campMission = (id, title, category, correctIndex = 0) => ({ id, title, category, kind: 'mcq', prompt: `Konsep ${title} termasuk kelompok apa?`, options: ['A', 'B', 'C', 'D'], correctIndex, points: 100, explanation: `${title} termasuk ${category}.`, x: 480, y: 520 });
const campaignPayload = (title, levelGenres) => ({
  template_id: 'tpl-hutan',
  title,
  subject: 'IPA',
  duration_min: 40,
  config: {
    genre: levelGenres[0],
    theme: 'hutan',
    worldWidth: 2200,
    missions: [
      campMission('c1', 'Padi', 'Produsen'),
      campMission('c2', 'Belalang', 'Konsumen'),
      campMission('c3', 'Rumput', 'Produsen'),
      campMission('c4', 'Katak', 'Konsumen', 2),
      campMission('c5', 'Elang', 'Konsumen', 1),
    ],
    stars: [],
    campaign: {
      campaignId: 'cmp-uji',
      mode: 'custom',
      worlds: [
        { worldId: 'w1', title: 'Kamp', themeId: 'kamp-pelatihan', gameTheme: 'hutan', unlockRule: { type: 'start' }, reward: { badgeTitle: 'Rekrut', bonusStars: 3, icon: 'shield' }, levels: [{ levelId: 'w1-l1', title: 'Pilah', genre: levelGenres[0], questionIds: ['c1', 'c2', 'c3', 'c4', 'zz'] }] },
        { worldId: 'w2', title: 'Menara', themeId: 'menara-server', gameTheme: 'laboratorium', unlockRule: { type: 'complete-prev' }, reward: { badgeTitle: 'Penjaga', bonusStars: 3, icon: 'key' }, levels: [{ levelId: 'w2-l1', title: 'Puncak', genre: levelGenres[1], questionIds: ['c4', 'c5'] }] },
        { worldId: 'w3', title: '<b>Kosong</b>', themeId: 'luar-angkasa', levels: [{ levelId: 'w3-l1', genre: 'quiz-racing', questionIds: ['c1'] }] },
      ],
    },
  },
});

r = await call('/api/game/games', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify(campaignPayload('Kampanye 3D', ['sort-match', 'mystery-island-3d'])) });
ok(r.status === 402, 'PRO Terbatas ditolak membuat Petualangan Dunia yang memuat level 3D');

r = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(campaignPayload('Petualangan Ekosistem', ['sort-match', 'mystery-escape'])) });
j = await r.json();
const campGameId = j.id;
ok(r.status === 201, 'Paket PRO dapat menyimpan Petualangan Dunia');
const campRow = JSON.parse(db.prepare('SELECT config_json FROM edu_games WHERE id = ?').get(campGameId).config_json);
ok(
  campRow.campaign.worlds.length === 2
    && JSON.stringify(campRow.campaign.worlds[0].levels[0].questionIds) === '["c1","c2","c3","c4"]'
    && JSON.stringify(campRow.campaign.worlds[1].levels[0].questionIds) === '["c5"]'
    && campRow.campaign.allowQuestionReuse === false,
  'kampanye disanitasi: id asing dibuang, soal ganda lintas dunia dibuang, dunia kosong dihapus',
);

const packPayload = (title, pack) => { const x = campaignPayload(title, ['quiz-racing', 'sort-match']); x.config.campaign.pack = pack; return x; };
r = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(packPayload('Kerajaan Angka', 'matematika')) });
j = await r.json();
ok(r.status === 201 && JSON.parse(db.prepare('SELECT config_json FROM edu_games WHERE id = ?').get(j.id).config_json).campaign.pack === 'matematika', 'tema petualangan (pack) valid tersimpan di kampanye');
r = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(packPayload('Pack liar', '<b>x</b>')) });
j = await r.json();
ok(r.status === 201 && !('pack' in JSON.parse(db.prepare('SELECT config_json FROM edu_games WHERE id = ?').get(j.id).config_json).campaign), 'tema petualangan tidak valid dibuang saat disanitasi');
r = await call('/api/game/games', { method: 'POST', headers: auth(T_TRIAL), body: JSON.stringify(packPayload('Petualangan Terbatas', 'umum')) });
ok(r.status === 201, 'PRO Terbatas dapat menyimpan Petualangan Dunia yang memuat level 2D');

r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: campGameId }) });
j = await r.json();
const campSessionId = j.sessionId;
ok(r.status === 201 && j.config.campaign?.worlds.length === 2 && !('correctIndex' in j.config.missions[0]) && j.config.missions[0].category === 'Produsen', 'solo/start mengirim peta kampanye dan kategori tanpa kunci jawaban');

r = await call(`/api/game/solo/${campSessionId}/progress`, { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ type: 'sort', itemId: 'c2', categoryIndex: 1 }) });
j = await r.json();
ok(r.status === 200 && j.feedback?.correct === true && j.score === 100, 'level Sort & Match kampanye dinilai server dari kategori soal');

r = await call(`/api/game/solo/${campSessionId}/progress`, { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ type: 'sort', itemId: 'c3', categoryIndex: 1 }) });
j = await r.json();
ok(r.status === 200 && j.feedback?.correct === false && j.score === 100, 'pengelompokan salah pada level kampanye tidak menambah skor');

r = await call(`/api/game/solo/${campSessionId}/progress`, { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ type: 'answer', missionId: 'c5', answerIndex: 1 }) });
j = await r.json();
ok(r.status === 200 && j.feedback?.correct === true && j.score === 200, 'level Mystery Escape kampanye memakai penilaian jawaban server');

r = await call(`/api/game/solo/${campSessionId}/progress`, { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ type: 'sort', itemId: 'c5', categoryIndex: 1 }) });
ok(r.status === 400, 'soal level non-Sort tidak bisa dinilai sebagai kartu sortir');

const kartPayload = (title) => ({
  template_id: 'tpl-hutan',
  title,
  subject: 'IPA',
  duration_min: 20,
  config: {
    genre: 'kart-racing',
    theme: 'hutan',
    worldWidth: 2200,
    missions: [
      { id: 'k1', title: 'Padi', kind: 'mcq', prompt: 'Padi adalah?', options: ['Produsen', 'Konsumen'], correctIndex: 0, points: 100, explanation: 'Produsen.', x: 480, y: 340 },
      { id: 'k2', title: 'Belalang', kind: 'mcq', prompt: 'Belalang adalah?', options: ['Produsen', 'Konsumen'], correctIndex: 1, points: 100, explanation: 'Konsumen.', x: 480, y: 340 },
    ],
    stars: [],
  },
});
r = await call('/api/game/me', { headers: auth(T_TRIAL) });
j = await r.json();
ok(!j.limits.genres.includes('kart-racing') && j.limits.genres.length === 4, 'Kart Racing tidak termasuk PRO Terbatas');
const nusaPayload = (title, nusantara, genre = 'quiz-racing') => {
  const x = racePayload(title);
  const m = x.config.missions[0];
  x.config = { ...x.config, genre, worldWidth: 9900, nusantara, missions: Array.from({ length: 20 }, (_, i) => ({ ...m, id: `n${i + 1}`, x: 480 + i * 440, y: 520 })) };
  return x;
};
const isiGame = (id) => JSON.parse(db.prepare('SELECT config_json FROM edu_games WHERE id = ?').get(id).config_json);
r = await call('/api/game/games', { method: 'POST', headers: auth(T_FREE), body: JSON.stringify(nusaPayload('Nusantara Gratis', true)) });
ok([402, 409].includes(r.status), 'Paket Free tidak bisa menyimpan soal Ekspedisi Nusantara');
r = await call(`/api/game/games/${trialGameId}`, { method: 'PUT', headers: auth(T_TRIAL), body: JSON.stringify(nusaPayload('Nusantara Coba', true)) });
ok(r.status === 402 && (await r.json()).detail.includes('Ekspedisi Nusantara'), 'PRO Terbatas ditolak memakai editor Ekspedisi Nusantara');
r = await call('/api/game/games', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(nusaPayload('Nusantara Kelas', true)) });
j = await r.json();
const nusaId = j.id;
ok(r.status === 201 && isiGame(nusaId).nusantara === true && isiGame(nusaId).missions.length === 20, 'guru PRO menyimpan 20 soal Ekspedisi Nusantara di akun');
ok(new Set(isiGame(nusaId).missions.map(m => m.x)).size === 20, 'pos soal ke-8 sampai ke-20 tidak menumpuk di satu titik');
r = await call(`/api/game/games/${nusaId}`, { method: 'PUT', headers: auth(T_CLASS), body: JSON.stringify(nusaPayload('Nusantara Kelas', 'ya')) });
ok(r.status === 200 && !('nusantara' in isiGame(nusaId)), 'penanda Nusantara hanya menerima nilai true');
r = await call(`/api/game/games/${nusaId}`, { method: 'PUT', headers: auth(T_CLASS), body: JSON.stringify(nusaPayload('Nusantara Kelas', true, 'platform')) });
ok(r.status === 200 && !('nusantara' in isiGame(nusaId)), 'penanda Nusantara dibuang pada jenis game lain');
r = await call(`/api/game/games/${nusaId}`, { method: 'PUT', headers: auth(T_CLASS), body: JSON.stringify(nusaPayload('Nusantara Kelas', true)) });
r = await call('/api/game/links', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: nusaId, days: 7, max_sessions: 5 }) });
const nusaLink = await r.json();
r = await pub('start', { token: nusaLink.token, nama: 'Gita', kelas: '7A', clientKey: 'perangkat-gita-00001' });
j = await r.json();
ok(r.status === 201 && j.config.genre === 'quiz-racing' && j.config.missions.length === 20 && j.config.missions.every(m => !('correctIndex' in m) && !('explanation' in m)), 'tugas server Nusantara tidak mengirim kunci jawaban ke murid');
db.prepare("UPDATE edu_games SET status = 'archived' WHERE id = ?").run(nusaId);
r = await call('/api/game/games', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(kartPayload('Kart Kelas')) });
const kartGameId = (await r.json()).id;
ok(r.status === 201 && Boolean(kartGameId), 'guru Class dapat membuat game Kart Racing');
r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: kartGameId }) });
j = await r.json();
const kartSessionId = j.sessionId;
ok(r.status === 201 && j.config.genre === 'kart-racing' && !('correctIndex' in j.config.missions[0]), 'kart-racing menyembunyikan correctIndex');
const kartProg = async (body) => { const x = await call(`/api/game/solo/${kartSessionId}/progress`, { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify(body) }); return { st: x.status, j: await x.json() }; };
let kp = await kartProg({ type: 'answer', missionId: 'k1', answerIndex: 0 });
ok(kp.st === 200 && kp.j.score === 100, 'kart: jawaban dinilai server');
kp = await kartProg({ type: 'race', place: 1 });
ok(kp.st === 200 && kp.j.score === 100, 'kart: bonus podium ditolak bila balapan terlalu singkat');
db.prepare('UPDATE edu_game_sessions SET started_at = ? WHERE id = ?').run(new Date(Date.now() - 200_000).toISOString(), String(kartSessionId));
kp = await kartProg({ type: 'race', place: 4 });
ok(kp.st === 200 && kp.j.score === 100, 'kart: peringkat di luar podium tidak mendapat bonus');
kp = await kartProg({ type: 'race', place: 2 });
ok(kp.st === 200 && kp.j.score === 140, 'kart: peringkat 2 mendapat bonus 40');
kp = await kartProg({ type: 'race', place: 1 });
ok(kp.st === 200 && kp.j.score === 140, 'kart: bonus podium hanya sekali (idempoten)');
kp = await kartProg({ type: 'finish' });
ok(kp.st === 200 && kp.j.score === 140 && kp.j.max_score === 260, 'kart: skor akhir dan skor maksimal memuat bonus podium');
r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: kartGameId, duration_min: 30 }) });
j = await r.json();
const kartRoom = j.code;
ok(r.status === 201 && Boolean(kartRoom), 'guru Class membuat turnamen kelas Kart Racing');
r = await call(`/api/game/rooms/${kartRoom}/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname: 'Pembalap', avatar: 'penjelajah' }) });
const kartStudent = await r.json();
const kartRoomProg = async (body) => { const x = await call(`/api/game/rooms/${kartRoom}/progress`, { method: 'POST', headers: auth(kartStudent.token), body: JSON.stringify(body) }); return { st: x.status, j: await x.json() }; };
kp = await kartRoomProg({ type: 'answer', missionId: 'k2', answerIndex: 1 });
ok(kp.st === 200 && kp.j.score === 100, 'turnamen: jawaban murid dinilai server');
kp = await kartRoomProg({ type: 'race', place: 1 });
ok(kp.st === 200 && kp.j.score === 100, 'turnamen: bonus podium ditolak bila balapan terlalu singkat');
db.prepare('UPDATE edu_game_sessions SET started_at = ? WHERE room_id IS NOT NULL AND player_name = ?').run(new Date(Date.now() - 200_000).toISOString(), 'Pembalap');
kp = await kartRoomProg({ type: 'race', place: 1 });
ok(kp.st === 200 && kp.j.score === 160, 'turnamen: juara 1 mendapat bonus 60');
kp = await kartRoomProg({ type: 'race', place: 1 });
ok(kp.st === 200 && kp.j.score === 160, 'turnamen: bonus hanya sekali');
kp = await kartRoomProg({ type: 'finish' });
ok(kp.st === 200, 'turnamen: murid menyelesaikan balapan');
await call(`/api/game/rooms/${kartRoom}/finish`, { method: 'POST', headers: auth(T_CLASS) });
{
  const idRuang = db.prepare("SELECT room_id AS id FROM edu_game_sessions WHERE player_name = 'Pembalap'").get().id;
  r = await call(`/api/game/rooms/${idRuang}/report`, { headers: auth(T_CLASS) });
  j = await r.json();
  const baris = j.participants?.find(x => x.nickname === 'Pembalap');
  ok(r.status === 200 && j.soal.length === 2 && baris?.jawaban.k2[1] === 1 && baris.duration_sec >= 190, 'turnamen: laporan ruang memuat jawaban per soal dan lama bermain');
  ok(!('answered_json' in baris) && !('token_hash' in baris), 'laporan ruang tidak memuat data mentah atau token');
  r = await call(`/api/game/rooms/${kartRoom}/report`, { headers: auth(T_CLASS) });
  ok(r.status === 200, 'laporan ruang tetap bisa dibuka dengan kode');
  r = await call(`/api/game/rooms/${idRuang}/report`, { headers: auth(T_PRO) });
  ok(r.status === 404, 'guru lain tidak bisa membuka laporan ruang lewat id');
  r = await call(`/api/game/rooms/${idRuang}/report`);
  ok(r.status === 401, 'laporan ruang wajib masuk akun');
  r = await call('/api/game/rooms', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: kartGameId, duration_min: 30 }) });
  const baru = await r.json();
  r = await call(`/api/game/rooms/${baru.id}/start`, { method: 'POST', headers: auth(T_PRO) });
  ok(r.status === 404, 'guru lain tidak bisa memulai ruang lewat id');
  r = await call(`/api/game/rooms/${baru.id}/start`, { method: 'POST', headers: auth(T_CLASS) });
  ok(r.status === 200 && (await r.json()).status === 'running', 'pemilik memulai ruang lewat id tanpa kode lengkap');
  r = await call(`/api/game/rooms/${baru.id}/join`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname: 'Tamu', avatar: 'penjelajah' }) });
  ok(r.status >= 400, 'id ruang tidak dapat dipakai murid untuk masuk');
  r = await call(`/api/game/rooms/${baru.id}/finish`, { method: 'POST', headers: auth(T_PRO) });
  ok(r.status === 404, 'guru lain tidak bisa menutup ruang lewat id');
  r = await call(`/api/game/rooms/${baru.id}/finish`, { method: 'POST', headers: auth(T_CLASS) });
  ok(r.status === 200 && db.prepare('SELECT status FROM edu_game_rooms WHERE id = ?').get(baru.id).status === 'closed', 'pemilik menutup ruang lewat id tanpa kode lengkap');
}

r = await call('/api/game/solo/start', { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ gameId: sortGameId }) });
j = await r.json();
r = await call(`/api/game/solo/${j.sessionId}/progress`, { method: 'POST', headers: auth(T_CLASS), body: JSON.stringify({ type: 'race', place: 1 }) });
const lain = await r.json();
ok(r.status === 200 && lain.score === 0, 'bonus podium tidak berlaku untuk genre lain');

const kuotaGameRes = await call('/api/game/games', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify(racePayload('Kuota Kelas')) });
const jatahGameId = (await kuotaGameRes.json()).id;
const proQuota = async () => (await (await call('/api/game/me', { headers: auth(T_PRO) })).json()).class_quota;
const proRoom = async () => { const x = await call('/api/game/rooms', { method: 'POST', headers: auth(T_PRO), body: JSON.stringify({ gameId: jatahGameId, duration_min: 30 }) }); return { st: x.status, j: await x.json() }; };
const joinRoom = (code, nama) => call(`/api/game/rooms/${code}/join`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.9' }, body: JSON.stringify({ nickname: nama, avatar: 'penjelajah' }) });
const roomAct = (code, act) => call(`/api/game/rooms/${code}/${act}`, { method: 'POST', headers: auth(T_PRO) });
let q = await proQuota();
ok(q.limit === 4 && q.used === 0 && q.remaining === 4, 'PRO: jatah 4 sesi kelas per bulan, belum ada yang terpakai');
let rm = await proRoom();
ok(rm.st === 201 && (await proQuota()).used === 0, 'membuat ruang belum memakai jatah');
r = await roomAct(rm.j.code, 'finish');
ok((await proQuota()).used === 0, 'ruang ditutup tanpa dimulai tidak memakai jatah');
for (let i = 0; i < 4; i++) {
  rm = await proRoom();
  await joinRoom(rm.j.code, `Murid${i}A`);
  await joinRoom(rm.j.code, `Murid${i}B`);
  r = await roomAct(rm.j.code, 'start');
  const again = await roomAct(rm.j.code, 'start');
  ok(r.status === 200 && again.status === 200 && (await proQuota()).used === i + 1, `ruang kelas ke-${i + 1} dimulai dan start ganda tidak dihitung dua kali`);
  await roomAct(rm.j.code, 'finish');
}
q = await proQuota();
ok(q.used === 4 && q.remaining === 0, 'PRO: jatah bulan ini habis setelah 4 ruang dimulai');
rm = await proRoom();
ok(rm.st === 409 && rm.j.error === 'quota', 'membuat ruang ke-5 ditolak saat jatah habis');
let cr = await handleGameAdmin(new Request('http://localhost/api/admin/game/credits', { method: 'POST', body: JSON.stringify({ uid: U_PRO, sessions: 10, note: 'uji' }) }), env, '/api/admin/game/credits');
ok(cr.status === 201 && (await proQuota()).credits_left === 10, 'admin menambah paket 10 sesi tambahan');
rm = await proRoom();
await joinRoom(rm.j.code, 'KreditA');
await joinRoom(rm.j.code, 'KreditB');
r = await roomAct(rm.j.code, 'start');
q = await proQuota();
ok(r.status === 200 && q.credits_left === 9 && q.used === 4, 'ruang ke-5 memakai sesi tambahan, bukan jatah bulanan');
await roomAct(rm.j.code, 'finish');
ok((await proQuota()).credits_left === 9, 'ruang dengan 2 murid tidak dikembalikan jatahnya');
rm = await proRoom();
await roomAct(rm.j.code, 'start');
ok((await proQuota()).credits_left === 8, 'ruang kosong dimulai memakai satu sesi tambahan');
await roomAct(rm.j.code, 'finish');
ok((await proQuota()).credits_left === 9, 'ruang kurang dari 2 murid ditutup: sesi dikembalikan');
await roomAct(rm.j.code, 'finish');
ok((await proQuota()).credits_left === 9, 'pengembalian tidak terjadi dua kali');
db.prepare('UPDATE edu_game_class_credits SET expires_at = ?').run('2020-01-01T00:00:00.000Z');
db.prepare('UPDATE edu_game_class_credits SET sessions_used = sessions_total').run();
ok((await proQuota()).remaining === 0, 'sesi tambahan kedaluwarsa atau habis tidak dihitung');
cr = await handleGameAdmin(new Request('http://localhost/api/admin/game/credits', { method: 'POST', body: JSON.stringify({ uid: 'bukan-uid' }) }), env, '/api/admin/game/credits');
ok(cr.status === 400, 'admin menolak uid tidak valid');

const hits = new Map();
const countingLimiter = (max) => ({ async limit({ key }) { const n = (hits.get(key) || 0) + 1; hits.set(key, n); return { success: n <= max }; } });
db.prepare("UPDATE edu_game_usage SET rooms_started = 0 WHERE uid = ?").run(U_PRO);
resetGameCache();
rm = await proRoom();
const savedPublic = env.RATE_LIMITER_PUBLIC;
env.RATE_LIMITER_PUBLIC = countingLimiter(60);
env.RATE_LIMITER_GAME_TOKEN = countingLimiter(60);
env.RATE_LIMITER_GAME_ROOM = countingLimiter(600);
const crowd = [];
for (let i = 0; i < 40; i++) {
  const jr = await joinRoom(rm.j.code, `Kelas${i}`);
  crowd.push(jr.status === 201 ? (await jr.json()).token : '');
}
ok(crowd.every(Boolean), '40 murid dari satu IP semuanya bisa bergabung tanpa 429');
let rateErr = 0;
for (let round = 0; round < 2; round++) {
  for (const t of crowd) {
    const hb = await call(`/api/game/rooms/${rm.j.code}/heartbeat`, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'CF-Connecting-IP': '10.9.9.9' } });
    if (hb.status !== 200) rateErr++;
    const pg = await call(`/api/game/rooms/${rm.j.code}/progress`, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.9' }, body: JSON.stringify({ type: 'star', starsCount: 0 }) });
    if (pg.status !== 200) rateErr++;
  }
}
ok(rateErr === 0, '40 murid satu IP: 160 heartbeat dan progres tanpa 429 (kunci per token)');
let tokenBlocked = 0;
for (let i = 0; i < 70; i++) {
  const hb = await call(`/api/game/rooms/${rm.j.code}/heartbeat`, { method: 'POST', headers: { Authorization: 'Bearer ' + crowd[0], 'CF-Connecting-IP': '10.9.9.9' } });
  if (hb.status === 429) tokenBlocked++;
}
ok(tokenBlocked > 0, 'satu token yang membanjiri tetap kena batas laju');
{
  const roomRow = db.prepare('SELECT id, config_snapshot FROM edu_game_rooms ORDER BY created_at DESC LIMIT 1').get();
  const ms = (JSON.parse(roomRow.config_snapshot).missions || []).slice(0, 2);
  const tok = crowd[1];
  const send = (m) => call(`/api/game/rooms/${rm.j.code}/progress`, { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.8' }, body: JSON.stringify({ type: 'answer', missionId: m.id, answerIndex: 0 }) });
  const realPrepare = env.DB.prepare.bind(env.DB);
  let arrivals = 0, release;
  const barrier = new Promise(res => { release = res; });
  env.DB.prepare = (sql) => {
    const st = realPrepare(sql);
    if (!sql.startsWith('SELECT p.id AS p_id')) return st;
    return { bind: (...a) => { const b = st.bind(...a); return { first: async () => { const v = await b.first(); arrivals++; if (arrivals >= 2) release(); else await barrier; return v; } }; } };
  };
  const res = await Promise.all(ms.map(send));
  env.DB.prepare = realPrepare;
  const accepted = res.filter(x => x.status === 200).length, busy = res.filter(x => x.status === 409).length;
  const th = (await import('node:crypto')).createHash('sha256').update(tok).digest('hex');
  const row = db.prepare('SELECT answered_json FROM edu_game_sessions WHERE room_id = ? AND token_hash = ?').get(roomRow.id, th);
  ok(ms.length === 2 && accepted === 1 && busy === 1 && Object.keys(JSON.parse(row.answered_json)).length === accepted, 'dua jawaban serentak tidak saling menimpa: yang ditolak diminta kirim ulang');
  const missIp = '10.7.7.7', missHits = new Map();
  env.RATE_LIMITER_MISS = { async limit({ key }) { const n = (missHits.get(key) || 0) + 1; missHits.set(key, n); return { success: n <= 5 }; } };
  for (let i = 0; i < 7; i++) await call('/api/game/rooms/' + 'ABCDEFGH'.slice(0, 7) + '23456789'[i] + '/join', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': missIp }, body: JSON.stringify({ nickname: 'Tebak', avatar: 'penjelajah' }) });
  r = await call(`/api/game/rooms/${rm.j.code}`, { headers: { 'CF-Connecting-IP': missIp } });
  ok(r.status === 429, 'IP yang menebak banyak kode ruang diblokir sementara');
  r = await call(`/api/game/rooms/${rm.j.code}`, { headers: { 'CF-Connecting-IP': '10.7.7.8' } });
  ok(r.status === 200, 'murid di IP lain tetap bisa masuk ruang');
  delete env.RATE_LIMITER_MISS;
}
env.RATE_LIMITER_PUBLIC = savedPublic;
delete env.RATE_LIMITER_GAME_TOKEN;
delete env.RATE_LIMITER_GAME_ROOM;
await roomAct(rm.j.code, 'finish');

r = await call('/api/game/me', { headers: auth(T_TRIAL) });
j = await r.json();
ok(j.class_quota === null, 'PRO Terbatas tidak punya jatah ruang kelas');

if (fail > 0) {
  console.error(`\nTotal gagal: ${fail}`);
  process.exit(1);
}
console.log('\nSemua pengujian Game Studio lulus.');
