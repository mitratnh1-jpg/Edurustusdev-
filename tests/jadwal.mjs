import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jd-')), 'jd.mjs');
buildSync({ entryPoints: [new URL('../web/src/lib/jadwal.ts', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: out, external: ['@supabase/supabase-js'], logLevel: 'silent' });
const J = await import(pathToFileURL(out).href);

let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const KELAS = [{ id: 'k1', nama: 'VIII B', mapel: 'Matematika' }, { id: 'k2', nama: 'IX A', mapel: 'Matematika' }, { id: 'k3', nama: 'X TKJ 1', mapel: 'Informatika' }];
const PRESET = [{ label: 'Jam ke-1', start: '07:00', end: '07:40' }, { label: 'Jam ke-2', start: '07:40', end: '08:20' }, { label: 'Jam ke-3', start: '08:20', end: '09:00' }];

let r = J.bacaJadwal('Senin 07.00-08.20 VIII B Matematika\nSelasa, 09.30 - 10.50, IX A, Matematika, Lab IPA\nRabu 07:00 s.d. 08:20 Kelas X TKJ 1 Informatika R.12', { kelas: KELAS });
ok(r.rows.length === 3 && r.lewat.length === 0, 'tiga baris satu baris per jadwal');
ok(r.rows[0].hari === 1 && r.rows[0].mulai === '07:00' && r.rows[0].selesai === '08:20' && r.rows[0].classId === 'k1' && r.rows[0].kelas === 'VIII B' && r.rows[0].mapel === 'Matematika', 'baris 1 terbaca lengkap');
ok(r.rows[1].hari === 2 && r.rows[1].mulai === '09:30' && r.rows[1].classId === 'k2' && r.rows[1].ruang === 'Lab IPA' && r.rows[1].mapel === 'Matematika', 'baris 2 dengan koma dan ruang lab');
ok(r.rows[2].hari === 3 && r.rows[2].classId === 'k3' && r.rows[2].ruang === 'R.12' && r.rows[2].mapel === 'Informatika', 'baris 3 dengan s.d., kelas X TKJ 1, ruang R.12');

r = J.bacaJadwal('SENIN\n07.00 - 08.20  VIII B  Matematika\n10.00-11.20 IX A\n\nKAMIS:\nJam ke 1-2 VIII B\nJP 3 IX A Matematika', { kelas: KELAS, presets: PRESET });
ok(r.rows.length === 4, 'blok per hari: 4 baris');
ok(r.rows[1].hari === 1 && r.rows[1].mapel === 'Matematika', 'mapel diambil dari kelas Hadir bila kosong');
ok(r.rows[2].hari === 4 && r.rows[2].mulai === '07:00' && r.rows[2].selesai === '08:20', 'jam ke 1-2 memakai preset jam');
ok(r.rows[3].mulai === '08:20' && r.rows[3].selesai === '09:00', 'JP 3 memakai preset jam ke-3');

r = J.bacaJadwal('Hari\tJam\tKelas\tMata Pelajaran\tRuang\nSenin\t07:00-08:20\tVIII B\tMatematika\tR.7\n\t08:20-09:40\tIX A\tMatematika\t\nJumat\t07.30 - 08.50\t7C\tPrakarya\t', { kelas: KELAS });
ok(r.rows.length === 3, 'tempelan spreadsheet dengan kepala kolom');
ok(r.rows[0].ruang === 'R.7' && r.rows[1].hari === 1 && r.rows[1].classId === 'k2', 'sel hari kosong mengikuti baris atas');
ok(r.rows[2].hari === 5 && r.rows[2].kelas === '7C' && r.rows[2].classId === null && r.rows[2].catatanBaca.includes('Kelas belum ada di Hadir.'), 'kelas di luar Hadir diberi catatan');

r = J.bacaJadwal('Hari | Mulai | Selesai | Kelas | Mapel\nSelasa | 07.00 | 08.20 | VIII B | Matematika', { kelas: KELAS });
ok(r.rows.length === 1 && r.rows[0].hari === 2 && r.rows[0].mulai === '07:00' && r.rows[0].selesai === '08:20', 'kolom mulai dan selesai terpisah');

r = J.bacaJadwal('07.00-08.00 IPA\nSenin VIII B Matematika\nUpacara bendera', { kelas: KELAS });
ok(r.rows.length === 0 && r.lewat.length === 3, 'baris tanpa jam atau tanpa hari dilewati dengan alasan');
ok(/Hari belum/.test(r.lewat[0].alasan) && /Jam tidak/.test(r.lewat[1].alasan), 'alasan dilewati jelas');

r = J.bacaJadwal('Senin 07.00-08.20 IPA VII A', { mapelBawaan: 'IPA' });
ok(r.rows.length === 1 && r.rows[0].kelas === 'VII A' && r.rows[0].mapel === 'IPA', 'IPA tidak dikira kelas romawi I');

r = J.bacaJadwal('Senin 07.00-08.20 VIII B Matematika\nsenin 07.00-08.20 VIII B Matematika', { kelas: KELAS });
ok(r.rows.length === 1, 'baris kembar digabung');

r = J.bacaJadwal('Senin 09.00-08.00 VIII B', { kelas: KELAS });
ok(r.rows.length === 1 && r.rows[0].catatanBaca.some(x => /setelah/.test(x)) && !J.sahJadwal(r.rows[0]), 'jam terbalik ditandai dan tidak sah');

r = J.bacaJadwal('Jumat 25.00-26.00 VIII B');
ok(r.rows.length === 1 && !J.sahJadwal(r.rows[0]), 'jam di luar 00-23 tidak sah');

r = J.bacaJadwal("Jum'at 13.00-14.20 IX A Matematika", { kelas: KELAS });
ok(r.rows[0]?.hari === 5, "Jum'at terbaca");

r = J.bacaJadwal('Kamis jam ke-1 VIII B');
ok(r.rows.length === 1 && r.rows[0].catatanBaca.some(x => /preset/.test(x)) && !J.sahJadwal(r.rows[0]), 'jam ke tanpa preset ditandai');

ok(J.bacaJadwal('x\n'.repeat(1000)).lewat.length === 400, 'masukan dibatasi 400 baris');

const L = [{ id: 'a', classId: 'k1', hari: 4, mulai: '07:00', selesai: '08:20', kelas: 'VIII B', mapel: 'MTK', ruang: '', catatan: '' }, { id: 'b', classId: null, hari: 4, mulai: '10:00', selesai: '11:20', kelas: 'ix a', mapel: 'MTK', ruang: '', catatan: '' }, { id: 'c', classId: null, hari: 1, mulai: '07:00', selesai: '08:00', kelas: 'IX A', mapel: 'MTK', ruang: '', catatan: '' }];
const kamis = new Date(2026, 11, 17, 9, 0);
ok(J.hariDari(kamis) === 4 && J.hariDari(new Date(2026, 11, 20)) === 7, 'hariDari: Kamis 4, Minggu 7');
ok(J.jadwalHari(L, 4).map(x => x.id).join() === 'a,b', 'jadwal hari Kamis urut jam');
ok(J.status(L[0], kamis) === 'selesai' && J.status(L[1], kamis) === 'nanti' && J.status(L[1], new Date(2026, 11, 17, 10, 30)) === 'berlangsung', 'status jadwal');
ok(J.berikutnya(L, kamis)?.id === 'b' && J.berikutnya(L, new Date(2026, 11, 17, 7, 30))?.id === 'a', 'jadwal berikutnya');
ok(J.untukKelas(L, { id: 'k2', nama: 'IX A' }).map(x => x.id).join() === 'b,c' && J.untukKelas(L, { id: 'k1', nama: 'VIII B' }).length === 1, 'jadwal per kelas lewat id atau nama');
ok(J.jamTeks({ mulai: '07:00', selesai: '08:20' }, PRESET) === 'Jam ke-1 s.d. Jam ke-2 (07.00 - 08.20 WIB)' && J.jamTeks({ mulai: '07:00', selesai: '07:40' }, PRESET) === 'Jam ke-1 (07.00 - 07.40 WIB)' && J.jamTeks({ mulai: '13:00', selesai: '14:00' }, PRESET) === '13.00 - 14.00 WIB', 'teks jam untuk sesi presensi');
ok(J.dariBaris({ id: 'x', class_id: null, hari: 2, jam_mulai: '07:00:00', jam_selesai: '08:20:00', kelas: null, mapel: 'A', ruang: null, catatan: null }).mulai === '07:00', 'baris database dipetakan');

ok(J.hariIso('2026-12-18') === 5 && J.hariIso('x') === 0, 'hariIso: 18 Desember 2026 hari Jumat');
const S = [{ id: 'p', classId: 'k1', hari: 5, mulai: '07:00', selesai: '07:40', kelas: 'VIII B', mapel: '', ruang: '', catatan: '' }, { id: 'q', classId: 'k1', hari: 5, mulai: '10:00', selesai: '10:40', kelas: 'VIII B', mapel: 'Geometri', ruang: '', catatan: '' }];
let sr = J.saranUntuk(S, KELAS[0], '2026-12-18', PRESET, new Date(2026, 11, 18, 9, 0));
ok(sr?.jadwal.id === 'q' && sr.mapel === 'Geometri' && sr.jam === '10.00 - 10.40 WIB', 'saran sesi hari ini memilih jadwal berikutnya');
sr = J.saranUntuk(S, KELAS[0], '2026-12-25', PRESET, new Date(2026, 11, 18, 9, 0));
ok(sr?.jadwal.id === 'p' && sr.mapel === 'Matematika' && sr.jam === 'Jam ke-1 (07.00 - 07.40 WIB)', 'saran tanggal lain memakai jadwal pertama dan mapel kelas');
ok(J.saranUntuk(S, KELAS[1], '2026-12-18', PRESET) === null, 'kelas tanpa jadwal tidak diberi saran');

const outP = path.join(path.dirname(out), 'pg.mjs');
buildSync({ entryPoints: [new URL('../web/src/lib/pengingat.ts', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: outP, external: ['@supabase/supabase-js'], logLevel: 'silent' });
const P = await import(pathToFileURL(outP).href);
const isiTautan = (u) => JSON.parse(Buffer.from(new URL(u.replace(/^intent:/, 'https:')).searchParams.get('d'), 'base64url').toString('utf8'));
const jw = (x) => ({ id: 'rahasia', classId: 'kelas-rahasia', hari: 1, mulai: '07:00', selesai: '07:40', kelas: 'X A', mapel: 'Fisika', ruang: 'R.1', catatan: 'catatan pribadi', ...x });
const tp = P.tautanPengingat([jw({ hari: 5, mapel: 'Bahasa Jepang 日本語 é ✓' }), jw({})]), ip = isiTautan(tp);
ok(/^intent:\/\/reminder\?d=[A-Za-z0-9_-]+#Intent;scheme=hadirguru;package=com\.rutusdev\.edu\.hadir;end$/.test(tp), 'pengingat: bentuk tautan intent dan base64url tepat');
ok(ip.v === 1 && JSON.stringify(ip.j) === JSON.stringify([[1, '07:00', 'X A', 'Fisika', 'R.1'], [5, '07:00', 'X A', 'Bahasa Jepang 日本語 é ✓', 'R.1']]), 'pengingat: hanya hari, jam mulai, kelas, mapel, ruang; UTF-8 utuh');
ok(isiTautan(P.tautanPengingat(Array.from({ length: 130 }, () => jw({})))).j.length === 100, 'pengingat: paling banyak 100 baris');
ok(isiTautan(P.tautanPengingat([jw({ hari: 9 }), jw({ mulai: '' }), jw({})])).j.length === 1, 'pengingat: baris tidak sah tidak dikirim');
const penuh = P.tautanPengingat(Array.from({ length: 100 }, () => jw({ kelas: '日'.repeat(60), mapel: '日'.repeat(120), ruang: '日'.repeat(60) })));
ok(new URL(penuh.replace(/^intent:/, 'https:')).searchParams.get('d').length <= 120000, 'pengingat: data terpanjang masih di bawah batas aplikasi Android');
ok(isiTautan(P.tautanPengingat([jw({ kelas: ' ' })])).j[0][2] === 'Tanpa nama kelas', 'pengingat: kelas kosong tetap terkirim dengan nama pengganti');
ok(P.TAUTAN_MATIKAN === 'intent://reminder?a=mati#Intent;scheme=hadirguru;package=com.rutusdev.edu.hadir;end', 'pengingat: tautan matikan tanpa data jadwal');
console.log(`JADWAL: ${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
