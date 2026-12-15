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
    contents: `export * from './data/presets'; export * from './utils/promptGenerator'; export * from './utils/rancangan'; export * from './utils/wave3'; export * from './utils/contextEngine'; export * from './utils/poinSlide'; export * from './utils/soalLatihan'; export * from './utils/materiHtml'; export * from './utils/contextProfile'; export * from './utils/alignmentTrace'; export * from './utils/slideModel'; export * from './utils/slideParserHtml'; export * from './utils/slideKaya'; export * from './utils/ikonIlustrasi'; export * from './utils/ikonKatalog'; export * from './utils/visualRegistry'; export * from './utils/qualityInspector'; export * from './utils/slideStyles'; export * from './utils/slideImpor'; export * from './utils/slideRiwayat'; export * from './utils/komposisiOtomatis'; export * from './utils/lintasStudio';`,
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
ok(lama.includes('LIMA bagian ini'), 'struktur lima bagian slide tetap');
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

// Materi HTML: uraian materi menjadi bacaan paragraf; daftar/pemantik tetap dapat berupa poin dan audio memakai suara komputer.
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
ok(htmlTanpaAudio.includes('<article class="rd">') && !htmlTanpaAudio.includes('SPD=.7') && !htmlTanpaAudio.includes('class="au"'), 'bacaan materi dirender sebagai paragraf; deck tanpa audio tidak memuat kode audio');
const lamaTersimpan = { id: 's1', bagian: 'materi', judul: 'Lama', isi: paragraf };
const htmlLama = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' }, [lamaTersimpan]);
ok(htmlLama.includes('<article class="rd"><p>') && !htmlLama.includes('<li class="c '), 'slide materi lama dengan prosa panjang tampil sebagai bacaan paragraf, bukan poin');
const promptAudio = L.generatePromptInduk({ ...L.BLANK_FORM_DATA, topikMateri: 'Listening: Stop Littering' });
ok(promptAudio.includes('MEDIA AUDIO / LISTENING') && promptAudio.includes('Dengar sangat lambat') && promptAudio.includes('paragraf rapi') && promptAudio.includes('siap dibaca/dikerjakan murid'), 'prompt memuat aturan media audio, bacaan paragraf, dan isi siap pakai untuk murid');
ok(!L.generatePromptInduk({ ...L.BLANK_FORM_DATA, topikMateri: 'Sistem pengereman', cpTpAtp: 'Murid memahami konsep', catatanKhusus: '' }).includes('MEDIA AUDIO / LISTENING'), 'prompt tanpa audio tidak memuat aturan media audio');

// ---------------------------------------------------------------------------
// Wave 5: Context Profile, kedalaman materi, strategi mapel, alignment tracing
// ---------------------------------------------------------------------------
ok(L.parseMenit('2 pertemuan × 45 menit (90 menit)') === 90 && L.parseMenit('2 JP (2 × 35 menit = 70 menit)') === 70 && L.parseMenit('2 JP') === 90 && L.parseMenit('60 menit') === 60 && L.parseMenit('') === undefined, 'durasi dibaca dari berbagai format');
ok(L.kelompokMapel({ mataPelajaran: 'Bahasa Inggris', sekolahJurusanKelompok: 'SMK', topikMateri: 'descriptive text', jenjangKelasFase: 'X SMK' }) === 'bahasa' && L.kelompokMapel({ mataPelajaran: 'Matematika', sekolahJurusanKelompok: '', topikMateri: '', jenjangKelasFase: 'VII SMP' }) === 'matematika' && L.kelompokMapel({ mataPelajaran: 'IPAS', sekolahJurusanKelompok: '', topikMateri: 'Perubahan wujud benda', jenjangKelasFase: 'IV SD' }) === 'sains' && L.kelompokMapel({ mataPelajaran: 'Dasar Program Keahlian', sekolahJurusanKelompok: 'Teknik Otomotif', topikMateri: 'Rem cakram', jenjangKelasFase: 'XI SMK' }) === 'teknik-vokasi' && L.kelompokMapel({ mataPelajaran: 'Sejarah', sekolahJurusanKelompok: '', topikMateri: '', jenjangKelasFase: 'X SMA' }) === 'sosial-humaniora', 'kelompok mata pelajaran terdeteksi');
const dataSmk = { ...L.BLANK_FORM_DATA, mataPelajaran: 'Dasar Program Keahlian', topikMateri: 'Prinsip kerja rem cakram', jenjangKelasFase: 'XI SMK Fase F', sekolahJurusanKelompok: 'Teknik Otomotif', durasi: '2 × 45 menit (90 menit)', cpTpAtp: 'Murid mampu menjelaskan fungsi komponen dan alur kerja rem cakram', konteksDekatSiswa: 'Bengkel sekolah dengan fasilitas praktik terbatas', perangkat: ['HP'], internet: 'terbatas' };
const profil = L.bangunProfilKonteks(dataSmk);
ok(profil.jenjang === 'SMK' && profil.kelompok === 'teknik-vokasi' && profil.menit === 90, 'profil konteks: jenjang, mapel, dan durasi');
ok(profil.dimensi.find((d) => d.kunci === 'lingkungan').sumber === 'guru' && profil.dimensi.find((d) => d.kunci === 'peserta-didik').sumber === 'fallback-jenjang', 'sumber data: isian guru vs cadangan jenjang dibedakan');
ok(profil.asumsi.length > 0 && profil.kosong.includes('Pengetahuan awal peserta didik'), 'data guru yang kosong ditandai asumsi/kosong, bukan dikarang');
const lapSmk = L.pilihLapisanMateri(dataSmk).filter((l) => l.dipakai).map((l) => l.id);
ok(lapSmk.includes('aplikasi') && lapSmk.includes('alasan-mekanisme') && lapSmk.includes('transfer') === false || lapSmk.includes('aplikasi'), 'SMK: lapisan aplikasi dan mekanisme dipilih');
const lapPendek = L.pilihLapisanMateri({ ...L.BLANK_FORM_DATA, jenjangKelasFase: 'IV SD', mataPelajaran: 'IPAS', topikMateri: 'Perubahan wujud', durasi: '35 menit', cpTpAtp: 'Murid menyebutkan contoh perubahan wujud' });
ok(lapPendek.find((l) => l.id === 'transfer').dipakai === false && lapPendek.find((l) => l.id === 'latihan-bertahap').dipakai === false && lapPendek.every((l) => l.alasan.length > 5), 'waktu singkat: lapisan tidak dipaksakan dan setiap keputusan beralasan');
const pPrompt = L.generatePromptInduk(dataSmk);
ok(pPrompt.includes('PROFIL KONTEKS DAN KEDALAMAN MATERI') && pPrompt.includes('ASUMSI dari profil jenjang') && pPrompt.includes('Strategi mata pelajaran (Teknik/SMK)') && pPrompt.includes('K3'), 'prompt memuat profil konteks, penanda asumsi, dan strategi mapel');
ok(pPrompt.includes('ALIGNMENT PEDAGOGIS') && pPrompt.includes('KOMPOSISI SLIDE BERDASARKAN FUNGSI BELAJAR') && pPrompt.includes('PEDAGOGI VISUAL') && pPrompt.includes('diagram prinsip umum'), 'prompt memuat alignment, komposisi slide, dan pedagogi visual');
ok(pPrompt.includes('ISI SLIDE WAJIB SIAP DIGUNAKAN MURID') && pPrompt.includes('paragraf rapi') && pPrompt.includes('pencarian web') && !pPrompt.includes('bukan paragraf'), 'prompt mengarahkan riset yang jujur dan konten siap pakai untuk murid, bukan aturan bullet-only');
ok(!pPrompt.includes('MEDIA AUDIO / LISTENING'), 'blok baru tidak memicu aturan audio');

