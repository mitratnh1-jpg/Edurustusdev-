import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'kart-ai-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/games/kart-racing';
writeFileSync(entry, ['kart/kartPhysics', 'kart/kartCollision', 'track/trackPath', 'track/greenValley', 'config/vehicles', 'ai/RivalController', 'items/ItemSystem', 'controls/bantuKemudi', 'config/difficulty'].map(f => `export * from '${root}/${f}';`).join('\n'));
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const track = M.buildTrack(M.GREEN_VALLEY);
const mkRng = seed => { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

function mkRacer(i, pers, level, seed, sOff, dOff) {
  const cfg = M.KART_CLASSES[pers.kartClass];
  const p = track.pointAt(track.length - sOff);
  const k = M.createKart(p.x + p.nx * dOff, p.y + p.ny * dOff, Math.atan2(p.ty, p.tx));
  k.s = track.length - sOff;
  return { i, pers, cfg, k, lap: new M.LapSystem(track, track.length - sOff), ctl: new M.RivalController(pers, track, level, seed), item: null, finishT: 0, offTrack: 0, hits: 0 };
}

function race(level, seed, maxT = 260) {
  const rng = mkRng(seed);
  const racers = M.RIVALS.map((p, i) => mkRacer(i, p, level, seed + i * 17, 140 + i * 70, i % 2 ? 40 : -40));
  const items = new M.ItemSystem(track);
  let t = 0;
  let collisions = 0;
  let used = 0;
  let overtakes = 0;
  let lastOrder = racers.map(r => r.i);
  while (t < maxT && racers.some(r => !r.finishT)) {
    for (const r of racers) {
      const neigh = racers.filter(o => o !== r).map(o => ({ s: o.k.s, d: o.k.d, speed: o.k.speed }));
      const o = r.ctl.update(r.k, r.cfg, neigh, r.item, M.FIXED_DT);
      if (o.useItem && r.item && items.canUse(r.i)) { items.use(r.item, r.k, r.i); r.item = null; used++; }
      M.stepKart(r.k, r.finishT ? { steer: 0, throttle: 0, brake: 0.3, drift: false, turbo: false } : o.input, r.cfg, track, M.FIXED_DT);
      if (r.k.needsRespawn) M.respawnKart(r.k, track);
      if (!r.item && items.tryPickup(r.k)) r.item = M.rollItem(0, 4, rng);
      const h = items.hitTrap(r.k, r.i);
      if (h !== 'none') r.hits++;
      if (Math.abs(r.k.d) > track.def.halfWidth + track.def.shortcuts[0].depth + 5) r.offTrack++;
      if (!r.finishT) {
        r.lap.update(r.k.s, t);
        if (r.lap.finished) r.finishT = t;
      }
    }
    for (let a = 0; a < racers.length; a++) for (let b = a + 1; b < racers.length; b++) {
      const imp = M.resolveKartCollision({ k: racers[a].k, radius: racers[a].cfg.radius, weight: racers[a].cfg.weight }, { k: racers[b].k, radius: racers[b].cfg.radius, weight: racers[b].cfg.weight });
      if (imp > 60) collisions++;
    }
    items.update(M.FIXED_DT);
    const order = [...racers].sort((x, y) => y.lap.progress - x.lap.progress).map(r => r.i);
    if (order.join() !== lastOrder.join()) overtakes++;
    lastOrder = order;
    t += M.FIXED_DT;
  }
  return { racers, t, collisions, used, overtakes };
}

{
  const r = race('hard', 11);
  ok(r.racers.every(x => x.finishT > 0), `ketiga rival menyelesaikan 3 putaran (${r.racers.map(x => x.finishT.toFixed(0)).join('/')} dtk)`);
  ok(r.racers.every(x => x.offTrack === 0), 'rival tidak keluar dari lintasan atau area shortcut');
  const times = r.racers.map(x => x.finishT);
  ok(Math.max(...times) - Math.min(...times) > 1, 'rival tidak identik: waktu finis berbeda');
  ok(r.overtakes >= 1, `posisi berubah selama balapan (${r.overtakes} perubahan)`);
  ok(r.collisions >= 1, `kart saling bertabrakan secara fisik (${r.collisions})`);
  ok(Math.min(...times) > 70 && Math.max(...times) < 200, 'waktu 3 putaran masuk akal');
}
{
  const hard = race('hard', 5);
  const easy = race('easy', 5);
  const avg = r => r.racers.reduce((a, x) => a + x.finishT, 0) / r.racers.length;
  ok(avg(easy) > avg(hard) * 1.05, `tingkat mudah lebih lambat dari sulit (${avg(easy).toFixed(0)} vs ${avg(hard).toFixed(0)} dtk)`);
}
{
  const a = race('medium', 3, 40);
  const b = race('medium', 3, 40);
  ok(a.racers.every((x, i) => x.k.x === b.racers[i].k.x), 'balapan AI dengan seed sama deterministik');
  const c = race('medium', 4, 40);
  ok(a.racers.some((x, i) => x.k.x !== c.racers[i].k.x), 'seed berbeda memberi variasi perilaku');
}
{
  const tanpaMenyetir = (level, benih) => {
    const off = M.GREEN_VALLEY.startOffset;
    const rival = M.RIVALS.map((p, i) => mkRacer(i + 1, p, level, benih + i * 31, off + 70 * (i + 1), i % 2 ? 38 : -38));
    const pemain = mkRacer(0, { kartClass: 'balanced' }, level, 1, off, 38);
    const semua = [pemain, ...rival];
    for (const r of semua) { r.asli = r.cfg; r.cfg = { ...r.cfg }; }
    for (let t = 0; t < 200 && !pemain.finishT; t += M.FIXED_DT) {
      for (const r of semua) {
        let input = M.bantuKemudi({ steer: 0, throttle: 1, brake: 0, drift: false, turbo: false }, r.k, r.cfg, track, 1);
        if (r !== pemain) {
          input = r.ctl.update(r.k, r.cfg, semua.filter(o => o !== r).map(o => ({ s: o.k.s, d: o.k.d, speed: o.k.speed })), null, M.FIXED_DT).input;
          const karet = M.karetRival(pemain.lap.progress - r.lap.progress);
          r.cfg.topSpeed = r.asli.topSpeed * M.DIFFICULTY_PROFILES[level].speed * (1 + karet);
          r.cfg.accel = r.asli.accel * (1 + karet);
        }
        M.stepKart(r.k, r.finishT ? { steer: 0, throttle: 0, brake: 0.3, drift: false, turbo: false } : input, r.cfg, track, M.FIXED_DT);
        if (r.k.needsRespawn) M.respawnKart(r.k, track);
        r.lap.update(r.k.s, t);
        if (r.lap.finished && !r.finishT) r.finishT = t;
      }
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) M.resolveKartCollision({ k: semua[a].k, radius: semua[a].cfg.radius, weight: semua[a].cfg.weight }, { k: semua[b].k, radius: semua[b].cfg.radius, weight: semua[b].cfg.weight });
    }
    return { finis: pemain.finishT > 0, posisi: 1 + rival.filter(r => r.finishT && r.finishT <= pemain.finishT).length };
  };
  const sedang = [7, 14, 21].map(b => tanpaMenyetir('medium', b));
  const sulit = [7, 14, 21].map(b => tanpaMenyetir('hard', b));
  ok([...sedang, ...sulit].every(r => r.finis), 'gas otomatis tanpa menyetir selalu sampai finis bersama tiga rival');
  ok(sedang.every(r => r.posisi > 1) && sulit.every(r => r.posisi >= 3), `tanpa menyetir tidak menjadi juara (Sedang posisi ${sedang.map(r => r.posisi).join('/')}, Sulit posisi ${sulit.map(r => r.posisi).join('/')})`);
}
{
  const cfg = M.KART_CLASSES.balanced;
  const slow = mkRacer(0, M.RIVALS[1], 'hard', 9, 600, 0);
  const fast = mkRacer(1, M.RIVALS[0], 'hard', 9, 200, 0);
  slow.cfg = { ...cfg, topSpeed: 250 };
  let passed = false;
  for (let t = 0; t < 40; t++) {
    for (let i = 0; i < 60; i++) {
      for (const r of [slow, fast]) {
        const neigh = [slow, fast].filter(o => o !== r).map(o => ({ s: o.k.s, d: o.k.d, speed: o.k.speed }));
        const o = r.ctl.update(r.k, r.cfg, neigh, null, M.FIXED_DT);
        M.stepKart(r.k, o.input, r.cfg, track, M.FIXED_DT);
      }
      M.resolveKartCollision({ k: slow.k, radius: 16, weight: 1 }, { k: fast.k, radius: 16, weight: 1 });
      slow.lap.update(slow.k.s, 0); fast.lap.update(fast.k.s, 0);
    }
    if (fast.lap.progress > slow.lap.progress + 80) { passed = true; break; }
  }
  ok(passed, 'rival cepat menyalip rival lambat di depannya');
}
{
  const a = M.createKart(0, 0, 0);
  const b = M.createKart(20, 0, 0);
  a.vx = 300; b.vx = 0;
  const imp = M.resolveKartCollision({ k: a, radius: 16, weight: 1 }, { k: b, radius: 16, weight: 1 });
  ok(imp > 250 && Math.hypot(a.x - b.x, a.y - b.y) >= 31.9, 'tabrakan kart memisahkan kart yang tumpang tindih');
  ok(Math.abs(a.vx + b.vx - 300) < 1e-6 && b.vx > a.vx, 'momentum antar kart kekal');
  const h = M.createKart(0, 0, 0); const l = M.createKart(25, 0, 0);
  h.vx = 300;
  M.resolveKartCollision({ k: h, radius: 18, weight: 1.5 }, { k: l, radius: 15, weight: 0.8 });
  ok(l.vx > 300 * 0.9 && h.vx > 0, 'kart berat mendorong kart ringan lebih jauh');
  const air = M.createKart(0, 0, 0); air.z = 40; const g = M.createKart(5, 0, 0);
  ok(M.resolveKartCollision({ k: air, radius: 16, weight: 1 }, { k: g, radius: 16, weight: 1 }) === 0, 'kart yang melompat tidak bertabrakan');
}
{
  const rng = mkRng(1);
  const cnt = { leader: { shield: 0, turbo: 0, trap: 0, star: 0 }, last: { shield: 0, turbo: 0, trap: 0, star: 0 } };
  for (let i = 0; i < 4000; i++) { cnt.leader[M.rollItem(0, 4, rng)]++; cnt.last[M.rollItem(3, 4, rng)]++; }
  ok(cnt.last.turbo > cnt.leader.turbo * 2 && cnt.leader.trap > cnt.last.trap * 2, 'item menyesuaikan peringkat (tertinggal dapat turbo lebih sering)');
  ok(Object.values(cnt.leader).every(v => v > 100), 'keempat item dapat muncul');
}
{
  const items = new M.ItemSystem(track);
  const b = items.boxes[0];
  const k = M.createKart(b.x, b.y, 0);
  ok(items.tryPickup(k) === true && items.tryPickup(k) === false, 'kotak item hanya bisa diambil sekali sampai muncul lagi');
  for (let t = 0; t < M.BOX_RESPAWN + 0.2; t += 0.1) items.update(0.1);
  ok(items.tryPickup(k) === true, 'kotak item muncul kembali setelah jeda');
  const air = M.createKart(b.x, b.y, 0); air.grounded = false;
  items.boxes[0].cooldown = 0;
  ok(items.tryPickup(air) === false, 'kart di udara tidak mengambil item');

  const u = M.createKart(0, 0, 0);
  items.use('turbo', u, 0);
  ok(u.boostTimer >= 1.3 && !items.canUse(0), 'Turbo Orb memberi boost dan memicu cooldown pemakaian');
  for (let t = 0; t < 1; t += 0.1) items.update(0.1);
  ok(items.canUse(0), 'cooldown item berakhir');

  const owner = M.createKart(100, 100, 0);
  items.use('trap', owner, 1);
  ok(items.traps.length === 1, 'Sticky Trap dipasang di belakang kart');
  const rival = M.createKart(items.traps[0].x, items.traps[0].y, 0);
  ok(items.hitTrap(rival, 2) === 'none', 'perangkap belum aktif sesaat setelah dipasang');
  for (let t = 0; t < 0.7; t += 0.1) items.update(0.1);
  ok(items.hitTrap(owner, 1) === 'none', 'pemilik tidak langsung terkena perangkapnya sendiri');
  const sh = M.createKart(items.traps[0].x, items.traps[0].y, 0);
  items.use('shield', sh, 3);
  ok(items.hitTrap(sh, 3) === 'absorbed' && sh.shield === false && sh.slowTimer === 0, 'Energy Shield menahan satu gangguan lalu habis');
  items.use('trap', owner, 1);
  for (let t = 0; t < 0.7; t += 0.1) items.update(0.1);
  const victim = M.createKart(items.traps[0].x, items.traps[0].y, 0);
  victim.vx = 300;
  ok(items.hitTrap(victim, 2) === 'slowed' && victim.slowTimer > 1 && items.traps.length === 0, 'Sticky Trap memperlambat rival lalu hilang');
  const cfg = M.KART_CLASSES.balanced;
  const v2 = M.createKart(0, 0, 0);
  const open = M.buildTrack({ ...M.GREEN_VALLEY, halfWidth: 9000, shortcuts: [] });
  v2.vx = 400; v2.slowTimer = 1.6;
  for (let i = 0; i < 90; i++) M.stepKart(v2, { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false }, cfg, open, M.FIXED_DT);
  ok(v2.speed < cfg.topSpeed * 0.6, 'efek lambat membatasi kecepatan');
  items.use('star', v2, 4);
  ok(v2.slowTimer === 0 && v2.turboEnergy >= 0.35, 'Recovery Star memulihkan kestabilan dan menambah energi');
}
console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
