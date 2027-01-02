import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let gagal = 0;
const ok = (c, m, x) => { console.log((c ? 'PASS ' : 'FAIL ') + m + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x).slice(0, 400))); if (!c) gagal++; };
const akar = resolve(import.meta.dirname, '../web/src/perangkat-ajar/rpp'), dir = mkdtempSync(join(tmpdir(), 'standar-'));
await build({ stdin: { contents: `export * from '${akar}/utils/standarProses';export * from '${akar}/utils/excelParser';export {generatePerangkatAjarFromRpp,pisahKemitraan} from '${akar}/utils/atpAndModulGenerator';export {DEFAULT_SCHOOL_IDENTITY} from '${akar}/utils/sampleData';export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';export {PrintableDocument} from '${akar}/components/PrintableDocument';export * as XLSX from 'xlsx';`, resolveDir: akar, loader: 'tsx' }, bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', outfile: join(dir, 'u.mjs'), logLevel: 'error', loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl' }, banner: { js: `import{createRequire as r}from'module';const require=r(import.meta.url);` } });
globalThis.window ??= { localStorage: { getItem: () => null, setItem() {} } };
const S = await import(join(dir, 'u.mjs'));

const SMK = { ...S.DEFAULT_SCHOOL_IDENTITY, jenjang: 'SMK', kategoriMapel: 'kejuruan', schoolName: 'SMK Uji', namaGuru: 'Guru Uji' };
const SMP = { ...SMK, jenjang: 'SMP', schoolName: 'SMP Uji', kategoriMapel: 'umum' };
const H = S.RPP_TEMPLATE_HEADERS;
ok(H.length === S.RPP_TEMPLATE_WIDTHS.length, 'jumlah lebar sama dengan jumlah kolom', [H.length, S.RPP_TEMPLATE_WIDTHS.length]);
const isi = {
  'No / Unit': 1, Elemen: 'Bilangan', CP: 'Capaian uji', 'ATP / TP': '1. Murid menjelaskan pecahan (Memahami)\n2. Murid menghitung diskon (Mengaplikasi)\n3. Murid mengevaluasi cara belajarnya (Merefleksi)', 'Tahapan Alur': 'Tahap 1: a', 'Lingkup Materi Pokok': 'Pecahan', 'Alokasi Waktu (JP)': 4, Fase: 'D', Kelas: 'VII', Semester: 1,
  'Kemitraan & Orang Tua': 'Mitra: Koperasi sekolah. Peran Ortu: Mendampingi belanja. Rekan Guru: Guru IPS memberi data harga.',
  'Sintaks Inti 1 (Memahami & Eksplorasi)': 'ISI MEMAHAMI', 'Sintaks Inti 2 (Mengaplikasi)': 'ISI MENGAPLIKASI', 'Sintaks Inti 3 (Merefleksi)': 'ISI MEREFLEKSI',
  'Pemanfaatan Digital': 'Kalkulator HP', 'Kondisi Kelas': 'KELAS RAMAI', 'Lingkungan Belajar': 'Ruang Fisik: kelas',
  'Saling Memuliakan': 'Olah Pikir: PIKIR-X.\nOlah Hati: HATI-X\nOlah Rasa: RASA-X\nOlah Raga: RAGA-X', 'Suasana Belajar': 'Inklusif: INKLUSIF-X', 'Peran Guru': 'Keteladanan: TELADAN-X Pendampingan: bukan label di tengah. Fasilitasi: FASILITASI-X',
  'Pemanfaatan Nondigital': 'Kertas lipat\nPenggaris', 'Kaitan PKL (SMK)': 'PKL-X', 'Keselarasan Asesmen': 'TP 1 | Tes tertulis | INSTRUMEN-X\nTP 2 | Proyek | Rubrik diskon',
};
const baca = (kepala, data) => S.parseWorksheetRows([kepala, kepala.map((k) => data[k] ?? '')]).rppRows;
const [b] = baca(H, isi);
ok(b.sintaksInti1 === 'ISI MEMAHAMI' && b.sintaksInti2 === 'ISI MENGAPLIKASI' && b.sintaksInti3 === 'ISI MEREFLEKSI', 'tiga kolom inti terbaca terpisah', b);
ok(b.pemanfaatanNondigital.startsWith('Kertas') && b.lingkunganDigital === 'Kalkulator HP' && b.kondisiKelas === 'KELAS RAMAI' && /VII/.test(b.kelas) && b.lingkunganBelajar.includes('kelas'), 'kolom baru tidak menimpa kolom lama', b);
ok(['salingMemuliakan', 'suasanaBelajar', 'peranGuru', 'kaitanPkl', 'keselarasanAsesmen'].every((k) => b[k]), 'semua kolom baru terbaca', b);

