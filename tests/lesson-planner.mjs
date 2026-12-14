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
    contents: `export * from './data/presets'; export * from './utils/promptGenerator'; export * from './utils/rancangan'; export * from './utils/wave3'; export * from './utils/contextEngine'; export * from './utils/poinSlide'; export * from './utils/soalLatihan'; export * from './utils/materiHtml';`,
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
const peta = { ...L.petaKosong(), masalahUtama: 'Mengapa jarak pengereman lebih panjang di jalan basah?', capaianAkhir: 'Murid mampu menyusun prosedur pemeriksaan rem.', konsep: [k1, k2], tujuan: [t1], disetujui: true, approval: { status: 'approved', currentRevision: 1, approvedRevision: 1 } };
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
ok(p.includes('conceptIds'), 'pemetaan multi-konsep diwajibkan pada slide dan soal');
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
ok(h.approval?.status === 'revision-required' && h.approval.currentRevision > (peta.approval?.currentRevision || 1), 'hapus konsep menaikkan revisi dan membatalkan approval');
ok(!L.normalisasiPeta({ ...peta, disetujui: true, approval: { status: 'revision-required', currentRevision: 3, approvedRevision: 2 } }).disetujui, 'approval eksplisit yang kedaluwarsa mengalahkan flag legacy disetujui');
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
const dep = L.konsepBaru('Dampak siklus'); dep.prasyaratIds = [a.id];
const graphCycle = { ...topo, konsep: [{ ...a, prasyaratIds: [b.id] }, { ...b, prasyaratIds: [a.id] }, dep] };
const graphAnalysis = L.analisisUrutanBelajar(graphCycle);
ok(graphAnalysis.siklus.length === 1 && graphAnalysis.siklus[0].length === 2, 'SCC hanya menandai anggota siklus, bukan simpul yang terdampak');
ok(!L.petaSiap({ ...data, petaKonsep: topo }), 'peta struktural belum disetujui ditolak');
const approved = { ...topo, approval: { status: 'approved', currentRevision: 2, approvedRevision: 2 }, disetujui: true };
ok(L.petaSiap({ ...data, petaKonsep: approved }), 'peta dengan approval revisi aktif siap');
ok(!L.petaSiap({ ...data, petaKonsep: { ...approved, approval: { ...approved.approval, currentRevision: 3 } } }), 'perubahan revisi setelah approval ditolak');
const { approval: _legacyApproval, ...legacyTopo } = topo;
const migrated = L.normalisasiPeta({ ...legacyTopo, konsep: [{ ...a }, { ...b, prasyarat: ['A'] }, c], disetujui: true });
ok(migrated.approval.status === 'approved' && migrated.konsep[1].prasyaratIds.includes(a.id), 'migrasi data lama mempertahankan approval dan memetakan nama prasyarat');
const sn = L.sinkronSlideIds(peta, [{ id: 's1', conceptIds: [k1.id, k2.id] }]);
ok(sn.konsep[0].slideIds[0] === 's1' && sn.konsep[1].slideIds[0] === 's1' && L.sinkronSlideIds(sn, [{ id: 's1', conceptIds: [k1.id, k2.id] }]) === sn, 'slideIds multi-konsep sinkron dan idempoten');
ok(L.deteksiJenjang({ jenjangKelasFase: 'Fase E Kelas X', sekolahJurusanKelompok: '' }) === 'SMA' && L.deteksiJenjang({ jenjangKelasFase: 'Fase F Kelas XII', sekolahJurusanKelompok: 'SMK Teknik Otomotif' }) === 'SMK', 'Fase E dan F terdeteksi sesuai jalur umum/vokasi');

