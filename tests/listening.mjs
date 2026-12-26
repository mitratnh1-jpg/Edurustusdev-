import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const P = join(process.cwd(), 'web/public'), dir = fs.mkdtempSync(join(tmpdir(), 'listening-'));
vm.runInThisContext(fs.readFileSync(join(P, 'tools/jalur-prompt.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(join(P, 'tools/worksheet-studio/excel.js'), 'utf8'));
await import(join(P, 'tools/quiz-studio/core.js'));
const QS = globalThis.QS, X = globalThis.WSX;

const md = '# Listening\n1. Listen. Where does Ana live?\nAUDIO: Hello, my name is Ana. I live near the market. | Bahasa: en-gb\nA. School\nB. Market\nC. Station\nD. Beach\nANSWER: B\nEXPLANATION: She says so.\n2. Ibu kota Indonesia?\nA. Jakarta\nB. Bandung\nC. Medan\nD. Bali\nANSWER: A';
const q = QS.parseMarkdown(md);
ok(!q.warnings.length && q.questions.length === 2 && q.questions[0].audio.lang === 'en-GB' && q.questions[0].audio.text === 'Hello, my name is Ana. I live near the market.' && !q.questions[1].audio, 'Markdown kuis: AUDIO dan bahasa terbaca per soal');
ok(q.questions[0].options.length === 4 && q.questions[0].answer_key[0] === 'B' && !/AUDIO/.test(q.questions[0].prompt), 'Markdown kuis: pilihan dan kunci tidak terganggu audio');
const dua = QS.parseMarkdown('1. Simak.\nAUDIO: Baris satu.\nBaris dua. | Bahasa: id-ID\nA. a\nB. b\nANSWER: A').questions[0];
ok(dua.audio.text === 'Baris satu.\nBaris dua.' && dua.audio.lang === 'id-ID' && dua.options.length === 2, 'Markdown kuis: audio dua baris tetap utuh');
const norm = (o) => QS.normalize({ schema_version: 2, quiz: { title: 'x' }, questions: [o] }).quiz.questions[0];
const dasar = { id: 'q1', type: 'short_answer', prompt: 'S', answer_key: ['a'] };
ok(!norm({ ...dasar, audio: { text: '   ' } }).audio && norm({ ...dasar, audio: { text: 'x', lang: '"><b>' } }).audio.lang === 'id-ID' && norm({ ...dasar, audio: { text: 'a'.repeat(9999), lang: 'ar-SA' } }).audio.text.length === 1500, 'audio kosong dibuang, kode bahasa disaring, panjang dibatasi');
const kz = (a) => { const z = QS.blankQuiz(); z.questions = [norm(a ? { ...dasar, audio: a } : dasar)]; return QS.hash(z); };
ok(kz() === kz() && kz() !== kz({ text: 'Halo', lang: 'id-ID' }), 'sidik kuis berubah hanya bila ada audio');
const z = QS.blankQuiz(); z.questions = q.questions;
ok(QS.publicPackage(z, false).questions[0].audio.text.startsWith('Hello') && !QS.publicPackage(z, false).questions[0].answer_key, 'paket murid membawa audio tanpa kunci');

const l = X.parseText('# L\nmata pelajaran: Bahasa Inggris\n@dengar Listen to Ana\nteks: Hello, my name is Ana.\nI live near the market.\nbahasa: en-GB\n@mc Where does Ana live?\n- *Market\n- School');
ok(!l.warnings.length && l.ws.blocks[0].type === 'dengar' && l.ws.blocks[0].text === 'Hello, my name is Ana.\nI live near the market.' && l.ws.blocks[0].lang === 'en-GB', 'Markdown LKPD: blok listening terbaca');
ok(X.parseText('# L\n@listening A\nHello there.').ws.blocks[0].text === 'Hello there.', 'Markdown LKPD: teks tanpa label tetap menjadi audio');
ok(X.parseText('# L\n@dengar A').warnings.some((x) => /masih kosong/.test(x)), 'Markdown LKPD: listening kosong diberi peringatan');
const bk = await X.template(), bf = await X.fromFile(new File([bk], 'a.xlsx'));
ok(bf.format === 'Excel', 'templat Excel LKPD tetap terbaca');
const cs = await X.fromFile(new File(['Jenis,Isi 1,Isi 2,Isi 3\nListening,Simak,Halo semua.,id-ID\n'], 'a.csv'));
ok(cs.ws.blocks[0].type === 'dengar' && cs.ws.blocks[0].text === 'Halo semua.' && cs.ws.blocks[0].lang === 'id-ID', 'CSV LKPD: baris listening terbaca');

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { console.log('LEWATI uji peramban: Playwright tidak ada'); }
if (chromium) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const srv = http.createServer((rq, rs) => {
    let f = normalize(decodeURIComponent(rq.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    const t = join(P, f); if (!t.startsWith(P) || !fs.existsSync(t) || fs.statSync(t).isDirectory()) { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'content-type': MIME[extname(t)] || 'application/octet-stream' }); fs.createReadStream(t).pipe(rs);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, br = await chromium.launch();
  const palsu = () => {
    const S = { ucap: [], henti: 0, tunda: 400, gagal: false }; window.UJI = S; let kini = null;
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'en-GB', name: 'Google UK English Female' }, { lang: 'id-ID', name: 'Google Bahasa Indonesia' }],
      cancel() { S.henti++; clearTimeout(kini); }, speak(u) { S.ucap.push({ t: u.text, l: u.lang, r: u.rate, v: u.voice && u.voice.name }); kini = setTimeout(() => S.gagal ? u.onerror() : u.onend(), S.tunda); },
    } });
  };
  const buka = async (jalan, lebar, suara = 'palsu') => {
    const c = await br.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block', acceptDownloads: true }); await c.route((u) => u.hostname !== '127.0.0.1' && u.protocol !== 'file:', (r) => r.abort());
    if (suara === 'palsu') await c.addInitScript(palsu); else await c.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); });
    const g = await c.newPage(); g.setDefaultTimeout(8000); g.salah = []; g.on('pageerror', (e) => g.salah.push(e.message)); g.on('dialog', (d) => d.accept()); await g.goto(jalan.startsWith('file:') ? jalan : B + jalan); return g;
  };
  const luber = (g) => g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const kecil = (g) => g.evaluate(() => [...document.querySelectorAll('.es-alat button')].filter((b) => b.offsetHeight && b.offsetHeight < 43.5).length);
  const kuisHtml = join(dir, 'kuis.html'), lkpdHtml = join(dir, 'lkpd.html');

  for (const lebar of [320, 1280]) {
    const g = await buka('/tools/quiz-studio/', lebar);
    await g.getByRole('button', { name: /Pilih Basic|Mulai Basic/ }).first().click(); await g.waitForTimeout(300);
    await g.getByRole('navigation', { name: 'Langkah' }).getByRole('button', { name: 'Soal' }).click(); await g.getByRole('tab', { name: 'Dibantu AI' }).click();
    await g.getByLabel('Teks Markdown kuis').fill(md); await g.getByRole('button', { name: 'Ganti semua soal' }).click(); await g.locator('.qcard').first().waitFor();
    const ed = g.locator('.qcard').filter({ hasText: 'Listening (terpasang)' }).first();
    ok(await ed.count() === 1 && await ed.getByLabel('Teks yang dibacakan').inputValue() === 'Hello, my name is Ana. I live near the market.' && await ed.getByLabel('Bahasa suara').inputValue() === 'en-GB', `Kuis ${lebar}: editor memuat teks dan bahasa audio`);
    await ed.getByRole('button', { name: 'Putar audio' }).click(); ok((await g.evaluate(() => UJI.ucap[0])).v === 'Google UK English Female', `Kuis ${lebar}: tombol coba memakai suara British`);
    ok(await g.locator('.qcard').filter({ hasText: 'Tambah listening' }).count() >= 1, `Kuis ${lebar}: soal tanpa audio menawarkan panel tertutup`);
    ok(await luber(g) <= 0 && !g.salah.length, `Kuis ${lebar}: editor tidak meluber, tanpa galat ${g.salah}`);
    await ed.screenshot({ path: join(dir, `kuis-editor-${lebar}.png`) });
    if (lebar === 1280) {
      const langkah = g.getByRole('navigation', { name: 'Langkah' });
      await langkah.getByRole('button', { name: 'Identitas' }).click(); for (const [nm, v] of [['Judul kuis', 'Listening'], ['Mata pelajaran', 'Bahasa Inggris']]) await g.locator('#builder .f, #builder .field, #builder div').filter({ has: g.locator('label', { hasText: nm }) }).last().locator('input').first().fill(v); await langkah.getByRole('button', { name: 'Soal' }).click();
      await g.getByRole('checkbox', { name: 'Acak urutan soal' }).setChecked(false); await g.getByRole('tab', { name: 'Dibantu AI' }).click();
      const kotak = g.locator('.qs-forms input[type=checkbox], .qs-form input[type=checkbox]'), banyak = await kotak.count();
      for (let i = 0; i < banyak; i++) await kotak.nth(i).check();
      const pr = await g.getByLabel('Prompt AI').first().inputValue(), ct = QS.parseMarkdown(/FORMAT \(salin strukturnya[^\n]*\n```markdown\n([\s\S]*?)\n```/.exec(pr)[1]);
      ok(banyak > 3 && ct.questions.length === banyak && !ct.warnings.length && ct.questions[0].audio.lang === 'en-GB' && /sepertiga soal memakai audio/.test(pr), `Kuis: contoh prompt ${banyak} bentuk tes terbaca dengan audio ${ct.warnings}`);
      await langkah.getByRole('button', { name: 'Terbit' }).click(); const un = g.waitForEvent('download'); await g.getByRole('button', { name: 'Unduh kuis interaktif (HTML)' }).first().click(); await (await un).saveAs(kuisHtml);
      await g.getByRole('button', { name: 'Cetak soal + kunci' }).click(); ok(/Simak teks yang dibacakan guru[\s\S]*Teks audio: Hello/.test(await g.textContent('body')), 'Kuis: cetakan memberi petunjuk, teks audio di kunci guru');
    }
    await g.context().close();
  }
  {
    const g = await buka('/tools/quiz-studio/', 390);
    const html = await g.evaluate(async (qs) => {
      const z = QS.blankQuiz(); z.quiz.title = 'Listening'; z.quiz.collect = { mode: 'basic', whatsapp: '628123456789', group: '', email: '' }; z.quiz.shuffle_questions = false; z.quiz.shuffle = false; z.questions = qs;
      return location.origin + '/tools/quiz-studio/#/q/' + await QSLocal.encode(z);
    }, q.questions);
    fs.writeFileSync(join(dir, 'tautan.txt'), html);
    await g.context().close();
    for (const [nama, alamat, lebar] of [['tautan', html.replace(/^https?:\/\/[^/]+/, ''), 320], ['berkas HTML', 'file://' + kuisHtml, 390]]) {
      const m = await buka(alamat, lebar);
      await m.waitForSelector('#qs-name'); ok(/1 soal listening/.test(await m.textContent('body')), `Murid ${nama}: aturan menyebut soal listening`);
      await m.fill('#qs-name', 'Budi'); if (await m.locator('#qs-class').count()) await m.fill('#qs-class', '7A'); await m.getByText('Mulai mengerjakan').click(); await m.waitForSelector('.qs-step');
      for (let i = 0; i < 2 && !await m.locator('.es-suara').count(); i++) await m.locator('.qs-nav button').nth(i).click();
      ok(await m.locator('.es-suara').count() === 1 && !/live near the market/.test(await m.evaluate(() => document.querySelector('.qs-root').innerText)), `Murid ${nama}: audio ada, teksnya tidak terlihat`);
      ok(await m.locator('.es-alat button').count() === 3 && await kecil(m) === 0 && await luber(m) <= 0, `Murid ${nama} ${lebar}px: tiga tombol, cukup besar, tidak meluber`);
      await m.screenshot({ path: join(dir, `murid-${lebar}.png`) });
      await m.getByRole('button', { name: 'Putar audio' }).click(); await m.waitForFunction(() => UJI.ucap.length >= 2);
      ok(await m.evaluate(() => UJI.ucap[0].l === 'en-GB' && UJI.ucap[0].r === 0.95), `Murid ${nama}: dibacakan en-GB kalimat demi kalimat`);
      await m.getByRole('button', { name: 'Putar pelan' }).click(); ok(await m.evaluate(() => UJI.ucap.at(-1).r === 0.7), `Murid ${nama}: putar pelan`);
      await m.getByRole('button', { name: 'Berhenti' }).click(); const n = await m.evaluate(() => UJI.ucap.length); await m.waitForTimeout(700); ok(await m.evaluate(() => UJI.ucap.length) === n, `Murid ${nama}: berhenti benar-benar berhenti`);
      await m.getByRole('button', { name: 'Putar audio' }).click(); const h = await m.evaluate(() => UJI.henti), kini = await m.evaluate(() => [...document.querySelectorAll('.qs-nav button')].findIndex((x) => x.classList.contains('cur')));
      await m.locator('.qs-nav button').nth(kini ? 0 : 1).click(); ok(await m.evaluate(() => UJI.henti) > h && await m.locator('.es-suara').count() === 0, `Murid ${nama}: pindah soal menghentikan suara`);
      ok(!m.salah.length, `Murid ${nama}: tanpa galat ${m.salah}`);
      await m.context().close();
    }
    const t = await buka('file://' + kuisHtml, 390, 'tidak');
    await t.fill('#qs-name', 'Budi'); if (await t.locator('#qs-class').count()) await t.fill('#qs-class', '7A'); await t.getByText('Mulai mengerjakan').click(); await t.waitForSelector('.qs-step');
    for (let i = 0; i < 2 && !await t.locator('.es-suara').count(); i++) await t.locator('.qs-nav button').nth(i).click();
    await t.getByRole('button', { name: 'Putar audio' }).click(); ok(await t.getByText('I live near the market').isVisible() && !t.salah.length, 'Peramban tanpa suara: teks ditampilkan sebagai gantinya');
    await t.context().close();
  }
  for (const lebar of [320, 1280]) {
    const g = await buka('/tools/worksheet-studio/', lebar);
    await g.getByRole('button', { name: 'Pilih Basic' }).click();
    await g.fill('#st-t', 'Introducing Yourself'); await g.click('#st-t-manual'); await g.getByRole('button', { name: 'Buat lembar dan susun manual' }).click(); await g.getByRole('button', { name: 'Tambah blok Listening' }).click();
    const b = g.locator('article').filter({ hasText: 'Listening' }).last();
    await g.waitForFunction(() => document.activeElement.id.startsWith('blk-'));
    await b.getByLabel('Teks yang dibacakan').click(); await g.keyboard.type('Halo.'); await b.getByRole('button', { name: 'Putar audio' }).click();
    ok(await g.evaluate(() => UJI.ucap.splice(0).length) === 1, `LKPD ${lebar}: tekanan pertama setelah mengetik langsung bersuara`);
    await b.getByLabel('Teks yang dibacakan').fill('Hello, my name is Ana. I live near the market.'); await b.getByLabel('Bahasa suara').selectOption('en-GB');
    await b.getByRole('button', { name: 'Putar audio' }).click(); ok(await g.evaluate(() => UJI.ucap[0].l === 'en-GB'), `LKPD ${lebar}: tombol coba di editor memakai en-GB`);
    ok(await luber(g) <= 0 && await kecil(g) === 0, `LKPD ${lebar}: editor tidak meluber`); await b.screenshot({ path: join(dir, `lkpd-editor-${lebar}.png`) });
    await g.locator('#nav').getByRole('button', { name: 'Pratinjau' }).click(); await g.fill('#we-n', 'Budi'); await g.locator('.ws-pv').getByRole('button', { name: /Mulai/ }).click();
    await g.locator('.ws-pv .es-suara').waitFor(); ok(!/live near the market/.test(await g.evaluate(() => document.querySelector('.ws-pv').innerText)) && await luber(g) <= 0, `LKPD ${lebar}: murid melihat pemutar tanpa teks`);
    await g.locator('.ws-pv .es-suara').getByRole('button', { name: 'Putar pelan' }).click(); ok(await g.evaluate(() => UJI.ucap.at(-1).r === 0.7), `LKPD ${lebar}: putar pelan`);
    await g.locator('.ws-pv').screenshot({ path: join(dir, `lkpd-murid-${lebar}.png`) });
    const h = await g.evaluate(() => UJI.henti); await g.getByRole('button', { name: 'Cetak PDF' }).first().click(); await g.waitForTimeout(300);
    ok(await g.evaluate(() => UJI.henti) > h, `LKPD ${lebar}: keluar dari pratinjau menghentikan suara`);
    ok(/Simak teks yang dibacakan guru/.test(await g.textContent('body')), `LKPD ${lebar}: cetakan memberi petunjuk menyimak`);
    await g.locator('#nav').getByRole('button', { name: 'Kirim' }).click(); const un = g.waitForEvent('download'); await g.getByRole('button', { name: 'Unduh HTML mandiri' }).click(); await (await un).saveAs(lkpdHtml);
    ok(!g.salah.length, `LKPD ${lebar}: tanpa galat ${g.salah}`);
    await g.context().close();
  }
  {
    const m = await buka('file://' + lkpdHtml, 390); await m.fill('#we-n', 'Budi'); await m.getByRole('button', { name: /Mulai/ }).click(); await m.locator('.es-suara').waitFor(); await m.getByRole('button', { name: 'Putar audio' }).click();
    ok(await m.evaluate(() => UJI.ucap[0].l === 'en-GB') && !m.salah.length, `HTML mandiri LKPD: listening berjalan tanpa situs ${m.salah}`); await m.context().close();
  }
  await br.close(); srv.close(); console.log('Tangkapan layar: ' + dir);
}
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
