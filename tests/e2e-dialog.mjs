import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, ORIGIN, ROOT, KID, UID } from './lib/browser.mjs';

const req = createRequire(ROOT + '/package.json');
const XLSX = req('xlsx');
const b = await chromium.launch();
const sesi = { id: '50000000-0000-4000-8000-000000000001', user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: new Date().toISOString().slice(0, 10), mapel: 'Matematika', jam_pelajaran: '07.00 - 08.00 WIB', materi: 'Materi 1', kegiatan: '', status_sesi: 'Hadir' };
const diDalam = p => p.evaluate(() => { const m = [...document.querySelectorAll('[aria-modal="true"]')].filter(e => e.getClientRects().length).pop(); return !!m && m.contains(document.activeElement); });
const jumlah = p => p.locator('[aria-modal="true"]').count();
const aktif = p => p.evaluate(() => { const a = document.activeElement; return (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 40); });
const putar = async (p, n, t = 'Tab') => { let baik = true; for (let i = 0; i < n; i++) { await p.keyboard.press(t); if (!await diDalam(p)) baik = false; } return baik; };
const jeda = p => p.waitForTimeout(150);

{
  const { c, p, galat } = await guru(b, { db: { classes: kelasUji(), students: muridUji(3), attendance_sessions: [sesi], attendance_records: [], journals: [] } });
  await bukaTab(p, /Presensi/);
  const buka = p.getByRole('button', { name: 'Pertemuan baru' });
  await buka.focus(); await p.keyboard.press('Enter');
  const dlg = p.getByRole('dialog');
  await dlg.waitFor(); await jeda(p);
  ok(await diDalam(p), 'Hadir: fokus masuk ke dialog');
  ok((await dlg.getAttribute('aria-labelledby')) && (await p.getByRole('dialog', { name: /Pertemuan|Sesi/i }).count()) === 1, 'Hadir: dialog punya nama');
  ok(await putar(p, 30) && await putar(p, 30, 'Shift+Tab'), 'Hadir: Tab dan Shift+Tab tetap di dalam dialog');
  await p.keyboard.press('Escape'); await jeda(p);
  ok(await jumlah(p) === 0 && /Pertemuan baru/.test(await aktif(p)), 'Hadir: Escape menutup dan fokus kembali ke tombol asal');
  await p.keyboard.press('Enter'); await dlg.waitFor(); await jeda(p);
  await p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').fill('Isian guru');
  await p.keyboard.press('Escape'); await jeda(p);
  ok(await jumlah(p) === 1 && await p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').inputValue() === 'Isian guru', 'Hadir: Escape tidak membuang isian yang sudah diketik');
  ok(/Tutup/.test(await aktif(p)), 'Hadir: fokus pindah ke tombol Tutup');
  await p.keyboard.press('Enter'); await jeda(p);
  ok(await jumlah(p) === 0, 'Hadir: tombol Tutup menutup dialog');
  await p.getByRole('button', { name: 'Buka menu' }).click(); await jeda(p);
  ok(await diDalam(p) && await putar(p, 25), 'Hadir: menu samping menahan fokus');
  await p.getByRole('dialog').getByRole('button', { name: /Jurnal mengajar/ }).click();
  await p.getByLabel('BULAN KEGIATAN').waitFor();
  ok(await p.getByLabel('FILTER KELAS').count() === 1 && await p.getByLabel('SEMESTER').count() === 1 && await p.getByLabel('CARI MATERI TP').count() === 1, 'Jurnal: semua saringan punya nama');
  ok(galat.length === 0, 'Hadir: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { c, p, galat } = await guru(b, { db: { classes: kelasUji(), students: [] } });
  await bukaTab(p, /Murid Daftar|Daftar murid/);
  const f = path.join(ROOT, 'node_modules/.uji-murid.xlsx');
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['NISN', 'Nama Murid', 'L/P'], ['0000000001', 'Murid Satu', 'L'], ['0000000002', 'Murid Dua', 'P']]), 'Murid');
  fs.writeFileSync(f, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  await p.getByRole('button', { name: /Impor|Excel/ }).first().click();
  await p.getByRole('dialog').waitFor();
  await p.getByRole('button', { name: /Unggah File/ }).click();
  await p.locator('[role=dialog] input[type=file]').first().setInputFiles(f);
  await p.getByText('Murid Dua').first().waitFor({ timeout: 15000 });
  ok(true, 'Hadir: berkas Excel terbaca di jendela impor');
  fs.unlinkSync(f);
  ok(galat.length === 0, 'impor: tanpa galat ' + galat.join('; '));
  await c.close();
}