// Ekspor dan impor JSON
const dataWithRefs = { ...data, petaKonsep: { ...peta, sumberRujukan: [{ id: 'src1', judul: 'Panduan resmi', penulis: 'Kementerian', tahun: '2025', penerbit: 'Kementerian', url: 'https://example.org', jenis: 'dokumen-resmi', statusVerifikasi: 'diperiksa-guru', catatan: 'Bab 2' }], konsep: [{ ...k1, subKonsepNodes: [{ id: 'sub1', judul: 'Gaya normal', deskripsi: 'Gaya tegak lurus bidang', indikator: ['mengidentifikasi'], contoh: ['permukaan jalan'], }] }, k2] } };
const im = L.imporRancangan(L.eksporRancangan(dataWithRefs));
ok(im.ok && im.patch.petaKonsep.konsep.length === 2 && im.patch.learningProgression && im.patch.pemetaanAktivitas[0].buktiBelajar === 'lembar analisis kasus', 'roundtrip mempertahankan progression dan pemetaan aktivitas');
ok(im.patch.petaKonsep.sumberRujukan?.[0]?.url === 'https://example.org' && im.patch.petaKonsep.konsep[0].subKonsepNodes?.[0]?.id === 'sub1', 'roundtrip mempertahankan sumber rujukan dan subkonsep terstruktur');
const assess = { ...data, butirAsesmen: [{ id: 'q1', pertanyaan: 'Analisis jarak pengereman', jenis: 'uraian', conceptIds: [k1.id], objectiveIds: [t1.id], levelKognitif: 'C4', kesulitan: 'sedang', kunciAtauKriteria: 'menyebut faktor gesek dan bukti', pembahasan: 'Gesekan memengaruhi jarak pengereman.' }] };
const va = L.validasiRancangan(assess);
ok(va.indikator.find(x => x.kode === 'asesmen').skor > L.validasiRancangan(data).indikator.find(x => x.kode === 'asesmen').skor, 'metadata butir asesmen menaikkan keterlacakan asesmen');
const ai = L.imporRancangan(L.eksporRancangan(assess));
ok(ai.ok && ai.patch.butirAsesmen?.[0]?.objectiveIds[0] === t1.id, 'roundtrip mempertahankan metadata butir asesmen');
ok(!L.imporRancangan('{rusak').ok && !L.imporRancangan('{"jenis":"lain"}').ok, 'JSON rusak atau jenis salah ditolak');
ok(!L.imporRancangan(' '.repeat(2 * 1024 * 1024 + 1)).ok, 'impor di atas 2 MB ditolak');
const duplicate = { jenis: 'rutusdev-rancangan-pembelajaran', versi: 1, petaKonsep: { konsep: [{ id: 'dup' }, { id: 'dup' }], tujuan: [] } };
ok(!L.imporRancangan(JSON.stringify(duplicate)).ok, 'ID konsep duplikat ditolak');
const dangling = { jenis: 'rutusdev-rancangan-pembelajaran', versi: 1, petaKonsep: { konsep: [{ id: 'k1', prasyaratIds: ['missing'] }], tujuan: [] } };
ok(!L.imporRancangan(JSON.stringify(dangling)).ok, 'referensi prasyarat menggantung ditolak');
const danglingAssessment = { jenis: 'rutusdev-rancangan-pembelajaran', versi: 2, petaKonsep: { konsep: [{ id: 'k' }], tujuan: [{ id: 't' }] }, butirAsesmen: [{ id: 'q', pertanyaan: 'Q', conceptIds: ['x'], objectiveIds: ['t'] }] };
ok(!L.imporRancangan(JSON.stringify(danglingAssessment)).ok, 'referensi butir asesmen yang menggantung ditolak');
const duplicateSource = { jenis: 'rutusdev-rancangan-pembelajaran', versi: 3, petaKonsep: { konsep: [], tujuan: [], sumberRujukan: [{ id: 's1' }, { id: 's1' }] } };
ok(!L.imporRancangan(JSON.stringify(duplicateSource)).ok, 'ID sumber rujukan duplikat ditolak');
const unsafeSource = { jenis: 'rutusdev-rancangan-pembelajaran', versi: 3, petaKonsep: { konsep: [], tujuan: [], sumberRujukan: [{ id: 's1', url: 'javascript:alert(1)' }] } };
ok(!L.imporRancangan(JSON.stringify(unsafeSource)).ok, 'URL sumber dengan skema non-web ditolak');
ok(!L.imporRancangan(JSON.stringify({ jenis: 'rutusdev-rancangan-pembelajaran', versi: 99 })).ok, 'versi masa depan ditolak');
const salah = L.imporRancangan(JSON.stringify({ jenis: 'rutusdev-rancangan-pembelajaran', versi: 1, petaKonsep: { konsep: [{ id: 1, judul: { x: 1 }, relasi: 'x', prasyarat: [1, 'a'] }] } }));
ok(salah.ok && salah.patch.petaKonsep.konsep[0].prasyarat.length === 1, 'tipe data yang salah dinormalkan');

// Pemeriksaan regresi sanitasi: iframe harus dibatasi domain dan sandbox dipaksakan oleh sanitizer.
const sanitizer = fs.readFileSync(path.resolve(M, 'utils/sanitizeHtml.ts'), 'utf8');
ok(sanitizer.includes("candidate.startsWith('//')") && sanitizer.includes("clean.setAttribute('sandbox'") && sanitizer.includes('isAllowedFrameUrl'), 'sanitizer menolak protocol-relative URL dan memaksa sandbox iframe');