const buat = (baris, id) => S.generatePerangkatAjarFromRpp(baris, id).modulAjarList;
const teks = (modul, id, mode = 'modul_selected') => S.renderToStaticMarkup(S.createElement(S.PrintableDocument, { identity: id, atpList: [], modulAjarList: modul, selectedModulIndex: 0, documentMode: mode, watermarkOpacity: 0, templat: 'standar' })).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const baru = buat([b], SMK), t = teks(baru, SMK);
ok(t.indexOf('a. Memahami') < t.indexOf('ISI MEMAHAMI') && t.indexOf('b. Mengaplikasi') < t.indexOf('ISI MENGAPLIKASI') && t.indexOf('ISI MENGAPLIKASI') < t.indexOf('c. Merefleksi') && t.indexOf('c. Merefleksi') < t.indexOf('ISI MEREFLEKSI'), 'cetak: Memahami, Mengaplikasi, Merefleksi berurutan');
ok(['PIKIR-X', 'HATI-X', 'RASA-X', 'RAGA-X', 'INKLUSIF-X', 'TELADAN-X', 'FASILITASI-X', 'PKL-X', 'INSTRUMEN-X', 'Kertas lipat', 'Guru IPS memberi data harga', 'Kalkulator HP'].every((x) => t.includes(x)), 'cetak memuat semua isian guru', t.slice(t.indexOf('f. Saling'), t.indexOf('f. Saling') + 900));
ok(t.includes('Aman dan Nyaman') && t.includes('Bakat dan Minat'), 'bagian berlabel yang kosong dilengkapi otomatis');
ok(S.JURNAL_REFLEKSI.every((x) => t.includes(x)), 'jurnal refleksi murid memuat proses, hasil, dan rencana');
const kem = S.pisahKemitraan(isi['Kemitraan & Orang Tua']);
ok(kem.mitra === 'Koperasi sekolah' && /^Mendampingi belanja/.test(kem.ortu) && !/Guru/.test(kem.ortu) && /^Guru IPS/.test(kem.rekan), 'mitra, orang tua, rekan guru terpisah', kem);
ok(S.pisahKemitraan('Mitra: PT Uji. Peran Orang Tua/Wali: Memantau.').ortu === 'Memantau.' && S.pisahKemitraan('Koperasi').mitra === 'Koperasi' && S.pisahKemitraan('Peran Ortu: A').mitra === '', 'bentuk kemitraan lama tetap terbaca');

