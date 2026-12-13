// Uji Instructional Design Studio (Lesson Planner): prompt, peta konsep, validator, impor/ekspor JSON.
// Jalankan: node tests/lesson-planner.mjs   (memakai esbuild bawaan Vite untuk memuat modul TypeScript)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';

const M = fileURLToPath(new URL('../web/src/perangkat-ajar/materi/', import.meta.url));
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lp-')), 'lp.mjs');
buildSync({
  stdin: {
    contents: `export * from './data/presets'; export * from './utils/promptGenerator'; export * from './utils/rancangan';`,
    resolveDir: M,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: out,
  logLevel: 'silent',
});
const L = await import(pathToFileURL(out).href);

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

// Data lama tanpa field baru tetap valid
const lama = L.generatePromptInduk(L.BLANK_FORM_DATA);
ok(lama.includes('3b. KONTEKS DAN PERMASALAHAN NYATA') && lama.includes('3c. PETA KONSEP DAN STRUKTUR MATERI'), 'prompt memuat bagian konteks dan peta konsep');
ok(lama.includes('Tahap 0 (peta konsep, WAJIB dan berhenti di sini)'), 'tanpa peta: AI wajib berhenti untuk persetujuan');
ok(lama.includes('EMPAT bagian ini'), 'struktur empat bagian slide tetap');
ok(lama.includes('LEARNING PROGRESSION'), 'prompt memuat jalur kompetensi');

// Peta lengkap dan disetujui
const k1 = L.konsepBaru('Gaya gesek ban dan jalan basah');
Object.assign(k1, { deskripsi: 'Gaya gesek menentukan jarak berhenti.', subKonsep: ['gaya normal'], contoh: ['jarak berhenti kering dan basah'], penerapan: 'memeriksa ban', miskonsepsi: ['rem pasti blong'], indikator: ['menjelaskan pengaruh gesek'] });
const k2 = L.konsepBaru('Komponen sistem rem');
Object.assign(k2, { deskripsi: 'Kampas, cakram, kaliper.', subKonsep: ['kampas'], prasyarat: ['gaya gesek'], relasi: [{ targetId: k1.id, jenis: 'pengembangan' }] });
const t1 = L.tujuanBaru('Murid menyusun lembar pemeriksaan rem');
Object.assign(t1, { tindakanTeramati: 'menyusun lembar pemeriksaan', kriteria: ['4 dari 5 komponen'], buktiBelajar: 'lembar pemeriksaan terisi' });
k1.tujuanIds = [t1.id];
const peta = { ...L.petaKosong(), masalahUtama: 'Mengapa jarak pengereman lebih panjang di jalan basah?', capaianAkhir: 'Murid mampu menyusun prosedur pemeriksaan rem.', konsep: [k1, k2], tujuan: [t1], disetujui: true };
const data = {
  ...L.INITIAL_FORM_DATA,
  petaKonsep: peta,
  pemetaanAktivitas: [{
    aktivitasId: 'studi kasus singkat',
    tujuanIds: [t1.id],
    konsepIds: [k1.id],
    buktiBelajar: 'lembar analisis kasus',
    asesmen: 'rubrik ketepatan identifikasi ciri phishing',
    alokasiMenit: 20,
  }],
};
const p = L.generatePromptInduk(data);
ok(p.includes('Gaya gesek ban dan jalan basah') && p.includes('SUDAH DIPERIKSA DAN DISETUJUI'), 'konsep dan status persetujuan masuk prompt');
ok(p.includes('conceptId'), 'conceptId diwajibkan pada slide dan soal');
ok(p.includes('PEMETAAN AKTIVITAS') && p.includes('lembar analisis kasus'), 'pemetaan aktivitas masuk prompt secara eksplisit');
ok(p.includes('terdeteksi SMK') || L.deteksiJenjang(data) === undefined, 'adaptasi jenjang');

// Validator
const v = L.validasiRancangan(data);
ok(v.indikator.length === 8, 'delapan indikator');
ok(v.indikator.find((i) => i.kode === 'slide').skor === null, 'kesesuaian slide belum dinilai tanpa slide');
const v2 = L.validasiRancangan(data, [{ id: 's1', judul: 'Gaya gesek', conceptId: k1.id }, { id: 's2', judul: 'Lain' }]);
ok(v2.indikator.find((i) => i.kode === 'slide').rekomendasi.length > 0, 'slide tanpa konsep diberi saran');
ok(Array.isArray(v.hambatanWajib) && typeof v.wajibLulus === 'boolean' && ['belum-siap', 'perlu-revisi', 'siap-review', 'disetujui'].includes(v.status), 'validasi memiliki hard gate dan status bertingkat');
const kosong = L.validasiRancangan(L.BLANK_FORM_DATA);
ok(kosong.skor < 40 && kosong.rekomendasi.length > 3, 'form kosong: skor rendah dan banyak saran');
ok(kosong.wajibLulus === false && kosong.hambatanWajib.length > 0 && kosong.status === 'belum-siap', 'form kosong tidak dapat lolos hanya karena skor');

// Operasi peta
const h = L.hapusKonsep(peta, k2.id);
ok(h.konsep.length === 1 && h.disetujui === false, 'hapus konsep mencabut persetujuan');
ok(L.urutanBelajar(peta).length === 2, 'urutan belajar tidak menghilangkan konsep');

// Prasyarat ID, urutan topologis, siklus, dan kesiapan approval berbasis revisi
const a = L.konsepBaru('A');
const b = L.konsepBaru('B');
const c = L.konsepBaru('C');
b.prasyaratIds = [a.id]; c.prasyaratIds = [b.id];
const topo = { ...L.petaKosong(), masalahUtama: 'masalah cukup jelas', konsep: [c, a, b], tujuan: [t1] };
ok(L.urutanBelajar(topo).map((x) => x.judul).join('>') === 'A>B>C', 'prasyarat ID menghasilkan urutan A ke B ke C');
const siklus = { ...topo, konsep: [{ ...a, prasyaratIds: [c.id] }, b, { ...c, prasyaratIds: [b.id] }] };
ok(L.analisisUrutanBelajar(siklus).siklus.length > 0, 'siklus prasyarat dilaporkan');
ok(!L.petaSiap({ ...data, petaKonsep: topo }), 'peta struktural belum disetujui ditolak');
const approved = { ...topo, approval: { status: 'approved', currentRevision: 2, approvedRevision: 2 }, disetujui: true };
ok(L.petaSiap({ ...data, petaKonsep: approved }), 'peta dengan approval revisi aktif siap');
ok(!L.petaSiap({ ...data, petaKonsep: { ...approved, approval: { ...approved.approval, currentRevision: 3 } } }), 'perubahan revisi setelah approval ditolak');
const migrated = L.normalisasiPeta({ ...topo, konsep: [{ ...a }, { ...b, prasyarat: ['A'] }, c], disetujui: true });
ok(migrated.approval.status === 'approved' && migrated.konsep[1].prasyaratIds.includes(a.id), 'migrasi data lama mempertahankan approval dan memetakan nama prasyarat');
const sn = L.sinkronSlideIds(peta, [{ id: 's1', conceptId: k1.id }]);
ok(sn.konsep[0].slideIds[0] === 's1' && L.sinkronSlideIds(sn, [{ id: 's1', conceptId: k1.id }]) === sn, 'slideIds sinkron dan idempoten');

// Ekspor dan impor JSON
const im = L.imporRancangan(L.eksporRancangan(data));
ok(im.ok && im.patch.petaKonsep.konsep.length === 2 && im.patch.learningProgression && im.patch.pemetaanAktivitas[0].buktiBelajar === 'lembar analisis kasus', 'roundtrip mempertahankan progression dan pemetaan aktivitas');
ok(!L.imporRancangan('{rusak').ok && !L.imporRancangan('{"jenis":"lain"}').ok, 'JSON rusak atau jenis salah ditolak');
const salah = L.imporRancangan(JSON.stringify({ jenis: 'rutusdev-rancangan-pembelajaran', versi: 1, petaKonsep: { konsep: [{ id: 1, judul: { x: 1 }, relasi: 'x', prasyarat: [1, 'a'] }] } }));
ok(salah.ok && salah.patch.petaKonsep.konsep[0].prasyarat.length === 1, 'tipe data yang salah dinormalkan');

process.exit(fail ? 1 : 0);
