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
const I = await bangun('../web/src/akun/isi/index.ts', 'is.mjs');
const P = await bangun('../web/src/perangkat-ajar/materi/utils/qualityInspector.ts', 'qi.mjs');
const M = await bangun('../web/src/learning-media-studio/simpanan.ts', 'sp.mjs');
const SL = await bangun('../web/src/perangkat-ajar/materi/utils/soalLatihan.ts', 'sl.mjs');
const K_ISI = I.semuaIsi();
await import(fileURLToPath(new URL('../web/public/tools/quiz-studio/core.js', import.meta.url)));
const QS = globalThis.QS;
const wsSrc = fs.readFileSync(new URL('../web/public/tools/worksheet-studio/app.js', import.meta.url), 'utf8');
const awalT = wsSrc.indexOf('var T={'), akhirT = wsSrc.indexOf('var GR=');
const TIPE = vm.runInNewContext(wsSrc.slice(awalT, akhirT) + ';T');

let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

for (const [no, t] of K_ISI) {
  const tag = `isi ${no} ${t.topik}`;
  ok(t.tujuan.length >= 2 && t.tujuan.length <= 4, `${tag}: 2-4 tujuan`);
  ok(t.apersepsi && t.pemantik.length >= 2 && t.mengapa, `${tag}: apersepsi, pemantik, mengapa penting`);
  ok(t.terbimbing && t.terbimbing.langkah.length >= 3, `${tag}: contoh terbimbing minimal 3 langkah`);
  ok(t.miskonsepsi.length >= 1 && t.tugas, `${tag}: miskonsepsi dan tugas penerapan`);
  ok(t.soalSulit.length === 2 && t.soalSulit.every(q => q.opsi.length === 4 && new Set(q.opsi).size === 4 && q.bahas), `${tag}: 2 soal menantang lengkap`);
  ok(t.kaya.length === 3 && t.kaya.every(x => x.judul.length <= 40 && x.jelas.length >= 110 && x.poin.length === 4 && x.poin.every(p => /^.{1,30}?:\s+.+$/.test(p)) && x.contoh.length >= 60), `${tag}: 3 konsep mendalam, masing-masing 4 poin dan contoh kontekstual`);
  ok(t.kaya.every(x => x.interaksi.tanya && (x.interaksi.jenis !== 'j' || (x.interaksi.opsi.length >= 2 && new Set(x.interaksi.opsi).size === x.interaksi.opsi.length && x.interaksi.kunci < x.interaksi.opsi.length))), `${tag}: tiap konsep punya interaksi sah`);
  ok(t.kegiatan && t.kegiatan.pasang.length >= 4 && t.kegiatan.pasang.length <= 6 && [0, 1].every(s => new Set(t.kegiatan.pasang.map(p => p[s].toLowerCase())).size === t.kegiatan.pasang.length), `${tag}: kegiatan mencocokkan 4 sampai 6 pasang unik`);
  ok(t.kasus && t.kasus.situasi.length >= 75 && t.kasus.tanya && t.kasus.petunjuk && t.kasus.pendapat.length === 2 && t.kasus.pendapat.every(p => p[1].length >= 25), `${tag}: studi kasus dan dua pendapat`);
}
ok(K_ISI.size === K.TEMPLATE_KURIKULUM.length, `isi lengkap untuk ${K_ISI.size} topik`);

