import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ha-')), 'm.mjs');
buildSync({ stdin: { contents: "export * from './utils/periodeRekap'; export * from './utils/imporMurid'; export { buildWhatsAppReport } from './components/attendance/attendanceReports'; export { computeAttendanceMetrics } from './components/attendance/attendanceMetrics';", resolveDir: new URL('../web/src/hadir', import.meta.url).pathname, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', define: { 'import.meta.env': '{}' } });
const M = await import(pathToFileURL(out).href);

const P = (kelas, hari) => Object.fromEntries(M.daftarPeriode(kelas, hari).map(p => [p.val, p]));
const ganjil = P({ tahunAjaran: '2026/2027', semester: 'Ganjil' }, '2026-12-23');
assert.deepEqual([ganjil['bulan-ini'].dari, ganjil['bulan-ini'].sampai, ganjil['bulan-ini'].label], ['2026-12-01', '2026-12-31', 'Bulan ini (Desember 2026)']);
assert.equal(ganjil['bulan-lalu'].label, 'Bulan lalu (November 2026)');
assert.deepEqual([ganjil.tri1.dari, ganjil.tri1.sampai, ganjil.tri2.dari, ganjil.tri2.sampai], ['2026-07-01', '2026-09-30', '2026-10-01', '2026-12-31']);
assert.deepEqual([ganjil.semester.dari, ganjil.semester.sampai, ganjil.tahun.dari, ganjil.tahun.sampai], ['2026-07-01', '2026-12-31', '2026-07-01', '2027-06-30']);
const genap = P({ tahunAjaran: '2027/2028', semester: 'Genap' }, '2028-01-05');
assert.deepEqual([genap.semester.dari, genap.semester.sampai], ['2028-01-01', '2028-06-30']);
assert.equal(genap['bulan-lalu'].label, 'Bulan lalu (Desember 2027)');
assert.equal(P({ tahunAjaran: '2027/2028', semester: 'Genap' }, '2028-02-10')['bulan-ini'].sampai, '2028-02-29', 'tahun kabisat');
assert.equal(M.tahunAwalAjaran('', '2027-03-01'), 2026);
assert.equal(M.tahunAwalAjaran('', '2027-07-01'), 2027);

const sesi = (id, tanggal, pertemuanKe) => ({ id, tanggal, pertemuanKe, classId: 'k', mapel: 'M', createdAt: '' });
const S = [sesi('a', '2026-08-10', 1), sesi('b', '2026-11-30', 2), sesi('c', '2026-12-01', 3), sesi('d', '2026-12-31', 4), sesi('e', '2027-01-05', 5)];
const ids = v => M.sesiPeriode(S, ganjil[v]).map(x => x.id).join('');
assert.deepEqual([ids('bulan-ini'), ids('bulan-lalu'), ids('tri1'), ids('tri2'), ids('semester'), ids('tahun'), ids('semua')], ['cd', 'b', 'a', 'bcd', 'abcd', 'abcde', 'abcde']);
assert.equal(M.sesiBawaan(S, '2026-12-23').id, 'c', 'pertemuan terakhir yang sudah lewat');
assert.equal(M.sesiBawaan(S, '2026-12-31').id, 'd', 'pertemuan hari ini');
assert.equal(M.sesiBawaan(S, '2026-01-01').id, 'a', 'semua di masa depan');
assert.equal(M.sesiBawaan([], '2026-01-01'), null);

const murid = (id, nama, nisn = '', x = {}) => ({ id, nama, nisn, noUrut: 1, gender: 'L', classId: 'k', kontakOrtu: '', catatan: '', ...x });
const rek = (sessionId, studentId, status) => ({ id: sessionId + studentId, sessionId, studentId, status, keterangan: '', updatedAt: '' });
const R = M.rekapPresensi([murid('1', 'A'), murid('2', 'B')], S.slice(2, 4), [rek('a', '1', 'A'), rek('c', '1', 'H'), rek('d', '1', 'S')]);
assert.deepEqual([R[0].h, R[0].s, R[0].a, R[0].percentage], [1, 1, 0, 50]);
assert.deepEqual([R[1].percentage, R[1].keterangan], [null, 'Belum ada data'], 'tanpa data bukan 0%');

const lama = [murid('1', 'Budi Uji', '0051234561', { gender: 'P', kontakOrtu: '0811' }), murid('2', 'Citra Uji', '0010000002', { noUrut: 2 }), murid('3', 'Dodi Uji', '', { noUrut: 3 }), murid('4', 'Eka Uji', '0051234564', { noUrut: 4 })];
const b = (nama, nisn = '', x = {}) => ({ nama, nisn, gender: 'L', genderAda: false, kontakOrtu: '', catatan: 'Diimpor dari Excel', ...x });
const plan = M.rencanaImpor(lama, [b('Baru Uji', '0010000002'), b('BUDI  UJI.', '0051234561'), b('citra uji'), b('Dodi Uji', '0051234563')]);
assert.deepEqual(plan.perbarui.map(x => [x.id, x.noUrut, x.gender, x.kontakOrtu, x.nisn]), [['1', 2, 'P', '0811', '0051234561'], ['2', 3, 'L', '', '0010000002'], ['3', 4, 'L', '', '0051234563']]);
assert.deepEqual(plan.baru.map(x => [x.nama, x.noUrut]), [['Baru Uji', 1]], 'NISN buatan lama tidak dipakai mencocokkan');
assert.deepEqual(plan.hilang.map(x => x.id), ['4']);
assert.equal('genderAda' in plan.baru[0], false);
const kembar = M.rencanaImpor([murid('1', 'Ani', '', { noUrut: 1 }), murid('2', 'Ani', '', { noUrut: 2 })], [b('Ani'), b('Ani')]);
assert.deepEqual([kembar.perbarui.map(x => x.id), kembar.hilang.length, kembar.baru.length], [['1', '2'], 0, 0], 'dua nama sama tetap dua murid');
const beda = M.rencanaImpor([murid('1', 'Ani', '0051234561')], [b('Ani', '0051234599')]);
assert.deepEqual([beda.perbarui.length, beda.baru.length, beda.hilang.length], [0, 1, 1], 'nama sama dengan NISN lain = orang lain');

const map = new Map([['1', rek('c', '1', 'S')]]);
const teks = M.buildWhatsAppReport({ schoolName: 'S', activeClass: { nama: 'K', mapel: 'M' }, activeSession: S[2], classStudents: lama, recordsMap: map, metrics: M.computeAttendanceMetrics(lama, map) });
assert.ok(teks.includes('Hadir (H): 0') && teks.includes('Belum Diisi: 3') && !teks.includes('Lengkap (100%)'), 'laporan grup menyebut yang belum diisi');
console.log('hadir-alur: semua lulus');
