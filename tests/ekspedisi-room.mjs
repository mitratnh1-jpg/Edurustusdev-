import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { portBebas } from './port-bebas.mjs';

const R = process.cwd(), T = mkdtempSync(join(tmpdir(), 'nusa-')), PORT = await portBebas();
const B = `http://127.0.0.1:${PORT}`, W = `ws://127.0.0.1:${PORT}`;
writeFileSync(join(T, 'entry.ts'), readFileSync(join(R, 'tests/ekspedisi-room-entry.ts'), 'utf8').replace('__RUANG__', join(R, 'worker/ekspedisi')));
writeFileSync(join(T, 'wrangler.jsonc'), JSON.stringify({ name: 'nusatest', main: 'entry.ts', compatibility_date: '2026-11-01', durable_objects: { bindings: [{ name: 'EKSPEDISI_ROOM', class_name: 'EkspedisiRoom' }] }, migrations: [{ tag: 'v1', new_sqlite_classes: ['EkspedisiRoom'] }], d1_databases: [{ binding: 'DB', database_name: 't', database_id: '00000000-0000-0000-0000-000000000000' }] }));
const dev = spawn(join(R, 'node_modules/.bin/wrangler'), ['dev', '--config', join(T, 'wrangler.jsonc'), '--port', String(PORT), '--inspector-port', String(await portBebas()), '--ip', '127.0.0.1', '--local', '--persist-to', join(T, 'state')], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => dev.kill());
let log = ''; dev.stdout.on('data', d => log += d); dev.stderr.on('data', d => log += d);
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 120 && !/Ready on/.test(log); i++) await sleep(500);
if (!/Ready on/.test(log)) { console.log(log); dev.kill(); process.exit(1); }

let lulus = 0, gagal = 0;
const ok = (c, m) => { console.log((c ? 'LULUS ' : 'GAGAL ') + m); c ? lulus++ : gagal++; };
const pid = i => 'p' + String(i).padStart(15, '0');
const soal = n => Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, x: `Soal ${i + 1}`, o: ['A', 'B', 'C', 'D'], k: i % 4, e: `Penjelasan ${i + 1}`, penjelasan: `Konsep ${i + 1}` }));
const buka = async o => { const id = crypto.randomUUID(); const r = await fetch(B + '/t/buka', { method: 'POST', body: JSON.stringify({ id, soal: soal(20), ...o }) }); return { id, ...(await r.json()) }; };
const perintah = async (s, p) => (await fetch(`${B}/t/perintah?hash=${s.hash}&p=${p}`)).json();
const baris = async s => (await fetch(`${B}/t/baris?id=${s.id}`)).json();
const sock = url => new Promise((res, rej) => { const w = new WebSocket(url); w.p = []; w.onmessage = e => { if (e.data !== 'pong') w.p.push(JSON.parse(e.data)); }; w.onopen = () => res(w); w.onerror = rej; w.onclose = e => { w.kode = e.code; }; });
const kirim = (w, o) => w.send(JSON.stringify(o));
const guru = async s => { const g = await sock(`${W}/api/ekspedisi/${s.kode}?peran=guru`); kirim(g, { t: 'h', k: s.kunci }); await tunggu(() => g.p.length); return g; };
const masuk = async (s, i, n = 'Murid ' + i, k = '') => { const w = await sock(`${W}/api/ekspedisi/${s.kode}`); kirim(w, { t: 'h', p: pid(i), n, k }); await tunggu(() => w.p.length || w.kode); return w; };
const tunggu = async (f, ms = 4000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await sleep(15); return !!f(); };
const tanya = async (w, q, i, c = 1) => { const n = w.p.length; kirim(w, { t: 'j', q, i, c }); await tunggu(() => w.p.slice(n).some(m => m.t === 'n' || m.t === 'tahan')); return w.p.slice(n).find(m => m.t === 'n' || m.t === 'tahan'); };
const terakhir = (w, t) => [...w.p].reverse().find(m => m.t === t);

