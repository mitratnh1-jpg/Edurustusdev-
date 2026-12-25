import fs from 'node:fs';
import { chromium, ok, selesai, ORIGIN, API, sesi } from './lib/browser.mjs';

const REF = new URL(API).hostname.split('.')[0], FOTO = process.env.FOTO;
const b = await chromium.launch();
const PID = 'abcdefghijkl', KOL = 'k'.repeat(24), URL_LAMA = 'https://edu.rutusdev.com/s/' + PID;
const rapi = s => String(s).replace(/\s+/g, ' ').trim();

async function buka(app, { lebar = 1280, pro = true, ls = {}, ss = {}, live = [] } = {}) {
  const c = await b.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block' });
  const x = { c, panggil: [], unggah: [], galat: [] };
  await c.addInitScript(([k, v, a, s, d, p]) => {
    if (p) { localStorage.setItem(k, v); window.EDU_RUANG = true; }
    localStorage.setItem('edu.ai-notice', '1'); localStorage.setItem('edu.alur.murid', '0');
    for (const [i, j] of Object.entries(a)) if (localStorage.getItem(i) === null) localStorage.setItem(i, j);
    for (const [i, j] of Object.entries(s)) sessionStorage.setItem(i, j);
  }, [`sb-${REF}-auth-token`, JSON.stringify(sesi), ls, ss, null, pro]);
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: r.request().url().includes('/api/edu/q/') ? '{"ok":true,"registered":1}' : '[]' }));
  await c.route(ORIGIN + '/api/**', r => {
    const q = r.request(), p = new URL(q.url()).pathname.replace('/api/', ''), J = d => r.fulfill({ contentType: 'application/json', body: JSON.stringify(d) });
    x.panggil.push(q.method() + ' ' + p);
    if (/pages$/.test(p) && q.method() === 'POST') { x.unggah.push({ html: q.postData(), page: q.headers()['x-page'] || '' }); return J({ id: PID, url: URL_LAMA, updated: x.unggah.length > 1 }); }
    if (/collectors$/.test(p)) return J({ id: KOL, admin_token: 't'.repeat(32) });
    if (/results$/.test(p)) return J({ results: [], lanjut: null });
    if (/live$/.test(p)) return J({ items: live, bulan: 1, batas: 100, murid: 150, boleh: true });
    if (/edu\/me$/.test(p)) return J({ entitlement: { status: 'active', submissions_month: 2000 }, usage: { submissions_month: 3 } });
    return J({});
  });
  x.p = await c.newPage(); x.p.on('pageerror', e => x.galat.push(e.message)); x.p.on('dialog', d => d.accept());
  await x.p.goto(`${ORIGIN}/tools/${app}/${pro ? '' : '?mandiri'}`); await x.p.waitForTimeout(1200);
  x.foto = async n => { if (FOTO) { fs.mkdirSync(FOTO, { recursive: true }); await x.p.screenshot({ path: `${FOTO}/${n}.png`, fullPage: false }); } };
  x.lebih = () => x.p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  x.dekat = re => x.panggil.filter(s => re.test(s)).length;
  return x;
}
const DATA = (slides = []) => ({ v: 1, judul: 'Materi Uji', mapel: 'IPA', kelas: 'VII', slides: [{ id: 'n1', bagian: 'materi', kind: 'kartu', judul: 'Fotosintesis', isi: 'Tumbuhan membuat makanan sendiri.' }, ...slides], opsi: {}, jalur: 'tulis', kirim: {}, kid: 'uji12345' });
const lms = (o = {}, s) => buka('learning-media-studio', { ...o, ls: { 'edu.lms.v1': JSON.stringify(DATA(s)), ...o.ls } });
const alat = p => p.getByRole('toolbar', { name: 'Alat slide' }), pilih = (p, n) => p.getByRole('radio', { name: new RegExp('^' + n) });
const bagian = async (nama, f) => { try { await f(); } catch (e) { ok(false, nama + ': ' + e.message.split('\n')[0]); } };

