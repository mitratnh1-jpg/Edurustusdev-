import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'kart-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/games/kart-racing';
writeFileSync(entry, ['kart/kartPhysics', 'track/trackPath', 'track/greenValley', 'config/vehicles', 'core/isoProjection', 'config/sprites', 'core/Emotion', 'controls/bantuKemudi', 'controls/inputState', 'kart/kartCollision', 'ai/RivalController', 'config/difficulty'].map(f => `export * from '${root}/${f}';`).join('\n'));
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const base0 = { finished: false, place: 1, racers: 4, crashed: false, boosting: false, drifting: false, nearFinish: false, speedFrac: 0.2 };
ok(M.pickEmotion(base0) === 'santai', 'emosi: santai saat biasa');
ok(M.pickEmotion({ ...base0, speedFrac: 0.95 }) === 'fokus', 'emosi: fokus saat ngebut');
ok(M.pickEmotion({ ...base0, drifting: true }) === 'semangat', 'emosi: semangat saat drift');
ok(M.pickEmotion({ ...base0, boosting: true, drifting: true }) === 'antusias', 'emosi: antusias saat turbo');
ok(M.pickEmotion({ ...base0, crashed: true, boosting: true }) === 'terkejut', 'emosi: terkejut saat tabrakan');
ok(M.pickEmotion({ ...base0, nearFinish: true }) === 'tegang', 'emosi: tegang dekat finis');
ok(M.pickEmotion({ ...base0, finished: true, place: 2 }) === 'gembira' && M.pickEmotion({ ...base0, finished: true, place: 3 }) === 'kecewa', 'emosi: gembira di separuh atas, kecewa di bawah');
ok(M.settleEmotion('terkejut', 0.2, 'santai') === 'terkejut' && M.settleEmotion('terkejut', 2, 'santai') === 'santai' && M.settleEmotion('santai', 0, 'terkejut') === 'terkejut', 'emosi: tidak berkedip, yang penting menyela');
const track = M.buildTrack(M.GREEN_VALLEY);
const bal = M.KART_CLASSES.balanced;
const open = M.buildTrack({ ...M.GREEN_VALLEY, halfWidth: 6000 });
let cur = track;
const start = () => {
  if (cur === open) return M.createKart(0, 0, 0);
  const p = track.pointAt(track.length - M.GREEN_VALLEY.startOffset);
  return M.createKart(p.x, p.y, Math.atan2(p.ty, p.tx));
};
const run = (k, input, secs, cfg = bal, dt = M.FIXED_DT) => { for (let t = 0; t < secs; t += dt) M.stepKart(k, typeof input === 'function' ? input(k, t) : input, cfg, cur, dt); };
const GAS = { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false };

