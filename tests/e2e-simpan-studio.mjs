import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, ok, selesai, ORIGIN } from './lib/browser.mjs';

const b = await chromium.launch(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'simpan-'));
const rapi = s => String(s).replace(/\s+/g, ' ').trim();
const berkas = (n, isi) => { const f = path.join(dir, n); fs.writeFileSync(f, typeof isi === 'string' ? isi : JSON.stringify(isi)); return f; };
async function konteks(store = {}, w = 1280) {
  const c = await b.newContext({ viewport: { width: w, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  c.dlg = []; c.galat = []; c.jawab = () => true;
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
  await c.route(ORIGIN + '/api/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await c.addInitScript(s => { try { localStorage.length; } catch { return; } for (const [k, v] of Object.entries({ 'edu.ai-notice': '1', ...s })) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, store);
  c.on('page', p => { p.on('pageerror', e => c.galat.push(e.message)); p.on('dialog', d => { c.dlg.push(d.message()); return c.jawab(d.message()) ? d.accept() : d.dismiss(); }); });
  return c;
}
const buka = async (c, app, jeda = 1200) => { const p = await c.newPage(); await p.goto(`${ORIGIN}/tools/${app}/`); await p.waitForTimeout(jeda); return p; };
const isiHal = async p => rapi(await p.locator('body').innerText());
const tombol = (p, re) => p.locator('button:visible', { hasText: re }).first();
const bagian = async (nama, f) => { try { await f(); } catch (e) { ok(false, nama + ': ' + e.message.split('\n')[0]); } };
const pilih = new Set((process.env.HANYA || '').split(',').filter(Boolean));
const uji = (nama, f) => (pilih.size && !pilih.has(nama) ? null : bagian(nama, f));

const soal = n => ({ no: n, tipeSoal: 'PG_SEDERHANA', kunci: 'A', rumusanSoal: 'SOAL-' + n, pilihanA: 'a', pilihanB: 'b', pilihanC: 'c', pilihanD: 'd', pilihanE: 'e', skor: 2 });
const master = (n, materi = 'MATERI-' + n) => ({ no: n, elemen: 'Elemen', capaianPembelajaran: 'CP-' + n, ipk: 'IPK-' + n, materi, indikatorSoal: 'INDIKATOR-' + n, bentukTes: 'Pilihan Ganda', levelKognitif: 'L2 (MOTS)', deepLearningDimension: 'Mindful Learning', tingkatKesukaran: 'Sedang' });
const lima = [1, 2, 3, 4, 5];

await uji('asesmen', async () => {
  const c = await konteks({ kumer_soalList: JSON.stringify(lima.map(soal)), kumer_masterList: JSON.stringify(lima.map(n => master(n, 'SAMA'))) });
  const p = await buka(c, 'assessment-studio');
  const nav = async t => { await p.locator('nav button:visible', { hasText: t }).first().click(); await p.waitForTimeout(400); };
  const kartu = async no => { await nav('Cetak'); await p.locator('[role=tab]', { hasText: 'Kartu Soal' }).click(); await p.locator('select[aria-label="Pilih nomor soal"]').selectOption(String(no)); await p.waitForTimeout(250); const t = await isiHal(p); return [(t.match(/SOAL-\d/) || ['-'])[0], (t.match(/INDIKATOR-\d/) || ['-'])[0]].join('/'); };
  await nav('Cetak'); await p.locator('[role=tab]', { hasText: 'Kisi-Kisi' }).click(); await p.waitForTimeout(300);
  let t = await isiHal(p);
  ok(lima.every(n => t.includes('INDIKATOR-' + n)) && t.includes('01 - 05'), 'asesmen: kisi-kisi ringkas memuat semua indikator');
  await nav('Data Soal'); await p.locator('button:visible', { hasText: /^Hapus$/ }).nth(1).click(); await p.waitForTimeout(400);
  const k = []; for (const n of [1, 2, 3, 4]) k.push(await kartu(n));
  ok(k.join() === 'SOAL-1/INDIKATOR-1,SOAL-3/INDIKATOR-3,SOAL-4/INDIKATOR-4,SOAL-5/INDIKATOR-5' && /beserta Data Master/.test(c.dlg.join()), 'asesmen: hapus soal 2, pasangan lain tetap ' + k.join());
  await nav('Data Master'); await p.locator('button:visible', { hasText: /^Hapus$/ }).nth(0).click(); await p.waitForTimeout(400);
  ok(await kartu(1) === 'SOAL-3/INDIKATOR-3', 'asesmen: hapus baris Data Master 1, pasangan lain tetap');
  await tombol(p, /Impor\/Ekspor/).click(); await p.waitForTimeout(400);
  const f = p.locator('input[type=file]').first();
  for (const [n, isi] of [['potong.json', '{"identitas": {'], ['null.json', 'null'], ['palsu.xlsx', 'bukan excel'], ['palsu.docx', 'bukan word']]) {
    await f.setInputFiles(berkas(n, isi)); await p.waitForTimeout(900); t = await isiHal(p);
    ok(/Gagal membaca file/.test(t) && !/Unexpected|Cannot read|central directory|JSON\.parse|Unsupported|undefined/.test(t), 'asesmen: berkas rusak ' + n + ' dijawab dengan bahasa biasa');
  }
  ok(!c.galat.length, 'asesmen: tanpa galat ' + c.galat.join()); await c.close();
});

await uji('asesmen-kosong', async () => {
  const c = await konteks({ kumer_soalList: JSON.stringify([1, 2].map(soal)), kumer_masterList: JSON.stringify([master(1)]) });
  const p = await buka(c, 'assessment-studio');
  await p.locator('nav button:visible', { hasText: 'Cetak' }).first().click(); await p.locator('[role=tab]', { hasText: 'Kartu Soal' }).click(); await p.locator('select[aria-label="Pilih nomor soal"]').selectOption('2'); await p.waitForTimeout(300);
  const t = await isiHal(p);
  ok(t.includes('SOAL-2') && !t.includes('INDIKATOR-1'), 'asesmen: soal tanpa pasangan dikosongkan, tidak memakai baris pertama'); await c.close();
});

const duaTab = async (app, awal, kolom, kembali = awal) => {
  const c = await konteks({ 'edu.ws.mode': 'basic', 'edu.alur': JSON.stringify([app]) });
  const p1 = await buka(c, app); await awal(p1); await p1.waitForTimeout(1500);
  const p2 = await buka(c, app); await kembali(p2); await p2.waitForTimeout(800);
  ok(await p1.locator('#edu-dua-tab').count() === 0, app + ': membuka tab kedua saja tidak memunculkan peringatan');
  await kolom(p1).nth(0).fill('DARI TAB SATU'); await p1.waitForTimeout(1500);
  const bilah = p2.locator('#edu-dua-tab');
  ok(await bilah.count() === 1 && /diubah di tab lain/.test(await bilah.innerText()), app + ': tab kedua memberi tahu berkas diubah di tab lain');
  await kolom(p2).nth(1).fill('DARI TAB DUA'); await p2.waitForTimeout(1500);
  await p2.close({ runBeforeUnload: false });
  const p3 = await buka(c, app); await kembali(p3); await p3.waitForTimeout(800);
  ok((await kolom(p3).evaluateAll(a => a.map(x => x.value))).includes('DARI TAB SATU'), app + ': isian tab satu tidak tertimpa');
  await kolom(p3).nth(1).fill('LANJUT TAB TIGA'); await p3.waitForTimeout(1500);
  await p1.locator('#edu-dua-tab button', { hasText: 'Pakai versi tab ini' }).click(); await p1.waitForTimeout(900);
  ok(await p1.locator('#edu-dua-tab').count() === 0 && await p3.locator('#edu-dua-tab').count() === 1, app + ': memilih versi satu tab memberi tahu tab lainnya');
  await p3.setViewportSize({ width: 320, height: 640 }); await p3.waitForTimeout(300);
  const kotak = await p3.locator('#edu-dua-tab').boundingBox();
  ok(kotak.x >= 0 && kotak.x + kotak.width <= 320, app + ': bilah muat di layar 320 px');
  if (process.env.FOTO) await p3.screenshot({ path: `${process.env.FOTO}/dua-tab-${app}.png` });
  ok(!c.galat.length, app + ': tanpa galat ' + c.galat.join()); await c.close();
};
const teks = p => p.locator('input[type=text]:visible, input:not([type]):visible, textarea:visible');
await uji('tab-asesmen', () => duaTab('assessment-studio', async p => { await p.locator('nav button:visible', { hasText: 'Identitas' }).first().click(); await p.waitForTimeout(500); }, teks));
await uji('tab-lms', () => duaTab('learning-media-studio', async p => { const x = tombol(p, /Buka contoh/); if (await x.count()) { await x.click(); await p.waitForTimeout(1200); } }, teks));
await uji('tab-lembar', () => duaTab('worksheet-studio', async p => { await p.locator('#st-t').fill('LEMBAR UJI'); await p.locator('#st-t-manual').click(); await tombol(p, /^Buat lembar dan susun manual$/).click(); await p.waitForTimeout(900); }, p => p.locator('#m-title, #m-subject'), async p => { await p.locator('nav button', { hasText: 'Susun' }).first().click(); await p.waitForTimeout(500); }));
await uji('tab-kuis', () => duaTab('quiz-studio', async p => { const x = p.locator('button:visible', { hasText: /Pilih Basic|Basic/ }).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(600); } }, teks));

await uji('cadangan-kuis', async () => {
  const kuis = (id, judul, n) => ({ schema_version: 2, quiz: { id, title: judul }, questions: Array.from({ length: n }, (_, i) => ({ id: 'q' + i, type: 'multiple_choice', prompt: judul + ' soal ' + i, options: [{ id: 'A', text: 'x' }, { id: 'B', text: 'y' }], answer_key: ['A'], points: 1 })) });
  const c = await konteks(); const p = await buka(c, 'quiz-studio');
  const x = p.locator('button:visible', { hasText: /Pilih Basic|Basic/ }).first(); if (await x.count()) { await x.click(); await p.waitForTimeout(500); }
  const bank = async () => { await tombol(p, /^Soal$/).click(); await p.locator('[role=tab]', { hasText: 'Bank Soal' }).click(); await p.waitForTimeout(500); };
  const isi = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open('edu-quizstudio', 1); q.onsuccess = () => { const t = q.result.transaction('quizzes').objectStore('quizzes').getAll(); t.onsuccess = () => r(t.result.map(x => x.quiz.title + ':' + x.questions.length).sort()); }; }));
  const impor = async f => { await p.locator('input[type=file][accept=".json"]').setInputFiles(f); await p.waitForTimeout(900); };
  await bank(); await impor(berkas('bk.json', { backup: true, quizzes: [kuis('quiz-a', 'KUIS-A', 3), kuis('quiz-b', 'KUIS-B', 2)] }));
  let s = await isi(); ok(s.includes('KUIS-A:3') && s.includes('KUIS-B:2') && /2 kuis dipulihkan/.test(c.dlg.join()), 'kuis: cadangan semua dapat dipulihkan ' + s);
  const n = s.length; await impor(berkas('bk2.json', { backup: true, quizzes: [kuis('quiz-a', 'KUIS-A', 3)] }));
  ok((await isi()).length === n && /1 kuis sudah sama/.test(c.dlg.join()), 'kuis: cadangan yang sama tidak menggandakan');
  c.jawab = m => !/isi yang berbeda/.test(m); await impor(berkas('bk3.json', { backup: true, quizzes: [kuis('quiz-a', 'KUIS-A', 1)] }));
  s = await isi(); ok(s.includes('KUIS-A:3') && s.includes('KUIS-A (dari cadangan):1'), 'kuis: isi berbeda ditanyakan, Batal menyimpan salinan ' + s);
  c.jawab = () => true; await impor(berkas('bk4.json', { backup: true, quizzes: [kuis('quiz-b', 'KUIS-B', 4)] }));
  ok((await isi()).includes('KUIS-B:4'), 'kuis: OK mengganti dengan isi cadangan');
  for (const [nm, v] of [['p.json', '{"a":'], ['k.json', '{}'], ['n.json', 'null']]) { c.dlg.length = 0; await impor(berkas(nm, v)); ok(c.dlg.length === 1 && !/schema|JSON\.parse|Unexpected|undefined|position/.test(c.dlg[0]), 'kuis: berkas salah ' + nm + ' dijelaskan: ' + c.dlg[0]); }
  await p.locator('[role=tab]', { hasText: 'Excel / File' }).click(); await p.waitForTimeout(300);
  for (const nm of ['z.docx', 'z.xlsx']) { await p.locator('input[aria-label="Pilih berkas kuis"]').setInputFiles(berkas(nm, 'bukan zip')); await p.waitForTimeout(500); ok(/simpan ulang/i.test(await isiHal(p)), 'kuis: ' + nm + ' rusak dijelaskan'); }
  ok(!c.galat.length, 'kuis: tanpa galat ' + c.galat.join()); await c.close();
});

