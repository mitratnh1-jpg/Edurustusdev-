import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let gagal = 0;
const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x).slice(0, 300))); if (!c) gagal++; };
const akar = resolve(import.meta.dirname, '../web/src/perangkat-ajar'), dir = mkdtempSync(join(tmpdir(), 'suntingan-'));
await build({ stdin: { contents: `export * from '${akar}/workflow/suntingan';export {buildUnits} from '${akar}/workflow/bridge';export {DEFAULT_SCHOOL_IDENTITY} from '${akar}/rpp/utils/sampleData';export {parseWorksheetRows} from '${akar}/rpp/utils/excelParser';`, resolveDir: akar, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'u.mjs'), logLevel: 'error', banner: { js: "import { createRequire } from 'module';const require=createRequire(import.meta.url);" } });
const S = await import(join(dir, 'u.mjs'));

const ident = { ...S.DEFAULT_SCHOOL_IDENTITY, jenjang: 'SMP', schoolName: 'SMP Uji', namaGuru: 'Guru Lama', mataPelajaran: 'Matematika', kelas: 'VII', fase: 'D' };
const baris = (materi, n) => ({ no: n, elemen: 'Bilangan', capaianPembelajaran: 'CP ' + n, tujuanPembelajaran: '1. TP satu\n2. TP dua', alurPembelajaran: 'Tahap 1: a, Tahap 2: b', materi, jp: 6, fase: 'D', kelas: 'VII', semester: '1 (Ganjil)', sintaksInti1: 'Inti satu ' + n, sintaksPendahuluan: '1. Salam\n2. Doa' });
const rows = S.beriKunci([baris('Pecahan', 1), baris('Pecahan', 2), baris('Aljabar', 3)]);
ok(rows[0].kunci === 'pecahan' && rows[1].kunci !== 'pecahan' && rows[2].kunci === 'aljabar', 'data lama memakai kunci judul; judul kembar mendapat kunci sendiri', rows.map(r => r.kunci));
const lama = { mode: 'rpp', rawRows: S.cpDariRpp(rows), rppRows: rows, identity: ident };
const sunting = p => { const m = p.modulAjarList[0].rppFormat; m.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru = 'SUNTINGAN GURU'; m.asesmen = { ...m.asesmen, catatanUji: 'x' }; return p; };
const kini = sunting(JSON.parse(JSON.stringify(S.susun(lama))));
const inti = p => p.modulAjarList[0].rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru;

let r = S.susunUlang(kini, lama, { ...lama, identity: { ...ident, namaGuru: 'Guru Baru', mataPelajaran: 'IPA', tahunPelajaran: '2030/2031' } });
ok(inti(r) === 'SUNTINGAN GURU' && r.modulAjarList[0].rppFormat.asesmen.catatanUji === 'x', 'identitas diganti: suntingan tetap ada');
ok(r.modulAjarList[0].identity.namaGuru === 'Guru Baru' && r.modulAjarList[0].rppFormat.identitasTabel.mataPelajaran === 'IPA' && /2030\/2031/.test(r.modulAjarList[0].rppFormat.identitasTabel.semesterTahunPelajaran), 'identitas diganti: tabel identitas ikut berubah');

let b = rows.map((x, i) => (i === 1 ? { ...x, sintaksInti1: 'Inti dari tabel' } : x));
r = S.susunUlang(kini, lama, { ...lama, rppRows: b, rawRows: S.cpDariRpp(b) });
ok(inti(r) === 'SUNTINGAN GURU' && JSON.stringify(r.modulAjarList[1]).includes('Inti dari tabel'), 'sel unit 2 diubah: suntingan unit 1 tetap, unit 2 berubah');
b = rows.map((x, i) => (i === 0 ? { ...x, sintaksInti1: 'Tabel menang' } : x));
r = S.susunUlang(kini, lama, { ...lama, rppRows: b, rawRows: S.cpDariRpp(b) });
ok(JSON.stringify(r.modulAjarList[0]).includes('Tabel menang'), 'sel yang sama diubah lewat tabel: isi tabel terbaru dipakai');
b = rows.map((x, i) => (i === 0 ? { ...x, materi: 'Pecahan Biasa' } : x));
r = S.susunUlang(kini, lama, { ...lama, rppRows: b, rawRows: S.cpDariRpp(b) });
let u = S.buildUnits(r.atpList, r.modulAjarList);
ok(inti(r) === 'SUNTINGAN GURU' && u[0].judul === 'Pecahan Biasa' && u[0].key === 'pecahan', 'judul diganti: suntingan dan kunci slide tetap', u[0].key);
ok(new Set(u.map(x => x.key)).size === 3, 'dua unit berjudul sama tidak berbagi slide');
b = rows.slice(1);
r = S.susunUlang(S.susun(lama), lama, { ...lama, rppRows: b, rawRows: S.cpDariRpp(b) }); u = S.buildUnits(r.atpList, r.modulAjarList);
ok(u.length === 2 && u[1].key === 'aljabar' && u[1].judul === 'Aljabar' && u[1].nomor === 2, 'hapus unit: unit lain tetap dengan kuncinya sendiri');

const lewatCp = S.rppDariCp(S.cpDariRpp(rows).map((c, i) => (i === 2 ? { ...c, elemen: 'Aljabar Baru' } : c)), rows);
ok(lewatCp[2].elemen === 'Aljabar Baru' && lewatCp[2].sintaksInti1 === 'Inti satu 3' && lewatCp.length === 3, 'mengubah tab CP tidak membuang kolom RPP');
const cp = { mode: 'cp', rawRows: S.beriKunci(rows.map(({ kunci, ...x }) => x)), identity: ident };
ok(S.susunUlang(null, cp, { ...cp, identity: { ...ident, namaGuru: 'B' } }) === null, 'data CP tanpa suntingan tetap dihitung langsung');
r = S.susunUlang(sunting(JSON.parse(JSON.stringify(S.susun(cp)))), cp, { ...cp, identity: { ...ident, mataPelajaran: 'IPS' } });
ok(inti(r) === 'SUNTINGAN GURU' && r.modulAjarList[0].rppFormat.identitasTabel.mataPelajaran === 'IPS', 'data CP yang disunting ikut memakai mata pelajaran baru');
ok(S.beriKunci([{ materi: 'Aljabar' }], { acuan: rows })[0].kunci === 'aljabar' && S.beriKunci([{ materi: 'Aljabar' }], { akhiran: 'IPA VIII' })[0].kunci === 'aljabar|ipa viii', 'unggah ulang memakai slide lama; mapel atau kelas lain mendapat slide dan tautan sendiri');

const tolak = a => { try { S.parseWorksheetRows(a); return ''; } catch (e) { return e.message; } };
ok(/tidak memuat kolom rencana/.test(tolak([['No', 'Nama Murid', 'NISN', 'JK'], [1, 'Murid A', '1', 'L'], [2, 'Murid B', '2', 'P']])), 'daftar murid ditolak sebagai rencana', tolak([['No', 'Nama Murid', 'NISN', 'JK'], [1, 'Murid A', '1', 'L']]));
ok(S.parseWorksheetRows([['No', 'Elemen', 'Capaian Pembelajaran', 'Lingkup Materi Pokok', 'JP'], [1, 'Bilangan', 'CP', 'Pecahan', 4]]).cpRows.length === 1, 'tabel CP yang sah tetap diterima');
rmSync(dir, { recursive: true, force: true });
console.log(gagal ? `GAGAL ${gagal}` : 'SEMUA LULUS'); process.exit(gagal ? 1 : 0);
