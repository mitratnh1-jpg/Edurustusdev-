import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hr-')), 'm.mjs');
buildSync({ stdin: { contents: "export * from './services/journalSync'; export * from './utils/nomorWa'; export * from './utils/bacaMurid'; export * from './utils/kkm'; export { tanpaZona } from './utils/jamPresets'; export { rencanaImpor } from './utils/imporMurid'; export { computeRiskScore } from './services/riskScoringService';", resolveDir: new URL('../web/src/hadir', import.meta.url).pathname, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', define: { 'import.meta.env': '{}' } });
const M = await import(pathToFileURL(out).href);

const W = { '0812-3456-7890': '6281234567890', '+62 812 3456 7890': '6281234567890', '81234567890': '6281234567890', '62081234567890': '6281234567890', '(0812) 34567890': '6281234567890', '+60123456789': '60123456789', '0812': '', '021-555': '', 'tidak ada': '', '': '', '081234567890/081234567891': '', '-': '' };
for (const [a, b] of Object.entries(W)) assert.equal(M.nomorWa(a), b, 'nomor WA ' + a);

let r = M.bacaMurid('DAFTAR MURID KELAS VII A\n\nNo\tNISN\tNama Orang Tua/Wali\tNama Murid\tL/P\tNo HP Wali\tKeterangan\n1\t0051234561\tPak Uji\tAni Uji\tP\t81234567890\tKetua\n2\t51234562\tBu Uji\tBudi Uji\tLaki-laki\t-\t-\n3\t12\t\tCici Uji\t\t\t\n4\t\t\t\tL\t\t');
assert.deepEqual(r.murid.map(x => [x.nama, x.nisn, x.gender, x.genderAda, x.kontakOrtu, x.catatan]), [['Ani Uji', '0051234561', 'P', true, '081234567890', 'Ketua'], ['Budi Uji', '0051234562', 'L', true, '', ''], ['Cici Uji', '', 'L', false, '', '']]);
assert.deepEqual([r.dilewati.length, r.nisnDiabaikan.length], [1, 1], 'baris tanpa nama dan NISN salah dihitung');
r = M.bacaMurid('Nama;JK;NISN;Alamat\n"Uji, Dewi; S.";P;0051234563;"Jl ""Uji"" 1"\n');
assert.deepEqual(r.murid.map(x => [x.nama, x.gender, x.nisn]), [['Uji, Dewi; S.', 'P', '0051234563']], 'kutip CSV');
r = M.bacaMurid('Nama Wali Kelas: Pak Uji\nNISN,Nama Lengkap,Jenis Kelamin\n0051234563,Eko Uji,Pria');
assert.deepEqual(r.murid.map(x => [x.nama, x.gender, x.genderAda]), [['Eko Uji', 'L', true]], 'Pria bukan perempuan, baris judul dilewati');
r = M.bacaMurid('1\t081234567890\tFani Uji\tP\n2\t081234567891\t0051234569\tGita Uji\tP');
assert.deepEqual(r.murid.map(x => [x.nama, x.nisn, x.kontakOrtu]), [['Fani Uji', '', '081234567890'], ['Gita Uji', '0051234569', '081234567891']], 'nomor telepon tidak menjadi NISN');
r = M.bacaMurid('Ani Uji\nBudi Uji');
assert.deepEqual(r.murid.map(x => x.nama), ['Ani Uji', 'Budi Uji'], 'daftar nama saja');
r = M.bacaMurid('Nama\nAni Uji\nBudi Uji');
assert.deepEqual(r.murid.map(x => x.nama), ['Ani Uji', 'Budi Uji'], 'satu kolom berkepala');
r = M.bacaMurid('No\tNISN\tNama Murid\n1\t\tMurid Uji 2\n2\t\tSiswa Uji\nNo\tNISN\tNama Murid\n3\t\tCici Uji');
assert.deepEqual(r.murid.map(x => x.nama), ['Murid Uji 2', 'Siswa Uji', 'Cici Uji'], 'nama yang mirip judul kolom tetap murid, judul berulang dilewati');
assert.equal(M.teksSel(6281234567890, '6.28E+12'), '6281234567890');
assert.equal(M.teksSel(51234561, '0051234561'), '0051234561');
assert.equal(M.tabelKeTeks([['a\nb', '"x"']]), 'a b\t x ');
const lamaMurid = [{ id: '1', nama: 'Lain Nama', nisn: '51234561', noUrut: 1, gender: 'L', classId: 'k', kontakOrtu: '' }];
assert.equal(M.rencanaImpor(lamaMurid, [{ nama: 'Ani', nisn: '0051234561', gender: 'L', kontakOrtu: '' }]).perbarui[0]?.id, '1', 'NISN tanpa nol depan tetap murid yang sama');

for (const [a, b] of [['75', true], ['1', true], ['100', true], ['0', false], ['101', false], ['7.5', false], ['', false], ['abc', false]]) assert.equal(M.kkmSah(a), b, 'KKM ' + a);
assert.equal(M.tanpaZona('Jam ke-1 (07.00 - 07.40 WIB)'), 'Jam ke-1 (07.00 - 07.40)');
assert.equal(M.tanpaZona('07.00 - 07.40 WITA'), '07.00 - 07.40');

const kelas = { id: 'k', nama: 'VII A', mapel: 'IPA', kkm: 75, formatifCount: 3, tahunAjaran: '2026/2027', semester: 'Ganjil' };
const m = { id: 'm', nama: 'Ani Uji', nisn: '', classId: 'k', noUrut: 1, gender: 'P', kontakOrtu: '' };
const g = (formatif, sts = null, sas = null) => ({ id: 'g', classId: 'k', studentId: 'm', formatif, sts, sas, deskripsi: '', updatedAt: '' });
const a = kode => [...kode].map((status, i) => ({ id: 'r' + i, sessionId: 's' + i, studentId: 'm', status, keterangan: '', updatedAt: '' }));
const risiko = (nilai, kode = '') => M.computeRiskScore(m, kelas, a(kode), nilai ? g(nilai) : undefined);
let x = risiko(null);
assert.deepEqual([x.riskLevel, x.riskScore, x.nilai, x.kehadiran, x.autoReportDescription], ['Belum ada data', 0, null, null, ''], 'tanpa data tidak diberi angka');
assert.equal(risiko([95, 95, 95], 'HHHHHHHHHH').riskLevel, 'Aman');
assert.equal(risiko([95, 95, 95], 'HHHHHHHHDD').kehadiran, 100, 'dispensasi dihitung hadir');
assert.equal(risiko([40, 40, 40], 'AAAAAHHHHH').riskLevel, 'Tinggi');
assert.equal(risiko([50, 50, 50]).riskLevel, 'Tinggi', 'nilai jauh di bawah KKM');
assert.equal(risiko([70, 70, 70]).riskLevel, 'Sedang');
assert.equal(risiko(null, 'AHHHHHHHHHHHHHHHHHHH').riskScore, 10, 'satu alpa dari 20 pertemuan');
assert.ok(risiko(null, 'A').riskScore < 60, 'satu alpa di pertemuan pertama belum tinggi');
let sebelum = 101;
for (let n = 0; n <= 100; n += 5) { const s = risiko([n, n, n]).riskScore; assert.ok(s <= sebelum, 'nilai naik, skor tidak naik'); sebelum = s; }

assert.equal(M.buildGradeDescription('Ani', null, 75), '');
assert.match(M.buildGradeDescription('Ani', 60, 75), /pendampingan/);
assert.match(M.buildGradeDescription('Ani', 89, 90), /pendampingan/, 'di bawah KKM tidak dipuji');
assert.match(M.buildGradeDescription('Ani', 75, 75), /baik/);

const murid = [m, { ...m, id: 'n', nama: 'Budi Uji' }];
const rek = (id, status, keterangan = '') => ({ id: 'r' + id, sessionId: 's1', studentId: id, status, keterangan, updatedAt: '' });
assert.equal(M.buildAttendanceNote(murid, [rek('m', 'H')]), 'H: 1, S: 0, I: 0, A: 0, D: 0, belum diisi: 1.');
assert.match(M.buildAttendanceNote(murid, [rek('m', 'H'), rek('n', 'H')]), /^Hadir lengkap 100%/);
const sesi = (id, no, tanggal, x = {}) => ({ id, classId: 'k', pertemuanKe: no, tanggal, mapel: 'IPA', materi: '', kegiatan: '', catatan: '', jamPelajaran: '', createdAt: '2026-08-01T00:00:0' + no + 'Z', ...x });
const jurnal = (id, no, tanggal, x = {}) => ({ id, classId: 'k', className: 'VII A', pertemuanKe: no, tanggal, mapel: 'IPA', jamPelajaran: '', materiKegiatan: 'Tulisan guru', absensiCatatan: '', pendidik: 'G', semester: '', ...x });
const s1 = sesi('s1', 1, '2026-08-01'), s2 = sesi('s2', 2, '2026-08-08');
assert.equal(M.findJournalForSession([jurnal('s1', 9, '2026-09-09')], s1, undefined, [s1, s2])?.id, 's1', 'tertaut lewat id');
assert.equal(M.findJournalForSession([jurnal('x', 2, '2026-08-08')], { ...s2, tanggal: '2026-08-15', pertemuanKe: 3 }, s2, [s1, s2])?.id, 'x', 'tanggal dan nomor diganti tetap agenda yang sama');
assert.equal(M.findJournalForSession([jurnal('x', 1, '2025-08-01')], sesi('s3', 1, '2026-10-10'), undefined, [s1, s2]), undefined, 'nomor 1 saja tidak cukup');
const catatan = M.gabungCatatanAbsensi('Tamu pengawas hadir. H: 1, S: 0, I: 0, A: 0, D: 0, belum diisi: 1. Kelas ramai.', 'Hadir lengkap 100% (2/2 murid).');
assert.equal(catatan, 'Tamu pengawas hadir. Hadir lengkap 100% (2/2 murid). Kelas ramai.', 'tulisan guru di sekitar catatan otomatis tetap');
assert.equal(M.gabungCatatanAbsensi('Catatan saya', 'H: 1'), 'Catatan saya');
const g2 = M.mergeSessionIntoJournal(jurnal('x', 1, '2026-08-01'), { ...s1, materi: 'Sel' }, 'N');
assert.equal(g2.materiKegiatan, 'Tulisan guru', 'materi tulisan guru tidak ditimpa');
assert.equal(M.jurnalOtomatisMurni(jurnal('x', 1, '2026-08-01', { materiKegiatan: M.materiBawaan(1), absensiCatatan: 'Hadir lengkap 100% (2/2 murid).' }), s1), true);
assert.equal(M.jurnalOtomatisMurni(jurnal('x', 1, '2026-08-01'), s1), false);
assert.equal(M.nomorBerikutnya([jurnal('a', 4, ''), jurnal('b', 9, '', { classId: 'z' })], 'k', 'ipa'), 5);
console.log('hadir-aturan: semua lulus');
