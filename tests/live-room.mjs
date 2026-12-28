// Uji ruang Interaksi Kelas di runtime Cloudflare lokal (workerd lewat wrangler dev): beban 20/40/100 murid,
// batas jawaban, moderasi, mode hanya lihat, sambung ulang, ringkasan ke D1, lalu alur layar guru + halaman /ikut di peramban.
// Jalankan: npm run test:live (butuh wrangler di node_modules; tanpa internet).
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { portBebas } from './port-bebas.mjs';

const R = process.cwd(), T = mkdtempSync(join(tmpdir(), 'live-')), PORT = await portBebas();
const B = `http://127.0.0.1:${PORT}`, W = `ws://127.0.0.1:${PORT}`;
writeFileSync(join(T, 'entry.ts'), readFileSync(join(R, 'tests/live-room-entry.ts'), 'utf8').replace('__LIVE__', join(R, 'worker/live')));
writeFileSync(join(T, 'wrangler.jsonc'), JSON.stringify({ name: 'livetest', main: 'entry.ts', compatibility_date: '2026-11-01', durable_objects: { bindings: [{ name: 'LIVE_ROOM', class_name: 'LiveRoom' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['LiveRoom'] }], d1_databases: [{ binding: 'DB', database_name: 't', database_id: '00000000-0000-0000-0000-000000000000' }] }));
const dev = spawn(join(R, 'node_modules/.bin/wrangler'), ['dev', '--config', join(T, 'wrangler.jsonc'), '--port', String(PORT), '--inspector-port', String(await portBebas()), '--ip', '127.0.0.1', '--local', '--persist-to', join(T, 'state')], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => dev.kill());
let log = ''; dev.stdout.on('data', d => log += d); dev.stderr.on('data', d => log += d);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 120 && !/Ready on/.test(log); i++) await sleep(500);
if (!/Ready on/.test(log)) { console.log(log); dev.kill(); process.exit(1); }
const selesai = (c) => { dev.kill(); process.exit(c); };

let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; };
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', huruf = (a) => a[Math.floor(Math.random() * a.length)], kode = () => huruf(AB.replace('N', '')) + Array.from({ length: 5 }, () => huruf(AB)).join('');
const rid = () => Math.random().toString(36).slice(2).padEnd(20, 'x').slice(0, 20);
const QS = [{ id: 'qa1', t: 'j', x: 'Setuju?', o: ['Ya', 'Ragu', 'Tidak'], m: 0, k: [0], g: 'b' }, { id: 'qb1', t: 'b', x: 'Pendapatmu?', o: [], m: 0, k: [], g: 'b' }, { id: 'qc1', t: 'c', x: 'Satu kata', o: [], m: 0, k: [], g: 'b' }];
const KUNCI = 'k'.repeat(32), pid = (i) => 'p' + String(i).padStart(15, '0');
const sock = (url) => new Promise((res, rej) => { const w = new WebSocket(url); w.msgs = []; w.onmessage = (e) => { if (e.data !== 'pong') w.msgs.push(JSON.parse(e.data)); }; w.onopen = () => res(w); w.onerror = rej; w.onclose = (e) => { w.closed = e.code; }; });
const init = async (o) => { const code = kode(), id = rid(); const r = await fetch(B + '/t/init', { method: 'POST', body: JSON.stringify({ id, code, kunci: KUNCI, judul: 'Uji', qs: QS, cap: 150, anon: 0, ...o }) }); return { code, id, status: r.status }; };
const akhir = async (s) => { await fetch(B + '/t/end?code=' + s.code); await sleep(300); return (await fetch(B + '/t/row?id=' + s.id)).json(); };