for (const lebar of [320, 800, 1280]) await bagian(`slide ${lebar}`, async () => {
  const x = await lms({ lebar, ls: { 'edu.pages.slide': '{}' } }), { p } = x, T = `slide PRO ${lebar}px: `;
  await alat(p).waitFor();
  ok(await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).count() === 1 && await alat(p).getByRole('button', { name: /Interaksi Kelas|Ekspor/ }).count() === 0, T + 'satu tombol Bagikan, tombol Interaksi Kelas tidak terpisah lagi');
  await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click();
  const radio = p.getByRole('radiogroup', { name: 'Cara membagikan slide' }).getByRole('radio');
  ok(await radio.count() === 2 && await p.getByRole('radio', { checked: true }).count() === 0, T + 'dua pilihan, belum ada yang dipilih');
  await p.waitForTimeout(500); ok(x.dekat(/live|pages|results/) === 0, T + 'membuka Bagikan belum memanggil server');
  await x.foto(`slide-${lebar}-pilih`);
  await pilih(p, 'Interaksi Kelas').click();
  await p.getByRole('button', { name: 'Mulai sesi dan buka panel kontrol' }).waitFor();
  const t = rapi(await p.locator('body').innerText());
  ok(!/Cara standar|Langsung di kelas/.test(t) && /Riwayat sesi/.test(t) && await p.getByRole('button', { name: 'Buat tautan murid' }).count() === 0, T + 'Interaksi Kelas: mulai sesi dan riwayat, tanpa pilihan ganda');
  ok(x.unggah.length === 0, T + 'Interaksi Kelas tidak membuat tautan slide');
  await x.foto(`slide-${lebar}-kelas`);
  await pilih(p, 'Slide biasa').click(); await p.getByRole('button', { name: 'Buat tautan murid' }).waitFor();
  ok(await p.getByLabel(/^Tanpa interaksi/).count() === 0, T + 'tanpa slide interaktif, centang Tanpa interaksi tidak tampil');
  ok(await p.getByRole('button', { name: /Mulai sesi/ }).count() === 0, T + 'Slide biasa: tidak ada tombol sesi');
  await pilih(p, 'Interaksi Kelas').click(); await p.getByRole('button', { name: '+ Jajak Pendapat' }).click();
  await pilih(p, 'Slide biasa').click(); const centang = p.getByLabel(/^Tanpa interaksi/); await centang.waitFor();
  ok(!(await centang.isChecked()), T + 'centang Tanpa interaksi tampil bila ada slide interaktif');
  await p.getByRole('button', { name: 'Buat tautan murid' }).click(); await p.getByLabel('Tautan murid', { exact: true }).waitFor();
  ok(x.unggah.length === 1 && /"?lv"?:0/.test(x.unggah[0].html), T + 'tautan dibuat, murid bisa menjawab');
  await centang.check(); await p.getByRole('button', { name: 'Perbarui tautan murid' }).click(); await p.getByText('Tautan diperbarui dengan isi terbaru').waitFor();
  ok(x.unggah.length === 2 && /"?lv"?:1/.test(x.unggah[1].html) && x.unggah[1].page === PID, T + 'Tanpa interaksi ikut ke tautan yang sama');
  await centang.scrollIntoViewIfNeeded(); await x.foto(`slide-${lebar}-biasa`);
  await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click(); await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click();
  ok(await pilih(p, 'Slide biasa').getAttribute('aria-checked') === 'true', T + 'pilihan diingat selama editor terbuka');
  ok(await x.lebih() <= 0, T + 'tidak meluber'); ok(!x.galat.length, T + 'tanpa galat ' + x.galat.join()); await x.c.close();
});

await bagian('slide lama', async () => {
  const kunci = await (async () => { const x = await lms(); const { p } = x; await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click(); await pilih(p, 'Slide biasa').click(); await p.getByRole('button', { name: 'Buat tautan murid' }).click(); await p.getByLabel('Tautan murid', { exact: true }).waitFor(); const k = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('edu.pages.slide')))[0]); await x.c.close(); return k; })();
  const x = await lms({ ls: { 'edu.pages.slide': JSON.stringify({ [kunci]: { id: PID, url: URL_LAMA, h: 'lama' } }) } }), { p } = x;
  await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click(); await p.waitForTimeout(800);
  ok(x.unggah.length === 0, 'tautan lama: membuka Bagikan saja tidak mengubah isi yang dilihat murid');
  await pilih(p, 'Slide biasa').click();
  ok(await p.getByLabel('Tautan murid', { exact: true }).inputValue() === URL_LAMA, 'tautan lama tetap dipakai, alamat sama'); await x.c.close();
});

