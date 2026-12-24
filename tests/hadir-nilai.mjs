import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hn-'));
const muat = async (isi, nama) => {
  const out = path.join(dir, nama + '.mjs');
  buildSync({ stdin: { contents: isi, resolveDir: new URL('../web/src/hadir', import.meta.url).pathname, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', define: { 'import.meta.env': '{}' } });
  return import(pathToFileURL(out).href);
};
const N = await muat("export * from './utils/nilaiAkhir'; export * from './components/gradebook/gradeCalculations'; export { computeRiskScore } from './services/riskScoringService';", 'nilai');
const D = await muat("export * from './data/initialData';", 'data');

const g = (formatif, sts, sas) => ({ id: 'g', classId: 'k', studentId: 'm', formatif, sts, sas, deskripsi: '', updatedAt: '' });
assert.equal(N.hitungNilai(undefined), null, 'tanpa catatan = belum dinilai');
assert.equal(N.hitungNilai(g([null, null], null, null)), null, 'semua kosong = belum dinilai');
assert.equal(N.hitungNilai(g([], undefined, undefined)), null, 'undefined = belum dinilai');
assert.equal(N.hitungNilai(g([80, 80], 0, 0)).akhir, 40, 'STS dan SAS nol dihitung nol');
assert.equal(N.hitungNilai(g([80, 80], null, null)).akhir, 80, 'sumatif kosong memakai rata formatif');
assert.equal(N.hitungNilai(g([80, 80], 90, null)).akhir, 83, 'sebagian sumatif');
assert.equal(N.hitungNilai(g([], 80, 60)).akhir, 70, 'tanpa formatif memakai rata sumatif');
assert.equal(N.hitungNilai(g([0, 0], null, null)).akhir, 0, 'formatif nol tetap dinilai');
assert.equal(N.hitungNilai(g([100, 50, 0], 50, 50), 2).akhir, 63, 'hanya kolom formatif aktif');
assert.deepEqual(['', ' 95 ', '7,5', '150', '-3', 'abc'].map(N.bacaNilai), [null, 95, 7.5, 100, 0, undefined], 'baca isian dan batas 0 sampai 100');

const murid = [1, 2, 3].map(i => ({ id: 'm' + i, nisn: '', noUrut: i, nama: 'M' + i, gender: 'L', classId: 'k', kontakOrtu: '' }));
const peta = new Map([['m1', { ...g([80, 80], 0, 0), studentId: 'm1' }], ['m2', { ...g([], null, null), studentId: 'm2' }]]);
const baris = N.buildGradesSheets(murid, peta, 2, 75)[0].baris;
assert.ok(baris.some(r => r.includes('M1') && r.includes(40)), 'Excel memakai rumus yang sama');
for (const m of ['M2', 'M3']) { const r = baris.find(x => x.includes(m)); assert.equal(r[r.length - 3], '-', m + ' belum dinilai ditulis -'); assert.equal(r[r.length - 2], '-'); }
const st = N.computeClassStats(murid, peta, 2, 75);
assert.equal(Number(st.classAverage), 40, 'rata kelas hanya dari murid yang dinilai');

assert.equal(D.initialStudents.length, 33);
for (const s of D.initialStudents) { assert.match(s.nama, / Contoh$/); assert.match(s.nisn, /^00000000\d\d$/); assert.match(s.kontakOrtu, /^6200000000\d\d$/); }
assert.match(D.initialTeacher.name, /^Guru Contoh/);
assert.match(D.initialTeacher.email, /\.invalid$/);
for (const j of D.initialJournals) assert.match(j.pendidik, /^Guru Contoh/);
for (const f of D.initialFinances) { assert.match(f.pencatat, /^Guru Contoh/); if (f.studentName) assert.match(f.studentName, / Contoh$/); }
const semua = JSON.stringify(D);
assert.ok(!/@(?!contoh\.invalid)[\w.-]+\.\w/.test(semua), 'tanpa email selain contoh');
assert.ok(!/\b(?:62|0)8\d{8,}/.test(semua), 'tanpa nomor telepon yang bisa dihubungi');
console.log('hadir-nilai: semua lulus');