async function sesi(n) {
  const s = await init({}); ok(s.status === 200, `[${n}] sesi disiapkan`);
  const g = await sock(`${W}/api/live/${s.code}?peran=guru`); g.send(JSON.stringify({ t: 'h', k: KUNCI })); await sleep(200);
  ok(g.msgs.some(m => m.t === 'sg' && m.full), `[${n}] layar guru menerima keadaan awal`);
  g.send(JSON.stringify({ t: 'g', q: ['qa1', 'qb1', 'qc1'] }));
  const t0 = Date.now(), M = await Promise.all(Array.from({ length: n }, () => sock(`${W}/api/live/${s.code}`)));
  M.forEach((w, i) => w.send(JSON.stringify({ t: 'h', p: pid(i), n: 'Murid ' + i })));
  await sleep(1500);
  ok(M.every(w => w.msgs.some(m => m.t === 'st' && m.akt.length === 3)), `[${n}] semua murid melihat pertanyaan aktif (gabung ${Date.now() - t0} ms)`);
  const awal = g.msgs.length, t1 = Date.now();
  M.forEach((w, i) => { w.send(JSON.stringify({ t: 'v', q: 'qa1', c: [i % 3] })); w.send(JSON.stringify({ t: 'a', q: 'qb1', x: 'Jawaban ' + i })); w.send(JSON.stringify({ t: 'a', q: 'qc1', x: ['air', 'api', 'tanah'][i % 3] })); });
  let last;
  for (let k = 0; k < 40; k++) { await sleep(150); last = [...g.msgs].reverse().find(m => m.t === 'sg'); if (last?.q.qa1.n === n && last.q.qb1.n === n && last.q.qc1.n === n) break; }
  const lat = Date.now() - t1;
  ok(last?.q.qa1.n === n && last.q.qb1.n === n && last.q.qc1.n === n, `[${n}] ${3 * n} respons sampai di layar guru dalam ${lat} ms`);
  ok(last.q.qa1.h[0] === Math.ceil(n / 3), `[${n}] hitungan suara benar (${last.q.qa1.h.join('/')})`);
  const siaran = g.msgs.length - awal;
  ok(siaran <= Math.ceil(lat / 1000) + 3, `[${n}] siaran digabung: ${siaran} pesan untuk ${3 * n} respons`);
  ok(g.msgs.filter(m => m.t === 'sg').reduce((a, m) => a + (m.a.qb1?.length || 0), 0) === n, `[${n}] jawaban dikirim sebagai tambahan, tidak diulang`);
  return { ...s, g, M };
}

