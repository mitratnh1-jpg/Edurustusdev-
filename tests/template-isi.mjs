import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-'));
const bangun = (src, nama) => {
  const out = path.join(tmp, nama);
  buildSync({ entryPoints: [fileURLToPath(new URL(src, import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
  return import(pathToFileURL(out).href);
};
const T = await bangun('../web/src/akun/templateTurunan.ts', 'tt.mjs');
const K = await bangun('../web/src/akun/templateKurikulum.ts', 'tk.mjs');
const S = await bangun('../web/src/perangkat-ajar/materi/utils/slideKaya.ts', 'sk.mjs');
await import(fileURLToPath(new URL('../web/public/tools/quiz-studio/core.js', import.meta.url)));
const QS = globalThis.QS;
const wsSrc = fs.readFileSync(new URL('../web/public/tools/worksheet-studio/app.js', import.meta.url), 'utf8');
const awalT = wsSrc.indexOf('var T={'), akhirT = wsSrc.indexOf('var GR=');
const TIPE = vm.runInNewContext(wsSrc.slice(awalT, akhirT) + ';T');

let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

const semua = T.templateTurunan();
ok(semua.length === K.TEMPLATE_KURIKULUM.length * 4, `template turunan ${semua.length} = topik x 4`);
const posisi = [0, 0, 0, 0];

for (const k of K.TEMPLATE_KURIKULUM) {
  const tag = `${k.id} ${k.topik}`;
  const md = T.kuisMd(k);
  const r = QS.parseMarkdown(md);
  const pg = r.questions.filter(q => q.type === 'multiple_choice');
  ok(r.questions.length === 7, `${tag}: kuis 7 soal (dapat ${r.questions.length})`);
  ok(pg.length === 4 && pg.every(q => q.options.length === 4 && q.answer_key.length === 1 && q.explanation), `${tag}: 4 PG lengkap berkunci dan berpembahasan`);
  pg.forEach(q => posisi['ABCD'.indexOf(q.answer_key[0])]++);
  ok(r.questions.some(q => q.type === 'matching' && q.pairs.length === 3), `${tag}: soal menjodohkan 3 pasang`);
  ok(r.questions.filter(q => q.type === 'essay').length === 2, `${tag}: 2 soal uraian`);
  ok(!r.questions.some(q => q.review) && r.warnings.length === 0, `${tag}: tidak ada soal perlu ditinjau (${r.warnings.join(' / ')})`);
  ok(!/…|Konsep 1:|Guru: tuliskan/.test(md), `${tag}: kuis tanpa isian kosong`);

  const sl = T.slideTeks(k);
  const baris = sl.split('\n');
  const temuan = S.periksaKaya(baris);
  ok(temuan.length === 0, `${tag}: slide bersih dari temuan (${temuan.slice(0, 2).join(' / ')})`);
  const draf = S.drafDariTeksKaya(sl).draf;
  ok(draf.length >= 12, `${tag}: slide ${draf.length} halaman`);
  ok(!/…|Konsep 1:|Guru: tuliskan/.test(sl), `${tag}: slide tanpa isian kosong`);

  const ws = T.lkpdSpek(k);
  ok(ws.blocks.every(b => TIPE[b.type]), `${tag}: semua blok LKPD dikenal Worksheet Studio`);
  const mc = ws.blocks.filter(b => b.type === 'mc');
  ok(mc.length === 3 && mc.every(b => b.opts.length === 4 && b.opts.filter(o => o.startsWith('*')).length === 1), `${tag}: LKPD 3 PG dengan satu kunci`);
  ok(ws.blocks.some(b => b.type === 'match' && b.pairs.length === 3 && b.pairs.every(p => p.split(' = ').length === 2)), `${tag}: LKPD menjodohkan`);
}

const G = await bangun('../web/src/game-studio/templates.ts', 'gt.mjs');
for (const t of G.GAME_TEMPLATES) {
  const c = t.config, ms = c.missions || [];
  ok(ms.length >= (t.genre === 'sort-match' ? 4 : 8), `${t.id}: ${ms.length} misi`);
  ok(c.worldWidth >= 1600 && c.worldWidth <= 3600, `${t.id}: lebar dunia ${c.worldWidth} dalam batas server`);
  ok(ms.every(m => m.x >= 240 && m.x <= c.worldWidth - 260), `${t.id}: posisi misi tidak terpotong batas server`);
  ok(new Set(ms.map(m => m.x)).size === ms.length, `${t.id}: posisi misi unik`);
  ok(ms.every(m => m.options.length >= 2 && new Set(m.options).size === m.options.length && m.correctIndex >= 0 && m.correctIndex < m.options.length && m.explanation), `${t.id}: opsi unik, kunci sah, ada pembahasan`);
  const pgk = ms.filter(m => m.kind === 'mcq').map(m => m.correctIndex);
  ok(new Set(pgk).size >= Math.min(3, pgk.length), `${t.id}: kunci PG tidak menumpuk (${pgk.join('')})`);
  if (t.genre === 'sort-match') ok(c.sortItems.length >= 10 && c.sortItems.every(i => i.categoryIndex < c.sortCategories.length), `${t.id}: 10 butir sortir`);
}

const rata = posisi.every(n => Math.abs(n - posisi[0]) <= 1);
ok(rata, `kunci PG tersebar rata A-D: ${posisi.join(',')}`);

console.log(`${pass} PASS, ${fail} FAIL`);
if (fail) process.exit(1);