const semua = T.templateTurunan();
const nIng = K.TEMPLATE_KURIKULUM.filter(k => /Bahasa Inggris/.test(k.mapel)).length;
ok(nIng === 8 && semua.length === K.TEMPLATE_KURIKULUM.length * 5 + nIng * 3, `template turunan ${semua.length} = topik x 5 + varian British ${nIng} x 3`);
const CA = await bangun('../web/src/game-studio/contentAdapter.ts', 'ca.mjs');
const mapelSort = new Set();
for (const k of K.TEMPLATE_KURIKULUM) {
  const tag = `${k.id} Sort & Match`;
  const c = semua.find(x => x.key === `game-sort-${k.id}`);
  ok(c && c.app === 'game-studio' && c.mapel === k.mapel && c.kelas === k.kelas && c.jenj === k.jenj, `${tag}: kartu Library dengan mapel, kelas, jenjang`);
  if (!c) continue;
  mapelSort.add(k.mapel);
  const d = c.muat(), tpl = d.tpl;
  ok(d.id === `tpl-sort-${k.id}` && /^tpl-sort-kur-\d{1,4}$/.test(d.id) && tpl.id === d.id && tpl.genre === 'sort-match' && d.subject === k.mapel, `${tag}: muatan impor cocok dengan Game Studio`);
  const it = tpl.config.sortItems;
  ok(tpl.config.sortCategories.length === 2 && it.length >= 8 && it.length <= 24, `${tag}: 2 kategori, 8 sampai 24 kartu`);
  ok(it.filter(x => x.categoryIndex === 0).length >= 4 && it.filter(x => x.categoryIndex === 1).length >= 3, `${tag}: kartu tepat dan keliru seimbang`);
  ok(it.every(x => x.label.length >= 2 && x.label.length <= 80 && x.explanation.length <= 240 && x.explanation.length > 5 && !x.label.includes('|')), `${tag}: label <= 80 dan pembahasan terisi`);
  ok(new Set(it.map(x => x.label)).size === it.length && new Set(it.map(x => x.id)).size === it.length, `${tag}: kartu unik`);
  ok(tpl.config.missions.length === 4 && tpl.config.missions.every(m => m.options.length === 4 && m.correctIndex >= 0 && m.correctIndex < 4 && m.explanation), `${tag}: 4 soal konsep berkunci`);
  const ms = tpl.config.missions, w = tpl.config.worldWidth;
  ok(w >= 1600 && w <= 3600 && ms.every(m => m.x >= 240 && m.x <= w - 260 && m.prompt.length <= 320 && m.options.every(o => o.length <= 120) && new Set(m.options).size === 4), `${tag}: misi dalam batas server`);
  const deck = CA.deriveSortDeck(tpl.config);
  ok(deck.categories.length === 2 && deck.items.length === it.length, `${tag}: dek terbaca oleh mesin Sort & Match`);
}
ok(mapelSort.size === new Set(K.TEMPLATE_KURIKULUM.map(k => k.mapel)).size, `Sort & Match mencakup semua mapel (${mapelSort.size})`);
ok(new Set(semua.map(x => x.key)).size === semua.length, 'kunci template unik');
for (const k of K.TEMPLATE_KURIKULUM.filter(k => /Bahasa Inggris/.test(k.mapel))) {
  const tag = `${k.id} British`;
  const gb = T.slideTeks(k, 'gb'), us = T.slideTeks(k);
  ok(/Bahasa: en-GB/.test(gb) && !/Bahasa: en-US/.test(gb) && /Bahasa: en-US/.test(us), `${tag}: slide en-GB terpisah dari en-US`);
  ok(P.laporanOtomatis(M.dataDariTemplate({ judul: k.topik, mapel: k.mapel, kelas: k.kelas, teks: gb }).slides.map((x, n) => ({ ...x, id: `s${n}` }))).length === 0, `${tag}: slide British lolos pemeriksa otomatis`);
  ok(S.periksaKaya(gb.split('\n')).length === 0 && S.drafDariTeksKaya(gb).draf.length === S.drafDariTeksKaya(us).draf.length, `${tag}: slide British bersih dan sama panjang`);
  const r = QS.parseMarkdown(T.kuisMd(k, 'gb'));
  ok(r.questions.length === 9 && r.warnings.length === 0, `${tag}: kuis British 9 soal`);
  const ws = T.lkpdSpek(k, 'gb');
  ok(ws.blocks.every(b => TIPE[b.type]) && ws.blocks.filter(b => b.type === 'mc').every(b => b.opts.filter(o => o.startsWith('*')).length === 1), `${tag}: LKPD British valid`);
  ok(semua.some(x => x.key === `learning-media-studio-${k.id}-gb` && /British English/.test(x.title)), `${tag}: kartu slide British ada`);
}
const k82 = K.TEMPLATE_KURIKULUM.find(k => k.id === 'kur-82');
ok(/metres/.test(T.slideTeks(k82, 'gb')) && /meters/.test(T.slideTeks(k82)) && !/metres/.test(T.slideTeks(k82)), 'ejaan metres (GB) dan meters (US)');
ok(T.logatBaris('[Bacaan] My favorite color is gray. Mom likes soccer. | Bahasa: en-US', 'gb') === '[Bacaan] My favourite colour is grey. Mum likes football. | Bahasa: en-GB', 'ejaan dan kosakata British');
ok(T.logatBaris('[Bacaan] My favourite colour is grey.', 'us') === '[Bacaan] My favorite color is gray.', 'ejaan American');
ok(T.logatBaris('[Tips] Panjang meja 2 meter dan programmer bekerja | Bahasa: id-ID', 'gb') === '[Tips] Panjang meja 2 meter dan programmer bekerja | Bahasa: id-ID', 'baris Indonesia tidak diubah');
const posisi = [0, 0, 0, 0];
const kunciJajak = {};