// Gelombang 3: job sheet, rekomendasi tindak lanjut, dan pemeriksaan slide.
const w3job = L.jobSheetAwal({ ...L.BLANK_FORM_DATA, topikMateri: 'Sistem Rem' });
ok(w3job.judul.includes('Sistem Rem') && w3job.k3.length > 0, 'template job sheet memuat topik dan pengingat K3');
const follow = L.buatRencanaTindakLanjut({ ...data, petaKonsep: peta }, { [t1.id]: 45 });
ok(follow.length === 1 && follow[0].action.includes('Remedial intensif'), 'ketuntasan rendah menghasilkan remedial intensif');
const enrichment = L.buatRencanaTindakLanjut({ ...data, petaKonsep: peta }, { [t1.id]: 90 });
ok(enrichment[0].action.includes('Pengayaan'), 'ketuntasan tinggi menghasilkan pengayaan');
const slideIssues = L.periksaSlide([{ id: 's1', judul: '', isi: '' }, { id: 's2', judul: 'Teks panjang', isi: 'x'.repeat(1500), gambar: 'https://example.org/image.png' }]);
ok(slideIssues.some(x => x.severity === 'error') && slideIssues.some(x => x.severity === 'warning') && slideIssues.some(x => x.message.includes('alternatif')), 'inspektor slide mendeteksi konten kosong, teks panjang, dan alt gambar yang hilang');


// Gelombang 4: rekomendasi konteks lintas jenjang dan pemeriksaan alignment.
const contextSmk = L.rekomendasiKonteks({ ...L.BLANK_FORM_DATA, topikMateri: 'Sistem pengereman', jenjangKelasFase: 'XI SMK', sekolahJurusanKelompok: 'Teknik Otomotif', konteksDekatSiswa: 'Bengkel sekolah' });
ok(contextSmk[0].title === 'Kasus pekerjaan nyata' && contextSmk[0].environment === 'Bengkel sekolah', 'Context Engine mengadaptasi rekomendasi ke konteks SMK');
const contextSd = L.rekomendasiKonteks({ ...L.BLANK_FORM_DATA, topikMateri: 'Energi', jenjangKelasFase: 'IV SD' });
ok(contextSd[0].title === 'Pengalaman sehari-hari', 'Context Engine menggunakan pengalaman konkret untuk SD');
const alignmentEmpty = L.auditAlignment({ ...L.BLANK_FORM_DATA, cpTpAtp: '', aktivitasTerpilih: [] });
ok(alignmentEmpty.some(x => x.includes('Tujuan pembelajaran')) && alignmentEmpty.some(x => x.toLowerCase().includes('aktivitas')), 'alignment mendeteksi tujuan dan aktivitas yang belum tersedia');
const alignmentReady = L.auditAlignment({ ...L.BLANK_FORM_DATA, cpTpAtp: 'Murid mampu menjelaskan konsep', konteksDekatSiswa: 'Rumah', aktivitasTerpilih: ['diskusi'] });
ok(!alignmentReady.some(x => x.includes('Tujuan pembelajaran belum')), 'alignment tidak menandai tujuan yang sudah diisi sebagai kosong');

