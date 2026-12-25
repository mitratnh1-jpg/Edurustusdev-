import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hj-')), 'm.mjs');
buildSync({ stdin: { contents: "export * from './utils/jalur'; export { rekapPresensi } from './utils/periodeRekap'; export { buildWhatsAppReport, buildAttendanceSheets } from './components/attendance/attendanceReports'; export { computeAttendanceMetrics } from './components/attendance/attendanceMetrics';", resolveDir: new URL('../web/src/hadir', import.meta.url).pathname, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', define: { 'import.meta.env': '{}' } });
const M = await import(pathToFileURL(out).href);

const T0 = '2026-12-01T00:00:00.000Z', T1 = '2026-12-02T01:00:00.000Z', T2 = '2026-12-03T01:00:00.000Z';
const kelas = (x = {}) => ({ id: 'k', nama: 'VII A', mapel: 'IPA', tahunAjaran: '2026/2027', semester: 'Ganjil', kkm: 75, formatifCount: 3, ...x });
const murid = (id, createdAt = T0) => ({ id, classId: 'k', nama: 'Murid ' + id, nisn: '', noUrut: 1, gender: 'L', kontakOrtu: '', createdAt });
const sesi = (id, jalur, createdAt = T1) => ({ id, classId: 'k', pertemuanKe: 1, tanggal: createdAt.slice(0, 10), mapel: '', jamPelajaran: '', materi: '', createdAt, jalur });
const rec = (sessionId, studentId, status, keterangan = '') => ({ id: sessionId + studentId, sessionId, studentId, status, keterangan, updatedAt: T1 });

assert.deepEqual(M.jalurKelas(kelas()), ['mapel'], 'database lama tetap mapel');
assert.deepEqual(M.jalurKelas(kelas({ jalur: ['bk', 'mapel', 'harian'] })), ['mapel', 'harian', 'bk']);
assert.equal(M.belumBerperan(kelas()), false, 'tanpa kolom tidak dipaksa memilih');
assert.equal(M.belumBerperan(kelas({ jalur: null })), true);
assert.equal(M.belumBerperan(kelas({ jalur: ['bk'] })), false);
assert.equal(M.jalurEfektif(kelas({ jalur: ['harian', 'bk'] }), 'mapel'), 'harian');
assert.equal(M.jalurEfektif(kelas({ jalur: ['harian', 'bk'] }), 'bk'), 'bk');

const a = murid('a'), b = murid('b'), baru = murid('baru', T2);
let r = M.lengkapiHadir([a, b, baru], [sesi('s', 'harian')], [rec('s', 'b', 'S')], kelas());
assert.deepEqual(r.map(x => x.studentId + x.status).sort(), ['aH', 'bS'], 'tanpa catatan = hadir, murid yang masuk belakangan tetap kosong');
r = [rec('m', 'a', 'H')];
assert.equal(M.lengkapiHadir([a, b], [sesi('m', 'mapel')], r, kelas()), r, 'jalur mapel tidak diisi otomatis');
r = M.lengkapiHadir([a, b], [sesi('s', 'harian'), sesi('s2', 'harian', T2)], [rec('s', 'b', 'A')], kelas());
assert.equal(r.length, 4);

const bk = kelas({ jalur: ['bk'], bkMurid: { a: '', b: T2 } });
assert.deepEqual(M.muridJalur([a, b, baru], bk, 'bk').map(x => x.id), ['a', 'b']);
assert.equal(M.muridJalur([a, b, baru], bk, 'harian').length, 3, 'pilihan BK tidak memengaruhi absen harian');
assert.equal(M.hadirBawaan(b, sesi('s', 'bk', T1), bk), false, 'murid yang baru diampu tidak dianggap hadir sebelumnya');
assert.equal(M.hadirBawaan(b, sesi('s', 'bk', T2), bk), true);

assert.equal(M.binaanBaru(null, null), null);
assert.deepEqual(M.binaanBaru(null, ['a'], T2), { a: '' });
let peta = M.binaanBaru({ a: '' }, ['a', 'b'], T2);
assert.deepEqual(peta, { a: '', b: T2 });
peta = M.binaanBaru({ a: '' }, null, T2);
assert.equal(M.binaanSebagian(kelas({ bkMurid: peta })), false);
assert.equal(M.muridJalur([a, b], kelas({ bkMurid: peta }), 'bk').length, 2);
assert.equal(M.hadirBawaan(b, sesi('s', 'bk', T1), kelas({ bkMurid: peta })), false, 'kembali ke semua murid tidak mengubah absen lama');

assert.deepEqual(M.rapikanStatus('H', '', undefined, true), { hapus: true, keterangan: '' });
assert.deepEqual(M.rapikanStatus('H', 'demam', rec('s', 'a', 'S', 'demam'), true), { hapus: true, keterangan: '' });
assert.deepEqual(M.rapikanStatus('H', 'terlambat', rec('s', 'a', 'H'), true), { hapus: false, keterangan: 'terlambat' });
assert.equal(M.rapikanStatus('H', '', undefined, false).hapus, false, 'murid yang masuk belakangan disimpan sebagai H');
assert.equal(M.rapikanStatus('S', '', undefined, true).hapus, false);

assert.deepEqual(M.pekanDari('2026-12-25'), ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
assert.equal(M.pekanDari('2027-01-03')[0], '2026-12-28');
assert.equal(M.geserHari('2026-12-31', 1), '2027-01-01');

const s = sesi('s', 'harian');
const lengkap = M.lengkapiHadir([a, b], [s], [rec('s', 'b', 'S', 'demam')], kelas());
const peta2 = new Map(lengkap.map(x => [x.studentId, x]));
const metrics = M.computeAttendanceMetrics([a, b], peta2);
assert.deepEqual([metrics.hadir, metrics.sakit, metrics.belumDiisi], [1, 1, 0]);
const wa = M.buildWhatsAppReport({ schoolName: 'Uji', activeClass: kelas(), activeSession: s, classStudents: [a, b], recordsMap: peta2, metrics });
assert.match(wa, /Absen harian/); assert.doesNotMatch(wa, /Pertemuan|Materi|IPA/);
const lembar = JSON.stringify(M.buildAttendanceSheets({ schoolName: 'Uji', activeClass: kelas(), session: s, students: [a, b], recordsMap: peta2, metrics }));
assert.match(lembar, /Absen harian/); assert.doesNotMatch(lembar, /Pertemuan ke-/);
console.log('hadir-jalur: semua lulus');