await bagian('sesi berjalan', async () => {
  const s = { id: 'sesiuji', kode: 'ABC234', kunci: 'x', exp: Date.now() + 36e5, gabung: 'https://edu.rutusdev.com/ikut/?k=ABC234', ws: 'wss://edu.rutusdev.com/api/live/ws/ABC234', cap: 150, sidik: '' };
  const x = await lms({ ss: { 'edu.live.sesi': JSON.stringify(s) }, live: [{ id: 'sesiuji', code: 'ABC234', title: 'Materi Uji', qn: 0, cap: 150, created_at: Date.now(), ended_at: null, peak: 0, responses: 0, aktif: true }] }), { p } = x;
  await alat(p).getByRole('button', { name: 'Bagikan', exact: true }).click(); await p.getByRole('button', { name: 'Buka panel kontrol' }).waitFor();
  ok(await pilih(p, 'Interaksi Kelas').getAttribute('aria-checked') === 'true' && (await p.locator('body').innerText()).includes('ABC234'), 'sesi berjalan: Bagikan langsung menampilkan kode sesi'); await x.c.close();
});

await bagian('slide Free', async () => {
  const x = await lms({ pro: false }), { p } = x; await alat(p).getByRole('button', { name: 'Ekspor', exact: true }).click();
  ok(await p.getByRole('button', { name: 'Unduh HTML', exact: true }).count() === 1 && await p.getByRole('radiogroup', { name: 'Cara membagikan slide' }).count() === 0 && await alat(p).getByRole('button', { name: 'Bagikan' }).count() === 0, 'slide Free: Ekspor tetap seperti semula'); await x.c.close();
});

for (const lebar of [320, 800, 1280]) await bagian(`kuis ${lebar}`, async () => {
  const x = await buka('quiz-studio', { lebar }), { p } = x, nav = p.locator('.al-nav'), T = `kuis PRO ${lebar}px: `;
  ok(!/Jenis implementasi/.test(await p.locator('body').innerText()), T + 'tidak ada baris jenis implementasi yang tidak bisa dipilih');
  await nav.getByRole('button', { name: 'Bagikan', exact: true }).click(); await p.getByRole('button', { name: 'Buat tautan murid' }).waitFor();
  const t = rapi(await p.locator('#builder').innerText());
  ok(await p.getByRole('heading', { name: 'Bagikan kuis' }).count() === 1 && (t.match(/Pro Cloud/g) || []).length === 0 && !/Basic|Connected|Spreadsheet|null|undefined/.test(t), T + 'satu bagian Bagikan tanpa penjelasan ganda');
  ok(await p.getByRole('button', { name: 'Buat tautan murid' }).count() === 1 && /Rekap hasil murid/.test(t) && /Coba kuis/.test(t) && /Cetak soal/.test(t) && /Simpan JSON/.test(t), T + 'tautan, rekap, pratinjau, cetak, dan simpan tetap ada');
  await x.foto(`kuis-${lebar}`); ok(await x.lebih() <= 0, T + 'tidak meluber'); ok(!x.galat.length, T + 'tanpa galat ' + x.galat.join()); await x.c.close();
});
await bagian('kuis Free', async () => {
  const x = await buka('quiz-studio', { pro: false }), { p } = x;
  ok(await p.locator('button[data-mode=basic]').count() === 1 && await p.locator('button[data-mode=connected]').count() === 1, 'kuis Free: Basic dan Connected tetap ada');
  await p.click('button[data-mode=connected]'); await p.locator('.al-nav').getByRole('button', { name: 'Terbit', exact: true }).click(); const t = rapi(await p.locator('#builder').innerText());
  ok(/Salin kode Apps Script/.test(t) && /Unduh kuis interaktif/.test(t) && /Ganti jenis/.test(t) && /Terbitkan di Blogger/.test(t), 'kuis Free: jalur Connected lengkap seperti semula'); await x.c.close();
});