// Materi HTML: teks RPP otomatis menjadi poin-poin, dan media audio (suara komputer) seperti modul listening.
const paragraf = 'Workplace Conversations merupakan komponen esensial dalam kompetensi kejuruan. Memahami konsep ini dapat dianalogikan seperti suatu mesin terpadu yang memproses variabel masukan menjadi keluaran yang terukur.';
ok(L.jadikanPoin(paragraf).length === 2, 'paragraf RPP dipecah menjadi poin per kalimat');
const bernomor = L.jadikanPoin('Langkah: 1) Siapkan alat 2) Ukur tekanan ban 3) Catat hasil, dll. Setelah itu lapor.');
ok(bernomor.length === 3 && bernomor[0] === 'Langkah: Siapkan alat' && bernomor[1] === 'Ukur tekanan ban', 'daftar bernomor dalam satu baris menjadi poin terpisah, singkatan dll. tidak memecah kalimat');
ok(L.kelompokPoin(['a'.repeat(300), 'b'.repeat(300), 'c'.repeat(50)]).length === 2, 'poin dikelompokkan per slide menurut panjang teks');
ok(L.ukuranPoin(['singkat']) === 1 && L.ukuranPoin(['x'.repeat(300), 'y'.repeat(300)]) === 3, 'isi sedikit memakai huruf besar, isi banyak huruf standar');
const au = L.pisahAudio('litter = membuang sampah | Audio: litter | Bahasa: id-ID');
ok(au.teks === 'litter = membuang sampah' && au.audio === 'litter' && au.bahasa === 'id-ID', 'penanda Audio dan Bahasa dibaca dari baris slide');
ok(L.pisahAudio('Audio: Hello there.').teks === '' && !L.pisahAudio('Pemantik: apa itu sampah?').audio, 'baris hanya Audio = kartu Dengarkan, baris biasa tanpa audio');
const soalAudio = L.parseSoalBaris('What do teenagers do? | A. Sell | B. Throw trash | C. Burn | Kunci: B | Audio: Many teenagers throw trash. | Bahasa: en-US');
ok(soalAudio.tipe === 'pg' && soalAudio.kunci === 1 && soalAudio.audio === 'Many teenagers throw trash.' && soalAudio.opsi.length === 3, 'parser soal membaca Audio tanpa merusak opsi dan kunci');
ok(L.parseSoalBaris('Audio: apa itu? | A. a | B. b | Kunci: A').q.startsWith('Audio:'), 'bagian pertama soal tidak pernah dianggap penanda Audio');
const unitDeck = { key: 'u1', judul: 'Stop Littering', jp: '2 JP', elemen: 'Listening', atpItems: [{ kodeTp: 'TP1', tujuanPembelajaran: 'Murid mampu memahami teks.' }],
  modul: { rppFormat: { apersepsiPemantik: '1. Pemantik: ' + paragraf + '\n2. Audio: Many teenagers throw trash. | Bahasa: en-US', materiLampiran: '1. Konsep: ' + paragraf + ' | Audio: Hello world', soalLatihan: 'What do teenagers do? | A. Sell | B. Throw trash | C. Burn | Kunci: B | Audio: Many teenagers throw trash.' } } };
const slidesDeck = L.buildSlides(unitDeck);
ok(slidesDeck.find((x) => x.bagian === 'apersepsi').isi.split('\n').length === 3, 'slide apersepsi: paragraf jadi poin dan baris Audio tetap satu kartu');
const htmlDeck = L.buildMateriHtml(unitDeck, { schoolName: 'SMK', kelas: 'XI', fase: 'F', mataPelajaran: 'Bahasa Inggris' }, slidesDeck);
ok(htmlDeck.includes('class="bp') && htmlDeck.includes('s sk') && htmlDeck.includes('class="au"') && htmlDeck.includes('SPD=.7') && htmlDeck.includes('class="ab"'), 'HTML deck memuat poin-poin, tombol audio, dan bar kecepatan suara');
ok(htmlDeck.includes('Many teenagers throw trash.') && !/<b>\d+\. [^<]*Many teenagers/.test(htmlDeck), 'teks audio hanya ada di atribut tombol, tidak tampil sebagai teks soal');
const unitTanpaAudio = { ...unitDeck, modul: { rppFormat: { materiLampiran: '1. Konsep: ' + paragraf } } };
const htmlTanpaAudio = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' });
ok(htmlTanpaAudio.includes('class="bp') && !htmlTanpaAudio.includes('SPD=.7') && !htmlTanpaAudio.includes('class="au"'), 'deck tanpa audio tidak memuat kode audio');
const lamaTersimpan = { id: 's1', bagian: 'materi', judul: 'Lama', isi: paragraf };
const htmlLama = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' }, [lamaTersimpan]);
ok((htmlLama.match(/<li class="c /g) || []).length === 2, 'slide tersimpan berisi paragraf panjang otomatis dirender sebagai poin');
const promptAudio = L.generatePromptInduk({ ...L.BLANK_FORM_DATA, topikMateri: 'Listening: Stop Littering' });
ok(promptAudio.includes('MEDIA AUDIO / LISTENING') && promptAudio.includes('Dengar sangat lambat') && promptAudio.includes('poin-poin singkat'), 'prompt memuat aturan media audio dan teks poin-poin untuk materi listening');
ok(!L.generatePromptInduk({ ...L.BLANK_FORM_DATA, topikMateri: 'Sistem pengereman', cpTpAtp: 'Murid memahami konsep', catatanKhusus: '' }).includes('MEDIA AUDIO / LISTENING'), 'prompt tanpa audio tidak memuat aturan media audio');

process.exit(fail ? 1 : 0);