{
  const s = await buka({ misi: ['balap', 'laut'] });
  ok(/^N[A-HJ-NP-Z2-9]{5}$/.test(s.kode), 'kode ruang diawali N');
  const g = await guru(s);
  ok(g.p[0].t === 'sg' && g.p[0].kode === s.kode && g.p[0].soal === 20, 'guru menerima keadaan awal');
  ok((await perintah(s, 'mulai')).ok === false, 'ruang kosong tidak bisa dimulai');
  const x = await sock(`${W}/api/ekspedisi/${s.kode}?peran=guru`); kirim(x, { t: 'h', k: 'salah' }); await tunggu(() => x.kode);
  ok(x.kode === 4003 && !x.p.length, 'kunci guru salah ditolak');
  const a = await masuk(s, 1), b = await masuk(s, 2);
  ok(a.p[0].st === 'tunggu' && !a.p[0].soal && a.p[0].jumlah === 20, 'soal belum dikirim sebelum guru menekan Mulai');
  const t = await tanya(a, 's1', 0); ok(t?.t === 'tahan', 'jawaban sebelum mulai ditolak');
  ok((await perintah(s, 'mulai')).peserta === 2, 'guru memulai ruang');
  await tunggu(() => terakhir(a, 'sl')?.st === 'main');
  const sl = terakhir(a, 'sl');
  ok(sl.soal.length === 20 && !JSON.stringify(sl).includes('"k"') && !JSON.stringify(sl).includes('Penjelasan') && !JSON.stringify(sl).includes('Konsep'), 'soal dikirim tanpa kunci dan pembahasan');
  ok(sl.misi.join() === 'balap,laut', 'murid hanya menerima misi pilihan guru');
  let n = await tanya(a, 's1', 0); ok(n.tepat === 1 && n.xp === 100 && n.benar === 0 && n.penjelasan === 'Penjelasan 1', 'percobaan pertama tepat 100 XP');
  n = await tanya(a, 's2', 0); ok(n.tepat === 0 && n.xp === 0 && n.benar === undefined && n.bantuan.penjelasan === 'Konsep 2', 'salah: bantuan dikirim, kunci tidak');
  n = await tanya(a, 's2', 1, 2); ok(n.xp === 75, 'percobaan kedua 75 XP');
  await tanya(a, 's3', 0); await tanya(a, 's3', 1, 2); n = await tanya(a, 's3', 2, 3); ok(n.xp === 50, 'percobaan ketiga 50 XP');
  n = await tanya(a, 's3', 2, 3); ok(n.xp === 50 && n.kali === 3 && n.diri[2] === 225, 'kiriman ulang tidak menambah XP');
  n = await tanya(a, 's1', 1, 2); ok(n.diri[2] === 225, 'soal yang sudah tepat tidak bisa menambah atau mengurangi XP');
  kirim(a, { t: 'j', q: 's99', i: 0, c: 1 }); kirim(a, { t: 'j', q: 's4', i: 9, c: 1 }); a.send('{rusak'); await sleep(200);
  ok((await tanya(b, 's1', 0)).papan[0][1] === 225, 'soal dan pilihan asing diabaikan; papan urut XP');
  kirim(a, { t: 'm', m: 'balap' }); kirim(a, { t: 's' }); await sleep(200);
  ok(!terakhir(g, 'u').v[4].length && !a.p.some(m => m.t === 'pp'), 'misi yang selesai terlalu cepat dan selesai tanpa misi ditolak');
  kirim(g, { t: 'jeda' }); await tunggu(() => terakhir(a, 'st')?.st === 'jeda');
  ok(terakhir(a, 'st').st === 'jeda' && (await tanya(a, 's5', 0)).t === 'tahan', 'jeda guru menahan jawaban');
  kirim(g, { t: 'lanjut' }); await tunggu(() => terakhir(a, 'st')?.st === 'main');
  a.close(); await tunggu(() => terakhir(g, 'u')?.v[3] === 0);
  ok(terakhir(g, 'u').v[3] === 0, 'guru melihat murid keluar');
  const a2 = await masuk(s, 1);
  ok(a2.p[0].diri[2] === 225 && a2.p[0].jawab.s1.benar === 0 && a2.p[0].jawab.s2.kali === 2, 'sambung ulang memulihkan XP dan jawaban');
  kirim(g, { t: 'ku', v: 1 }); await sleep(100);
  const c = await masuk(s, 3); await tunggu(() => c.kode); ok(c.kode === 4010, 'ruang terkunci menolak murid baru');
  kirim(g, { t: 'kick', u: 2 }); await tunggu(() => b.kode); ok(b.kode === 4009, 'guru mengeluarkan murid');
  const h = await perintah(s, 'akhiri'); await tunggu(() => a2.kode);
  ok(h.peserta === 1 && h.jawaban === 3 && terakhir(a2, 'end').diri[2] === 225, 'akhir: papan lengkap dikirim ke murid');
  const r = await baris(s), sum = JSON.parse(r.hasil.summary);
  ok(r.ruang.status === 'closed' && sum.murid[0].x === 225 && sum.murid[0].b === 1 && sum.murid[0].j.s3.join() === '0,0,2', 'ringkasan sekali tulis ke D1');
  ok((await fetch(`${B}/api/ekspedisi/${s.kode}/daftar`)).status === 404, 'ruang yang berakhir tidak bisa dibuka lagi');
}

