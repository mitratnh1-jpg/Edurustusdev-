import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'racing-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/racing';
writeFileSync(entry, `export * from '${root}/analogController';\nexport * from '${root}/vehicleHandling';\nexport * from '${root}/vehiclePhysics';\n`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

function simulate(vehicle, seq, dt, opts = {}) {
  const s = M.createVehicleState(opts.x0 ?? 1);
  const h = M.handlingFor(vehicle);
  const ctx = { handling: h, surfaceGrip: opts.grip ?? 1, speedFactor: opts.speedFactor ?? 1 };
  let t = 0;
  let wall = 0;
  let maxV = 0;
  for (const [dur, input] of seq) {
    const end = t + dur;
    while (t < end - 1e-9) {
      const step = Math.min(dt, end - t);
      if (opts.assist !== undefined) M.stepAssist(s, opts.assist, ctx, step);
      else M.stepAnalog(s, input, ctx, step);
      t += step;
      if (s.wall !== 0) wall++;
      maxV = Math.max(maxV, Math.abs(s.v));
    }
  }
  return { s, wall, maxV };
}

ok(M.applyDeadZone(0.05) === 0 && M.applyDeadZone(-0.12) === 0 && M.applyDeadZone(0.3) > 0 && M.applyDeadZone(-0.3) < 0, 'dead zone: input kecil menjadi nol, input besar tetap berarah');
ok(Math.abs(M.applyDeadZone(1) - 1) < 1e-9 && M.applyDeadZone(5) === 1 && M.applyDeadZone(-5) === -1, 'dead zone: penuh = 1 dan dibatasi');
ok(M.applyDeadZone(Number.NaN) === 0 && M.analogSteer(Number.NaN) === 0, 'input tidak valid dianggap nol');
ok(M.analogSteer(0.4) < M.analogSteer(0.7) && M.analogSteer(0.7) < M.analogSteer(1) && M.analogSteer(0.5) === -M.analogSteer(-0.5), 'analogSteer bertahap, simetris, dan naik monoton');
ok(M.analogSteer(0.5) < 0.5, 'kurva membuat gerakan kecil lebih halus');

const idle = simulate('mobil', [[5, 0]], 1 / 60);
ok(idle.s.x === 1 && idle.s.v === 0, 'PHY-02 tanpa sentuhan tidak ada drift posisi');

const right = simulate('mobil', [[0.4, 1]], 1 / 60);
ok(right.s.x > 1.2 && right.s.v > 0, 'PHY-01 joystick kanan menggerakkan kendaraan secara kontinu');
const coast = simulate('mobil', [[0.4, 1], [0.05, 0]], 1 / 60);
ok(coast.s.v > 0 && coast.s.x > right.s.x, 'PHY-03 momentum: kendaraan masih meluncur sesaat setelah input dilepas');
const rest = simulate('mobil', [[0.4, 1], [2, 0]], 1 / 60);
ok(Math.abs(rest.s.v) < 0.01 && rest.s.x > right.s.x && rest.s.x < 2.2, 'kendaraan berhenti di tempat dan tidak kembali ke tengah');

const wallR = simulate('mobil', [[4, 1]], 1 / 60);
const wallL = simulate('mobil', [[4, -1]], 1 / 60);
ok(wallR.s.x <= M.LATERAL_MAX + 1e-9 && wallR.wall > 0 && wallL.s.x >= M.LATERAL_MIN - 1e-9 && wallL.wall > 0, 'PHY-05 kendaraan tertahan di batas jalan dan sinyal dinding muncul');
const bounce = simulate('roket', [[1.5, 1]], 1 / 60);
ok(bounce.s.x <= M.LATERAL_MAX && bounce.s.v <= 0.5, 'benturan dinding meredam kecepatan lateral');

const fpsRef = simulate('mobil', [[0.6, 1], [0.5, -0.4], [0.4, 0]], 1 / 240);
let worst = 0;
for (const fps of [30, 45, 60, 90, 120, 144]) worst = Math.max(worst, Math.abs(simulate('mobil', [[0.6, 1], [0.5, -0.4], [0.4, 0]], 1 / fps).s.x - fpsRef.s.x));
ok(worst < 0.02, `PHY-06 hasil tidak bergantung refresh rate (selisih maks ${worst.toFixed(4)} jalur)`);
const fpsAssist = simulate('mobil', [[1, 0]], 1 / 240, { assist: 2 });
let worstA = 0;
for (const fps of [30, 60, 144]) worstA = Math.max(worstA, Math.abs(simulate('mobil', [[1, 0]], 1 / fps, { assist: 2 }).s.x - fpsAssist.s.x));
ok(worstA < 0.02, 'bantuan jalur juga tidak bergantung refresh rate');

const huge = M.createVehicleState(1);
M.stepAnalog(huge, 1, { handling: M.handlingFor('mobil'), surfaceGrip: 1, speedFactor: 1 }, 30);
const capped = M.createVehicleState(1);
M.stepAnalog(capped, 1, { handling: M.handlingFor('mobil'), surfaceGrip: 1, speedFactor: 1 }, M.MAX_FRAME_DT);
ok(Math.abs(huge.x - capped.x) < 1e-9, 'timestep dibatasi saat frame drop berat');

const t03 = v => simulate(v, [[0.3, 1]], 1 / 120).s.x - 1;
ok(t03('motor') > t03('mobil') && t03('mobil') > t03('sepeda'), 'motor lincah, mobil seimbang, sepeda lambat berpindah arah');
const slide = v => { const a = simulate(v, [[0.25, 1]], 1 / 120, { x0: -0.1 }); const b = simulate(v, [[0.25, 1], [0.5, 0]], 1 / 120, { x0: -0.1 }); return { jarak: b.s.x - a.s.x, dinding: b.wall }; };
const sl = { roket: slide('roket'), mobil: slide('mobil'), motor: slide('motor'), sepeda: slide('sepeda') };
ok(sl.roket.dinding === 0 && sl.mobil.dinding === 0 && sl.sepeda.dinding === 0, 'uji meluncur tidak menyentuh dinding');
ok(sl.roket.jarak > sl.mobil.jarak && sl.mobil.jarak > sl.sepeda.jarak, `roket meluncur paling jauh setelah input dilepas (${sl.roket.jarak.toFixed(2)} > ${sl.mobil.jarak.toFixed(2)} > ${sl.sepeda.jarak.toFixed(2)})`);
ok(simulate('roket', [[3, 1]], 1 / 120).maxV > simulate('mobil', [[3, 1]], 1 / 120).maxV && simulate('mobil', [[3, 1]], 1 / 120).maxV > simulate('sepeda', [[3, 1]], 1 / 120).maxV, 'kecepatan lateral maksimum berbeda per kendaraan');
ok(M.handlingFor('tidak-ada') === M.VEHICLE_HANDLING.mobil && M.handlingFor(undefined) === M.VEHICLE_HANDLING.mobil, 'kendaraan tak dikenal memakai karakter mobil');
ok(M.VEHICLE_HANDLING.roket.paceMult > M.VEHICLE_HANDLING.mobil.paceMult && M.VEHICLE_HANDLING.mobil.paceMult > M.VEHICLE_HANDLING.sepeda.paceMult, 'kecepatan jelajah roket > mobil > sepeda');

const dry = simulate('mobil', [[0.5, 1]], 1 / 120).s.x - 1;
const wet = simulate('mobil', [[0.5, 1]], 1 / 120, { grip: 0.45 }).s.x - 1;
ok(wet < dry * 0.8, 'PHY-04 grip rendah (genangan) mengurangi daya kemudi');

const slow = simulate('mobil', [[0.4, 1]], 1 / 120, { speedFactor: M.speedSteerFactor(0, 100, M.handlingFor('mobil')) }).s.x - 1;
const fast = simulate('mobil', [[0.4, 1]], 1 / 120, { speedFactor: M.speedSteerFactor(100, 100, M.handlingFor('mobil')) }).s.x - 1;
ok(slow > 0 && slow < fast && M.speedSteerFactor(0, 100, M.handlingFor('mobil')) === M.handlingFor('mobil').idleSteer && M.speedSteerFactor(100, 100, M.handlingFor('mobil')) === 1, 'respons kemudi naik terkendali mengikuti kecepatan, tetap bisa digerakkan saat pelan');

const asMobil = simulate('mobil', [[1.5, 0]], 1 / 120, { assist: 2 });
ok(Math.abs(asMobil.s.x - 2) < 1e-9 && asMobil.s.v === 0, 'bantuan jalur (tombol/jentik) mencapai jalur tujuan dan berhenti tanpa getar');
let maxMobil = 0;
let maxRoket = 0;
{
  const a = M.createVehicleState(1);
  const b = M.createVehicleState(1);
  for (let i = 0; i < 240; i++) {
    M.stepAssist(a, 2, { handling: M.handlingFor('mobil'), surfaceGrip: 1, speedFactor: 1 }, 1 / 120);
    M.stepAssist(b, 2, { handling: M.handlingFor('roket'), surfaceGrip: 1, speedFactor: 1 }, 1 / 120);
    maxMobil = Math.max(maxMobil, a.x);
    maxRoket = Math.max(maxRoket, b.x);
  }
}
ok(maxMobil < 2.05 && maxRoket > maxMobil, 'bantuan jalur: mobil stabil, roket sedikit melampaui target');

const s = M.createVehicleState(1);
s.x = 2; s.v = 1; s.steer = 1;
M.resetVehicleState(s, 1);
ok(s.x === 1 && s.v === 0 && s.steer === 0 && s.wall === 0, 'resetVehicleState mengembalikan kondisi awal');

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