await uji('cadangan-lembar', async () => {
  const ws = (id, title, q = 'tanya') => ({ schemaVersion: 1, id, title, level: 'SMP', blocks: [{ id: 'b1', type: 'essay', q }] });
  const rek = { rep: { format: 'rutus-worksheet-report', student: { name: 'Murid Uji', class: 'VII' }, worksheet: { id: 'ws-1', title: 'L1', version: 1 }, result: { score: 80, correct: 4, wrong: 1, pending: 0, answered: 5, questions: 5 }, finished_at: '2026-12-01T01:00:00.000Z', duration_sec: 60, answers: {} }, score: '', note: '' };
  const bk = { format: 'rutus-worksheet-backup', format_version: 1, items: [ws('ws-1', 'L1'), ws('ws-2', 'L2')], rekap: [rek, { nama: 'cacat' }] };
  const c = await konteks({ 'edu.ws.mode': 'basic' }); const p = await buka(c, 'worksheet-studio');
  const impor = async (n, v) => { await p.locator('#imp').setInputFiles(berkas(n, v)); await p.waitForTimeout(900); };
  const kartu = () => p.locator('.ws-grid h3').allInnerTexts();
  await impor('a.json', bk); await impor('b.json', bk);
  ok((await kartu()).length === 2, 'lembar: cadangan dipulihkan dua kali tidak menggandakan ' + await kartu());
  c.jawab = () => false; await impor('c.json', { ...bk, items: [ws('ws-1', 'L1', 'lain')], rekap: [] });
  ok((await kartu()).length === 3 && /isi yang berbeda/.test(c.dlg.join()), 'lembar: isi berbeda ditanyakan, Batal menyimpan salinan ' + await kartu());
  await p.locator('nav button', { hasText: 'Rekap' }).first().click(); await p.waitForTimeout(500);
  const t = await isiHal(p); ok(/1 laporan/.test(t) && t.includes('Murid Uji'), 'lembar: rekap cacat dilewati, laporan tidak ganda');
  ok(!c.galat.length, 'lembar: tanpa galat ' + c.galat.join()); await c.close();
});

