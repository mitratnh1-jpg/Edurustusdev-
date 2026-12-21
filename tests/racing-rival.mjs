import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'racing-rival-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/racing';
writeFileSync(entry, `export * from '${root}/rivalAI';`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const seeded = seed => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const tally = (personality, rival, player, peers, n = 4000) => {
  const rng = seeded(12345);
  const c = [0, 0, 0];
  for (let i = 0; i < n; i++) c[M.pickTargetLane(personality, { ...rival }, player, peers, rng)]++;
  return c.map(x => x / n);
};

ok(M.rivalStance('aggressive', -200) === 'attack' && M.rivalStance('aggressive', 300) === 'attack' && M.rivalStance('aggressive', 900) === 'cruise', 'agresif menyerang kecuali sangat jauh di depan');
ok(M.rivalStance('defensive', 200) === 'defend' && M.rivalStance('defensive', -200) === 'cruise' && M.rivalStance('defensive', 800) === 'cruise', 'defensif bertahan hanya saat pemain tepat di belakang');
ok(M.rivalStance('adaptive', -100) === 'attack' && M.rivalStance('adaptive', 200) === 'defend' && M.rivalStance('adaptive', 800) === 'cruise', 'adaptif menyerang saat tertinggal, bertahan saat unggul dekat, santai saat jauh');

{
  const player = { z: 1000, lane: 1 };
  const behind = { z: 850, lane: 0, targetLane: 0, chase: false };
  const t = tally('aggressive', behind, player, []);
  ok(t[1] === 0 && t[0] > 0.3 && t[2] > 0.3, 'rival agresif di belakang dekat pemain mengambil jalur samping untuk menyalip dan tidak menumpuk di jalur pemain');
}
{
  const player = { z: 1000, lane: 1 };
  const ahead = { z: 1260, lane: 0, targetLane: 0, chase: false };
  const t = tally('defensive', ahead, player, []);
  ok(t[1] > 0.45 && t[1] > t[0] && t[1] > t[2], `rival defensif di depan menutup jalur pemain (${(t[1] * 100).toFixed(0)}%)`);
}
{
  const player = { z: 1000, lane: 2 };
  const closeAhead = { z: 1100, lane: 0, targetLane: 0, chase: false };
  const t = tally('defensive', closeAhead, player, []);
  ok(t[2] === 0, 'rival tidak pernah berbagi jalur dengan pemain pada jarak dekat');
}
{
  const player = { z: 1000, lane: 1 };
  const rival = { z: 1500, lane: 0, targetLane: 0, chase: false };
  const t = tally('aggressive', rival, player, [{ z: 1510, targetLane: 2 }]);
  ok(t[2] === 0, 'rival menghindari jalur yang sudah diambil rival lain');
}
{
  const player = { z: 1000, lane: 1 };
  const rival = { z: 1900, lane: 2, targetLane: 2, chase: false };
  const t = tally('adaptive', rival, player, []);
  ok(t[2] > t[0] && t[2] > t[1], 'rival santai cenderung bertahan di jalurnya');
}
{
  const player = { z: 1000, lane: 1 };
  const rival = { z: 1000, lane: 1, targetLane: 1, chase: false };
  const t = tally('adaptive', rival, player, [{ z: 1010, targetLane: 0 }, { z: 1005, targetLane: 2 }]);
  ok(t[1] === 1, 'bila semua jalur tertutup, rival tetap pada target sekarang (tidak berpindah acak)');
}
{
  const rng = seeded(7);
  const a = [], d = [], ad = [];
  for (let i = 0; i < 400; i++) { a.push(M.decisionInterval('aggressive', false, rng)); d.push(M.decisionInterval('defensive', false, rng)); ad.push(M.decisionInterval('adaptive', true, rng)); }
  const avg = x => x.reduce((p, q) => p + q, 0) / x.length;
  ok(avg(a) < avg(d) && Math.min(...a) >= 1 && Math.max(...d) <= 3.8 + 1e-9, 'agresif memutuskan lebih sering daripada defensif');
  const plain = []; const rng2 = seeded(7);
  for (let i = 0; i < 400; i++) plain.push(M.decisionInterval('adaptive', false, rng2));
  ok(avg(ad) < avg(plain) * 0.75, 'rival pengejar memutuskan lebih cepat');
}
{
  ok(M.speedAdjust('aggressive', 'attack', -100) > M.speedAdjust('aggressive', 'attack', 300), 'agresif lebih cepat bila sedang mengejar');
  ok(M.speedAdjust('defensive', 'defend', 100) < 0, 'defensif tidak melesat');
  ok(M.speedAdjust('adaptive', 'attack', -1500) > M.speedAdjust('adaptive', 'cruise', 1500), 'adaptif mengejar saat tertinggal dan mengendur saat jauh di depan');
  let inRange = true;
  for (const p of ['aggressive', 'defensive', 'adaptive']) for (const s of ['attack', 'defend', 'cruise']) for (const g of [-9000, -300, 0, 300, 9000]) { const v = M.speedAdjust(p, s, g); if (v < M.SPEED_ADJUST_MIN || v > M.SPEED_ADJUST_MAX) inRange = false; }
  ok(inRange, 'penyesuaian kecepatan selalu dibatasi agar rival tetap bisa dikalahkan');
  ok(M.wantsBoost('aggressive', 'attack', 100, 0.5) && !M.wantsBoost('aggressive', 'cruise', 900, 0.5), 'agresif memakai turbo saat menyerang dekat');
  ok(!M.wantsBoost('defensive', 'cruise', -400, 0.9) && M.wantsBoost('defensive', 'defend', 80, 0.9), 'defensif jarang memakai turbo');
  ok(M.wantsBoost('adaptive', 'attack', -500, 0.3) && !M.wantsBoost('adaptive', 'cruise', 500, 0.3), 'adaptif memakai turbo saat tertinggal jauh');
}
{
  ok(!M.isNearMiss(0.2) && !M.isNearMiss(0.43), 'tabrakan atau hampir bertumpuk bukan near miss');
  ok(M.isNearMiss(0.44) && M.isNearMiss(-0.7) && M.isNearMiss(0.81), 'lolos tipis di sisi kiri atau kanan adalah near miss');
  ok(!M.isNearMiss(0.82) && !M.isNearMiss(1) && !M.isNearMiss(2), 'jalur penuh bersebelahan atau jauh bukan near miss');
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