const BARU = ['Sintaks Inti 3 (Merefleksi)', 'Saling Memuliakan', 'Suasana Belajar', 'Peran Guru', 'Pemanfaatan Nondigital', 'Kaitan PKL (SMK)', 'Keselarasan Asesmen'];
const kepalaLama = H.filter((x) => !BARU.includes(x)).map((x) => (x === 'Sintaks Inti 2 (Mengaplikasi)' ? 'Sintaks Inti 2 (Mengaplikasi & Merefleksi)' : x));
const [l] = baca(kepalaLama, { ...isi, 'Sintaks Inti 2 (Mengaplikasi & Merefleksi)': 'INTI DUA LAMA', 'Kemitraan & Orang Tua': 'Mitra: Koperasi. Peran Ortu: Mendampingi.' });
ok(l.sintaksInti2 === 'INTI DUA LAMA' && !l.sintaksInti3, 'Excel lama: Sintaks Inti 2 tetap terbaca', l);
const lama = buat([l], SMP), tl = teks(lama, SMP);
ok(tl.includes('INTI DUA LAMA') && tl.includes('rencana belajar mandiri') && tl.includes('f. Saling Memuliakan') && tl.includes('h. Peran Guru') && tl.includes('Rekan Guru') && !/undefined|\[object/.test(tl), 'Excel lama tetap tercetak lengkap');
ok(!/\bPKL\b/.test(tl), 'selain SMK tidak memuat PKL');
ok(teks(buat([l], SMK), SMK).includes('i. Kaitan dengan PKL'), 'SMK mendapat kaitan PKL otomatis');
const selaras = S.barisSelaras(lama[0].rppFormat);
ok(selaras.length === 3 && new Set(selaras.map((x) => x.teknik)).size === 3, 'tanpa isian: tiga TP mendapat tiga teknik asesmen', selaras);

const simpan = JSON.parse(JSON.stringify(baru));
const inti = simpan[0].rppFormat.pengalamanBelajar.kegiatanInti;
inti.memahamiBermaknaMenggembirakan.instruksiGuru = '[Memahami - Langkah 1: A]\nAA\n\n[Mengaplikasi - Langkah 2: B]\nBB';
inti.merefleksiBerkesadaranBermakna.instruksiAplikasi = '[Merefleksi - Langkah 3: C] CC';
delete inti.merefleksi;
const tiga = S.tigaPengalaman(inti);
ok(/AA$/.test(tiga.memahami) && /BB$/.test(tiga.mengaplikasi) && /CC$/.test(tiga.merefleksi), 'RPP tersimpan dengan format lama dibagi ke tiga tahap', tiga);

const ekspor = S.bangunBarisData(baru, SMK, []);
const baris = Array.isArray(ekspor[0]) ? ekspor.at(-1) : Object.values(ekspor.at(-1));
ok(baris.length === H.length, 'baris ekspor sejajar dengan kolom', [baris.length, H.length]);
const [ulang] = S.parseWorksheetRows([H, baris]).rppRows;
const t2 = teks(buat([ulang], SMK), SMK);
ok(['ISI MENGAPLIKASI', 'ISI MEREFLEKSI', 'PIKIR-X', 'INKLUSIF-X', 'FASILITASI-X', 'PKL-X', 'INSTRUMEN-X', 'Guru IPS memberi data harga'].every((x) => t2.includes(x)), 'ekspor lalu impor: isi baru tetap utuh', ulang);

const tp = teks(baru, SMK, 'penilaian_proses');
ok(['REFLEKSI DIRI GURU', 'OLEH SESAMA GURU', 'OLEH KEPALA SEKOLAH', 'SURVEI REFLEKSI MURID', 'Pasal 15', 'Pasal 17', 'Pasal 18', 'Pasal 19'].every((x) => tp.includes(x)) && !tp.includes('ISI MEMAHAMI'), 'lembar penilaian proses: empat lembar, tanpa isi RPP');
ok(!t.includes('SURVEI REFLEKSI MURID'), 'lembar penilaian proses tidak ikut di RPP');
ok(!S.pecahLabel('<b>x</b>', S.LABEL_PERAN).Fasilitasi && !S.renderToStaticMarkup(S.createElement(S.PrintableDocument, { identity: SMK, atpList: [], modulAjarList: buat([{ ...b, kaitanPkl: '<img src=x onerror=1>' }], SMK), selectedModulIndex: 0, documentMode: 'modul_selected' })).includes('<img src=x'), 'isian guru tidak menjadi HTML');
rmSync(dir, { recursive: true, force: true });
console.log(gagal ? `GAGAL ${gagal}` : 'SEMUA LULUS'); process.exit(gagal ? 1 : 0);
