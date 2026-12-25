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
ok(nIng === 8 && semua.length === K.TEMPLATE_KURIKULUM.length * 6 + nIng * 4, `template turunan ${semua.length} = topik x 6 + varian British ${nIng} x 4`);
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

  const kaya = K_ISI.get(Number(k.id.replace('kur-', '')));
  for (const konsep of ['kelas', 'biasa']) {
    const tk = `${tag} [${konsep}]`, sl = T.slideTeks(k, 'us', konsep), kelas = konsep === 'kelas';
    const dek = M.dataDariTemplate({ judul: k.topik, mapel: k.mapel, kelas: k.kelas, konsep, teks: sl });
    const lapor = P.laporanOtomatis(dek.slides.map((x, n) => ({ ...x, id: `s${n}` })));
    ok(dek.opsi.konsep === konsep, `${tk}: konsep terbawa ke editor`);
    ok(lapor.length === 0, `${tk}: lolos pemeriksa otomatis editor slide: ${lapor.slice(0, 2).join(' / ')}`);
    const temuan = S.periksaKaya(sl.split('\n'));
    ok(temuan.length === 0, `${tk}: slide bersih dari temuan (${temuan.slice(0, 2).join(' / ')})`);
    const draf = S.drafDariTeksKaya(sl).draf;
    ok(draf.length >= (kelas ? 20 : 24) && draf.length <= 30 && dek.slides.length === draf.length, `${tk}: ${draf.length} slide, tidak ada yang terpecah`);
    const soalDraf = draf.filter(d => d.kind === 'soal'), barisSoal = soalDraf.flatMap(d => d.isi.split('\n')).map(l => SL.parseSoalBaris(l)), tipe = new Set(barisSoal.map(q => q.tipe));
    ok((kelas ? ['pg', 'bs', 'jodoh'] : ['pg', 'bs', 'jodoh', 'isian', 'uraian']).every(x => tipe.has(x)), `${tk}: jenis latihan (${[...tipe].join(',')})`);
    ok(barisSoal.filter(q => q.tipe === 'pg').every(q => q.opsi.length >= 2 && new Set(q.opsi).size === q.opsi.length && q.opsi.every(o => !/^[A-E]\. /.test(o)) && q.kunci >= 0 && q.kunci < q.opsi.length) && barisSoal.filter(q => q.tipe === 'jodoh').every(q => q.pasangan.length >= 2), `${tk}: soal berkunci sah`);
    ok((sl.match(/^\[Ilustrasi\]/gm) || []).length >= 8 && /^\[Kosakata\]/m.test(sl), `${tk}: ilustrasi dan istilah bersuara`);
    if (/^Bahasa (Indonesia|Inggris|Arab)/.test(k.mapel)) ok(/^\[(Dengar|Dialog)\]/m.test(sl) && barisSoal.some(q => q.audio && q.bahasa), `${tk}: mapel bahasa memuat listening dan soal dengar`);
    const judul = draf.map(d => d.judul), ada = r => judul.findIndex(j => r.test(j));
    const urut = (kelas
      ? [/^Tujuan Pembelajaran/, /^Apersepsi/, /^Tebak Dulu/, /^MOTS · (Contoh|Example): /, /^MOTS · (Ayo Cocokkan|Match It)/, /^MOTS · (Kerjakan Bersama|Work It Out)/, /^MOTS · (Langkah Terakhir|The Last)/, /^MOTS · (Cek Pemahaman|Quick Check)/, /^MOTS · Hindari/, /^MOTS · (Latihan: Kuis|Practice: Quick)/, /^HOTS · (Studi Kasus|Case)/, /^HOTS · (Adu Pendapat|Weigh)/, /^HOTS · (Buktikan|Prove)/, /^HOTS · (Uji Nalar|Think)/, /^HOTS · (Tantangan|Create)/, /^(Refleksi|Reflection)/]
      : [/^Tujuan Pembelajaran/, /^Apersepsi/, /^MOTS · (Gambaran|Overview)/, /^MOTS · (Contoh|Example): /, /^MOTS · (Contoh Terbimbing|Guided)/, /^MOTS · (Ayo Cocokkan|Match It)/, /^MOTS · Hindari/, /^MOTS · (Latihan|Practice) 1/, /^MOTS · (Latihan|Practice) 2/, /^HOTS · (Studi Kasus|Case)/, /^HOTS · (Cara Menganalisis|How to)/, /^HOTS · (Menilai Dua|Weigh)/, /^HOTS · (Latihan|Practice) 3/, /^HOTS · (Latihan|Practice) 4/, /^HOTS · (Tantangan|Create)/, /^(Pembahasan|Discussion)/, /^(Periksa Dugaan|Check Your First)/, /^(Rangkuman|Summary)/]).map(ada);
    ok(urut.every((v, i) => v > 0 && (i === 0 || v > urut[i - 1])), `${tk}: urutan memahami, mengaplikasi, merefleksi (${urut.join(',')})`);
    const iH = judul.findIndex(j => j.startsWith('HOTS · '));
    ok(judul.every((j, i) => !(j.startsWith('MOTS · ') && i > iH)) && judul.filter(j => j.startsWith('MOTS · ')).length >= 10 && judul.filter(j => j.startsWith('HOTS · ')).length >= 5, `${tk}: minimal 10 slide MOTS lalu 5 slide HOTS`);
    const live = /^\[(Jajak|Terbuka|Curah)\]/gm, hidup = (sl.match(live) || []).length;
    ok(kelas ? hidup >= 12 && hidup <= 16 : hidup === 0, `${tk}: ${hidup} interaksi langsung`);
    if (kelas) {
      const isi = draf.map(d => d.kind === 'soal' || /^\[(Jajak|Terbuka|Curah)\]/m.test(d.isi));
      ok(isi.every((x, i) => x || isi[i + 1] || isi[i + 2]) && draf.every(d => (d.isi.match(live) || []).length <= (/^Ref/.test(d.judul) ? 2 : 1)), `${tk}: tidak lebih dari dua slide berturut-turut tanpa jawaban murid, satu interaksi per slide`);
      ok(draf.filter(d => !d.kind).every(d => (d.isi.match(/^\[Bacaan\].*$/gm) || []).every(x => x.length <= 460)), `${tk}: teks singkat untuk kelas`);
      ok(sl.includes(kaya.miskonsepsi[0].keliru.replace(/[.?!]*$/, '')), `${tk}: dugaan awal memakai kekeliruan umum topik ini`);
    } else {
      ok(!/jawaban kelasmu|teman sebangku selama|hasil kelas tampil|semua ide terkumpul|Tebak Dulu/i.test(sl), `${tk}: tidak ada instruksi yang menunggu kelas`);
      ok(kaya.kaya.every(x => sl.includes((/Inggris/.test(k.mapel) ? T.logatBaris(x.jelas, 'us') : x.jelas).replace(/\s*\|\s*/g, ' / '))), `${tk}: penjelasan konsep lengkap`);
      ok((sl.match(/\| Suara: ya/g) || []).length >= 5, `${tk}: bacaan utama bisa didengarkan`);
    }
    ok([...kaya.kaya.map(x => x.contoh), kaya.kasus.situasi, kaya.tugas.q].every(x => sl.includes((/Inggris/.test(k.mapel) ? T.logatBaris(x, 'us') : x).replace(/\s*\|\s*/g, ' / '))), `${tk}: contoh nyata, kasus, dan tugas khusus topik`);
    ok(sl.split('[Slide] ').slice(1).every(x => x.length >= 100), `${tk}: tidak ada slide yang hampir kosong`);
    ok(sl.length < 40000 && !/…|Konsep 1:|Guru: tuliskan|Mindful, Meaningful|undefined|^Guru:/m.test(sl), `${tk}: tanpa isian kosong atau bagian generik`);
    for (const m of sl.matchAll(/^\[Jajak\].*\| Kunci: ([A-E])$/gm)) kunciJajak[m[1]] = (kunciJajak[m[1]] || 0) + 1;
  }
  const kartu = semua.filter(x => x.app === 'learning-media-studio' && x.key.startsWith(`learning-media-studio-${k.id}`) && /^(-gb)?(-biasa)?$/.test(x.key.slice(`learning-media-studio-${k.id}`.length)));
  ok(kartu.filter(x => x.konsep === 'kelas').length === kartu.filter(x => x.konsep === 'biasa').length && kartu.every(x => x.muat().konsep === x.konsep && (x.konsep === 'biasa') === x.key.endsWith('-biasa')) && new Set(kartu.map(x => x.desc)).size === kartu.length, `${tag}: kartu Interaksi Kelas dan Slide biasa terpisah`);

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
