import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (condition, label) => {
  if (condition) { pass++; console.log('PASS', label); }
  else { fail++; console.error('FAIL', label); }
};

const root = process.cwd() + '/web/src/game-studio/games/kart-racing/track';
const dir = mkdtempSync(join(tmpdir(), 'nusantara-greenway-'));
const entry = join(dir, 'entry.ts');
writeFileSync(entry, `export { buildTrack } from '${root}/trackPath';\nexport { GREEN_VALLEY } from '${root}/greenValley';`);
const out = join(dir, 'bundle.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const { buildTrack, GREEN_VALLEY } = await import(out);
const track = buildTrack(GREEN_VALLEY);
const obstacles = GREEN_VALLEY.obstacles ?? [];
ok(obstacles.length >= 4, 'Greenway memiliki minimal empat rintangan gameplay');
ok(obstacles.every(o => o.id && ['log', 'rock'].includes(o.kind) && o.s >= 0 && o.s < track.length && Math.abs(o.d) < GREEN_VALLEY.halfWidth), 'semua rintangan berada di area lintasan dan memiliki definisi valid');
ok(new Set(obstacles.map(o => o.id)).size === obstacles.length, 'ID rintangan unik');
for (const o of obstacles) {
  const p = track.pointAt(o.s);
  const q = track.query(p.x + p.nx * o.d, p.y + p.ny * o.d);
  ok(Math.abs(q.s - o.s) < 30 && Math.abs(q.d - o.d) < 30, `posisi rintangan ${o.id} konsisten dengan geometri track`);
}
ok(GREEN_VALLEY.shortcuts.length > 0, 'shortcut perkebunan tetap tersedia');
ok(GREEN_VALLEY.ramps.length >= 2, 'ramp tetap tersedia');
console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