for (const k of K.TEMPLATE_KURIKULUM) {
  const tag = `${k.id} ${k.topik}`;
  const md = T.kuisMd(k);
  const r = QS.parseMarkdown(md);
  const pg = r.questions.filter(q => q.type === 'multiple_choice');
  ok(r.questions.length === 9, `${tag}: kuis 9 soal (dapat ${r.questions.length})`);
  ok(pg.length === 6 && pg.every(q => q.options.length === 4 && q.answer_key.length === 1 && q.explanation), `${tag}: 6 PG lengkap berkunci dan berpembahasan`);
  pg.forEach(q => posisi['ABCD'.indexOf(q.answer_key[0])]++);
  ok(r.questions.some(q => q.type === 'matching' && q.pairs.length === 3), `${tag}: soal menjodohkan 3 pasang`);
  ok(r.questions.filter(q => q.type === 'essay').length === 2, `${tag}: 2 soal uraian`);
  ok(/## Menalar/.test(md) && /Temanmu berpendapat/.test(md), `${tag}: kuis memuat soal menalar dan miskonsepsi`);
  ok(!r.questions.some(q => q.review) && r.warnings.length === 0, `${tag}: tidak ada soal perlu ditinjau (${r.warnings.join(' / ')})`);
  ok(!/…|Konsep 1:|Guru: tuliskan/.test(md), `${tag}: kuis tanpa isian kosong`);

  const sl = T.slideTeks(k);
  const baris = sl.split('\n');
  const deck = M.dataDariTemplate({ judul: k.topik, mapel: k.mapel, kelas: k.kelas, teks: sl }).slides.map((x, n) => ({ ...x, id: `s${n}` }));
  const lapor = P.laporanOtomatis(deck);
  ok(lapor.length === 0, `${tag}: lolos pemeriksa otomatis editor slide: ${lapor.slice(0, 2).join(' / ')}`);
  const temuan = S.periksaKaya(baris);
  ok(temuan.length === 0, `${tag}: slide bersih dari temuan (${temuan.slice(0, 2).join(' / ')})`);
  const draf = S.drafDariTeksKaya(sl).draf;
  ok(draf.length >= 14, `${tag}: slide ${draf.length} halaman`);
  const soalDraf = draf.filter(d => d.kind === 'soal');
  const barisSoal = soalDraf.flatMap(d => d.isi.split('\n')).map(l => SL.parseSoalBaris(l));
  const tipeSoal = new Set(barisSoal.map(q => q.tipe));
  ok(soalDraf.length === 4 && /(Ayo Cocokkan|Match It)$/.test(soalDraf[0].judul) && soalDraf.slice(1).every(d => /(Latihan|Practice) \d/.test(d.judul)), `${tag}: 1 slide mencocokkan dan 3 slide latihan menjadi slide soal interaktif`);
  ok(['pg', 'bs', 'jodoh', 'isian', 'uraian'].every(x => tipeSoal.has(x)), `${tag}: latihan memuat PG, benar/salah, menjodohkan, isian, dan uraian (${[...tipeSoal].join(',')})`);
  ok(barisSoal.filter(q => q.tipe === 'pg').every(q => q.opsi.length >= 3 && q.kunci < q.opsi.length) && barisSoal.filter(q => q.tipe === 'jodoh').every(q => q.pasangan.length >= 2), `${tag}: soal berkunci sah`);
  ok((sl.match(/^\[Ilustrasi\]/gm) || []).length >= 5 && /^\[Kosakata\]/m.test(sl), `${tag}: slide memuat ilustrasi bergerak dan istilah bersuara`);
  if (/^Bahasa (Indonesia|Inggris|Arab)/.test(k.mapel)) ok(/^\[(Dengar|Dialog)\]/m.test(sl) && barisSoal.some(q => q.audio && q.bahasa), `${tag}: mapel bahasa memuat listening dan soal dengar`);
  const judul = baris.filter(x => x.startsWith('[Slide]')).map(x => x.slice(8).split(' | ')[0]);
  const urut = [/^Tujuan Pembelajaran/, /^Apersepsi dan Pemantik/, /^MOTS · (Gambaran Umum|Overview)/, /^MOTS · (Ayo Cocokkan|Match It)/, /^MOTS · (Contoh Terbimbing|Guided Example)/, /^MOTS · (Cek Pemahaman|Quick Check)/, /^MOTS · Hindari Miskonsepsi/, /^MOTS · (Latihan|Practice) 1/, /^MOTS · (Latihan|Practice) 2/, /^HOTS · (Studi Kasus|Case Study)/, /^HOTS · (Adu Pendapat|Weigh)/, /^HOTS · (Latihan|Practice) 3/, /^HOTS · (Tantangan Mencipta|Create)/, /^(Pembahasan|Discussion)/, /^(Refleksi|Reflection)/].map(n => judul.findIndex(j => n.test(j)));
  ok(urut.every((v, i) => v > 0 && (i === 0 || v > urut[i - 1])), `${tag}: urutan slide sesuai standar (${urut.join(',')})`);
  const iH = judul.findIndex(j => j.startsWith('HOTS · '));
  ok(judul.every((j, i) => !(j.startsWith('MOTS · ') && i > iH)), `${tag}: semua slide MOTS mendahului slide HOTS`);
  const potong = sl.split('[Slide] ').slice(1);
  const hidup = (sl.match(/^\[(Jajak|Terbuka|Curah)\]/gm) || []).length;
  ok(hidup >= 15 && hidup <= 20, `${tag}: ${hidup} interaksi daring, tidak melebihi batas 20`);
  ok(potong.filter(b => /^(Apersepsi|MOTS · (Contoh|Example|Guided|Cek|Quick)|HOTS · (Studi|Case|Adu|Weigh|Tantangan|Create)|Refleksi|Reflection)/.test(b)).every(b => /^\[(Jajak|Terbuka|Curah)\]/m.test(b)), `${tag}: setiap pertanyaan punya tempat menjawab`);
  ok(potong.every(b => b.length >= 100), `${tag}: tidak ada slide yang hampir kosong`);
  ok(sl.length < 40000, `${tag}: panjang teks ${sl.length} di bawah batas studio`);
  for (const m of sl.matchAll(/^\[Jajak\].*\| Kunci: ([A-E])$/gm)) kunciJajak[m[1]] = (kunciJajak[m[1]] || 0) + 1;
  ok(!/Menenangkan Diri|Tantangan Seru|Mindful, Meaningful|^Guru:/m.test(sl), `${tag}: slide tanpa bagian generik`);
  const iM = judul.findIndex(j => /^MOTS · (Gambaran Umum|Overview)/.test(j)), iC = judul.findIndex(j => /^MOTS · (Ayo Cocokkan|Match It)/.test(j));
  ok(judul.slice(iM + 1, iC).filter(j => !/^MOTS · (Contoh|Example): /.test(j)).length === K_ISI.get(Number(k.id.replace('kur-', ''))).konsep.length, `${tag}: satu konsep per slide`);
  const blok = sl.split('[Slide]').slice(1).map(b => b.split('\n').filter(Boolean).length - 1);
  ok(blok.every(n => n >= 1 && n <= 9), `${tag}: isi per slide wajar (${blok.join(',')})`);
  ok(!/…|Konsep 1:|Guru: tuliskan/.test(sl), `${tag}: slide tanpa isian kosong`);

  const ws = T.lkpdSpek(k);
  ok(ws.blocks.every(b => TIPE[b.type]), `${tag}: semua blok LKPD dikenal Worksheet Studio`);
  const mc = ws.blocks.filter(b => b.type === 'mc');
  ok(mc.length === 3 && mc.every(b => b.opts.length === 4 && b.opts.filter(o => o.startsWith('*')).length === 1), `${tag}: LKPD 3 PG dengan satu kunci`);
  ok(ws.blocks.some(b => b.type === 'essay' && /^Tantangan penerapan/.test(b.q)) && !/kamu mampu memahami, mengaplikasikan/.test(JSON.stringify(ws)), `${tag}: LKPD bertujuan spesifik dan bertugas penerapan`);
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

const nJajak = Object.values(kunciJajak).reduce((a, b) => a + b, 0);
ok(Math.max(...Object.values(kunciJajak)) / nJajak < 0.45, `kunci jajak tidak menumpuk: ${JSON.stringify(kunciJajak)}`);
const rata = posisi.every(n => Math.abs(n - posisi[0]) <= 1);
ok(rata, `kunci PG tersebar rata A-D: ${posisi.join(',')}`);

console.log(`${pass} PASS, ${fail} FAIL`);
if (fail) process.exit(1);
