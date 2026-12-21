import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };

const dir = mkdtempSync(join(tmpdir(), 'kart-learn-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio/games/kart-racing';
writeFileSync(entry, ['learning/KnowledgeGate', 'learning/QuestionAdapter', 'learning/sampleMissions', 'learning/ProgressAdapter', 'track/greenValley'].map(f => `export * from '${root}/${f}';`).join('\n'));
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const L = 12000;
{
  const g = new M.GateTracker([0.3, 0.55, 0.85], L, 3);
  ok(g.total === 9, 'total gerbang = gerbang per putaran x putaran');
  ok(g.update(-100) === null && g.update(0.29 * L) === null, 'belum melewati gerbang pertama tidak memicu soal');
  const a = g.update(0.31 * L);
  ok(a && a.index === 0 && a.lap === 0, 'gerbang pertama memicu satu kali');
  ok(g.update(0.32 * L) === null, 'gerbang tidak memicu dua kali');
  ok(g.update(0.56 * L)?.index === 1 && g.update(0.86 * L)?.index === 2, 'gerbang berikutnya berurutan');
  ok(g.update(0.99 * L) === null, 'tidak ada gerbang antara gerbang terakhir dan akhir putaran');
  const lap2 = g.update(1.31 * L);
  ok(lap2 && lap2.lap === 1 && lap2.index === 0, 'gerbang putaran kedua mulai dari awal');
  const back = new M.GateTracker([0.3], L, 3);
  back.update(0.4 * L);
  ok(back.update(0.1 * L) === null && back.update(0.35 * L) === null, 'mundur lalu maju lagi tidak memicu ulang');
  const free = new M.GateTracker([], L, 3);
  ok(free.update(5 * L) === null, 'Free Racing tidak punya gerbang');
  const all = new M.GateTracker([0.3, 0.55, 0.85], L, 3);
  let n = 0;
  for (let p = 0; p <= 3 * L + 10; p += 25) if (all.update(p)) n++;
  ok(n === 9, 'balapan 3 putaran memicu tepat 9 soal');
}
{
  const q = new M.QuestionQueue(M.SAMPLE_MISSIONS, 5);
  const seen = new Set();
  for (let i = 0; i < M.SAMPLE_MISSIONS.length; i++) seen.add(q.next().id);
  ok(seen.size === M.SAMPLE_MISSIONS.length, 'antrean soal tidak mengulang sebelum semua soal terpakai');
  let ok2 = true;
  let prev = '';
  for (let i = 0; i < 40; i++) { const m = q.next(); if (m.id === prev) ok2 = false; prev = m.id; }
  ok(ok2, 'soal yang sama tidak muncul berturut-turut');
  ok(new M.QuestionQueue([], 1).next() === null, 'antrean kosong mengembalikan null');
  const m = M.SAMPLE_MISSIONS[0];
  ok(M.gradeLocal(m, m.correctIndex).correct && !M.gradeLocal(m, (m.correctIndex + 1) % 4).correct, 'penilaian lokal membandingkan indeks jawaban');
}
{
  const s = M.buildSnapshot({ correct: 6, wrong: 3, asked: 9, planned: 9, score: 600, maxScore: 900, elapsedSec: 101.6 }, 'finished');
  ok(s.score === 600 && s.correctCount === 6 && s.wrongCount === 3 && s.missionsTotal === 9 && s.status === 'finished' && s.elapsedSec === 102, 'snapshot kemajuan sesuai kontrak EngineSnapshot');
  ok(M.GREEN_VALLEY.knowledgeGates.length === 3 && M.GREEN_VALLEY.laps === 3, 'lintasan Green Valley punya 3 gerbang per putaran');
}
console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