const biasa = async (jalur, lebar = 1280, tinggi = 800) => {
  const c = await b.newContext({ viewport: { width: lebar, height: tinggi }, acceptDownloads: true, serviceWorkers: 'block' });
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
  await c.route(ORIGIN + '/api/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  const p = await c.newPage(), galat = []; p.on('pageerror', e => galat.push(e.message));
  await p.goto(ORIGIN + jalur, { waitUntil: 'load' });
  return { c, p, galat };
};

for (const [jalur, nama] of [['/tools/lesson-planner/?mandiri', 'Lesson Planner'], ['/tools/assessment-studio/?mandiri', 'Assessment Studio']]) {
  const { c, p, galat } = await biasa(jalur);
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some(r => /xlsx/.test(r.name)))), `${nama}: pustaka Excel tidak ikut termuat saat dibuka`);
  if (nama === 'Assessment Studio') { await p.getByRole('button', { name: /Impor/ }).first().click(); await p.locator('[aria-modal="true"]').first().waitFor(); await jeda(p); ok(await diDalam(p) && await putar(p, 20), `${nama}: jendela impor menahan fokus`); }
  if (nama === 'Lesson Planner') { const l = p.getByRole('button', { name: 'Lewati dulu' }); await l.waitFor(); await jeda(p); ok(await diDalam(p) && await putar(p, 15), `${nama}: jendela sambutan menahan fokus`); await l.click(); }
  const tombol = nama === 'Assessment Studio' ? (await p.getByRole('button', { name: 'Unduh', exact: true }).click(), p.getByRole('button', { name: 'Template', exact: true }).first()) : p.getByRole('button', { name: 'Unduh Template Excel' });
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), tombol.click()]);
  const isi = XLSX.read(fs.readFileSync(await d.path()));
  ok(isi.SheetNames.length > 0 && Object.keys(isi.Sheets[isi.SheetNames[0]]).length > 5, `${nama}: templat Excel terunduh dan berisi (${isi.SheetNames.length} lembar)`);
  ok(galat.length === 0, `${nama}: tanpa galat ` + galat.join('; '));
  await c.close();
}

{
  const { c, p } = await biasa('/tools/lesson-planner/?mandiri', 390, 780);
  const fab = p.locator('.bot-fab'); await fab.waitFor(); await p.waitForTimeout(400);
  const letak = () => fab.evaluate(e => getComputedStyle(e).visibility);
  ok(await letak() === 'visible', 'tombol bantuan tampak saat halaman dibuka');
  await p.evaluate(() => { document.body.style.minHeight = '4000px'; });
  await p.mouse.wheel(0, 700); await p.waitForTimeout(500);
  ok(await letak() === 'hidden', 'tombol bantuan menepi saat menggulir ke bawah');
  await p.mouse.wheel(0, -200); await p.waitForTimeout(500);
  ok(await letak() === 'visible', 'tombol bantuan kembali saat menggulir ke atas');
  await c.close();
}

{
  const { c, p } = await biasa('/tools/quiz-studio/?mandiri', 700, 360);
  ok(await p.evaluate(() => [...document.querySelectorAll('.eh-top a,.eh-top button')].every(e => !e.getClientRects().length || e.getBoundingClientRect().right <= innerWidth)), 'Quiz Studio 700 px: tombol kepala halaman tidak terpotong');
  await c.close();
}

