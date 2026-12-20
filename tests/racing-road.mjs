import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'racing-road-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/racing';
writeFileSync(entry, ['roadTrack', 'roadProjection', 'vehiclePhysics', 'vehicleHandling'].map(n => `export * from '${root}/${n}';`).join('\n'));
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const LENGTHS = [5400, 9000, 21000, 36000, 60000];

for (const len of LENGTHS) {
  const t = M.buildRoadTrack(len);
  const segs = t.segments;
  let contiguous = segs[0].start === 0 && Math.abs(segs[segs.length - 1].end - len) < 1e-6;
  for (let i = 1; i < segs.length; i++) if (Math.abs(segs[i].start - segs[i - 1].end) > 1e-6) contiguous = false;
  ok(contiguous, `panjang ${len}: segmen menutup lintasan tanpa celah`);
  const zones = new Set(segs.map(s => s.biomeId));
  ok(zones.size === 5, `panjang ${len}: lima zona punya segmen`);
  const fifth = len / 5;
  let zoneOk = true;
  for (const s of segs) {
    const mid = (s.start + s.end) / 2;
    if (M.ZONE_ORDER[Math.min(4, Math.floor(mid / fifth))] !== s.biomeId) zoneOk = false;
  }
  ok(zoneOk, `panjang ${len}: segmen sesuai batas zona yang dipakai game`);
  const last = segs[segs.length - 1];
  ok(last.type === 'straight' && last.curveStrength === 0 && last.elevation === 0, `panjang ${len}: segmen terakhir lurus dan datar (garis finis)`);
  const s0 = M.sampleRoad(t, 0);
  ok(s0.curve === 0 && s0.height === 0, `panjang ${len}: start lurus di tinggi nol`);
}

{
  const t = M.buildRoadTrack(21000);
  let maxJump = 0;
  let prev = M.sampleRoad(t, 0);
  let pc = prev.curve;
  let ph = prev.height;
  let maxCurve = 0;
  let maxSlopeSeen = 0;
  for (let z = 1; z < 21000; z += 1) {
    const s = M.sampleRoad(t, z);
    maxJump = Math.max(maxJump, Math.abs(s.curve - pc), Math.abs(s.height - ph) * 10);
    maxCurve = Math.max(maxCurve, Math.abs(s.curve));
    maxSlopeSeen = Math.max(maxSlopeSeen, Math.abs(s.slope));
    pc = s.curve;
    ph = s.height;
  }
  ok(maxJump < 0.06, `kurva dan tinggi kontinu tanpa patahan (lompatan maks ${maxJump.toFixed(4)} per satuan)`);
  ok(maxCurve <= 0.75 + 1e-9 && maxCurve > 0.5, `kekuatan tikungan terbatas (maks ${maxCurve.toFixed(2)})`);
  const types = new Set(t.segments.map(s => s.type));
  ok(['straight', 'curve-left', 'curve-right', 'hill-up', 'hill-down', 'bridge', 'jump'].every(x => types.has(x)), 'semua tipe segmen utama muncul');
  const surfaces = new Set(t.segments.map(s => s.surface));
  ok(['normal', 'wet', 'mud', 'boost'].every(x => surfaces.has(x)), 'semua jenis permukaan muncul');
  const left = t.segments.filter(s => s.type === 'curve-left').every(s => s.curveStrength < 0);
  const right = t.segments.filter(s => s.type === 'curve-right').every(s => s.curveStrength > 0);
  ok(left && right, 'tikungan kiri bernilai negatif, kanan positif');
  const a = M.buildRoadTrack(21000);
  ok(JSON.stringify(a.segments) === JSON.stringify(t.segments), 'jalan deterministik untuk panjang yang sama');
}

{
  const flat = M.slopeSpeedFactor(0);
  ok(flat === 1 && M.slopeSpeedFactor(0.002) < 1 && M.slopeSpeedFactor(-0.002) > 1, 'tanjakan memperlambat, turunan mempercepat');
  ok(M.slopeSpeedFactor(1) >= 0.93 - 1e-9 && M.slopeSpeedFactor(-1) <= 1.07 + 1e-9, 'pengaruh kemiringan terbatas ±7%');
  ok(M.SURFACE_TUNE.wet.grip < M.SURFACE_TUNE.normal.grip && M.SURFACE_TUNE.mud.grip < M.SURFACE_TUNE.wet.grip && M.SURFACE_TUNE.boost.speed > 1 && M.SURFACE_TUNE.mud.speed < 1, 'grip: normal > basah > lumpur; boost mempercepat, lumpur memperlambat');
  ok(M.curveLateralForce(0.5, 1) < 0 && M.curveLateralForce(-0.5, 1) > 0 && M.curveLateralForce(0, 1) === 0, 'dorongan tikungan ke sisi luar');
  ok(Math.abs(M.curveLateralForce(0.5, 0.5)) < Math.abs(M.curveLateralForce(0.5, 1)), 'dorongan tikungan naik dengan kecepatan');
}