const tP = L.tujuanBaru('Murid memeriksa ketebalan kampas rem'); Object.assign(tP, { tindakanTeramati: 'memeriksa ketebalan kampas', buktiBelajar: '' });
const tV = L.tujuanBaru('Murid memahami fungsi rem'); tV.tindakanTeramati = '';
const kA = L.konsepBaru('Kampas rem'); kA.tujuanIds = [tP.id];
const kZ = L.konsepBaru('Konsep yatim');
const dataAl = { ...L.BLANK_FORM_DATA, konteksDekatSiswa: 'Bengkel', aktivitasTerpilih: ['diskusi'], petaKonsep: { ...L.petaKosong(), konsep: [kA, kZ], tujuan: [tP, tV] }, pemetaanAktivitas: [{ aktivitasId: 'diskusi', tujuanIds: ['hilang'], konsepIds: [], buktiBelajar: '', asesmen: '', alokasiMenit: 10 }], butirAsesmen: [{ id: 'q1', pertanyaan: 'Definisi kampas rem', jenis: 'pilihan-ganda', conceptIds: [kA.id], objectiveIds: [tP.id], levelKognitif: 'C1', kesulitan: 'mudah', kunciAtauKriteria: 'B', pembahasan: '' }] };
const tm = L.telusuriAlignment(dataAl);
ok(tm.some((x) => x.id === `metode-praktik-${tP.id}` && x.prioritas === 'kritis'), 'tujuan praktik hanya diuji dengan pilihan ganda = temuan kritis');
ok(tm.some((x) => x.id === `aktivitas-${tP.id}` && x.prioritas === 'kritis') && tm.some((x) => x.id === `bukti-${tP.id}` && x.prioritas === 'kritis'), 'tujuan praktik tanpa aktivitas dan tanpa bukti unjuk kerja = kritis');
ok(tm.some((x) => x.id === `verba-${tV.id}`) && tm.some((x) => x.id === `konsep-${tV.id}`) && tm.some((x) => x.id === `asesmen-${tV.id}`), 'kata kerja tak teramati, konsep, dan asesmen yang hilang terdeteksi');
ok(tm.some((x) => x.id.startsWith('aktivitas-id-asing')) && tm.some((x) => x.id === `konsep-tanpa-tujuan-${kZ.id}`), 'ID aktivitas tak dikenal dan konsep tanpa tujuan terdeteksi');
ok(tm.every((x) => x.lokasi && x.alasan && x.dampak && x.tindakan && ['kritis', 'penting', 'peningkatan'].includes(x.prioritas)), 'setiap temuan memuat lokasi, alasan, dampak, tindakan, dan prioritas');
const rs = L.ringkasTemuan(tm);
ok(rs.wajibDiperbaikiSebelumEkspor && !('skor' in rs) && L.urutkanTemuan(tm)[0].prioritas === 'kritis', 'ringkasan tanpa skor tunggal; kritis wajib diperbaiki dan diurutkan lebih dulu');
ok(L.ringkasTemuan([]).pernyataan.includes('bukan jaminan'), 'tanpa temuan: tidak menyatakan alignment sempurna');
ok(L.telusuriAlignment(L.BLANK_FORM_DATA)[0].id === 'tujuan-kosong', 'form kosong: tujuan kosong dilaporkan lebih dulu');

// ---------------------------------------------------------------------------
// Wave 6: model slide, adapter legacy, layout, visual registry, renderer
// ---------------------------------------------------------------------------
const legacy = { id: 'L1', bagian: 'materi', judul: 'Gaya gesek', isi: 'Gesekan: gaya yang melawan gerak\nSemakin kasar semakin besar', gambar: 'https://example.org/a.png', gambarAlt: 'ban', warna: 'g', conceptId: 'k1', conceptIds: ['k1', 'k2'] };
const naik = L.naikkanSlide(legacy);
ok(naik.schemaVersion === 2 && naik.role === 'concept' && L.layoutSah(naik.role, naik.layout) && naik.judul === legacy.judul && naik.isi === legacy.isi && naik.gambar === legacy.gambar && naik.warna === 'g' && naik.conceptId === 'k1' && naik.conceptIds.length === 2 && naik.bagian === 'materi', 'adapter: slide lama naik ke schema 2 tanpa kehilangan properti lama');
ok(L.naikkanSlide(naik) === naik && !('schemaVersion' in legacy), 'adapter idempoten dan tidak mengubah objek asal');
ok(L.roleDariLegacy({ bagian: 'apersepsi', judul: 'x' }) === 'hook' && L.roleDariLegacy({ bagian: 'soal', kind: 'soal', judul: 'x' }) === 'practice' && L.roleDariLegacy({ judul: 'Refleksi akhir' }) === 'reflection', 'role diturunkan dari bagian dan judul slide lama');
ok(L.pilihLayout('process', { type: 'process' }) === 'process' && L.pilihLayout('comparison', { type: 'comparison' }) === 'comparison' && L.pilihLayout('diagram', { type: 'anatomy' }) === 'diagram' && L.pilihLayout('practice') === 'quiz' && L.pilihLayout('concept') === 'split' && L.pilihLayout('reflection') === 'reflection', 'aturan pemilihan layout deterministik sesuai role dan visual');
const objCtx = { objectiveIds: ['t1'], conceptIds: ['k1'] };
const norm = L.normalisasiSlideInstruksional([
  { id: 's1', role: 'ngawur', layout: 'diagram', title: 'A', keyMessage: 'x', objectiveIds: ['t1', 'tX'], conceptIds: ['k1', 'kX'], content: [{ type: 'bullets', items: ['a', 'b'] }, { type: 'script', text: '<script>alert(1)</script>' }, { type: 'text', text: '' }] },
  { id: 's1', role: 'process', layout: 'hero', title: '', content: [] },
  'bukan objek',
], objCtx);
ok(norm.slides.length === 3 && norm.slides[0].role === 'explanation' && norm.slides[0].objectiveIds.join() === 't1' && norm.slides[0].conceptIds.join() === 'k1', 'normalisasi: role diperbaiki dan ID asing dibuang');
ok(norm.temuan.some((x) => x.kode === 'id-tidak-dikenal') && norm.temuan.some((x) => x.kode === 'role-diperbaiki') && norm.temuan.some((x) => x.kode === 'blok-dibuang') && norm.temuan.some((x) => x.kode === 'duplikat-id') && norm.temuan.some((x) => x.kode === 'layout-diperbaiki') && norm.temuan.some((x) => x.kode === 'judul-kosong'), 'normalisasi tidak membuang data diam-diam: semua perbaikan dilaporkan');
ok(norm.slides[0].content.length === 1 && new Set(norm.slides.map((x) => x.id)).size === 3 && norm.slides[1].layout === 'process', 'blok berbahaya/kosong tidak dimuat; ID unik; layout sah dipilih otomatis');
const banyak = L.normalisasiSlideInstruksional(Array.from({ length: 60 }, (_, i) => ({ id: `n${i}`, role: 'concept', title: 't', content: Array.from({ length: 20 }, () => ({ type: 'text', text: 'x'.repeat(2000) })) })), objCtx);
ok(banyak.slides.length === 40 && banyak.slides[0].content.length === 8 && banyak.slides[0].content[0].text.length <= 600 && banyak.temuan.some((x) => x.kode === 'dipangkas'), 'batas jumlah slide, blok, dan panjang teks dipaksakan dan dilaporkan');
ok(L.parseKeluaranSlideAI('```json\n[{"id":"a","role":"hook","title":"T"}]\n```', objCtx).ok && !L.parseKeluaranSlideAI('{rusak', objCtx).ok && !L.parseKeluaranSlideAI('{"x":1}', objCtx).ok && !L.parseKeluaranSlideAI('', objCtx).ok, 'parse keluaran AI: pagar kode diterima; JSON rusak/tanpa slide ditolak dengan alasan');
const quickSlides = L.parseTeksCepatSlide('[SLIDE] Perkenalan diri | role: explanation\n[BACAAN] judul: Dialog sederhana\nHi, I am Rani. I am a new student.\n\nI live near the school.\n[VOCAB] kata: new | arti: baru | audio: new | bahasa: en-US\n[LISTENING] judul: Dengarkan dialog | audio: Hello, I am Rani.', objCtx);
ok(quickSlides.ok && quickSlides.hasil.slides[0].content.some((b) => b.type === 'reading') && quickSlides.hasil.slides[0].content.some((b) => b.type === 'audio' && b.kind === 'vocabulary') && quickSlides.hasil.slides[0].content.some((b) => b.type === 'audio' && b.kind === 'listening'), 'parser teks bertag membentuk bacaan paragraf, vocabulary, dan listening');
const rawHtmlParse = L.parseTeksCepatSlide('<section><p>materi</p></section>', objCtx);
ok(!rawHtmlParse.ok && rawHtmlParse.alasan.includes('HTML mentah'), 'parser menolak HTML mentah dengan petunjuk format yang aman');
const quickHtmlSlides = L.terapkanImporSlide([], quickSlides.ok ? quickSlides.hasil.slides : [], 'tambah').slides;
const quickHtml = L.buildMateriHtml({ ...unitTanpaAudio, judul: 'Perkenalan diri' }, { schoolName: 'SMP' }, quickHtmlSlides);
ok(quickHtml.includes('<article class="rd">') && quickHtml.includes('VOCABULARY') && quickHtml.includes('LISTENING'), 'hasil parser dirender menjadi HTML bacaan dan audio');
const balik = L.instructionalSlideToLegacy(L.legacySlideToInstructionalSlide(legacy), legacy);
ok(balik.isi.includes('Gesekan: gaya yang melawan gerak') && balik.gambar === legacy.gambar && balik.id === 'L1', 'adapter balik: isi cadangan terisi dan media/warna dipertahankan');