{
  const { c, p, galat } = await biasa('/tools/quiz-studio/?mandiri');
  await p.waitForFunction(() => window.QSEngine && window.QS);
  await p.evaluate(() => {
    const q = QS.blankQuestion('short_answer'); q.prompt = 'Soal uji'; const z = QS.blankQuiz(); z.quiz.title = 'Kuis uji'; z.quiz.exam_guard.enabled = false; z.questions.push(q);
    const w = document.createElement('div'); document.body.replaceChildren(w); QSEngine.run(w, z, { preview: true });
  });
  for (let i = 0; i < 3 && !await p.getByRole('button', { name: 'Kumpulkan', exact: true }).count(); i++) {
    for (const k of await p.locator('input[type=text]:visible').all()) await k.fill('Murid Uji');
    await p.getByRole('button', { name: /Mulai/ }).first().click(); await jeda(p);
  }
  const kumpul = p.getByRole('button', { name: 'Kumpulkan', exact: true });
  await kumpul.focus(); await p.keyboard.press('Enter'); await jeda(p);
  ok(await diDalam(p) && await aktif(p) === 'Kembali', 'Kuis: konfirmasi kumpulkan berfokus ke tombol aman');
  ok(await putar(p, 5) && await putar(p, 5, 'Shift+Tab'), 'Kuis: Tab tetap di dalam konfirmasi');
  await p.keyboard.press('Escape'); await jeda(p);
  ok(await jumlah(p) === 0 && await aktif(p) === 'Kumpulkan', 'Kuis: Escape membatalkan dan fokus kembali');
  ok(galat.length === 0, 'Kuis: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { build } = req('esbuild');
  const r = await build({ entryPoints: [path.join(ROOT, 'web/src/perangkat-ajar/materi/utils/sanitizeHtml.ts')], bundle: true, write: false, format: 'iife', globalName: 'S' });
  const c = await b.newContext(), p = await c.newPage();
  await p.goto(ORIGIN + '/404.html');
  await p.addScriptTag({ content: r.outputFiles[0].text });
  const bersih = h => p.evaluate(x => [S.sanitizeHtmlPreview(x), S.sanitizeMediaPreview(x)], h);
  const cek = async (h, f, m) => ok((await bersih(h)).every(f), 'penyaring: ' + m);
  await cek('&lt;img src=x onerror=alert(1)&gt;', x => !/<img/.test(x) && /&lt;img/.test(x), 'teks ter-encode tetap menjadi teks');
  await cek('<img src="https://contoh.id/a.png" onerror="alert(1)" style="position:fixed" id="root" name="body">', x => /<img src="https:\/\/contoh\.id\/a\.png"/.test(x) && !/onerror|style|id=|name=/.test(x), 'gambar dipertahankan, kait skrip dan pengenal dibuang');
  await cek('<svg><script>alert(1)</script></svg><math><a href="javascript:alert(1)">x</a></math>', x => !/<svg|<script|<math|javascript:/.test(x), 'bentuk svg dan math dibuang');
  await cek('<a href="java\tscript:alert(1)">x</a><a href="//jahat.id">y</a>', x => !/href/.test(x), 'tautan berbahaya dibuang');
  await cek('<a href="https://contoh.id" target="_self">x</a>', x => /target="_blank"/.test(x) && /noopener/.test(x), 'tautan membuka tab baru');
  await cek('<div class="fixed inset-0 z-50 p-4 sm:absolute">x</div>', x => x === '<div class="p-4">x</div>', 'kelas yang bisa menutupi layar dibuang');
  await cek('<form action="https://jahat.id"><input name="sandi" type="password"><input><input type="radio"></form>', x => (x.match(/<input/g) || []).length === 1 && !/<form|password/.test(x), 'formulir dan kolom ketik dibuang, pilihan tetap ada');
  await cek('<iframe src="https://jahat.id/x"></iframe><iframe src="https://www.youtube-nocookie.com/embed/a" srcdoc="x"></iframe>', x => (x.match(/<iframe/g) || []).length === 1 && /sandbox=/.test(x) && !/srcdoc/.test(x), 'bingkai hanya dari YouTube dan Vimeo');
  await c.close();
}
await selesai(b);