for (const lebar of [320, 800, 1280]) await bagian(`LKPD ${lebar}`, async () => {
  const x = await buka('worksheet-studio', { lebar }), { p } = x, T = `LKPD PRO ${lebar}px: `;
  ok(!/Jenis implementasi/.test(await p.locator('body').innerText()), T + 'tidak ada baris jenis implementasi yang tidak bisa dipilih');
  await p.locator('#st-t').fill('LEMBAR UJI'); await p.locator('#st-t-manual').click(); await p.locator('button:visible', { hasText: /^Buat lembar dan susun manual$/ }).first().click(); await p.waitForTimeout(700);
  await p.locator('#nav').getByRole('button', { name: 'Bagikan', exact: true }).click(); await p.getByRole('button', { name: 'Buat tautan murid' }).waitFor();
  const t = rapi(await p.locator('body').innerText());
  ok(await p.getByRole('heading', { level: 1, name: 'Bagikan', exact: true }).count() === 1 && !/Pro Cloud|Tujuan hasil murid|Unduh HTML mandiri|\bnull\b|undefined/.test(t), T + 'satu bagian Bagikan');
  ok(await p.getByRole('button', { name: 'Buat tautan murid' }).count() === 1 && await p.getByRole('link', { name: 'Buka Ruang pengumpulan' }).count() === 1 && /180 hari/.test(t), T + 'tautan, info hasil, dan Ruang pengumpulan tetap ada');
  await x.foto(`lkpd-${lebar}`); ok(await x.lebih() <= 0, T + 'tidak meluber'); ok(!x.galat.length, T + 'tanpa galat ' + x.galat.join()); await x.c.close();
});
await bagian('LKPD Free', async () => {
  const x = await buka('worksheet-studio', { pro: false }), { p } = x;
  ok(await p.getByRole('button', { name: 'Pilih Basic' }).count() === 1 && await p.getByRole('button', { name: 'Pilih Connected' }).count() === 1, 'LKPD Free: Basic dan Connected tetap ada');
  await p.getByRole('button', { name: 'Pilih Connected' }).click(); await p.locator('#st-t').fill('LEMBAR UJI'); await p.locator('#st-t-manual').click(); await p.locator('button:visible', { hasText: /^Buat lembar dan susun manual$/ }).first().click(); await p.waitForTimeout(700);
  await p.locator('#nav').getByRole('button', { name: 'Kirim', exact: true }).click(); const t = rapi(await p.locator('body').innerText());
  ok(/Tujuan hasil murid/.test(t) && /Google Spreadsheet guru/.test(t) && /Unduh HTML mandiri/.test(t) && /Tautan dan kode QR/.test(t), 'LKPD Free: jalur Connected lengkap seperti semula'); await x.c.close();
});
for (const lebar of [320, 800, 1280]) await bagian(`edit interaksi ${lebar}`, async () => {
  const x = await lms({ lebar }), { p } = x, T = `edit interaksi ${lebar}px: `, daftar = p.getByRole('region', { name: 'Interaksi Kelas' });
  const isi = () => p.evaluate(() => JSON.parse(localStorage.getItem('edu.lms.v1')).slides.map(s => s.isi));
  await alat(p).getByRole('button', { name: 'Bagikan' }).click(); await pilih(p, 'Interaksi Kelas').click();
  await p.getByText('Cara murid mengikuti (5 langkah)').click(); ok(await daftar.locator('.edc-alur li svg').count() === 5, T + 'cara murid mengikuti bergambar'); await daftar.locator('.edc-alur').scrollIntoViewIfNeeded(); await x.foto(`alur-kelas-${lebar}`); ok(await x.lebih() <= 0, T + 'langkah murid tidak meluber');
  await p.getByRole('button', { name: '+ Jajak Pendapat' }).click(); const ed = p.getByRole('group', { name: 'Edit Jajak Pendapat' }); await ed.waitFor();
  await ed.getByLabel('Pertanyaan').fill('Warna daun?'); await ed.getByLabel('Pilihan 1', { exact: true }).fill('Hijau'); await ed.getByLabel('Pilihan 2', { exact: true }).fill('Biru'); await ed.getByRole('button', { name: 'Hapus pilihan 4' }).click(); await ed.getByRole('button', { name: 'Hapus pilihan 3' }).click();
  ok(await ed.getByRole('button', { name: 'Hapus pilihan 2' }).isDisabled(), T + 'minimal dua pilihan'); await ed.getByLabel('Pilihan 1 benar').check();
  await ed.scrollIntoViewIfNeeded(); await x.foto(`edit-${lebar}`); ok(await x.lebih() <= 0, T + 'editor tidak meluber');
  await ed.getByRole('button', { name: 'Simpan perubahan' }).click(); await p.waitForTimeout(700); ok((await isi()).includes('[Jajak] Warna daun? | Hijau | Biru | Kunci: A'), T + 'perubahan tersimpan ke slide');
  await p.getByRole('button', { name: '+ Curah Pendapat' }).click(); await p.getByRole('button', { name: 'Batal' }).click(); ok(await daftar.locator('ul > li', { has: p.getByRole('button', { name: /^Hapus / }) }).count() === 2, T + 'dua interaksi di daftar');
  await x.foto(`daftar-${lebar}`); await p.getByRole('button', { name: 'Hapus Jajak Pendapat: Warna daun?' }).click(); await p.waitForTimeout(700); const s = await isi();
  ok(s.length === 2 && s[0] === 'Tumbuhan membuat makanan sendiri.' && /^\[Curah\]/.test(s[1]), T + 'hapus hanya menghapus yang dipilih'); ok(!x.galat.length, T + 'tanpa galat ' + x.galat.join()); await x.c.close();
});