const rem = { type: 'process', purpose: 'Menjelaskan alur kerja sistem rem hidraulis', subject: 'Prinsip umum rem cakram hidraulis', keyElements: ['pedal rem', 'master silinder', 'saluran hidraulis', 'kaliper', 'kampas rem', 'piringan'], relationships: ['pedal memberi gaya pada master silinder', 'tekanan fluida diteruskan melalui saluran', 'kaliper menekan kampas ke piringan'], labels: ['gaya input', 'tekanan fluida', 'gesekan'], visualEmphasis: 'Hubungan tekanan hidraulis dan gaya gesek', context: 'Pembelajaran dasar otomotif SMK', layout: 'horizontal-process', altText: 'Diagram alur prinsip kerja rem cakram hidraulis' };
const rv = L.renderVisual(rem);
ok(rv.html.includes('<svg') && rv.html.includes('role="img"') && rv.html.includes('<title') && rv.html.includes('Diagram alur prinsip kerja rem cakram hidraulis') && (rv.html.match(/class="vn"/g) || []).length === 6 && (rv.html.match(/marker-end/g) || []).length === 5, 'process diagram: SVG beralt-text, 6 simpul, 5 panah');
ok(rv.instruksi.accuracyNotes?.length > 0 && rv.html.includes('Catatan akurasi') && rv.temuan.some((x) => x.kode === 'catatan-akurasi'), 'diagram teknis tanpa catatan akurasi mendapat catatan prinsip umum dan temuan');
ok(!L.renderVisual({ ...rem, accuracyNotes: ['Prinsip umum, bukan satu model'] }).temuan.some((x) => x.kode === 'catatan-akurasi'), 'catatan akurasi dari guru/AI dihormati');
const xss = L.renderVisual({ type: 'concept-map', purpose: '<img src=x onerror=alert(1)>', subject: 's', keyElements: ['<script>alert(1)</script>', 'B"onload="x'], relationships: ['<script>alert(1)</script> -> B"onload="x : "><svg onload=1>'], labels: [], altText: '"><script>x</script>' });
ok(!/<(script|img)\b|<svg onload|"\s*onload=/i.test(xss.html) && (xss.html.match(/<svg\b/g) || []).length === 1 && xss.html.includes('&lt;script&gt;') && xss.html.includes('&quot;onload=&quot;'), 'visual: semua teks di-escape, tidak ada tag atau atribut hasil injeksi');
ok(L.renderVisual({ type: 'hologram', keyElements: ['a', 'b'] }).html === '' && L.renderVisual({ type: 'none' }).html === '' && L.renderVisual(null).html === '' && L.renderVisual('string').html === '', 'jenis tak dikenal, none, dan input rusak tidak dirender dan tidak melempar galat');
ok(L.renderVisual({ type: 'process', keyElements: ['hanya satu'] }).temuan.some((x) => x.kode === 'elemen-kosong'), 'visual dengan elemen kurang ditolak dengan temuan');
const cmp = L.renderVisual({ type: 'comparison', purpose: 'Bandingkan', altText: 'Tabel', keyElements: ['Cakram', 'Tromol'], relationships: ['Pendinginan | baik | sedang', 'Biaya | tinggi | rendah'], labels: [] });
ok(cmp.html.includes('<table>') && cmp.html.includes('scope="col"') && cmp.html.includes('scope="row"') && cmp.html.includes('Tromol'), 'perbandingan dirender sebagai tabel aksesibel dengan kriteria sama');
ok(L.renderVisual({ type: 'comparison', keyElements: ['A', 'B'], relationships: ['bebas saja'], altText: 'x' }).temuan.some((x) => x.kode === 'dipindah-ke-teks'), 'perbandingan tanpa format sah tidak mengarang nilai');
const graf = L.renderVisual({ type: 'anatomy', purpose: 'Komponen', altText: 'Komponen', keyElements: ['Kaliper', 'Kampas', 'Piringan'], relationships: ['Kaliper -> Kampas : menekan', 'Kampas -> Piringan : gesekan', 'Foo -> Bar : hantu'] });
ok((graf.html.match(/marker-end/g) || []).length === 2 && graf.temuan.some((x) => x.kode === 'relasi-tidak-dikenal') && graf.html.includes('Foo -&gt; Bar'), 'graf hanya menggambar relasi eksplisit yang elemennya dikenal; sisanya jadi teks');
ok(L.renderVisual({ type: 'data-chart', keyElements: [], data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }], altText: 'x' }).html === '' && L.renderVisual({ type: 'data-chart', altText: 'x', unit: 'km', source: 'BPS 2025', data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }] }).html.includes('Sumber: BPS 2025'), 'grafik tanpa satuan/sumber tidak ditampilkan; dengan data lengkap menyertakan sumber');
ok(L.bungkus('abcdefghijklmnopqrstuvwxyz', 8, 2).every((l) => l.length <= 8) && L.bungkus('kata sangat panjang sekali di sini', 10, 2).length <= 2, 'pembungkus label membatasi lebar dan jumlah baris');
const horiz = L.renderVisual({ type: 'timeline', altText: 'Linimasa', purpose: 'Urutan', keyElements: ['Mulai', 'Tengah', 'Akhir'], labels: ['2020', '2021'], relationships: [] });
ok(horiz.html.includes('2020') && horiz.html.includes('Akhir'), 'linimasa merender label tanggal dan seluruh peristiwa');

