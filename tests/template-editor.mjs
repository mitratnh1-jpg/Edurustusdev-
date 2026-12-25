import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const baca = f => fs.readFileSync(fileURLToPath(new URL('../' + f, import.meta.url)), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tpl-')), out = path.join(tmp, 'j.mjs');
buildSync({ entryPoints: [fileURLToPath(new URL('../web/src/akun/templateJembatan.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
globalThis.window = globalThis;
const J = await import(pathToFileURL(out).href);
J.pasangJembatanTemplate();
const E = globalThis.EDU_TEMPLATE;

for (const app of ['quiz-studio', 'worksheet-studio', 'learning-media-studio']) {
  const l = await E.daftar(app);
  ok(l.length > 50 && l.every(t => t.key && t.title && typeof t.cari === 'string'), `${app}: ${l.length} template dari Pustaka`);
  const d = await E.muat(l[0].key);
  ok(d && d.app === app, `${app}: template termuat untuk aplikasi yang sama`);
  if (app === 'quiz-studio') ok(typeof d.md === 'string' && /ANSWER:/.test(d.md), 'kuis: template berisi Markdown berkunci');
  if (app === 'worksheet-studio') ok(d.ws && d.ws.schemaVersion === 1 && d.ws.blocks.length > 3, 'LKPD: template berisi lembar lengkap');
  if (app === 'learning-media-studio') {
    ok(typeof d.teks === 'string' && d.teks.length > 200, 'slide: template berisi teks slide');
    ok(l.filter(t => t.konsep === 'kelas').length === l.length / 2 && l.filter(t => t.konsep === 'biasa').length === l.length / 2, 'slide: separuh Interaksi Kelas, separuh Slide biasa');
    ok((await E.muat(l.find(t => t.konsep === 'biasa').key)).konsep === 'biasa', 'slide: jenis ikut dimuat');
  } else ok(l.every(t => t.konsep === ''), `${app}: tanpa jenis slide`);
}
ok((await E.daftar('game-studio')).length === 0 && (await E.daftar('lesson-planner')).length === 0, 'jembatan hanya untuk editor kuis, LKPD, dan slide');
ok((await E.muat('lesson-planner-kur-1')) === null && (await E.muat('tidak-ada')) === null, 'template aplikasi lain tidak bisa dimuat lewat jembatan');
ok(J.punyaTemplateEditor('quiz-studio') && J.punyaTemplateEditor('worksheet-studio') && J.punyaTemplateEditor('learning-media-studio') && !J.punyaTemplateEditor('lesson-planner'), 'daftar editor bertemplate');

const ruang = baca('web/src/akun/Ruang.tsx'), qz = baca('web/public/tools/quiz-studio/app.js'), ws = baca('web/public/tools/worksheet-studio/app.js'), lms = baca('web/src/learning-media-studio/App.tsx'), pil = baca('web/public/edu-template.js');
ok(ruang.includes('pasangJembatanTemplate()') && ruang.includes('!punyaTemplateEditor(app.slug) && <button'), 'Ruang: jembatan terpasang, tombol Template atas disembunyikan untuk editor bertemplate');
ok(qz.includes("[['manual', 'Manual']].concat(adaTpl ? [['template', 'Template']] : [], [['import', 'Excel / File'], ['markdown', 'Dibantu AI'], ['bank', 'Bank Soal']])") && /\[\['template', 'Template'\]\]/.test(qz) && qz.includes("tab === 'bank' ? null : aturSoal()"), 'Quiz: tab Template sejajar, pengaturan soal di atas semua tab kecuali Bank Soal');
ok(qz.includes("Bentuk soal: ' + nama.join(', ')") && qz.includes('fm.map(function (t, k)'), 'Quiz: prompt AI mengikuti Bentuk Tes yang dicentang');
ok(ws.includes("[['manual','Manual'],['template','Template'],['excel','Excel / File'],['ai','Dibantu AI']]") && !ws.includes("'Atau pilih template'") && ws.indexOf("'1. Identitas'") < ws.indexOf("'2. Pilih cara mengisi'"), 'Worksheet: Identitas dulu, lalu Manual, Template, Excel / File, Dibantu AI');
ok(lms.includes("[['tulis', 'Manual'], ...(adaTpl ? [['template', 'Template']] : []), ['file', 'Excel / File'], ['ai', 'Dibantu AI']]") && lms.includes("api.panel('learning-media-studio'") && lms.indexOf('1. Identitas') < lms.indexOf('2. Pilih konsep slide') && lms.indexOf('2. Pilih konsep slide') < lms.indexOf('Pilih cara mengisi</h3>'), 'Slide: Identitas dulu, lalu Manual, Template, Excel / File, Dibantu AI');
ok(pil.includes("href = '/edu-template.css'") && !/createElement\('style'\)/.test(pil) && fs.existsSync(fileURLToPath(new URL('../web/public/edu-template.css', import.meta.url))), 'pemilih template memakai CSS berkas (aman untuk CSP)');
for (const f of ['web/public/tools/quiz-studio/index.html', 'web/public/tools/worksheet-studio/index.html', 'web/tools/learning-media-studio/index.html']) ok(baca(f).includes('/edu-template.js'), `${f.split('/').slice(-2, -1)[0]} memuat pemilih template`);

const sOut = path.join(tmp, 's.mjs');
buildSync({ entryPoints: [fileURLToPath(new URL('../web/src/learning-media-studio/simpanan.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: sOut, logLevel: 'silent' });
const S = await import(pathToFileURL(sOut).href);
const id = { judul: 'Siklus Air', mapel: 'IPA', kelas: 'V' };
const dB = S.dataDariBaris([['judul', 'isi'], ['Tujuan', 'Murid mampu menjelaskan siklus air'], ['', ''], ['Penguapan', 'Air laut menguap']], id);
ok(dB && dB.slides.length === 2 && dB.slides[0].judul === 'Tujuan' && dB.judul === 'Siklus Air' && dB.mapel === 'IPA', 'Slide: Excel/CSV satu baris satu slide, baris judul dan baris kosong dilewati');
ok(S.dataDariBaris([['judul', 'isi']], id) === null, 'Slide: berkas tanpa isi ditolak');
ok(S.CSV_SLIDE.startsWith('\uFEFFjudul,isi'), 'Slide: template CSV berkolom judul dan isi');
const eaj = fs.readFileSync(new URL('../web/public/edu-app.js', import.meta.url), 'utf8'), ehc = fs.readFileSync(new URL('../web/public/edu-head.css', import.meta.url), 'utf8');
ok(eaj.includes("if (inFrame && H.classList.contains('edu-ruang') && !/^\\/tools\\/sadira\\//.test(location.pathname)) { H.classList.add('edu-web-top'); topNav(false); }"), 'Web PRO: tab langkah editor masuk header kedua, hanya di dalam ruang kerja');
ok(/@media screen and \(min-width:900px\)\{\n\.edu-web-top\.edu-ruang:has\(\.ws-nav,\.al-nav\)/.test(ehc) && !/\.edu-web-top[^{]*edu-sub-nav/.test(ehc), 'Web PRO layar lebar: pill Quiz dan Worksheet di header, navigasi desktop Assessment tidak diubah');
console.log(fail ? `\n${fail} GAGAL` : '\nTEMPLATE EDITOR: SEMUA LULUS');
process.exit(fail ? 1 : 0);