const s20 = await sesi(20);
const w0 = s20.M[0]; w0.msgs = [];
for (const x of ['kedua', 'ketiga', 'x'.repeat(900)]) w0.send(JSON.stringify({ t: 'a', q: 'qb1', x }));
await sleep(400);
ok(w0.msgs.filter(m => m.t === 'ok').length === 1 && w0.msgs.some(m => m.t === 'tolak'), 'batas 2 Jawaban Terbuka per murid');
w0.send(JSON.stringify({ t: 'v', q: 'qa1', c: [0, 1] })); w0.send(JSON.stringify({ t: 'v', q: 'qa1', c: [9] })); await sleep(300);
ok(!w0.msgs.some(m => m.t === 'ok' && m.q === 'qa1'), 'pilihan tunggal menolak dua pilihan dan indeks di luar rentang');
const gx = await sock(`${W}/api/live/${s20.code}?peran=guru`); gx.send(JSON.stringify({ t: 'h', k: 'salah' })); await sleep(300);
ok(gx.closed === 4003 && !gx.msgs.length, 'kunci guru salah ditolak');
const wx = await sock(`${W}/api/live/${s20.code}`); wx.send(JSON.stringify({ t: 'v', q: 'qa1', c: [0] })); wx.send(JSON.stringify({ t: 'h', p: 'BAD' })); await sleep(300);
ok(wx.closed === 4000 && !wx.msgs.length, 'murid tanpa salam sah ditolak');
s20.g.send(JSON.stringify({ t: 'o', q: 'qa1', v: 0 })); await sleep(1300);
const w1 = s20.M[1]; w1.msgs = []; w1.send(JSON.stringify({ t: 'v', q: 'qa1', c: [2] })); await sleep(300);
ok(w1.msgs.some(m => m.t === 'tolak'), 'jawaban ditutup: suara ditolak');
s20.g.send(JSON.stringify({ t: 'o', q: 'qa1', v: 1 })); s20.g.send(JSON.stringify({ t: 'ro', v: 1 })); await sleep(1300);
const stRo = [...s20.M[4].msgs].reverse().find(m => m.t === 'st');
ok(stRo.lihat === 1 && stRo.akt.find(q => q.id === 'qa1').hasil?.n === 20, 'mode hanya lihat: murid melihat hasil');
w1.msgs = []; w1.send(JSON.stringify({ t: 'v', q: 'qa1', c: [2] })); await sleep(300);
ok(w1.msgs.some(m => m.t === 'tolak'), 'mode hanya lihat: jawaban ditolak server');
s20.g.send(JSON.stringify({ t: 'ro', v: 0 })); s20.g.send(JSON.stringify({ t: 'm', v: 1 })); await sleep(1200);
const w2 = s20.M[2]; w2.send(JSON.stringify({ t: 'a', q: 'qb1', x: 'perlu dicek' })); await sleep(1300);
const sg = [...s20.g.msgs].reverse().find(m => m.t === 'sg' && m.a.qb1?.some(a => a.x === 'perlu dicek'));
const y = sg?.a.qb1.find(a => a.x === 'perlu dicek');
ok(y?.h === 1 && !('p' in y), 'moderasi: jawaban baru tersembunyi; id perangkat tidak dikirim ke guru');
s20.g.send(JSON.stringify({ t: 'x', q: 'qb1', a: y.i, v: 0 })); s20.g.send(JSON.stringify({ t: 's', q: 'qb1', a: y.i, v: 1 })); await sleep(1500);
ok([...s20.M[5].msgs].reverse().find(m => m.t === 'st').akt.find(q => q.id === 'qb1').pin?.some(p => p.x === 'perlu dicek'), 'jawaban pilihan guru tampil di ponsel murid');
s20.M[3].close(); await sleep(300);
const re = await sock(`${W}/api/live/${s20.code}`); re.send(JSON.stringify({ t: 'h', p: pid(3), n: 'Murid 3' })); await sleep(400);
const me = re.msgs.find(m => m.t === 'me');
ok(me?.v.qa1?.c?.[0] === 0 && me.v.qb1?.a?.length === 1, 'sambung ulang: pilihan dan jawaban murid dipulihkan');
const flood = s20.M[7]; flood.msgs = []; for (let i = 0; i < 40; i++) flood.send(JSON.stringify({ t: 'v', q: 'qa1', c: [i % 3] })); await sleep(400);
ok(flood.msgs.filter(m => m.t === 'ok').length <= 25, `banjir pesan dibatasi (${flood.msgs.filter(m => m.t === 'ok').length} dari 40 diproses)`);
const row = await akhir(s20), sum = JSON.parse(row.summary || '{}');
ok(row.ended_at && sum.q?.length === 3 && row.responses >= 60, `ringkasan tersimpan ke D1 (${row.responses} respons, puncak ${row.peak})`);
ok(s20.M[6].msgs.some(m => m.t === 'end') && s20.g.msgs.some(m => m.t === 'end'), 'semua klien menerima tanda sesi selesai');
let tutup = false; try { const x = await sock(`${W}/api/live/${s20.code}`); await sleep(200); tutup = !!x.closed; } catch { tutup = true; }
ok(tutup, 'setelah selesai kode tidak bisa dipakai; penyimpanan ruang dihapus');
const stats = { 20: JSON.parse(row.stats) };
for (const n of [40, 100]) { const s = await sesi(n); stats[n] = JSON.parse((await akhir(s)).stats); }
for (const [n, st] of Object.entries(stats)) console.log(`STATS ${n} murid: masuk ${st.in} pesan, keluar ${st.out}, tulis ${st.wr}, siaran ${st.bc}, sambungan ${st.j}, puncak ${st.pk}, terjaga ${st.aw} ms`);
{
  const s = await init({}), g = await sock(`${W}/api/live/${s.code}?peran=guru`), m = await sock(`${W}/api/live/${s.code}`);
  g.send(JSON.stringify({ t: 'h', k: KUNCI })); m.send(JSON.stringify({ t: 'h', p: pid(1), n: 'Sari' })); await sleep(200);
  g.send(JSON.stringify({ t: 'g', q: ['qa1'] })); await sleep(300); m.send(JSON.stringify({ t: 'v', q: 'qa1', c: [0] })); await sleep(300);
  await fetch(B + '/t/tabel?rusak=1');
  const r = await (await fetch(B + '/t/end?code=' + s.code)).json(); await sleep(200);
  ok(r.ok && r.tunda === 1 && g.msgs.some(x => x.t === 'end' && x.tunda === 1), 'database sedang gagal: guru diberi tahu ringkasan masih disimpan');
  const r2 = await (await fetch(B + '/t/end?code=' + s.code)).json(); ok(r2.ok && r2.tunda === 1, 'mengakhiri dua kali tidak menghapus hasil yang tertunda');
  await fetch(B + '/t/tabel?rusak=0');
  let row = null; for (let i = 0; i < 90 && !row?.summary; i++) { await sleep(1000); row = await (await fetch(B + '/t/row?id=' + s.id)).json(); }
  ok(JSON.parse(row?.summary || '{}').nilai?.[0]?.n === 'Sari' && row.responses === 1, 'hasil kelas tersimpan sendiri setelah database pulih');
}
{
  const s = await init({ cap: 5 }), palsu = await Promise.all(Array.from({ length: 12 }, () => sock(`${W}/api/live/${s.code}?peran=guru`)));
  let g = null; try { g = await sock(`${W}/api/live/${s.code}?peran=guru`); g.send(JSON.stringify({ t: 'h', k: KUNCI })); } catch { }
  await sleep(300);
  ok(g?.msgs.some(x => x.t === 'sg'), 'sambungan guru tanpa kunci tidak menghalangi guru asli');
  await sleep(5500); ok(palsu.every(w => w.readyState >= 2) && g.readyState === 1, 'sambungan guru tanpa kunci ditutup setelah lima detik, guru asli tetap tersambung');
  const akhirG = () => ({ ...[...g.msgs].reverse().find(x => x.t === 'sg'), nm: [...g.msgs].reverse().find(x => x.nm)?.nm || [] });
  g.send(JSON.stringify({ t: 'o', q: 'constructor', v: 1 })); g.send(JSON.stringify({ t: 'g', q: ['constructor', '__proto__', 'qa1'] })); await sleep(1200);
  ok(akhirG().akt.join() === 'qa1' && g.closed === undefined, 'nama soal di luar daftar diabaikan');
  const M = []; for (let i = 0; i < 5; i++) { const w = await sock(`${W}/api/live/${s.code}`); w.send(JSON.stringify({ t: 'h', p: pid(i), n: 'Murid ' + i })); M.push(w); }
  await sleep(300); M[0].send(JSON.stringify({ t: 'v', q: 'qa1', c: [1] })); await sleep(300);
  M[0].close(); M[1].close(); await sleep(300);
  const masuk = async (i, n) => { const w = await sock(`${W}/api/live/${s.code}`); w.send(JSON.stringify({ t: 'h', p: pid(i), n })); await sleep(300); return w; };
  ok((await masuk(7, 'Terlambat')).msgs.some(x => x.t === 'penuh'), 'kursi murid yang baru saja terputus tetap dijaga');
  await sleep(60500);
  ok((await masuk(7, 'Terlambat')).msgs.some(x => x.t === 'st'), 'kursi kosong yang belum pernah menjawab dilepas setelah satu menit');
  ok((await masuk(8, 'Kelebihan')).msgs.some(x => x.t === 'penuh'), 'kursi murid yang sudah menjawab tidak dilepas');
  await sleep(1200); let k = akhirG(); ok(k.nm.join() === 'Murid 0,Murid 2,Murid 3,Murid 4,Terlambat', 'daftar nama guru ikut diperbarui');
  g.send(JSON.stringify({ t: 'kick', u: 0, n: 'Bukan Murid 0' })); await sleep(300); g.send(JSON.stringify({ t: 'kick', u: 0, n: 'Murid 0' })); await sleep(600); k = akhirG();
  ok(k.full && k.nm.length === 4 && !k.nm.includes('Murid 0') && k.q.qa1.n === 0, 'guru mengeluarkan murid: nama dan jawabannya hilang');
  ok((await masuk(0, 'Murid 0')).msgs.some(x => x.t === 'keluar'), 'perangkat yang dikeluarkan tidak bisa masuk lagi');
  g.send(JSON.stringify({ t: 'ku', v: 1 })); await sleep(300);
  ok((await masuk(9, 'Baru')).msgs.some(x => x.t === 'kunci') && (await masuk(2, 'Murid 2')).msgs.some(x => x.t === 'st'), 'kelas dikunci: perangkat baru ditolak, murid lama bisa menyambung lagi');
  await akhir(s);
}
{
  const daftar = [{ k: 'VII-A', n: [["Ma'ruf <b>Ali</b>", 1], ['Sari', 2]] }, { k: 'VII-B', n: [['Sari', 1], ['Budi', 2]] }];
  const s = await init({ cap: 40, daftar }), g = await sock(`${W}/api/live/${s.code}?peran=guru`); g.send(JSON.stringify({ t: 'h', k: KUNCI })); await sleep(200);
  const d = await (await fetch(`${B}/api/live/${s.code}/daftar`)).json();
  ok(d.daftar.length === 2 && d.daftar[0].n[0][0] === "Ma'ruf bAli/b" && d.daftar[1].n[1][1] === 2, 'daftar nama Hadir sampai ke murid, tanda HTML dibuang, apostrof tetap');
  ok((await fetch(`${B}/api/live/${kode()}/daftar`)).status === 404, 'daftar nama untuk kode asing ditolak');
  const masuk = async (i, k, n) => { const w = await sock(`${W}/api/live/${s.code}`); w.send(JSON.stringify({ t: 'h', p: pid(i), k, n })); await sleep(300); return w; };
  const a = await masuk(1, 'VII-A', 'Sari'), b = await masuk(2, 'VII-B', 'Sari');
  ok(a.msgs.some(x => x.t === 'st') && b.msgs.some(x => x.t === 'st'), 'nama sama di kelas berbeda dibedakan');
  const luar = await masuk(3, 'VII-A', 'Orang Lain'); ok(luar.msgs.some(x => x.t === 'pilih') && luar.closed === 4011 && !luar.msgs.some(x => x.t === 'st'), 'nama di luar daftar ditolak server');
  const kembar = await masuk(4, 'VII-A', 'Sari'); ok(kembar.msgs.some(x => x.t === 'dipakai') && kembar.closed === 4012, 'nama yang sedang dipakai tidak bisa dipakai perangkat lain');
  const salah = await masuk(5, 'VII-B', 'Budi'); salah.close(); await sleep(200);
  const betul = await masuk(5, 'VII-A', "Ma'ruf bAli/b");
  g.send(JSON.stringify({ t: 'g', q: ['qa1'] })); await sleep(300);
  a.send(JSON.stringify({ t: 'v', q: 'qa1', c: [0] })); betul.send(JSON.stringify({ t: 'v', q: 'qa1', c: [2] })); await sleep(1300);
  const nm = [...g.msgs].reverse().find(x => x.nm)?.nm || [];
  ok(nm.length === 3 && nm.includes('Sari · VII-A') && !nm.some(x => x.startsWith('Budi')), `salah pilih nama lalu pindah tidak meninggalkan peserta kosong (${nm.join(', ')})`);
  a.close(); await sleep(300); const lagi = await masuk(1, 'VII-A', 'Sari');
  ok(lagi.msgs.find(x => x.t === 'me')?.v.qa1?.c?.[0] === 0, 'menyambung lagi dengan nama yang sama memulihkan jawaban');
  const { daftar: _d, ...hasil } = JSON.parse((await akhir(s)).summary);
  const cari = (n, c) => hasil.nilai.find(x => x.n === n && x.c === c);
  ok(hasil.kelas.join() === 'VII-A,VII-B' && cari('Sari', 'VII-A').b === 1 && cari('Sari', 'VII-B').j === 0 && cari("Ma'ruf bAli/b", 'VII-A').b === 0, 'ringkasan memuat kelas dan nilai per murid');
}
const sc = await init({ cap: 5 });
const cs = await Promise.all(Array.from({ length: 6 }, () => sock(`${W}/api/live/${sc.code}`)));
for (let i = 0; i < 6; i++) { cs[i].send(JSON.stringify({ t: 'h', p: 'c' + String(i).padStart(15, '0') })); await sleep(60); }
await sleep(400);
ok(cs.filter(w => w.msgs.some(m => m.t === 'penuh')).length === 1, 'kelas penuh: murid ke-6 ditolak pada batas 5');
await akhir(sc);