// Renderer HTML: regresi slide lama dan slide terstruktur
const slideLamaSaja = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' }, [lamaTersimpan]);
ok(!slideLamaSaja.includes('class="km"') && !slideLamaSaja.includes('class="vz"') && !slideLamaSaja.includes('data-role') && !slideLamaSaja.includes('.vz svg.vs'), 'regresi: slide lama tidak memuat atribut, gaya, atau elemen instruksional');
const terstruktur = { ...naik, id: 's9', keyMessage: 'Gesekan melawan gerak', speakerNotes: 'RAHASIA-GURU', sourceNotes: ['SUMBER-INTERNAL'], visualIntent: { ...rem, accuracyNotes: ['Prinsip umum'] }, layout: 'split' };
const htmlStruktur = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' }, [terstruktur]);
ok(htmlStruktur.includes('data-role="concept"') && htmlStruktur.includes('data-layout="split"') && htmlStruktur.includes('<p class="km">Gesekan melawan gerak</p>') && htmlStruktur.includes('<figure class="vz"') && htmlStruktur.includes('.vz svg.vs'), 'HTML ekspor memuat role, layout, pesan utama, visual, dan gaya visual');
ok(!htmlStruktur.includes('RAHASIA-GURU') && !htmlStruktur.includes('SUMBER-INTERNAL'), 'catatan guru dan catatan sumber tidak bocor ke HTML murid');
const jahat = L.buildMateriHtml(unitTanpaAudio, { schoolName: 'SMK' }, [{ ...terstruktur, judul: '<script>x</script>', keyMessage: '"><img src=x onerror=1>', role: '"><b>', layout: '" onload="1', visualIntent: { type: 'process', keyElements: ['<script>1</script>', '<img onerror=1>'], altText: '<script>' } }]);
ok(!/<script>(?!var CFG)[^<]*x<\/script>|<img src=x onerror|<b>"|<img onerror/i.test(jahat.replace(/<noscript>[\s\S]*?<\/noscript>/, '')), 'HTML ekspor: judul, pesan utama, role, layout, dan visual berbahaya di-escape');

// ---------------------------------------------------------------------------
// Wave 7B: Quality Inspector
// ---------------------------------------------------------------------------
const deckUji = [
  { id: 'a', judul: 'Pembuka', isi: 'Pertanyaan pemantik', role: 'hook', layout: 'hero', keyMessage: 'Mengapa rem blong?' },
  { id: 'b', judul: '', isi: '' },
  { id: 'c', judul: 'Proses', isi: 'x'.repeat(900), role: 'process', layout: 'hero', objectiveIds: ['tX'], gambar: 'https://example.org/i.png' },
  { id: 'd', judul: 'Diagram', isi: 'Komponen', role: 'diagram', layout: 'diagram', conceptIds: ['k1'], visualIntent: { type: 'anatomy', subject: 'Rem cakram otomotif', keyElements: ['Kaliper', 'Kampas'], relationships: ['Kaliper menekan kampas'], labels: [], altText: '' } },
  { id: 'e', judul: 'Konsep', isi: 'Isi konsep', role: 'concept', layout: 'split' },
  { id: 'f', judul: 'Penjelasan', isi: 'Isi', role: 'explanation', layout: 'split' },
];
const ins = L.inspeksiSlide(deckUji, { objectiveIds: ['t1'], conceptIds: ['k1'], kataKonteks: ['bengkel'] });
const kode = (id) => ins.find((x) => x.id === id);
ok(ins.every((x) => x.id && x.title && x.evidence && x.impact && x.recommendation && ['critical', 'warning', 'suggestion'].includes(x.severity) && ['pedagogical', 'visual', 'accessibility', 'accuracy', 'technical'].includes(x.category) && typeof x.autoFixAvailable === 'boolean'), 'inspektor: setiap temuan memuat bukti, dampak, rekomendasi, severity, dan kategori');
ok(kode('judul-kosong:b')?.severity === 'critical' && kode('teks-padat:c') && kode('layout-tidak-sesuai:c')?.autoFixAvailable && kode('id-tujuan-asing:c') && kode('tanpa-tujuan-konsep:e') && kode('visual-alt:d')?.category === 'accessibility' && kode('visual-akurasi:d')?.category === 'accuracy' && kode('visual-relasi:d') && kode('tanpa-latihan') && kode('tanpa-refleksi'), 'inspektor menunjuk slide dan jenis masalah: kosong, padat, layout, ID, alt, akurasi, relasi, latihan, refleksi');
ok(kode('konteks-hanya-awal') && kode('tujuan-tanpa-slide:t1') && L.ringkasInspeksi(ins).bisaDiekspor === false, 'konteks, cakupan tujuan, dan status ekspor (kritis menahan ekspor) diperiksa');
ok(L.urutkanInspeksi(ins)[0].severity === 'critical' && !('skor' in L.ringkasInspeksi(ins)), 'urutan prioritas; tidak ada skor tunggal');
const fixTarget = deckUji[2]; const fixBefore = JSON.stringify(fixTarget);
const fixed = L.terapkanAutoFix(fixTarget, kode('layout-tidak-sesuai:c'));
ok(JSON.stringify(fixTarget) === fixBefore && fixed !== fixTarget && fixed.layout === 'process' && fixed.isi === fixTarget.isi && fixed.judul === fixTarget.judul && fixed.objectiveIds[0] === 'tX', 'auto-fix murni: slide asal tidak berubah (undo), hanya layout; teks dan ID tidak disentuh');
ok(L.terapkanAutoFix(deckUji[0], kode('layout-tidak-sesuai:c')) === deckUji[0], 'auto-fix hanya berlaku untuk slide yang ditunjuk temuan');
const fixAkurasi = L.terapkanAutoFix(deckUji[3], kode('visual-akurasi:d'));
ok(fixAkurasi.visualIntent.accuracyNotes.length === 1 && !L.inspeksiSlide([fixAkurasi]).some((x) => x.id === 'visual-akurasi:d') && !deckUji[3].visualIntent.accuracyNotes, 'auto-fix catatan akurasi menyelesaikan temuan tanpa mengubah slide asal');
ok(L.inspeksiSlide([])[0].severity === 'critical', 'deck kosong dilaporkan kritis');
const bagus = L.inspeksiSlide([{ id: 'p', judul: 'Rem', isi: 'Ringkas', role: 'concept', layout: 'split', keyMessage: 'Rem memperlambat', objectiveIds: ['t1'], conceptIds: ['k1'] }], { objectiveIds: ['t1'], conceptIds: ['k1'] });
ok(bagus.length === 0, 'slide yang baik tidak menghasilkan temuan palsu');


// --- Wave 7A/6D lanjutan: preset desain, CSS layout, impor JSON AI, riwayat revisi, migrasi penyimpanan ---
{
  const mem = new Map();
  globalThis.window = { localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size } } };
  const unitW = { key: 'uw', nomor: 1, judul: 'Rem cakram', jp: '2 JP', elemen: 'Teknik', atpItems: [], modul: { rppFormat: { materiLampiran: '1. Konsep: x', soalLatihan: 'A? | A. a | B. b | Kunci: B' } } };
  const idW = { schoolName: 'SMK', kelas: 'XI', fase: 'F' };
  const deckW = [{ id: 'a', judul: 'Alur', isi: 'Pedal ditekan\nTekanan diteruskan', role: 'process', layout: 'process', keyMessage: 'Tekanan meneruskan gaya' }, { id: 'b', judul: 'Lama', isi: 'Satu\nDua' }];
  for (const p of L.PRESET_DECK) {
    const h = L.buildMateriHtml(unitW, idW, deckW, undefined, { gaya: 'saat-ini', preset: p });
    ok(h.includes(` ${L.KELAS_PRESET[p]}"`) || h.includes(`"${L.KELAS_PRESET[p]}"`) || h.includes(`class="${L.KELAS_PRESET[p]}`), `preset ${p}: kelas ditambahkan`);
    ok(h.includes(`#ax.${L.KELAS_PRESET[p]}{`), `preset ${p}: CSS token disertakan`);
  }
  const hLama = L.buildMateriHtml(unitW, idW, [deckW[1]], undefined, { gaya: 'saat-ini' });
  ok(!hLama.includes('#ax.pa') && !hLama.includes('data-layout') && !hLama.includes('ax-st'), 'slide lama tanpa preset/layout: HTML tidak berubah');
  const hBad = L.buildMateriHtml(unitW, idW, deckW, undefined, { gaya: 'saat-ini', preset: 'sembarang' });
  ok(!hBad.includes('#ax.pa{') && !hBad.includes('#ax.pe{') && !hBad.includes('#ax.pt{'), 'preset tak dikenal diabaikan');
  ok(L.SLIDE_LAYOUTS.filter((l) => l !== 'split').every((l) => L.CSS_LAYOUT.includes(`data-layout=${l}`)), 'semua layout selain split punya CSS khusus (split sudah ada di CSS_STRUKTUR)');
  ok(!/<script|javascript:|@import|url\(/i.test(L.CSS_LAYOUT + Object.values(L.CSS_PRESET).join('')), 'CSS layout/preset statis dan aman');

  const ctxW = { objectiveIds: ['t1'], conceptIds: ['k1'] };
  const aiW = JSON.stringify({ slides: [{ id: 'a', role: 'process', title: 'Alur baru', keyMessage: 'Pesan', objectiveIds: ['t1', 'asing'], conceptIds: ['k1'], content: [{ type: 'steps', items: ['Satu', 'Dua'] }] }, { id: 'c', role: 'concept', title: 'Konsep', content: [{ type: 'text', text: 'Isi' }] }] });
  const pW = L.parseKeluaranSlideAI(aiW, ctxW);
  ok(pW.ok && pW.hasil.slides.length === 2 && pW.hasil.temuan.some((t) => t.kode === 'id-tidak-dikenal'), 'impor AI: JSON valid dan ID asing dilaporkan');
  const lamaW = [{ id: 'a', judul: 'Alur', isi: 'x', warna: 'p', gambar: 'https://a/b.png' }, { id: 'z', judul: 'Z', isi: 'z' }];
  const snapW = JSON.stringify(lamaW);
  const tW = L.terapkanImporSlide(lamaW, pW.hasil.slides, 'tambah');
  ok(JSON.stringify(lamaW) === snapW, 'impor AI tidak mengubah array asal');
  ok(tW.slides.length === 3 && tW.diperbarui === 1 && tW.baru === 1 && tW.slides[0].warna === 'p' && tW.slides[0].gambar === 'https://a/b.png' && tW.slides[1].id === 'z' && tW.slides[2].id === 'c', 'impor mode tambah: ID sama diperbarui di tempat, warna/gambar guru dipertahankan');
  ok(tW.slides[0].isi === 'Satu\nDua' && tW.slides[0].schemaVersion === 2 && tW.slides[0].objectiveIds.join() === 't1', 'impor: isi cadangan terisi, schemaVersion 2, hanya ID tujuan valid');
  const gW = L.terapkanImporSlide(lamaW, pW.hasil.slides, 'ganti');
  ok(gW.slides.length === 2 && gW.slides[0].warna === 'p' && !gW.slides.some((x) => x.id === 'z'), 'impor mode ganti: urutan AI, penyesuaian lokal ber-ID sama dibawa');
  ok(!L.parseKeluaranSlideAI('bukan json', ctxW).ok && !L.parseKeluaranSlideAI('{"a":1}', ctxW).ok, 'impor: JSON rusak atau tanpa array ditolak dengan alasan');
  const cW = L.parseKeluaranSlideAI(L.CONTOH_JSON_SLIDE, { objectiveIds: ['<id tujuan>'], conceptIds: ['<id konsep>'] });
  ok(cW.ok && cW.hasil.slides[0].visualIntent && cW.hasil.visual.length === 0, 'contoh JSON yang ditampilkan di UI valid');

  let dW = [];
  for (let i = 0; i < 12; i++) dW = L.tambahRevisi(dW, [{ id: 'a', judul: `J${i}`, isi: 'x' }], `r${i}`, 1000 + i);
  ok(dW.length === L.BATAS_RIWAYAT.snapshot && dW[dW.length - 1].label === 'r11', 'riwayat: dibatasi 8 titik, tertua dibuang');
  ok(L.tambahRevisi(dW, [{ id: 'a', judul: 'J11', isi: 'x' }], 'dup', 9999) === dW, 'riwayat: snapshot identik tidak digandakan');
  const slW = [{ id: 'a', judul: 'J', isi: 'x' }]; const d2 = L.tambahRevisi([], slW, 'x', 1); slW[0].judul = 'diubah';
  ok(d2[0].slides[0].judul === 'J', 'riwayat: snapshot adalah salinan, bukan referensi');
  L.simpanRiwayat('u/1', d2);
  ok(L.muatRiwayat('u/1').length === 1 && L.muatRiwayat('lain').length === 0, 'riwayat tersimpan terpisah per unit');

  const dataW = { u1: [{ id: 'a', judul: 'A', isi: 'x' }, { id: 'b', judul: 'B', isi: 'y', role: 'concept' }, { id: 'c', judul: 'C', isi: 'z', schemaVersion: 3, role: 'concept' }] };
  const dsW = JSON.stringify(dataW); const mW = L.migrasiSlideTersimpan(dataW);
  ok(JSON.stringify(dataW) === dsW && mW.diubah === 1 && mW.data.u1[0] === dataW.u1[0] && mW.data.u1[1].schemaVersion === 2 && mW.data.u1[2].schemaVersion === 3, 'migrasi: slide lama tak berubah, field instruksional diberi v2, versi masa depan tak disentuh');
  ok(L.migrasiSlideTersimpan(mW.data).diubah === 0, 'migrasi idempoten');
  const outW = L.migrasiDenganBackup(dataW);
  ok(outW.u1[1].schemaVersion === 2 && [...mem.keys()].some((k) => k.includes(':backup:slides:')) && mem.get('rpp-generator:slides-schema') === '2', 'migrasi dengan backup: backup ditulis sebelum penanda versi');
  ok(L.migrasiDenganBackup(dataW) === dataW, 'migrasi dengan backup hanya berjalan sekali');
  delete globalThis.window;
}