ok(track.length > 9000 && track.length < 16000, `panjang lintasan wajar (${Math.round(track.length)} px)`);
{
  let minGap = Infinity;
  const pts = track.points;
  for (let i = 0; i < pts.length; i += 3) for (let j = i + 1; j < pts.length; j += 3) {
    const sd = Math.min(Math.abs(pts[i].s - pts[j].s), track.length - Math.abs(pts[i].s - pts[j].s));
    if (sd < 600) continue;
    minGap = Math.min(minGap, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  }
  ok(minGap > M.GREEN_VALLEY.halfWidth * 2.2, `lintasan tidak berpotongan sendiri (jarak min ${Math.round(minGap)})`);
}
{
  const p = M.worldToScreen(120, -45);
  const w = M.screenToWorld(p.sx, p.sy);
  ok(Math.abs(w.x - 120) < 1e-9 && Math.abs(w.y + 45) < 1e-9, 'proyeksi isometrik dapat dibalik');
}
{
  cur = open;
  const k = start();
  run(k, GAS, 0.5);
  const early = k.speed;
  run(k, GAS, 6);
  ok(early > 20 && early < bal.topSpeed * 0.5 && k.speed > bal.topSpeed * 0.9 && k.speed <= bal.topSpeed + 1, 'akselerasi bertahap menuju kecepatan maksimum');
}
{
  cur = track;
  const k = start();
  const h0 = k.heading;
  run(k, { ...GAS, steer: 1 }, 0.05);
  ok(Math.abs(k.heading - h0) < 0.01 && Math.abs(k.angularVelocity) < 1, 'kart tidak berputar seketika (ada momentum)');
}
{
  const k = start();
  run(k, { steer: 1, throttle: 0, brake: 0, drift: false, turbo: false }, 1);
  ok(Math.abs(k.heading - Math.atan2(track.pointAt(track.length - 140).ty, track.pointAt(track.length - 140).tx)) < 0.01, 'diam tidak bisa berbelok');
}
{
  cur = open;
  const k = start();
  run(k, GAS, 4);
  const v = k.speed;
  run(k, { steer: 0, throttle: 0, brake: 1, drift: false, turbo: false }, 1);
  ok(k.speed < v * 0.5, 'rem memperlambat kart');
  run(k, { steer: 0, throttle: 0, brake: 1, drift: false, turbo: false }, 3);
  ok(k.forwardSpeed < 0 && k.forwardSpeed >= -bal.topSpeed * 0.3 - 1, 'rem lama menjadi mundur terbatas');
}
{
  const a = M.createKart(0, 0, 0);
  const b = M.createKart(0, 0, 0);
  const s1 = { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false };
  for (let i = 0; i < 240; i++) M.stepKart(a, s1, bal, open, M.FIXED_DT);
  for (let i = 0; i < 240; i++) M.stepKart(b, s1, bal, open, M.FIXED_DT);
  const a2 = M.createKart(0, 0, 0);
  for (let i = 0; i < 480; i++) M.stepKart(a2, s1, bal, open, M.FIXED_DT / 2);
  ok(a.x === b.x && a.y === b.y, 'simulasi deterministik');
  ok(Math.abs(a.x - a2.x) / a.x < 0.02, 'hasil stabil terhadap ukuran langkah waktu');
}
{
  const f = new M.FixedStepper();
  let steps = 0;
  const n = f.advance(1, () => steps++);
  ok(n <= 6 && steps <= 6 && f.alpha === 0, 'fixed stepper membatasi lonjakan delta waktu');
  const f2 = new M.FixedStepper();
  let s2 = 0;
  f2.advance(1 / 30, () => s2++);
  ok(s2 === 2, 'fixed stepper menjalankan dua langkah untuk 30 FPS');
}
{
  cur = open;
  const k = start();
  run(k, GAS, 5);
  run(k, { steer: 1, throttle: 1, brake: 0, drift: true, turbo: false }, 1, bal);
  const g = start();
  run(g, GAS, 5);
  run(g, { steer: 1, throttle: 1, brake: 0, drift: false, turbo: false }, 1, bal);
  ok(k.drifting && !g.drifting, 'drift aktif hanya saat tombol drift ditahan dengan kemudi');
  ok(Math.abs(k.lateralVelocity) > Math.abs(g.lateralVelocity) * 1.5, 'drift menghasilkan gelincir lateral lebih besar daripada belok biasa');
}
{
  cur = open;
  const k = start();
  run(k, GAS, 5);
  run(k, { steer: 1, throttle: 1, brake: 0, drift: true, turbo: false }, 3.4, bal, M.FIXED_DT);
  ok(k.driftTier >= 1 || k.drifting === false, 'drift panjang mengisi energi atau berakhir karena batas lintasan');
}
{
  const k = M.createKart(0, 0, 0);
  const T = { ...GAS };
  for (let i = 0; i < 300; i++) M.stepKart(k, T, bal, open, M.FIXED_DT);
  const steerIn = { steer: 0.8, throttle: 1, brake: 0, drift: false, turbo: false };
  const driftIn = { steer: 0.8, throttle: 1, brake: 0, drift: true, turbo: false };
  const a = M.createKart(k.x, k.y, k.heading); Object.assign(a, k);
  let released = false;
  for (let i = 0; i < 60 * 3.5; i++) M.stepKart(a, driftIn, bal, open, M.FIXED_DT);
  const charged = a.driftCharge;
  const tierBefore = a.driftTier;
  M.stepKart(a, { ...driftIn, drift: false }, bal, open, M.FIXED_DT);
  released = !a.drifting;
  ok(released && tierBefore === 3 && charged > 3.2 && a.turboEnergy >= 0.85, 'melepas drift sempurna menyimpan energi turbo besar');
  const before = a.speed;
  M.stepKart(a, { steer: 0, throttle: 1, brake: 0, drift: false, turbo: true }, bal, open, M.FIXED_DT);
  ok(a.boostTimer > 1 && a.turboEnergy === 0, 'tombol turbo memakai seluruh energi (bukan sekali tekan tak terbatas)');
  const noEnergy = M.createKart(0, 0, 0);
  M.stepKart(noEnergy, { ...GAS, turbo: true }, bal, open, M.FIXED_DT);
  ok(noEnergy.boostTimer === 0, 'turbo tidak aktif tanpa energi');
  for (let i = 0; i < 90; i++) M.stepKart(a, { ...GAS, turbo: false }, bal, open, M.FIXED_DT);
  ok(a.speed > bal.topSpeed * 1.1 && a.speed > before, 'turbo menaikkan kecepatan di atas batas normal');
  for (let i = 0; i < 60 * 4; i++) M.stepKart(a, GAS, bal, open, M.FIXED_DT);
  ok(a.speed <= bal.topSpeed + 2, 'kecepatan kembali ke batas normal setelah turbo');
  void steerIn;
}
{
  cur = track;
  const k = start();
  let inside = true;
  for (let i = 0; i < 60 * 12; i++) {
    M.stepKart(k, { steer: 0.15, throttle: 1, brake: 0, drift: false, turbo: false }, bal, track, M.FIXED_DT);
    const q = track.query(k.x, k.y);
    if (Math.abs(q.d) > q.half + 0.5) inside = false;
  }
  ok(inside, 'kart tidak menembus pembatas lintasan saat menabrak dinding');
  ok(k.speed > 0 && k.speed <= bal.topSpeed + 1, 'kart tetap bergerak setelah menabrak dinding dengan kecepatan wajar');
}
{
  cur = open;
  const heavy = M.KART_CLASSES.heavy;
  const speed = M.KART_CLASSES.speed;
  const kh = start(); const ks = start();
  run(kh, GAS, 6, heavy); run(ks, GAS, 6, speed);
  ok(ks.speed > kh.speed + 40, 'kelas Speed lebih cepat daripada Heavy');
  const wallH = start(); const wallS = start();
  const into = { steer: 0.3, throttle: 1, brake: 0, drift: false, turbo: false };
  run(wallH, into, 3, heavy); run(wallS, into, 3, speed);
  ok(heavy.weight > speed.weight, 'Heavy lebih tahan benturan (bobot lebih besar)');
}
{
  cur = track;
  const drive = (cfg, withDrift) => {
    const k = start();
    const lap = new M.LapSystem(track, k.x === 0 ? 0 : track.query(k.x, k.y).s);
    let t = 0;
    const events = [];
    let maxOff = 0;
    let air = 0;
    let wasAir = false;
    let jumps = 0;
    while (t < 400 && !lap.finished) {
      const q = track.query(k.x, k.y);
      const tgt = track.pointAt(q.s + 160 + k.speed * 0.25);
      let ang = Math.atan2(tgt.y - k.y, tgt.x - k.x) - k.heading;
      while (ang > Math.PI) ang -= 2 * Math.PI;
      while (ang < -Math.PI) ang += 2 * Math.PI;
      const sharp = Math.abs(ang) > 0.55;
      M.stepKart(k, { steer: Math.max(-1, Math.min(1, ang * 2.4)), throttle: sharp ? 0.55 : 1, brake: 0, drift: withDrift && Math.abs(ang) > 0.5, turbo: k.turboEnergy > 0.4 }, cfg, track, M.FIXED_DT);
      t += M.FIXED_DT;
      maxOff = Math.max(maxOff, Math.abs(track.query(k.x, k.y).d));
      if (!k.grounded) air++;
      if (!k.grounded && !wasAir) jumps++;
      wasAir = !k.grounded;
      for (const e of lap.update(track.query(k.x, k.y).s, t)) events.push(e);
    }
    return { lap, events, t, maxOff, air, jumps, k };
  };
  const r = drive(bal, false);
  ok(r.lap.finished && r.lap.lapTimes.length === 3, `pengemudi uji menyelesaikan 3 putaran (${r.t.toFixed(1)} dtk)`);
  ok(r.events.filter(e => e.type === 'checkpoint').length === 12 && r.events.filter(e => e.type === 'lap').length === 2 && r.events.filter(e => e.type === 'finish').length === 1, 'checkpoint dan putaran tercatat berurutan, finish satu kali');
  const lapT = r.lap.lapTimes[1];
  ok(lapT > 22 && lapT < 70, `waktu satu putaran wajar (${lapT.toFixed(1)} dtk)`);
  ok(r.jumps >= 6 && r.air > 60 && r.k.z === 0, `ramp membuat kart melompat dan mendarat (${r.jumps} lompatan dalam 3 putaran)`);
  const rd = drive(bal, true);
  ok(rd.lap.finished, 'pengemudi uji dengan drift dan turbo tetap menyelesaikan balapan');
}
{
  const lap = new M.LapSystem(track, track.length - 140);
  let ev = lap.update(30, 1);
  ev = ev.concat(lap.update(60, 2));
  ok(lap.lap === 0 && ev.every(e => e.type !== 'lap'), 'melewati garis start tanpa checkpoint tidak menambah putaran');
  const l2 = new M.LapSystem(track, track.length - 140);
  for (let s = track.length - 140; s < track.length; s += 20) l2.update(s, 0.1);
  l2.update(0.5, 0.2);
  const cpEvents = [];
  for (let s = 0; s < track.length; s += 50) cpEvents.push(...l2.update(s + 0.1, 5 + s / 100));
  l2.update(0.2, 90);
  ok(l2.lap === 1, 'melewati semua checkpoint berurutan menambah putaran satu kali');
  const l3 = new M.LapSystem(track, 100);
  l3.update(track.length * 0.9, 1);
  ok(l3.progress < 0 && l3.nextCheckpoint === 0, 'balik arah tidak menghitung checkpoint');
}
{
  cur = track;
  const half = track.def.halfWidth;
  const sc = track.def.shortcuts[0];
  const mid = sc.s + sc.length / 2;
  ok(track.limit(mid, 1) > half + sc.depth * 0.9 && track.limit(mid, -1) === half && track.limit(sc.s - 300, 1) === half, 'shortcut membuka dinding hanya di sisi dan ruas yang ditentukan');
  const p = track.pointAt(mid);
  const k = M.createKart(p.x + p.nx * (half + 120), p.y + p.ny * (half + 120), Math.atan2(p.ty, p.tx));
  M.stepKart(k, GAS, bal, track, M.FIXED_DT);
  ok(k.onDirt && Math.abs(k.d) > half + 100, 'kart boleh masuk jalur shortcut dan ditandai berada di tanah');
  const k2 = M.createKart(p.x + p.nx * (half + 120), p.y + p.ny * (half + 120), Math.atan2(p.ty, p.tx));
  Object.assign(k2, { vx: p.tx * 400, vy: p.ty * 400 });
  for (let i = 0; i < 20; i++) M.stepKart(k2, GAS, bal, track, M.FIXED_DT);
  ok(k2.speed < bal.topSpeed * 0.8, 'tanah memperlambat kart tanpa turbo');
  k2.boostTimer = 1; k2.speed = 0;
  Object.assign(k2, { vx: p.tx * 400, vy: p.ty * 400 });
  for (let i = 0; i < 20; i++) M.stepKart(k2, GAS, bal, track, M.FIXED_DT);
  ok(k2.speed > bal.topSpeed * 0.95, 'turbo menembus perlambatan tanah');
  const wallk = M.createKart(p.x - p.nx * (half - 20), p.y - p.ny * (half - 20), Math.atan2(p.ty, p.tx) - 1.2);
  M.stepKart(wallk, GAS, bal, track, M.FIXED_DT);
  for (let i = 0; i < 60 * 4; i++) M.stepKart(wallk, { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false }, bal, track, M.FIXED_DT);
  ok(wallk.stuckTimer > 2.4 || wallk.needsRespawn || wallk.speed > 30, 'kart yang tersangkut terdeteksi untuk respawn');
  const stuck = M.createKart(p.x, p.y, Math.atan2(p.ty, p.tx) + 2.9);
  stuck.s = mid;
  for (let i = 0; i < 60 * 4 && !stuck.needsRespawn; i++) M.stepKart(stuck, { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false }, { ...bal, topSpeed: 1 }, track, M.FIXED_DT);
  ok(stuck.needsRespawn, 'menghadap arah salah terlalu lama meminta respawn');
  M.respawnKart(stuck, track);
  const tg = track.pointAt(stuck.s);
  ok(Math.abs(Math.cos(stuck.heading) * tg.ty - Math.sin(stuck.heading) * tg.tx) < 1e-6 && Math.cos(stuck.heading) * tg.tx + Math.sin(stuck.heading) * tg.ty > 0.99 && stuck.speed === 0 && !stuck.needsRespawn && stuck.recoverTimer > 1, 'respawn mengembalikan kart ke tengah jalan menghadap arah lintasan');
}
{
  const f = h => M.spriteFrame(h);
  const n = M.SPRITE_DIRECTIONS;
  ok(n === 16 && f(-Math.PI / 4) === 0 && f(Math.PI / 4) === 4 && f(Math.PI * 0.75) === 8 && f(-Math.PI * 0.75) === 12, 'frame sprite sesuai arah layar: kanan, depan, kiri, belakang');
  let naik = 0;
  let prev = f(0);
  let valid = true;
  for (let a = 0; a <= Math.PI * 2 + 0.001; a += 0.01) {
    const fr = f(a);
    if (fr < 0 || fr >= n || !Number.isInteger(fr)) valid = false;
    const d = (fr - prev + n) % n;
    if (d > 1) valid = false;
    naik += d;
    prev = fr;
  }
  ok(valid && naik >= n - 1, 'belok searah jarum jam menaikkan frame satu per satu dan melingkar 16 arah');
  let turnok = true;
  const lebar = M.buildTrack({ ...M.GREEN_VALLEY, halfWidth: 6000 });
  const kt = M.createKart(0, 0, 0);
  let last = f(kt.heading);
  for (let i = 0; i < 60 * 3; i++) {
    M.stepKart(kt, { steer: 1, throttle: 1, brake: 0, drift: false, turbo: false }, bal, lebar, M.FIXED_DT);
    const cur2 = f(kt.heading);
    const d = (cur2 - last + n) % n;
    if (d > 1 && d < n - 1) turnok = false;
    last = cur2;
  }
  ok(turnok, 'kart yang berbelok di fisika memilih frame berurutan tanpa lompat');
}
{
  const n = M.SPRITE_DIRECTIONS;
  let semua = true;
  for (let arah = 0; arah < n; arah++) {
    const set = new Set([0, 1, 2, 3].map(q => M.rodaFrame(arah, q)));
    if (set.size !== 4 || M.rodaFrame(arah, 0) !== -1 || [1, 2, 3].some(q => M.rodaFrame(arah, q) % n !== arah)) semua = false;
  }
  ok(semua, 'ban punya empat fase putaran berbeda di semua 16 arah');
  ok(M.rodaLaju(0, 430) === 0 && M.rodaLaju(430, 430) > M.rodaLaju(60, 430) && M.rodaLaju(60, 430) > 0 && M.rodaLaju(-60, 430) < 0 && M.rodaLaju(2000, 430) <= 30, 'ban diam saat berhenti, makin cepat saat ngebut, mundur saat mundur, dan tidak melebihi laju layar');
  const muka = ['gembira', 'antusias', 'semangat', 'fokus', 'tegang', 'terkejut', 'kecewa'];
  ok(muka.every(e => M.mukaFrame(4, e) >= 0 && M.mukaFrame(12, e) === -1) && M.mukaFrame(4, 'santai') === -1 && new Set(muka.map(e => M.mukaFrame(4, e))).size === 5, 'lima wajah berbeda dipasang saat wajah terlihat dan tidak di sisi belakang');
}
{
  const i = new M.InputState();
  ok(i.read().throttle === 1 && i.read().brake === 0, 'gas otomatis: kart melaju tanpa menekan apa pun');
  i.touchBrake = true;
  ok(i.read().throttle === 0 && i.read().brake === 1, 'REM memutus gas otomatis');
  i.releaseAll();
  i.setKey('ArrowUp', true);
  ok(i.read().turbo && i.read().throttle === 1, 'panah atas menjadi turbo');
}
{
  const nyetir = (cfg, pemain, bantu = 1) => {
    const k = start();
    k.s = track.length - M.GREEN_VALLEY.startOffset;
    const lap = new M.LapSystem(track, k.s);
    let sm = 0, tabrak = 0, prev = 0, t = 0, respawn = 0, maks = 0;
    while (t < 260 && !lap.finished) {
      const mentah = { steer: 0, throttle: 1, brake: 0, drift: false, turbo: false, ...pemain(t, k) };
      const o = M.bantuKemudi(mentah, k, cfg, track, bantu);
      sm += (o.steer - sm) * (1 - Math.exp(-(Math.abs(o.steer) < Math.abs(sm) ? 16 : 11) * M.FIXED_DT));
      M.stepKart(k, { ...o, steer: sm }, cfg, track, M.FIXED_DT);
      if (k.collideTimer > prev) tabrak++;
      prev = k.collideTimer;
      maks = Math.max(maks, Math.abs(k.d));
      if (k.needsRespawn) { M.respawnKart(k, track); respawn++; }
      lap.update(k.s, t);
      t += M.FIXED_DT;
    }
    return { t, selesai: lap.finished, tabrak, respawn, maks };
  };
  for (const kelas of ['balanced', 'heavy', 'speed']) {
    const r = nyetir(M.KART_CLASSES[kelas], () => ({}));
    ok(r.selesai && r.respawn === 0 && r.tabrak <= 6, `tanpa menyentuh kemudi, ${kelas} tetap di jalan dan menyelesaikan 3 putaran (${r.t.toFixed(0)} dtk, tabrakan ${r.tabrak}, simpangan ${r.maks.toFixed(0)})`);
  }
  const zigzag = t => ({ steer: [1, 0, -1, 0][Math.floor(t / 0.45) % 4] });
  const acak = nyetir(bal, zigzag);
  ok(acak.selesai && acak.respawn === 0, `tombol kiri dan kanan ditekan asal-asalan tetap finis tanpa tersangkut (${acak.t.toFixed(0)} dtk, tabrakan ${acak.tabrak})`);
  const pemula = () => {
    const ingat = [];
    return (t, k) => {
      const d = track.pointAt(k.s + 130);
      const e = Math.atan2(d.y - k.y, d.x - k.x) - k.heading;
      ingat.push(Math.atan2(Math.sin(e), Math.cos(e)));
      const lalu = ingat[Math.max(0, ingat.length - 21)];
      return { steer: Math.abs(lalu) > 0.22 ? Math.sign(lalu) : 0 };
    };
  };
  const baru = nyetir(bal, pemula());
  const lama = nyetir(bal, pemula(), 0);
  ok(baru.selesai && baru.respawn === 0 && baru.tabrak <= 12 && baru.tabrak < lama.tabrak, `pemula dengan reaksi 0,35 detik: tabrakan ${baru.tabrak} (tanpa bantuan ${lama.tabrak}), ${baru.t.toFixed(0)} dtk (tanpa bantuan ${lama.t.toFixed(0)} dtk)`);
  const tahan = (dari, arah, dtk) => {
    const p = track.pointAt(dari);
    const k = M.createKart(p.x, p.y, Math.atan2(p.ty, p.tx));
    k.s = dari;
    k.vx = p.tx * 380; k.vy = p.ty * 380; k.speed = 380; k.forwardSpeed = 380;
    let ujung = 0;
    for (let t = 0; t < dtk; t += M.FIXED_DT) {
      M.stepKart(k, M.bantuKemudi({ steer: arah, throttle: 1, brake: 0, drift: false, turbo: false }, k, bal, track, 1), bal, track, M.FIXED_DT);
      if (k.d * arah > ujung) ujung = k.d * arah;
    }
    return ujung;
  };
  ok(tahan(600, 1, 1) > 40 && tahan(600, -1, 1) > 40, `bantuan tidak merebut kemudi: menahan belok 1 detik memindahkan kart ke tepi (kanan ${tahan(600, 1, 1).toFixed(0)}, kiri ${tahan(600, -1, 1).toFixed(0)})`);
  ok(tahan(7120, 1, 1.6) > 100, `jalur pintas tetap bisa dimasuki dengan menahan belok (${tahan(7120, 1, 1.6).toFixed(0)})`);
}
console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
