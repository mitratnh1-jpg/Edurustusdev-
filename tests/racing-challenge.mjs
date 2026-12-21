import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'racing-ch-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio';
writeFileSync(entry, `export * from '${root}/racing/challenges';\nexport { XP_RULES } from '${root}/masteryEngine';\nexport * from '${root}/racing/vehicleHandling';`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' } });
const M = await import(out);

{
  const t = M.timeTargets(21000, 200, 1);
  ok(Math.abs(t.parSec - 105) < 1e-9 && t.goldSec < t.parSec && t.silverSec > t.parSec * 0.99 && t.bronzeSec > t.silverSec, 'target waktu = jarak ÷ laju jelajah; emas < perak < perunggu');
  ok(M.medalFor(95, t) === 'gold' && M.medalFor(105, t) === 'silver' && M.medalFor(125, t) === 'bronze' && M.medalFor(140, t) === 'none', 'medali menurut waktu balapan');
  ok(M.medalFor(0, t) === 'none' && M.medalFor(Number.NaN, t) === 'none', 'waktu tidak valid tidak memberi medali');
  const roket = M.timeTargets(21000, 200, M.VEHICLE_HANDLING.roket.paceMult);
  const sepeda = M.timeTargets(21000, 200, M.VEHICLE_HANDLING.sepeda.paceMult);
  ok(roket.goldSec < t.goldSec && sepeda.goldSec > t.goldSec, 'target menyesuaikan kecepatan kendaraan (adil untuk sepeda)');
  ok(M.timeTargets(0, 0, 0).parSec > 0 && Number.isFinite(M.timeTargets(0, 0, 0).goldSec), 'masukan nol tidak menghasilkan nilai tak hingga');
  ok(M.medalXpFraction('gold') === 1 && M.medalXpFraction('silver') === 0.5 && M.medalXpFraction('bronze') === 0 && M.medalXpFraction('none') === 0, 'XP keterampilan hanya untuk emas dan perak');
}
{
  const s = M.createRaceStats();
  M.recordDrift(s, false); M.recordDrift(s, true); M.recordDrift(s, true);
  M.recordNearMiss(s, 1); M.recordNearMiss(s, 3); M.recordNearMiss(s, 2);
  ok(s.drifts === 3 && s.perfectDrifts === 2 && s.nearMisses === 3 && s.bestNearMissCombo === 3, 'statistik drift dan near miss tercatat');
  s.bossBeaten = true; s.bonusRoute = 4;
  M.resetRaceStats(s);
  ok(s.drifts === 0 && s.perfectDrifts === 0 && s.nearMisses === 0 && s.bestNearMissCombo === 0 && s.bonusRoute === 0 && s.bossBeaten === false, 'statistik direset saat balapan ulang');
}
{
  ok(M.formatRaceClock(0) === '00:00' && M.formatRaceClock(65) === '01:05' && M.formatRaceClock(3599.6) === '60:00' && M.formatRaceClock(-5) === '00:00', 'format jam balapan');
  ok(M.driftXpKey('g1', 0) === 's:race-drift:g1:0' && M.driftXpKey('g1', 4) === 's:race-drift:g1:4' && M.driftXpKey('g1', 9) === 's:race-drift:g1:4' && M.driftXpKey('g1', -2) === 's:race-drift:g1:0', 'kunci XP drift paling banyak lima per game (satu per zona), tidak bisa diulang-ulang');
  ok(M.XP_RULES.racingDriftSkill > 0 && M.XP_RULES.racingBossSkill > M.XP_RULES.racingDriftSkill && M.XP_RULES.racingTimeSkill > 0, 'aturan XP tantangan balap terdaftar di mesin XP yang sama');
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