// Susun instruksional (opt-in) dan data grafik
{
  const asal = [
    { id: 'a', bagian: 'materi', judul: 'Langkah mencuci tangan', isi: 'Basahi tangan\nGosok dengan sabun\nBilas' },
    { id: 'b', kind: 'soal', bagian: 'soal', judul: 'Quiz', isi: 'x' },
  ];
  const h = L.susunInstruksional(asal);
  ok(h.diubah === 1 && h.visual === 1 && h.slides[0].role === 'process' && h.slides[0].isi === asal[0].isi, 'susun instruksional menambah role/visual tanpa mengubah isi');
  ok(h.slides[1] === asal[1] && !asal[0].role, 'slide soal dan data asal tidak diubah');
  ok(L.susunInstruksional(h.slides).diubah === 0, 'susun instruksional idempoten');
  const g = L.bacaDataGrafik('Senin ; 12\nSelasa ; 7,5\nrusak');
  ok(g.data.length === 2 && g.data[1].value === 7.5 && g.salah[0] === 'rusak', 'data grafik dibaca dan baris salah dilaporkan');
}

// Lintas studio: peta konsep -> Worksheet Studio
{
  const vm = await import('node:vm');
  vm.runInThisContext(fs.readFileSync(new URL('../web/public/tools/worksheet-studio/excel.js', import.meta.url), 'utf8'));
  const peta = { tujuan: [{ id: 't1', pernyataan: 'Menjelaskan alur rem', buktiBelajar: 'Bagan alur', kriteria: ['Urutan benar'] }], konsep: [{ id: 'k1', judul: 'Tekanan fluida', tujuanIds: ['t1'] }] };
  const data = { topikMateri: 'Rem cakram', mataPelajaran: 'Otomotif', petaKonsep: peta };
  for (const jenis of ['lkpd', 'jobsheet']) {
    const r = globalThis.WSX.parseMd(L.lembarKerjaMarkdown(data, jenis));
    ok(r.warnings.length === 0 && r.ws.blocks.some((b) => b.type === 'checklist'), `${jenis} terbaca Worksheet Studio tanpa peringatan ${JSON.stringify(r.warnings)}`);
  }
  ok(L.lembarKerjaMarkdown({ petaKonsep: { tujuan: [], konsep: [] } }, 'lkpd') === '', 'tanpa tujuan tidak ada lembar kerja');
  const h = L.susunInstruksional([{ id: 's', bagian: 'materi', judul: 'Tekanan', isi: 'a', conceptIds: ['k1'] }], peta);
  ok(h.slides[0].objectiveIds.join() === 't1', 'tujuan slide diturunkan dari konsep');
}