await uji('game', async () => {
  const c = await konteks(); c.jawab = m => !/belum disimpan/.test(m); const p = await buka(c, 'game-studio', 2000);
  await tombol(p, /^Adventure Quest/).click(); await p.waitForTimeout(700); await tombol(p, /Buat manual|Tulis sendiri|Manual/).click(); await p.waitForTimeout(900);
  await p.locator('#gs-title').fill('JUDUL-SUNTING'); await tombol(p, /^Pos 1:/).click(); await p.waitForTimeout(300); await p.locator('textarea:visible').first().fill('SOAL-SUNTING berapa dua tambah dua?');
  const awet = async m => { ok(await p.locator('#gs-title').inputValue().catch(() => '') === 'JUDUL-SUNTING' && (await isiHal(p)).includes('SOAL-SUNTING'), m); };
  await tombol(p, /^Pratinjau$/).click(); await p.waitForTimeout(900);
  const mulai = tombol(p, /^(Mulai|Mainkan|Main Sekarang)/); if (!await p.getByText('Mulai Petualangan').count() && await mulai.count()) await mulai.click();
  await p.getByText('Keluar dari permainan').waitFor({ timeout: 20000 });
  if (process.env.FOTO) { await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(400); await p.screenshot({ path: process.env.FOTO + '/game-pembuka.png' }); await p.setViewportSize({ width: 1280, height: 1000 }); }
  ok(await p.locator('button[aria-label="Kembali"]:visible').count() === 0, 'game: tidak ada tombol Kembali yang tertutup panel');
  await p.getByText('Keluar dari permainan').click(); await p.waitForTimeout(1200);
  await awet('game: suntingan tetap ada sesudah Pratinjau');
  await tombol(p, /^Batal$/).click(); await p.waitForTimeout(400); await awet('game: Batal bertanya dulu');
  await tombol(p, /^Permainan$/).click(); await p.waitForTimeout(400); await awet('game: pindah tab bertanya dulu');
  await p.goBack().catch(() => {}); await p.waitForTimeout(600); await awet('game: tombol kembali peramban bertanya dulu');
  ok(c.dlg.length === 3, 'game: tiga pertanyaan muncul ' + c.dlg.length);
  c.jawab = () => true; await tombol(p, /^Simpan Game$/).click(); await p.waitForTimeout(900);
  ok((await isiHal(p)).includes('JUDUL-SUNTING') && c.dlg.length === 3, 'game: tersimpan tanpa pertanyaan');
  await tombol(p, /Petualangan Dunia/).click(); await p.waitForTimeout(900); await tombol(p, /Buat Petualangan Sendiri/).click(); await p.waitForTimeout(700);
  await tombol(p, /^Kembali$/).click(); await p.waitForTimeout(500); ok(c.dlg.length === 3, 'petualangan: tanpa perubahan tidak ditanya');
  await tombol(p, /Petualangan Dunia/).click(); await p.waitForTimeout(700); await tombol(p, /Buat Petualangan Sendiri/).click(); await p.waitForTimeout(700); c.jawab = () => false;
  await p.locator('input[type=text]:visible, input:not([type]):visible').first().fill('PETUALANGAN-SUNTING'); await tombol(p, /^Kembali$/).click(); await p.waitForTimeout(500);
  ok(c.dlg.length === 4 && await p.locator('input:visible').first().inputValue() === 'PETUALANGAN-SUNTING', 'petualangan: Kembali bertanya dulu');
  ok(!c.galat.length, 'game: tanpa galat ' + c.galat.join()); await c.close();
});