{
  const h = M.handlingFor('mobil');
  const run = (force, input, seconds) => {
    const s = M.createVehicleState(1);
    const ctx = { handling: h, surfaceGrip: 1, speedFactor: 1, lateralForce: force };
    for (let i = 0; i < seconds * 120; i++) M.stepAnalog(s, input, ctx, 1 / 120);
    return s.x;
  };
  const free = run(M.curveLateralForce(0.7, 1), 0, 3);
  const none = run(0, 0, 3);
  ok(none === 1 && free < 1 && free > 0.2, `tikungan kanan mendorong mobil ke kiri bila tidak dikemudikan (${free.toFixed(2)})`);
  ok(run(M.curveLateralForce(0.7, 1), 0.1, 3) > free, 'kemudi kecil mengimbangi dorongan tikungan');
}

{
  const maxMin = { min: Infinity, worstZ: 0, worstLen: 0 };
  let peakShift = 0;
  for (const len of LENGTHS) for (const ahead of [1260, 1500, 1850]) {
    const t = M.buildRoadTrack(len, ahead);
    const view = M.createRoadView();
    for (let z = 0; z < len; z += len / 700) {
      M.updateRoadView(view, t, z, ahead);
      let prev = M.screenDepth(view, 0.0001, 1);
      for (let n = 0.005; n <= 1.3; n += 0.005) {
        const d = M.screenDepth(view, n, 1);
        const slope = (d - prev) / 0.005;
        if (slope < maxMin.min) { maxMin.min = slope; maxMin.worstZ = z; maxMin.worstLen = len; }
        prev = d;
      }
      for (let n = 0.1; n <= 1.3; n += 0.1) peakShift = Math.max(peakShift, Math.abs(M.hillAt(view, n)) * M.HILL_AMP);
    }
  }
  ok(peakShift > 0.04, `tanjakan tetap terlihat setelah dibatasi (pergeseran puncak ${peakShift.toFixed(3)} kedalaman layar)`);
  ok(maxMin.min > 0.05, `proyeksi menanjak monoton di semua zona dan panjang (turunan minimum ${maxMin.min.toFixed(3)})`);
}

{
  const t = M.buildRoadTrack(21000);
  const view = M.createRoadView();
  M.updateRoadView(view, t, 4200, 1500);
  ok(M.curveOffsetAt(view, 0) === 0 && M.hillAt(view, 0) === 0, 'posisi pemain selalu di tengah jalan (offset tikungan dan tanjakan nol)');
  let worstRt = 0;
  for (let n = 0.02; n <= 1.25; n += 0.01) {
    const d = M.screenDepth(view, n, 1);
    worstRt = Math.max(worstRt, Math.abs(M.normFromDepth(view, d, 1) - n));
  }
  ok(worstRt < 0.002, `proyeksi dua arah konsisten (galat maks ${worstRt.toFixed(5)})`);
  ok(M.normFromDepth(view, -0.3, 1) < 0 && Math.abs(M.screenDepth(view, -0.2, 1) - M.flatDepth(-0.2)) < 1e-9, 'area di belakang pemain datar');
  const flatView = M.createRoadView();
  const flatTrack = M.buildRoadTrack(21000);
  M.updateRoadView(flatView, flatTrack, 0, 1500);
  let calm = true;
  for (let i = 0; i < 6; i++) if (Math.abs(flatView.curve[i]) > 0.05) calm = false;
  ok(calm, 'awal lintasan lurus tanpa pergeseran jalan');
  M.updateRoadView(view, t, 0, 1500);
  const near = M.createRoadView();
  const secondT = M.buildRoadTrack(21000);
  const zCurve = secondT.segments.find(s => s.type === 'curve-right').start + 10;
  M.updateRoadView(near, secondT, zCurve, 1500);
  ok(M.curveOffsetAt(near, 1) > 0.05, 'tikungan kanan menggeser ujung jalan ke kanan');
  const zLeft = secondT.segments.find(s => s.type === 'curve-left').start + 10;
  M.updateRoadView(near, secondT, zLeft, 1500);
  ok(M.curveOffsetAt(near, 1) < -0.05, 'tikungan kiri menggeser ujung jalan ke kiri');
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