const isiPrompt = async p => { await p.getByRole('button', { name: /Siapkan & salin prompt/ }).click(); return p.getByLabel('Prompt AI siap salin').inputValue(); };
for (const lebar of [320, 800, 1280]) await bagian(`konsep ${lebar}`, async () => {
  const x = await buka('learning-media-studio', { lebar }), { p } = x, T = `konsep awal PRO ${lebar}px: `, grup = p.getByRole('radiogroup', { name: 'Konsep slide' });
  await grup.waitFor();
  ok(await grup.getByRole('radio').count() === 2 && await grup.locator('[aria-checked=true]').count() === 0 && await grup.locator('svg').count() === 2, T + 'dua pilihan bergambar, belum ada yang dipilih');
  const buku = p.locator('details', { hasText: 'Langkah pembuatan dan perbedaannya' });
  ok(await buku.locator('ol li svg').count() === 10 && await buku.locator('tbody tr').count() === 6, T + 'langkah bergambar dan tabel perbedaan tampil');
  await x.foto(`konsep-awal-${lebar}`); ok(await x.lebih() <= 0, T + 'tidak meluber');
  await p.getByLabel(/Judul atau topik/).fill('Siklus Air'); await pilih(p, 'Interaksi Kelas').click();
  ok(await buku.locator('ol li svg').count() === 5 && /Mulai sesi/.test(await buku.innerText()), T + 'langkah mengikuti pilihan');
  await buku.scrollIntoViewIfNeeded(); await x.foto(`konsep-langkah-${lebar}`);
  await p.getByRole('tab', { name: 'Dibantu AI' }).click(); await p.getByRole('button', { name: 'Mulai dengan AI' }).click(); await p.getByLabel(/Ceritakan kegiatan/).waitFor();
  ok(await pilih(p, 'Interaksi Kelas').getAttribute('aria-checked') === 'true' && await p.getByRole('radio', { name: /JSON/ }).isDisabled(), T + 'pilihan terbawa ke panel AI');
  await p.getByText('Yang akan disusun:').waitFor(); ok(/Yang akan disusun: Interaksi Kelas ·/.test(rapi(await p.locator('body').innerText())), T + 'ringkasan menyebut konsep');
  await grup.scrollIntoViewIfNeeded(); await x.foto(`konsep-ai-${lebar}`); ok(await x.lebih() <= 0, T + 'panel AI tidak meluber');
  const kelas = await isiPrompt(p); ok(/KONSEP SLIDE: INTERAKSI KELAS/.test(kelas) && /4 sampai 6 baris \[Jajak\]/.test(kelas), T + 'prompt Interaksi Kelas');
  await pilih(p, 'Slide biasa').click(); const biasa = await isiPrompt(p);
  ok(/KONSEP SLIDE: SLIDE BIASA/.test(biasa) && !/^\[(Jajak|Terbuka|Curah)\]/m.test(biasa), T + 'prompt Slide biasa tanpa elemen interaktif');
  await p.getByLabel('Keluaran JSON atau teks slide dari AI').fill('[Slide] Uji | Bahasa: id-ID\n[Jajak] Setuju? | Ya | Tidak\n[Info] Catatan uji.');
  await p.getByRole('button', { name: 'Periksa isi' }).click(); ok(await p.getByText(/Anda memilih Slide biasa, tetapi AI membuat 1 elemen interaktif/).count() === 1, T + 'hasil AI yang tidak sesuai konsep diberi catatan');
  await p.getByRole('button', { name: '4. Terapkan ke slide' }).click(); await alat(p).getByRole('button', { name: 'Bagikan' }).click();
  ok(/Pilihan awal Anda/.test(await p.getByRole('radiogroup', { name: 'Cara membagikan slide' }).getByRole('radio', { name: /^Slide biasa/ }).innerText()) && x.unggah.length === 0, T + 'Bagikan menandai pilihan awal tanpa mengunggah apa pun');
  await x.foto(`konsep-bagikan-${lebar}`); await p.waitForTimeout(700); await p.reload(); await p.waitForTimeout(900);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('edu.lms.v1')).opsi.konsep) === 'biasa', T + 'pilihan tersimpan setelah dimuat ulang'); ok(!x.galat.length, T + 'tanpa galat ' + x.galat.join()); await x.c.close();
});
await bagian('konsep Free', async () => {
  const x = await buka('learning-media-studio', { pro: false }), { p } = x;
  ok(await p.getByRole('radiogroup', { name: 'Konsep slide' }).count() === 0 && await p.getByRole('heading', { name: '2. Pilih cara mengisi' }).count() === 1, 'Free: layar awal tidak berubah');
  await p.getByLabel(/Judul atau topik/).fill('Siklus Air'); await p.getByRole('tab', { name: 'Dibantu AI' }).click(); await p.getByRole('button', { name: 'Mulai dengan AI' }).click(); await p.getByLabel(/Ceritakan kegiatan/).waitFor();
  const t = await isiPrompt(p); ok(!/KONSEP SLIDE/.test(t) && /2 sampai 4 baris \[Jajak\]/.test(t) && await p.getByRole('radiogroup', { name: 'Konsep slide' }).count() === 0, 'Free: panel dan prompt AI tidak berubah'); await x.c.close();
});
await bagian('Lesson Planner', async () => {
  const x = await buka('lesson-planner', { lebar: 800, ls: { 'rpp-generator:v1:ui': JSON.stringify({ step: 'atp' }) } }), { p } = x, T = 'Lesson Planner PRO: ';
  const tutup = p.locator('button:visible', { hasText: /^(Tutup|Lewati dulu)$/ }); if (await tutup.count()) await tutup.first().click();
  await p.locator('input[type=file][accept*=".xls"]').first().setInputFiles({ name: 'r.csv', mimeType: 'text/csv', buffer: Buffer.from('No,Elemen,Capaian Pembelajaran,Lingkup Materi Pokok,JP\n1,Bilangan,CP satu,Pecahan,4\n') }); await p.waitForTimeout(1200);
  await p.locator('button:visible', { hasText: /03\s*Materi/ }).first().click(); await p.waitForTimeout(900); await p.locator('button:visible', { hasText: 'Buka editor slide' }).first().click();
  await alat(p).getByRole('button', { name: 'Susun Slide' }).click(); const ai = p.getByRole('region', { name: 'Buat slide dengan AI dan parser HTML' }); await ai.getByRole('button', { name: 'Buka', exact: true }).click();
  await pilih(p, 'Interaksi Kelas').click(); await p.getByLabel(/Ceritakan kegiatan/).fill('Belajar pecahan.'); ok(/KONSEP SLIDE: INTERAKSI KELAS/.test(await isiPrompt(p)), T + 'konsep dipakai prompt AI');
  await pilih(p, 'Interaksi Kelas').scrollIntoViewIfNeeded(); await x.foto('lp-konsep'); await alat(p).getByRole('button', { name: 'Bagikan' }).click();
  ok(/Pilihan awal Anda/.test(await p.getByRole('radiogroup', { name: 'Cara membagikan slide' }).getByRole('radio', { name: /^Interaksi Kelas/ }).innerText()), T + 'Bagikan menandai pilihan'); ok(await x.lebih() <= 0 && !x.galat.length, T + 'tidak meluber, tanpa galat ' + x.galat.join()); await x.c.close();
});
await selesai(b);
