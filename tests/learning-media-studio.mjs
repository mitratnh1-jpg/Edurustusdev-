// Uji logika Learning Media Studio dan kode Apps Script yang dihasilkan. Jalankan: node tests/learning-media-studio.mjs
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const dir = mkdtempSync(join(tmpdir(), 'lms-'));
const entry = join(dir, 'in.ts');
writeFileSync(entry, `
import { bacaDataStudio, slideAwal, kosong, KUNCI_LMS } from '${process.cwd()}/web/src/learning-media-studio/simpanan';
import { kirimDariQuiz } from '${process.cwd()}/web/src/perangkat-ajar/materi/utils/kirimHasil';
import { appTutorial } from '${process.cwd()}/worker/app-tutorial';
import { buildMateriAppsScript } from '${process.cwd()}/web/src/perangkat-ajar/materi/utils/appsScript';
import { buildMateriHtml } from '${process.cwd()}/web/src/perangkat-ajar/materi/utils/materiHtml';
import { KIRIM_KOSONG } from '${process.cwd()}/web/src/perangkat-ajar/materi/utils/kirimHasil';
import { uraiBarisIlustrasi, susunBarisIlustrasi, drafDariTeksKaya, periksaKaya, renderKaya, untukCetak } from '${process.cwd()}/web/src/perangkat-ajar/materi/utils/slideKaya';
import { dataDariTemplate } from '${process.cwd()}/web/src/learning-media-studio/simpanan';
export { drafDariTeksKaya, periksaKaya, renderKaya, untukCetak, dataDariTemplate, uraiBarisIlustrasi, susunBarisIlustrasi, kirimDariQuiz, appTutorial, bacaDataStudio, slideAwal, kosong, KUNCI_LMS, buildMateriAppsScript, buildMateriHtml, KIRIM_KOSONG };
`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' }, loader: { '.svg': 'dataurl' } });
const M = await import(out);

ok(M.KUNCI_LMS === 'edu.lms.v1', 'kunci simpanan terpisah dari Lesson Planner');
ok(M.slideAwal('ai').length === 0, 'jalur AI mulai tanpa slide');
ok(M.slideAwal('tulis').length === 1, 'jalur tulis mulai dari satu slide kosong');
ok(M.slideAwal('contoh').length >= 3, 'jalur contoh memuat beberapa slide');
const dasar = { v: 1, judul: 'T', mapel: '', kelas: '', slides: M.slideAwal('tulis'), opsi: {}, jalur: 'tulis' };
ok(M.bacaDataStudio(JSON.stringify(dasar)) !== null, 'data valid dibaca');
ok(M.bacaDataStudio(JSON.stringify({ ...dasar, slides: [] })) !== null, 'deck kosong (jalur AI) tetap valid');
ok(M.bacaDataStudio('{bukan json') === null, 'JSON rusak ditolak');
ok(M.bacaDataStudio(JSON.stringify({ ...dasar, slides: [{ judul: 1 }] })) === null, 'slide tidak valid ditolak');
ok(M.bacaDataStudio(JSON.stringify({ ...dasar, v: 2 })) === null, 'versi data asing ditolak');

// Kirim nilai: data lama tanpa kolom kirim tetap terbaca; jalur diteruskan ke HTML
const lama = M.bacaDataStudio(JSON.stringify(dasar));
ok(lama && lama.kirim && lama.kirim.waGuru === '' && lama.kirim.appScriptUrl === '', 'data tanpa kolom kirim terbaca dengan jalur kosong');
const kd = { namaGuru: 'Bu Rina', waGuru: '08123456789', waGrup: 'https://chat.whatsapp.com/ABCDEFGHIJKL', emailGuru: 'guru@sekolah.sch.id', appScriptUrl: 'https://script.google.com/macros/s/AKfycbX/exec' };
const kk = M.kirimDariQuiz(kd);
ok(kk.wa === '628123456789' && kk.grup.includes('chat.whatsapp.com') && kk.email === 'guru@sekolah.sch.id' && kk.skrip.endsWith('/exec'), 'jalur kirim WhatsApp, grup, email, dan Apps Script dikenali');
ok(M.kirimDariQuiz({ ...kd, appScriptUrl: 'https://script.google.com/macros/s/AKfycbX/dev' }).skrip === '', 'tautan /dev ditolak');
const unit0 = { key: 'lms', judul: 'Uji' };
const hk = M.buildMateriHtml(unit0, { schoolName: '', fase: '' }, M.slideAwal('contoh'), kk, {}, {});
ok(hk.includes('AKfycbX') && hk.includes('628123456789') && hk.includes('chat.whatsapp.com') && hk.includes('guru@sekolah.sch.id'), 'HTML memuat semua jalur kirim tanpa edit manual');
ok(!/RPP/.test(hk), 'HTML media tidak memuat kata RPP');
const tw = M.appTutorial('learning-media-studio'), tws = M.appTutorial('worksheet-studio');
ok(tw.includes('index.html') && tw.includes('/exec') && tws.includes('Terima hasil'), 'tutorial Learning Media Studio dan Worksheet Studio tersedia');
ok(!/siswa/i.test(tw + tws), 'tutorial memakai kata murid');
ok(!/RPP/.test(tw) && tw.includes('Sampul') && tw.includes('Riwayat'), 'tutorial Learning Media Studio bebas RPP dan memuat sampul serta riwayat');

// Apps Script: jalankan hasil generator dengan tiruan layanan Google
const unit = { key: 'lms', judul: 'Uji' };
const html = M.buildMateriHtml(unit, { schoolName: '', fase: '' }, M.slideAwal('contoh'), M.KIRIM_KOSONG, {}, {});
const gs = M.buildMateriAppsScript([{ nomor: 1, judul: 'Uji "kutip" </script>', html }]);
let terakhir = '', baris = [];
const keluar = (h) => ({ setTitle() { return this; }, addMetaTag() { return this; }, setXFrameOptionsMode() { return this; } });
const ctx = { JSON, String, Number, Date, Logger: { log() {} },
  HtmlService: { createHtmlOutput: (h) => { terakhir = h; return keluar(h); }, XFrameOptionsMode: { ALLOWALL: 1 } },
  ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/AKfycbX/exec' }) },
  ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => { const m = {}; return { get: (k) => m[k] || null, put: (k, v) => { m[k] = v; } }; } },
  Utilities: { base64Encode: (x) => Buffer.from(x).toString('base64'), computeDigest: (a, b) => Buffer.from(b), DigestAlgorithm: { MD5: 1 }, Charset: { UTF_8: 1 } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
  SpreadsheetApp: { create: () => ({ getId: () => 'x', getUrl: () => 'u', getSheetByName: () => null, insertSheet: () => ({ appendRow(r) { baris.push(r); }, setFrozenRows() {} }) }), openById() {} } };
vm.createContext(ctx);
let sintaks = true; try { vm.runInContext(gs, ctx); } catch { sintaks = false; }
ok(sintaks, 'kode Apps Script valid secara sintaks dan dapat dimuat');
vm.runInContext('doGet({parameter:{}})', ctx);
ok(terakhir.includes('window.AX_EXEC="https://script.google.com/macros/s/AKfycbX/exec"') && terakhir.includes('<script>var CFG='), 'halaman materi mendapat alamat /exec untuk kirim nilai');
ok(terakhir.includes('data-say'), 'halaman memuat tombol suara kosakata/listening');
const r = vm.runInContext('doPost', ctx)({ postData: { contents: JSON.stringify({ format: 'rutus-materi-submit', materi: 'M', nama: 'Budi', kelas: 'VII', nilai: 80, benar: 4, soal: 5, uraian: '=1+1', refleksi: 'ok' }) } });
ok(JSON.parse(r.t).ok === true && baris.length === 2 && baris[1][2] === 'Budi', 'doPost mencatat nilai ke Spreadsheet');
ok(baris[1][7] === "'=1+1", 'teks murid tidak dibaca sebagai rumus');
ok(JSON.parse(vm.runInContext('doPost', ctx)({ postData: { contents: '{"format":"lain"}' } }).t).ok === false, 'kiriman berformat lain ditolak');
const il = M.uraiBarisIlustrasi('[Ilustrasi] matahari:Morning > komputer:Work > bulan:Night | gerak: melayang | teks: Satu hari');
ok(il && il.alur && il.item.length === 3 && il.item[1].nama === 'komputer' && il.item[1].label === 'Work' && il.gerak === 'melayang' && il.teks === 'Satu hari' && il.ukuran === '', 'baris ilustrasi diurai untuk editor');
ok(M.susunBarisIlustrasi(il) === '[Ilustrasi] matahari:Morning > komputer:Work > bulan:Night | gerak: melayang | teks: Satu hari', 'baris ilustrasi disusun ulang tanpa berubah');
const il2 = M.uraiBarisIlustrasi(M.susunBarisIlustrasi({ ...il, alur: false, gerak: 'putar', ukuran: 'besar', item: [{ nama: 'po|hon>x', label: 'A, B > C' }, ...il.item] }));
ok(il2 && !il2.alur && il2.gerak === 'putar' && il2.ukuran === 'besar' && il2.item.length === 4 && il2.item[0].label === 'A B C', 'karakter pemisah dari isian guru dibersihkan');
ok(M.uraiBarisIlustrasi('[Ilustrasi] scene: dialog | subjek: Dua murid') === null && M.uraiBarisIlustrasi('[Bacaan] teks') === null, 'baris non-ilustrasi dan format visual cepat tidak diambil editor');
const tks = ['[Slide] Latihan 1 | Bahasa: en-US', '[Info] Kerjakan sendiri.', '[Soal] 2 + 2 = ... | A. 3 | B. 4 | C. 5 | Kunci: B', '[Soal] Bumi itu bulat. | Kunci: Benar', '[Soal] Listen and choose. | A. ayah | B. ibu | C. kakek | Kunci: A | Audio: Father | Bahasa: en-US', '[Slide] Latihan 2', '[Soal] Jodohkan. | satu = 1 | dua = 2', '[Soal] Ibu kota Indonesia adalah ... | Isian: Jakarta; DKI Jakarta', '[Soal] Jelaskan alasanmu. => Karena ...'].join('\n');
const dk = M.drafDariTeksKaya(tks);
ok(dk.draf.length === 3 && !dk.draf[0].kind && dk.draf[1].kind === 'soal' && dk.draf[1].judul === 'Latihan 1' && dk.draf[1].isi.split('\n').length === 3 && dk.draf[2].kind === 'soal' && !/\[Soal\]/.test(dk.draf[1].isi + dk.draf[2].isi), 'baris [Soal] menjadi slide soal; catatan di slide yang sama tetap kartu');
ok(dk.temuan.length === 0 && dk.jenis.soal === 6, 'pemeriksa mengenali [Soal] tanpa catatan');
ok(M.periksaKaya(['[Soal] Soal rusak | A. x | B. y | Kunci: Z']).some((t) => t.includes('[Soal]')), 'soal berkunci rusak diberi catatan');
ok(M.renderKaya('[Bacaan] Teks\n[Soal] Apa ini? | Kunci: Benar', { warna: () => 'cp', renderBiasa: (t) => `<ul><li>${t}</li></ul>` }).includes('Apa ini?'), 'baris [Soal] di slide kartu tetap tampil sebagai poin');
ok(M.untukCetak(['[Slide] Latihan', '[Soal] Apa ini? | Kunci: Benar']).some((t) => t.includes('Soal: Apa ini?')), 'versi cetak menyebut soal');
const dt = M.dataDariTemplate({ judul: 'Uji', mapel: 'Matematika', kelas: 'VII', teks: tks });
ok(dt.slides.filter((x) => x.kind === 'soal').length === 2 && dt.slides[0].kind === 'kartu', 'template dimuat dengan slide soal interaktif');
const hs = M.buildMateriHtml(unit0, { schoolName: '', fase: '' }, dt.slides, M.KIRIM_KOSONG, {}, {});
ok(/data-c/.test(hs) && /<select class="in"/.test(hs) && /data-a="Jakarta;DKI Jakarta"|data-a="Jakarta; DKI Jakarta"/.test(hs) && /textarea class="ua"/.test(hs) && /data-say="Father"/.test(hs), 'HTML murid merender PG, menjodohkan, isian, uraian, dan soal dengar');
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