let chromium = null; try { ({ chromium } = await import('playwright')); } catch { }
if (chromium) {
  const ent = join(T, 'd.ts');
  writeFileSync(ent, `export { buildMateriHtml } from '${R}/web/src/perangkat-ajar/materi/utils/materiHtml'; export { KIRIM_KOSONG } from '${R}/web/src/perangkat-ajar/materi/utils/kirimHasil'; export { ambilLive } from '${R}/web/src/perangkat-ajar/materi/utils/interaksiKelas';`);
  await build({ entryPoints: [ent], bundle: true, outfile: join(T, 'd.mjs'), format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' }, loader: { '.svg': 'dataurl' } });
  const D = await import(join(T, 'd.mjs'));
  const slides = [{ id: 'a', judul: 'Pendapat', isi: '[Jajak] Apakah tumbuhan butuh cahaya? | Ya | Tidak | Ragu-ragu | Kunci: A' }, { id: 'b', judul: 'Ide', isi: '[Curah] Satu kata tentang fotosintesis' }];
  const qs = D.ambilLive(slides), s = await init({ qs, cap: 40 });
  const html = D.buildMateriHtml({ key: 'ik', judul: 'Fotosintesis' }, { schoolName: '', fase: '' }, slides, D.KIRIM_KOSONG, {}, {}, false, true)
    .replace('<script>var CFG=', `<script>window.AX_LIVE=${JSON.stringify({ ws: `${W}/api/live/${s.code}`, k: KUNCI, kode: s.code, host: 'edu.rutusdev.com', qr: '' })};</script><script>var CFG=`);
  const br = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessChecks'] });
  const guru = await br.newPage({ viewport: { width: 1280, height: 800 } }); guru.on('pageerror', e => console.log('GURUERR', e.message));
  await guru.setContent(html, { waitUntil: 'load' });
  await guru.click('#axn'); await sleep(800);
  ok((await guru.textContent('.s.on .lv-gab')).includes(s.code), 'layar guru: kode gabung tampil di slide');
  const murid = [];
  const IK = join(R, 'web/public/ikut');
  for (const [i, w] of [[0, 320], [1, 390], [2, 360]].map(([i, w]) => [i, w])) {
    const ctx = await br.newContext({ viewport: { width: w, height: 720 } });
    await ctx.route(`${B}/ikut/**`, (r) => { const f = new URL(r.request().url()).pathname.replace('/ikut/', '') || 'index.html'; r.fulfill({ body: readFileSync(join(IK, f)), contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); });
    await ctx.route(`${B}/logo-mark.svg`, (r) => r.fulfill({ body: '<svg xmlns="http://www.w3.org/2000/svg"/>', contentType: 'image/svg+xml' }));
    await ctx.route(`${B}/favicon.svg`, (r) => r.fulfill({ body: '<svg xmlns="http://www.w3.org/2000/svg"/>', contentType: 'image/svg+xml' }));
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text())); await p.goto(`${B}/ikut/?k=${s.code}`);
    ok(await p.inputValue('#ikKode') === s.code, `[${w}px] kode dari QR terisi otomatis`);
    await p.fill('#ikNama', 'Murid ' + i); await p.click('#ikForm button[type=submit]');
    await p.waitForSelector('.ik-pil', { timeout: 5000 }).catch(async () => console.log('DBG', await p.textContent('body')));
    murid.push(p);
  }
  await murid[0].click('.ik-pil >> nth=0'); await murid[0].click('text=Kirim pilihan');
  await murid[1].click('.ik-pil >> nth=0'); await murid[1].click('text=Kirim pilihan');
  await murid[2].click('.ik-pil >> nth=2'); await murid[2].click('text=Kirim pilihan');
  await murid[0].waitForSelector('text=Pilihanmu terkirim', { timeout: 4000 });
  await sleep(1500);
  const n0 = await guru.textContent('.s.on .lv-o li:nth-child(1) .lv-n');
  ok(/2 · 67%/.test(n0), `layar guru: batang hasil langsung (${n0})`);
  ok((await guru.textContent('.s.on .lv-ps')).includes('3 murid'), 'layar guru: jumlah murid tergabung');
  ok(await murid[0].evaluate(() => document.documentElement.scrollWidth <= innerWidth), '[320px] halaman murid tanpa geser samping');
  await guru.screenshot({ path: join(T, 'guru-jajak.png') });
  await guru.click('.s.on .lv-bro'); await murid[1].waitForSelector('#ikLihat:not([hidden])', { timeout: 4000 });
  ok(await murid[1].locator('text=Kirim pilihan').count() === 0 && await murid[1].locator('.ik-hb').count() === 3, 'mode hanya lihat: murid melihat hasil tanpa tombol kirim');
  await guru.click('.s.on .lv-bro'); await sleep(1200);
  await guru.click('#axn'); await murid[0].waitForSelector('textarea', { timeout: 5000 });
  for (const [i, x] of [[0, 'klorofil'], [1, 'cahaya matahari'], [2, 'klorofil']]) { await murid[i].fill('textarea', x); await murid[i].click('.ik-q >> text=Kirim'); }
  await sleep(1600);
  const awan = await guru.textContent('.s.on .lv-cl');
  ok(awan.includes('klorofil') && awan.includes('cahaya matahari'), 'Curah Pendapat: awan kata di layar guru');
  await guru.screenshot({ path: join(T, 'guru-curah.png') });
  await murid[2].screenshot({ path: join(T, 'murid-360.png'), fullPage: true });
  await murid[0].context().setOffline(true); await sleep(1200); await murid[0].context().setOffline(false);
  await murid[0].waitForSelector('#ikCon:text("Tersambung")', { timeout: 20000 }).catch(() => {});
  ok((await murid[0].textContent('#ikCon')) === 'Tersambung', 'halaman murid tersambung lagi setelah jaringan putus');
  await guru.click('.s.on .lv-end'); await guru.click('.s.on .lv-end');
  await murid[1].waitForSelector('text=Sesi selesai', { timeout: 5000 });
  ok(true, 'akhiri dari layar guru: ponsel murid menampilkan sesi selesai');
  ok((await guru.textContent('.s.on .lv-sel')).includes('selesai'), 'layar guru menampilkan sesi selesai');
  console.log('Tangkapan layar: ' + T);
  await br.close();
} else console.log('SKIP uji peramban (Playwright tidak tersedia)');

console.log(`\n${pass} lulus, ${fail} gagal`);
selesai(fail ? 1 : 0);