await uji('rencana', async () => {
  const csv = (judul = 'Pecahan', dua = 'Aljabar') => `No,Elemen,Capaian Pembelajaran,Lingkup Materi Pokok,JP\n1,Bilangan,CP satu,${judul},4\n2,Aljabar,CP dua,${dua},6\n`;
  const c = await konteks(); const p = await buka(c, 'lesson-planner');
  const lewati = async () => { const t = p.locator('button:visible', { hasText: /^(Tutup|Lewati dulu)$/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(400); } };
  const langkah = async re => { await tombol(p, re).click(); await p.waitForTimeout(900); };
  const unggah = async f => { await p.locator('input[type=file][accept*=".xls"]').first().setInputFiles(f); await p.waitForTimeout(1200); };
  const simpan = k => p.evaluate(k => localStorage.getItem('rpp-generator:v1:' + k) || '', k);
  await lewati(); await unggah(berkas('r.csv', csv()));
  const n0 = c.dlg.length;
  await langkah(/02\s*RPP/); await tombol(p, /Buka editor RPP/).click(); await p.waitForTimeout(700);
  const panjang = await p.locator('textarea:visible').evaluateAll(a => a.findIndex(x => x.value.length > 10));
  const ta = p.locator('textarea:visible').nth(panjang); await ta.fill(await ta.inputValue() + ' SUNTINGAN-GURU');
  await p.locator('button:visible', { hasText: /^Unit 2:/ }).click(); await p.waitForTimeout(500); await p.locator('button:visible', { hasText: /^Unit 1:/ }).click(); await p.waitForTimeout(500);
  ok((await p.locator('textarea:visible').evaluateAll(a => a.map(x => x.value).join())).includes('SUNTINGAN-GURU'), 'rencana: pindah unit di editor menyimpan suntingan');
  await ta.fill(await ta.inputValue() + ' SUNTINGAN-TUTUP'); await p.locator('button[title="Tutup"]:visible').first().click(); await p.waitForTimeout(700);
  ok(/Simpan perubahan RPP/.test(c.dlg.slice(n0).join()) && (await simpan('perangkat')).includes('SUNTINGAN-TUTUP'), 'rencana: menutup editor menawarkan menyimpan');
  await langkah(/01\s*ATP/); await tombol(p, /^(Ubah|Isi) identitas$/).click(); await p.waitForTimeout(600);
  await p.locator('label:has-text("Nama Guru") input, div:has(> label:has-text("Nama Guru")) input').first().fill('GURU BARU UJI'); await p.waitForTimeout(900); await p.locator('button[aria-label="Tutup"]:visible').first().click(); await p.waitForTimeout(900);
  let s = await simpan('perangkat'); ok(s.includes('SUNTINGAN-GURU') && s.includes('GURU BARU UJI'), 'rencana: ganti identitas tidak membuang suntingan RPP');
  const rows = await simpan('rows'); c.dlg.length = 0;
  await unggah(berkas('murid.csv', 'No,Nama Murid,NISN,JK\n1,Murid A,1,L\n2,Murid B,2,P\n'));
  ok(await simpan('rows') === rows && /tidak memuat kolom rencana/.test(await isiHal(p)), 'rencana: daftar murid ditolak');
  await unggah(berkas('rusak.xlsx', 'PK rusak')); ok(await simpan('rows') === rows && !/undefined|Unsupported|Error/.test(await isiHal(p)), 'rencana: Excel rusak dijelaskan dan rencana tetap');
  c.jawab = () => false; await unggah(berkas('lain.csv', csv('Lain', 'Lagi'))); ok(await simpan('rows') === rows && /Ganti rencana yang sekarang/.test(c.dlg.join()), 'rencana: unggahan baru bertanya dulu');
  c.jawab = () => true; await unggah(berkas('lain2.csv', csv('Lain', 'Lagi'))); ok((await simpan('rows')).includes('Lagi'), 'rencana: disetujui, rencana diganti');
  await tombol(p, /^Urungkan$/).click(); await p.waitForTimeout(900); s = await simpan('perangkat');
  ok((await simpan('rows')).includes('Pecahan') && s.includes('SUNTINGAN-GURU'), 'rencana: Urungkan mengembalikan rencana beserta suntingannya');
  ok(!c.galat.length, 'rencana: tanpa galat ' + c.galat.join()); await c.close();
});

fs.rmSync(dir, { recursive: true, force: true });
await selesai(b);