{
  const s = await buka({ daftar: [{ k: 'VII A', n: [['Ani', 1], ['Budi', 2]] }, { k: 'VII B', n: [['Ani', 1]] }], ms: 9000 });
  const d = await (await fetch(`${B}/api/ekspedisi/${s.kode}/daftar`)).json();
  ok(d.daftar.length === 2, 'daftar kelas dan nama dari Hadir tampil');
  const x = await masuk(s, 1, 'Cici', 'VII A'); await tunggu(() => x.kode); ok(x.kode === 4011, 'nama di luar daftar ditolak');
  const a = await masuk(s, 2, 'Ani', 'VII A'), b = await masuk(s, 3, 'Ani', 'VII B');
  ok(a.p[0].kelas === 'VII A' && b.p[0].kelas === 'VII B', 'nama sama di kelas berbeda tidak tertukar');
  const c = await masuk(s, 4, 'Ani', 'VII A'); await tunggu(() => c.kode); ok(c.kode === 4012, 'nama yang sedang dipakai ditolak');
  await perintah(s, 'mulai');
  await tanya(a, 's1', 0);
  await fetch(B + '/t/tabel?rusak=1');
  await tunggu(() => a.kode, 14000);
  ok(!!terakhir(a, 'end'), 'ruang berakhir sendiri saat waktunya habis');
  await fetch(B + '/t/tabel?rusak=0');
  let r; for (let i = 0; i < 70 && !(r = await baris(s)).hasil; i++) await sleep(1000);
  ok(JSON.parse(r.hasil?.summary || '{"murid":[{}]}').murid[0].x === 100, 'D1 gagal sementara: hasil dicoba ulang dan tidak hilang');
}

console.log('\nBeban satu ruang (20 soal, 8 misi):');
const angka = [];
for (const n of [5, 15, 30, 40]) {
  const s = await buka({}), g = await guru(s);
  const M = []; for (let i = 0; i < n; i++) M.push(await masuk(s, 100 + i));
  if (n === 40) { const x = await masuk(s, 999); await tunggu(() => x.kode); ok(x.kode === 4029, 'murid ke-41 ditolak'); }
  await perintah(s, 'mulai');
  await tunggu(() => M.every(w => terakhir(w, 'sl')?.soal));
  const lat = [];
  for (let q = 1; q <= 20; q++) await Promise.all(M.map(async (w, i) => {
    await sleep(Math.random() * 60);
    const benar = (q - 1) % 4, salah = i % 5 === q % 5, t = performance.now();
    await tanya(w, `s${q}`, salah ? (benar + 1) % 4 : benar);
    lat.push(performance.now() - t);
    if (salah) await tanya(w, `s${q}`, benar, 2);
  }));
  const xp = M.map(w => terakhir(w, 'n').diri[2]);
  ok(M.every(w => w.p.filter(m => m.t === 'n' && m.tepat).length === 20) && xp.every(x => x === 1900), `[${n}] semua jawaban diterima dan XP benar`);
  ok(new Set(g.p.filter(m => m.t === 'u').map(m => m.v[0])).size === n, `[${n}] guru melihat semua murid`);
  await perintah(s, 'akhiri');
  await tunggu(() => M.every(w => terakhir(w, 'end')));
  const r = await baris(s), st = JSON.parse(r.hasil.stats);
  lat.sort((a, b) => a - b);
  angka.push({ murid: n, 'pesan masuk': st.in, 'pesan keluar': st.out, 'tulis DO': st.wr, 'permintaan DO': st.biaya.req, 'balasan p50 ms': Math.round(lat[lat.length >> 1]), 'balasan p95 ms': Math.round(lat[Math.floor(lat.length * .95)]), 'ringkasan KB': +(r.hasil.summary.length / 1024).toFixed(1) });
  g.close();
}
console.table(angka);
console.log(`\n${lulus} lulus, ${gagal} gagal`);
dev.kill();
process.exit(gagal ? 1 : 0);