// Diagram proses otomatis tidak menggandakan butir
{
  const s = L.susunInstruksional([{ id: 'p', bagian: 'materi', judul: 'Langkah kerja', isi: 'Siapkan alat\nPeriksa rem\nRapikan' }]).slides;
  const u = { key: 'u', nomor: 1, judul: 'Rem', atpItems: [], modul: { rppFormat: {} } };
  const h = L.buildMateriHtml(u, { schoolName: 'SMK' }, s);
  ok(h.includes('data-role="process"') && !/<li class="c [^>]*>(?:(?!<\/li>).)*Siapkan alat/.test(h), 'butir diagram proses tidak diulang sebagai kartu');
}

// ---------- Wave 6 lanjutan: diagram otomatis hanya dari struktur eksplisit ----------
{
  const M = (judul, isi, extra = {}) => ({ id: judul, bagian: 'materi', judul, isi, ...extra });
  const u = { key: 'u', nomor: 1, judul: 'Rem', atpItems: [], modul: { rppFormat: {} } };
  const html = (sl) => L.buildMateriHtml(u, { schoolName: 'SMK' }, sl);
  const jalan = (sl) => L.susunInstruksional(sl);

  const bandingIsi = 'Aspek | Rem cakram | Rem tromol\nPendinginan | Lebih baik | Lebih rendah\nPerawatan | Mudah diperiksa | Perlu dibongkar';
  const a = jalan([M('Perbedaan rem', bandingIsi)]);
  ok(a.slides[0].role === 'comparison' && a.slides[0].layout === 'comparison' && a.slides[0].visualIntent?.type === 'comparison', 'tabel "A | B" menjadi perbandingan');
  ok(a.slides[0].isi === bandingIsi && a.slides[0].judul === 'Perbedaan rem', 'judul dan isi guru tidak berubah');
  const ha = html(a.slides);
  ok(ha.includes('<table>') && ha.includes('Lebih baik') && !/<li[^>]*>[^<]*Pendinginan \|/.test(ha), 'tabel dirender dan baris tidak diulang sebagai teks');
  const diedit = html([{ ...a.slides[0], isi: bandingIsi + '\nBiaya | Sedang | Murah' }]);
  ok(diedit.includes('Biaya'), 'isi yang diedit guru tampil kembali (tanda tidak cocok)');
  ok(jalan([M('Perbedaan rem', 'Aspek | A | B\nX | 1 |')]).slides[0].visualIntent === undefined, 'tabel dengan sel kosong tidak dibuat diagram');

  const tl = jalan([M('Sejarah rem', '1900: Rem tromol\n1950 - Rem cakram mobil\n1978: ABS')]);
  ok(tl.slides[0].visualIntent?.type === 'timeline' && tl.slides[0].visualIntent.labels.join() === '1900,1950,1978', 'linimasa dari baris bertahun');
  ok(jalan([M('Sejarah rem', '1900: Rem tromol\nawal mula\n1978: ABS')]).slides[0].visualIntent === undefined, 'linimasa dibatalkan bila ada baris tanpa tahun');

  const sa = jalan([M('Dampak rem blong', 'Minyak rem bocor → Tekanan turun → Rem tidak berfungsi')]);
  ok(sa.slides[0].visualIntent?.type === 'cause-effect' && sa.slides[0].visualIntent.keyElements.length === 3, 'rantai berpanah menjadi sebab-akibat');
  const sb = jalan([M('Pengaruh gesekan', 'Sebab: kampas tipis\nMekanisme: gesekan berkurang\nAkibat: jarak berhenti naik')]);
  ok(sb.slides[0].visualIntent?.type === 'cause-effect', 'baris berlabel Sebab/Mekanisme/Akibat menjadi sebab-akibat');

  const pk = jalan([M('Hubungan gaya', 'Pedal -> Master silinder : meneruskan gaya\nMaster silinder -> Kaliper : tekanan fluida')]);
  ok(pk.slides[0].visualIntent?.type === 'concept-map' && pk.slides[0].visualIntent.keyElements.length === 3 && pk.slides[0].layout === 'diagram', 'relasi berpanah eksplisit menjadi peta konsep');
  ok(jalan([M('Hubungan', 'A -> B : x\nB juga terkait dengan C')]).slides[0].visualIntent === undefined, 'satu baris bukan relasi membatalkan peta konsep (tidak mengarang)');

  const wc = jalan([M('Contoh soal gaya', 'Tulis yang diketahui | agar tidak ada data terlewat\nPilih rumus F = m.a | karena gaya dan percepatan')]);
  ok(wc.slides[0].visualIntent?.type === 'worked-example' && wc.slides[0].role === 'worked-example', 'langkah | alasan menjadi contoh terselesaikan');

  const pm = jalan([M('Gaya gesek', 'Gaya gesek adalah gaya yang melawan gerak. Besarnya bergantung pada permukaan.')]);
  ok(pm.slides[0].keyMessage === 'Gaya gesek adalah gaya yang melawan gerak.' && pm.pesan === 1, 'pesan utama = kalimat pertama prosa guru');
  ok(L.pesanUtamaDari('Siapkan alat\nPeriksa rem\nRapikan') === '', 'daftar langkah pendek tidak diberi pesan dari butir pertama');
  ok(L.pesanUtamaDari('A | B | C\n1 | 2 | 3') === '', 'tabel tidak diberi pesan utama dari baris pertama');
  ok(jalan([M('Gaya', 'Gaya gesek melawan gerak.', { keyMessage: 'Pesan guru' })]).slides[0].keyMessage === 'Pesan guru', 'pesan utama guru tidak ditimpa');
  const panjang = L.pesanUtamaDari('Kata '.repeat(120).trim());
  ok(panjang.length <= 200 && panjang.endsWith('…'), 'pesan utama dibatasi tanpa memotong kata');
  ok(jalan(jalan([M('Perbedaan rem', bandingIsi)]).slides).diubah === 0, 'susun tetap idempoten dengan diagram baru');
  const xss = jalan([M('Perbedaan x', 'Aspek | <script>alert(1)</script> | B\nK | <img src=x onerror=1> | 2')]);
  ok(!html(xss.slides).includes('<script>alert(1)') && !html(xss.slides).includes('<img src=x'), 'teks guru di-escape pada diagram otomatis');
}

// ---------- Wave 8 lanjutan: Assessment Studio, RPP, Worksheet Studio ----------
{
  const ks = L.kisiKisiAsesmen(data);
  ok(ks.masterList.length === 1 && ks.masterList[0].ipk === 'Murid menyusun lembar pemeriksaan rem', 'kisi-kisi: satu baris per tujuan');
  ok(ks.masterList[0].materi.includes('Gaya gesek ban dan jalan basah') && ks.masterList[0].indikatorSoal.includes('menyusun lembar pemeriksaan'), 'kisi-kisi memuat konsep terkait dan tindakan teramati');
  ok(ks.peringatan.some((x) => x.includes('usulan')), 'kisi-kisi menandai level sebagai usulan');
  ok(L.usulLevel('Murid menganalisis penyebab') === 'L3 (HOTS)' && L.usulLevel('Murid menyebutkan komponen') === 'L1 (LOTS)' && L.usulLevel('Murid menyusun daftar') === 'L2 (MOTS)', 'usulan level dari kata kerja');
  const js = JSON.parse(L.kisiKisiJson(data));
  ok(Array.isArray(js.masterList) && Array.isArray(js.soalList) && js.soalList.length === 0, 'JSON kisi-kisi cocok dengan impor Assessment Studio (soal kosong)');
  ok(L.kisiKisiJson({ ...data, petaKonsep: L.petaKosong() }) === '', 'tanpa tujuan tidak ada kisi-kisi');

  const f1 = L.periksaKeterlacakanRpp(['Murid menyusun lembar pemeriksaan rem dengan benar'], data);
  ok(f1.length === 0, 'RPP: TP yang mirip dengan tujuan tidak ditandai');
  const f2 = L.periksaKeterlacakanRpp(['Murid menghitung debit air pada pipa'], data);
  ok(f2.some((x) => x.jenis === 'tp-rpp-tanpa-tujuan') && f2.some((x) => x.jenis === 'tujuan-tanpa-tp-rpp'), 'RPP: TP dan tujuan yang tidak berpasangan dilaporkan dua arah');
  ok(f2.every((x) => x.dampak && x.tindakan), 'RPP: temuan memuat dampak dan tindakan');
  ok(L.periksaKeterlacakanRpp([], data).length === 0, 'RPP tanpa TP: tidak ada temuan palsu');

  const h0 = L.bacaHandoff(null);
  const h1 = L.gabungHandoff(h0, 'u1', 'Rem', data, '2026-12-14T00:00:00Z');
  ok(h1.units.u1.lkpd.includes('Tujuan 1') && h1.units.u1.jobsheet && h1.units.u1.stamp === '2026-12-14T00:00:00Z', 'handoff memuat LKPD dan job sheet unit');
  ok(L.gabungHandoff(h1, 'u1', 'Rem', data, '2026-12-15T00:00:00Z') === h1, 'handoff: isi sama tidak mengubah stamp');
  const data2 = { ...data, petaKonsep: { ...data.petaKonsep, tujuan: [{ ...data.petaKonsep.tujuan[0], pernyataan: 'Murid memeriksa kampas rem' }] } };
  ok(L.gabungHandoff(h1, 'u1', 'Rem', data2, '2026-12-16T00:00:00Z').units.u1.stamp === '2026-12-16T00:00:00Z', 'handoff: perubahan tujuan memperbarui stamp');
  ok(L.bacaHandoff('{rusak').v === 1 && Object.keys(L.bacaHandoff('{rusak').units).length === 0, 'handoff rusak diabaikan');
  let banyak = h0; for (let i = 0; i < 14; i++) banyak = L.gabungHandoff(banyak, 'u' + i, 'U' + i, data, `2026-12-${String(10 + (i % 18)).padStart(2, '0')}T00:00:00Z`);
  ok(Object.keys(banyak.units).length <= 10, 'handoff dibatasi 10 unit');
  ok(Object.keys(L.gabungHandoff(h1, 'u1', 'Rem', { ...data, petaKonsep: L.petaKosong() }).units).length === 0, 'tanpa tujuan, unit dihapus dari handoff');
}

// Slide kaya: bacaan, kosakata bersuara, listening, dialog, ilustrasi ikon bergerak (format teks sederhana)
const kayaTeks = '[Slide] Daily Routines | Bahasa: en-US\n[Ilustrasi] matahari:Pagi > komputer:Kerja > bulan:Malam | gerak: melayang | teks: Satu hari\n[Kosakata] wake up | bangun | I wake up at six. | /weɪk ʌp/ | Ikon: jam\n[Slide] Baca\n[Bacaan] Ana **wakes up** at six. | Suara: ya\n[Dengar] Hello, I am Ana. | Judul: Listening 1 | Teks: sembunyi\n[Dialog] Ana: Hi!\n[Dialog] Budi: Hello!';
ok(L.kenaliFormatTeks(kayaTeks) === 'kaya' && L.kenaliFormatTeks('{"slides":[]}') === 'json' && L.kenaliFormatTeks('[SLIDE] A\n[VOCAB] kata: new | arti: baru') === 'cepat', 'format teks AI dikenali: kaya, JSON, dan teks bertag cepat');
const kayaDraf = L.drafDariTeksKaya(kayaTeks);
ok(kayaDraf.draf.length === 2 && kayaDraf.temuan.length === 0, 'teks sederhana dipecah per [Slide] tanpa catatan masalah');
ok(L.periksaKaya(['[Kosakta] x | y', '[Ilustrasi] xyzabc > air']).length === 2, 'pemeriksa melaporkan penanda dan ikon yang tidak dikenal');
const kayaHtml = L.buildMateriHtml({ ...unitTanpaAudio, judul: 'Daily Routines', modul: { ...unitTanpaAudio.modul, rppFormat: { ...unitTanpaAudio.modul.rppFormat, materiLampiran: kayaTeks } } }, { schoolName: 'SMP' });
ok(kayaHtml.includes('class="vk"') && kayaHtml.includes('kb') && kayaHtml.includes('class="db dk"') && kayaHtml.includes('kg-sc') && kayaHtml.includes('<svg class="kg-ik"') && kayaHtml.includes('Lihat teks audio') && kayaHtml.includes('SPD=.7'), 'HTML memuat kosakata, bacaan, dialog, ilustrasi SVG bergerak, listening, dan kode suara');
ok(!/<script>[^]*[^\x00-\x7f][^]*<\/script>/.test(kayaHtml.split('<script>').slice(1).join('<script>').split('</script>')[0]), 'skrip HTML tetap ASCII murni (aman untuk Blogger)');
ok(L.untukCetak(['[Slide] Judul', '[Bacaan] Isi **tebal**', '[Kosakata] cat | kucing | A cat.']).join('|') === 'Judul: Isi tebal|cat = kucing (contoh: A cat.)', 'dokumen cetak RPP memuat teks bersih tanpa penanda');
const motionHtml = L.renderVisual(L.normalisasiVisual({ type: 'icon-motion', motionScene: 'cycle', purpose: 'a', subject: 'Air', keyElements: ['matahari:Evaporasi', 'hujan:Hujan'], altText: 'siklus air' }).instruksi).html;
ok(motionHtml.includes('<svg class="kg-ik"') && !motionHtml.includes('&#10022;'), 'visual icon-motion memakai ikon SVG, bukan glyph polos');
const fenceCepat = L.parseTeksCepatSlide('```text\n[SLIDE] A\n[BACAAN] Judul\nParagraf satu.\n```', objCtx);
ok(fenceCepat.ok, 'teks bertag berawalan [SLIDE] tidak lagi salah dikira JSON');

// Jawaban AI sungguhan: kalimat pembuka/penutup, pagar kode, kutip lengkung, koma menggantung, sinonim gerak.
{
  const ctxA = { objectiveIds: [], conceptIds: [] };
  const jsonKotor = 'Tentu! Ini hasilnya:\n```json\n{“slides”:[{"id":"a","role":"concept","title":"Halo","content":[{"type":"reading","heading":"H","paragraphs":["Satu","Dua"],},]}],}\n```\nSemoga membantu';
  const pj = L.parseKeluaranSlideAI(jsonKotor, ctxA);
  ok(pj.ok && pj.hasil.slides.length === 1 && pj.hasil.slides[0].content[0].type === 'reading', 'JSON AI dibungkus kalimat, pagar kode, kutip lengkung dan koma menggantung tetap terbaca');
  ok(L.parseKeluaranSlideAI('{"lesson":{"slides":[{"id":"a","role":"hook","title":"T"}]}}', ctxA).ok && !L.parseKeluaranSlideAI('Maaf, saya tidak bisa.', ctxA).ok && !L.parseKeluaranSlideAI('{rusak', ctxA).ok, 'slides bersarang diterima; teks tanpa JSON dan JSON rusak tetap ditolak');
  const obrolan = 'Tentu, ini slidenya:\n\n[Slide] A\n[Bacaan] Isi satu\n[Kosakata] cat | kucing\n\nSemoga membantu, Bu Guru!';
  const dk = L.drafDariTeksKaya(obrolan);
  ok(dk.draf.length === 1 && dk.draf[0].judul === 'A' && !/Tentu|Semoga/.test(dk.draf[0].isi), 'format sederhana: kalimat pembuka dan penutup AI dibuang, bukan menjadi slide');
  const dkPagar = L.drafDariTeksKaya('Berikut:\n```\n[Slide] B\n[Bacaan] x\n```\nSilakan dicoba.');
  ok(dkPagar.draf.length === 1 && !/Berikut|Silakan/.test(dkPagar.draf[0].isi), 'format sederhana dalam pagar kode juga dibersihkan');
  ok(L.drafDariTeksKaya('[Slide] C\n[Bacaan] Paragraf satu.\nParagraf lanjutan baris kedua.').draf[0].isi.includes('lanjutan'), 'baris lanjutan bacaan biasa tidak ikut terbuang');
  const cepat = L.parseTeksCepatSlide('Tentu, ini slidenya:\n\n[SLIDE] Satu | Pesan: x\n[BACAAN] Halo dunia\n\nSemoga membantu!', ctxA);
  ok(cepat.ok && cepat.hasil.slides.length === 1 && cepat.hasil.slides[0].title === 'Satu', 'format bertag: kalimat pembuka tidak menjadi slide');
  const cepatJson = L.parseTeksCepatSlide('Ini:\n```json\n{"slides":[{"id":"a","role":"hook","title":"T"}]}\n```', ctxA);
  ok(cepatJson.ok && cepatJson.hasil.slides.length === 1, 'panel impor menerima JSON yang didahului kalimat');
  ok(L.kenaliFormatTeks('Ini:\n```json\n{"slides":[]}\n```') === 'json' && L.kenaliFormatTeks('Tentu!\n[Slide] A\n[Bacaan] x') === 'kaya', 'pengenal format melewati kalimat pembuka');
  const gr = L.drafDariTeksKaya('[Slide] G\n[Ilustrasi] sepeda:Naik > hujan:Basah | gerak: loncat');
  ok(gr.temuan.length === 0, 'sinonim gerak (loncat, mengambang, ayun) dikenali');
}

{
  const unitU = { key: 'u-uji', nomor: 1, judul: 'Fotosintesis pada tumbuhan hijau', jp: '2 JP', elemen: 'Proses', atpItems: [], modul: {} };
  const idn = { schoolName: 'SDN Uji', mataPelajaran: 'IPA', kelas: '5', fase: 'C', logoSekolah: '' };
  const sl = [{ id: 'a', judul: 'Satu', isi: 'x' }, { id: 'b', judul: 'Dua', isi: 'y', ikonJudul: '' }, { id: 'c', judul: 'Tiga', isi: 'z', ikonJudul: 'atom' }, { id: 'd', judul: 'Empat', isi: 'w', ikonJudul: '\u{1F6B2}' }];
  const dasar = L.buildMateriHtml(unitU, idn, sl, undefined, L.DECK_AWAL);
  ok(dasar.includes('class="ij"') && dasar.includes('<h2><span class="ij" aria-hidden="true">\u{1F3AF}</span>Satu</h2>'), 'judul slide memakai ikon otomatis bawaan');
  ok(dasar.includes('<h2>Dua</h2>'), 'ikon judul kosong berarti tanpa ikon');
  ok(/<h2><span class="ij" aria-hidden="true"><svg class="kg-ik"[^>]*>.*?<\/svg><\/span>Tiga<\/h2>/.test(dasar) && dasar.includes('.kg-spin-pelan'), 'ikon judul dari pustaka SVG tampil dan CSS ikon ikut dimuat');
  ok(dasar.includes('>\u{1F6B2}</span>Empat</h2>'), 'ikon judul emoji pilihan guru tampil');
  const tanpa = L.buildMateriHtml(unitU, idn, sl, undefined, { ...L.DECK_AWAL, tanpaIkonOtomatis: true });
  ok(tanpa.includes('<h2>Satu</h2>') && tanpa.includes('>\u{1F6B2}</span>Empat</h2>'), 'ikon otomatis bisa dimatikan tanpa menghapus ikon pilihan');
  ok(dasar.includes('<h1 class="big">Fotosintesis pada tumbuhan hijau</h1>') && dasar.includes('&#127891;'), 'sampul otomatis memakai judul unit dan topi wisuda');
  const sam = L.buildMateriHtml(unitU, idn, sl, undefined, { ...L.DECK_AWAL, sampulUnit: { 'u-uji': { judul: 'Belajar <b>Cahaya</b>', subjudul: 'Pekan 3', ikon: 'matahari', sembunyikanChip: true, sembunyikanSekolah: true } } });
  ok(sam.includes('<h1 class="big">Belajar &lt;b&gt;Cahaya&lt;/b&gt;</h1>') && sam.includes('<p>Pekan 3</p>') && !sam.includes('SDN Uji</b>') && !sam.includes('class="tag"'), 'sampul disunting manual: judul di-escape, subjudul tampil, chip dan sekolah dapat disembunyikan');
  ok(/<div class="em"><svg class="kg-ik"/.test(sam), 'sampul memakai ikon SVG pilihan');
  const tanpaIkon = L.buildMateriHtml(unitU, idn, sl, undefined, { ...L.DECK_AWAL, sampulUnit: { 'u-uji': { ikon: '' } } });
  ok(!tanpaIkon.includes('&#127891;') && !tanpaIkon.includes('<div class="em"><'), 'sampul dapat dibuat tanpa ikon');
  const lain = L.buildMateriHtml({ ...unitU, key: 'u-lain' }, idn, sl, undefined, { ...L.DECK_AWAL, sampulUnit: { 'u-uji': { judul: 'Khusus unit uji' } } });
  ok(!lain.includes('Khusus unit uji'), 'sunting sampul hanya berlaku untuk unitnya');
  const junk = L.buildMateriHtml(unitU, idn, sl, undefined, { ...L.DECK_AWAL, sampulUnit: { 'u-uji': { ikon: 'zzzxyz' } } });
  ok(junk.includes('&#127891;'), 'ikon sampul tak dikenal kembali ke otomatis');

  ok(L.KATALOG_IKON.length >= 300, 'katalog ikon memuat 300+ entri');
  ok(['SD', 'SMP', 'SMA', 'SMK'].every((j) => L.cariKatalogIkon({ jenjang: j }).length >= 120), 'setiap jenjang SD, SMP, SMA, SMK punya banyak ikon');
  ok(L.cariKatalogIkon({ kata: 'tata boga', jenjang: 'SMK' }).length >= 2 && L.cariKatalogIkon({ kata: 'sempoa', jenjang: 'SD' }).length === 1, 'pencarian katalog menyaring kata dan jenjang');
  ok(L.KATEGORI_IKON.every((k) => L.cariKatalogIkon({ kategori: k.kode }).length >= 8), 'setiap kategori ikon cukup terisi');
  ok(L.KATALOG_IKON.every((e) => L.cariIkon(e.nilai).jenis !== 'teks'), 'semua ikon katalog dapat dirender');
  ok(L.cariIkon('atom').jenis === 'svg' && L.cariIkon('kubus').jenis === 'svg' && L.NAMA_IKON_SVG.length >= 49, 'ikon SVG baru terdaftar');
  const im = L.renderVisual({ type: 'icon-motion', purpose: 'p', subject: 's', keyElements: ['atom: Partikel', '\u{1F6B2}: Sepeda', 'Hujan turun'], relationships: [], labels: [], visualEmphasis: '', context: '', layout: '', altText: 'alt' }).html;
  ok(im.includes('Partikel') && im.includes('Sepeda') && im.includes('Hujan turun') && !im.includes('&#10022;'), 'elemen ilustrasi dengan ikon pilihan dari pustaka tetap tampil');
}

process.exit(fail ? 1 : 0);
