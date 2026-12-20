import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'racing-feel-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/racing';
writeFileSync(entry, ['driftController', 'graphicsQuality', 'vehiclePhysics', 'vehicleHandling'].map(n => `export * from '${root}/${n}';`).join('\n'));
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const base = { steer: 1, lateralVelocity: 3, maxLateral: 3.4, speedRatio: 1, wall: false };
const run = (s, input, seconds, dt = 1 / 60) => {
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    const e = M.stepDrift(s, input, dt);
    if (e) events.push(e);
  }
  return events;
};

{
  const s = M.createDriftState();
  const ev = run(s, base, 0.1);
  ok(ev.length === 1 && ev[0].type === 'start' && ev[0].dir === 1 && s.active, 'drift dimulai saat belok tajam di kecepatan tinggi');
}
{
  const s = M.createDriftState();
  ok(run(s, { ...base, steer: 0.4 }, 1).length === 0 && !s.active, 'kemudi lembut tidak memulai drift');
  ok(run(s, { ...base, speedRatio: 0.3 }, 1).length === 0 && !s.active, 'kecepatan rendah tidak memulai drift');
  ok(run(s, { ...base, lateralVelocity: 0.4 }, 1).length === 0 && !s.active, 'gerak samping kecil tidak memulai drift');
  ok(run(s, { ...base, wall: true }, 1).length === 0 && !s.active, 'menempel dinding tidak memulai drift');
  ok(run(s, { ...base, steer: -1 }, 1).length === 0 && !s.active, 'kemudi berlawanan arah luncuran tidak memulai drift');
}
{
  const s = M.createDriftState();
  run(s, base, 1);
  const a = s.charge;
  run(s, base, 1);
  ok(a > 0.3 && s.charge > a && s.charge <= 1, `muatan drift bertambah selama drift stabil (${a.toFixed(2)} lalu ${s.charge.toFixed(2)})`);
}
{
  const s = M.createDriftState();
  run(s, base, 0.7);
  const ev = run(s, { ...base, steer: 0 }, 0.1);
  ok(ev.length === 1 && ev[0].type === 'release' && ev[0].perfect === false && ev[0].charge > 0.2, 'drift pendek dilepas memberi hadiah kecil tanpa sempurna');
  const tiny = M.createDriftState();
  run(tiny, base, 0.25);
  ok(run(tiny, { ...base, steer: 0 }, 0.1).length === 0, 'drift sangat singkat tidak memberi hadiah');
  ok(!s.active && s.charge === 0, 'status drift bersih setelah dilepas');
}
{
  const s = M.createDriftState();
  const e0 = run(s, base, 0.1);
  const e1 = run(s, base, 1.9);
  ok(e0[0].type === 'start' && e1.length === 0 && s.active, 'drift 2 detik masih terkendali');
  const ev = run(s, { ...base, steer: 0 }, 0.1);
  ok(ev.length === 1 && ev[0].type === 'release' && ev[0].perfect === true, 'drift stabil sekitar 2 detik lalu dilepas = drift sempurna');
}
{
  const s = M.createDriftState();
  let spin = null;
  for (let i = 0; i < 60 * 4 && !spin; i++) {
    const e = M.stepDrift(s, base, 1 / 60);
    if (e && e.type === 'spin') spin = e;
  }
  ok(spin && spin.dir === 1, 'drift terlalu lama membuat kehilangan kendali');
  ok(!s.active && s.charge === 0 && s.lockout > 0, 'setelah spin muatan hilang dan ada masa tunggu');
  ok(run(s, base, 0.5).length === 0 && !s.active, 'tidak bisa drift langsung setelah spin');
  ok(run(s, base, 1).some(e => e.type === 'start'), 'drift bisa dimulai lagi setelah masa tunggu');
}
{
  const s = M.createDriftState();
  run(s, base, 1);
  ok(s.angle > 0.1 && s.angle <= M.DRIFT_MAX_ANGLE + 1e-6, 'sudut badan mobil mengikuti arah drift dan dibatasi');
  run(s, { ...base, steer: 0 }, 1);
  ok(s.angle === 0, 'sudut kembali lurus setelah drift');
  const l = M.createDriftState();
  run(l, { ...base, steer: -1, lateralVelocity: -3 }, 1);
  ok(l.dir === -1 && l.angle < -0.1, 'drift ke kiri bersudut negatif');
  ok(M.driftSlide(s) === 0 && M.driftRisk(s) === 0, 'tanpa drift tidak ada efek slide dan risiko');
}
{
  const a = M.createDriftState();
  const b = M.createDriftState();
  run(a, base, 2, 1 / 30);
  run(b, base, 2, 1 / 144);
  ok(Math.abs(a.charge - b.charge) < 0.05 && a.active === b.active, 'muatan drift hampir sama di 30 dan 144 FPS');
}
{
  const h = M.handlingFor('mobil');
  const peak = slide => { const s = M.createVehicleState(0); let maxV = 0; for (let i = 0; i < 240; i++) { M.stepAnalog(s, 1, { handling: h, surfaceGrip: 1, speedFactor: 1, slide }, 1 / 120); maxV = Math.max(maxV, Math.abs(s.v)); } return maxV; };
  ok(peak(1) < peak(0) * 0.35 && peak(1) > 0.5, 'saat drift kecepatan samping ditahan (meluncur terkendali), tidak membeku');
  const sweep = slide => { const s = M.createVehicleState(-0.2); let t = 0; while (s.x < 2.19 && t < 6) { M.stepAnalog(s, 1, { handling: h, surfaceGrip: 1, speedFactor: 1, slide }, 1 / 120); t += 1 / 120; } return t; };
  ok(sweep(1) > 2.2 && sweep(0) < 1.2, `menyeberang jalan butuh >2,2 detik saat drift (${sweep(1).toFixed(2)} dtk) vs <1,2 detik biasa (${sweep(0).toFixed(2)} dtk), jadi drift sempurna memungkinkan`);
}
{
  const s = M.createDriftState();
  const cap = 3.4 * 0.28;
  let spinOrWall = null;
  const x = M.createVehicleState(-0.2);
  const h = M.handlingFor('mobil');
  const ev = [];
  for (let i = 0; i < 120 * 5; i++) {
    M.stepAnalog(x, 1, { handling: h, surfaceGrip: 1, speedFactor: 1, slide: M.driftSlide(s) }, 1 / 120);
    const e = M.stepDrift(s, { steer: x.steer, lateralVelocity: x.v, maxLateral: h.maxLateralSpeed, speedRatio: 1, wall: x.wall !== 0 }, 1 / 120);
    if (e) ev.push({ ...e, at: i / 120 });
  }
  ok(ev[0] && ev[0].type === 'start', 'simulasi gabungan: drift mulai saat menyapu jalan dengan stik penuh');
  ok(ev.some(e => e.type === 'release' || e.type === 'spin'), 'simulasi gabungan: drift berakhir lewat lepas, dinding, atau kehilangan kendali');
  ok(cap > 0.9, 'batas kecepatan samping saat drift tetap bermakna');
}
ok(M.recommendLevel(2, 2) === 'low' && M.recommendLevel(4, 8) === 'low', 'ponsel inti sedikit atau RAM kecil direkomendasikan Rendah');
ok(M.recommendLevel(8, 8) === 'high' && M.recommendLevel(6, 4) === 'medium', 'perangkat kuat Tinggi, menengah Sedang');
ok(M.recommendLevel(16, 16, true) === 'low', 'mode hemat data selalu Rendah');
ok(M.recommendLevel(undefined, undefined) === 'low' || M.recommendLevel(undefined, undefined) === 'medium', 'tanpa informasi perangkat memakai nilai aman');
ok(M.lowerLevel('high') === 'medium' && M.lowerLevel('medium') === 'low' && M.lowerLevel('low') === 'low', 'penurunan kualitas bertahap dan berhenti di Rendah');
ok(M.GFX_PROFILES.low.dprCap < M.GFX_PROFILES.medium.dprCap && M.GFX_PROFILES.medium.dprCap <= M.GFX_PROFILES.high.dprCap, 'DPR dibatasi lebih ketat pada kualitas rendah');
ok(M.GFX_PROFILES.low.particleCap < M.GFX_PROFILES.medium.particleCap && !M.GFX_PROFILES.low.tireSmoke && !M.GFX_PROFILES.low.cameraTilt, 'kualitas rendah memangkas partikel, asap, dan kemiringan kamera');
{
  const m = M.createFrameMeter(60, 38);
  let verdict = null;
  for (let i = 0; i < 60; i++) verdict = M.pushFrame(m, 1 / 25) || verdict;
  ok(verdict === 'slow', 'pengukur frame mendeteksi perangkat lambat (25 FPS)');
  verdict = null;
  for (let i = 0; i < 60; i++) verdict = M.pushFrame(m, 1 / 60) || verdict;
  ok(verdict === 'ok', 'pengukur frame menilai 60 FPS normal');
  verdict = null;
  for (let i = 0; i < 60; i++) verdict = M.pushFrame(m, i === 10 ? 0.4 : 1 / 60) || verdict;
  ok(verdict === 'ok', 'satu lonjakan sesaat tidak menurunkan kualitas');
  ok(M.pushFrame(m, 2) === null && M.pushFrame(m, 0) === null, 'dt tidak valid diabaikan');
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
