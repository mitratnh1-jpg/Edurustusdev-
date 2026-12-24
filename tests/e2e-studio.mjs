import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, ok, selesai, guru, ORIGIN, API } from './lib/browser.mjs';

const XLSX = createRequire(import.meta.url)('xlsx');
const b = await chromium.launch();

{
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
  const minta = [];
  let status = 'lobby';
  await c.route(ORIGIN + '/api/**', r => {
    const q = r.request(), u = new URL(q.url());
    minta.push(q.method() + ' ' + u.pathname);
    const J = (x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(x) });
    const kamar = { code: 'ABCDEFGH', title: 'Ruang Uji', status, duration_min: 30, expires_at: new Date(Date.now() + 36e5).toISOString() };
    if (u.pathname.endsWith('/rooms/ABCDEFGH/join')) return J({ resumed: false, token: 't'.repeat(43), participantId: 'p1', sessionId: 's1', room: kamar, progress: { score: 0, correct_count: 0, wrong_count: 0, stars_collected: 0, answered_ids: [] }, config: { theme: 'hutan', worldWidth: 2200, stars: [], missions: [{ id: 'm1', x: 600, prompt: 'Soal uji?', options: ['A', 'B'], points: 10 }] } }, 201);
    if (u.pathname.endsWith('/join')) return J({ error: 'notfound', detail: 'Kode ruang tidak ditemukan.' }, 404);
    if (/\/rooms\/ABCDEFGH$/.test(u.pathname)) return J({ ...kamar, room: kamar });
    return J({ error: 'auth' }, 401);
  });
  const p = await c.newPage(), galat = [];
  p.on('pageerror', e => galat.push(e.message));
  await p.goto(ORIGIN + '/tools/game-studio/?kode=ABCDEFGH');
  await p.getByLabel('Nama Panggilan').fill('Bima Uji');
  ok(await p.getByText('Mode Pratinjau Lokal').count() === 0, 'ruang kelas: murid tanpa akun tidak masuk mode pratinjau lokal');
  await p.getByRole('button', { name: 'Masuk ke Ruang' }).click();
  await p.getByText('Terhubung ke ruang').waitFor({ timeout: 8000 });
  ok(minta.includes('POST /api/game/rooms/ABCDEFGH/join'), 'ruang kelas: kode dari tautan dicari di server');
  await p.getByRole('button', { name: 'Masuk ke Permainan Sekarang' }).click();
  await p.locator('canvas').first().waitFor({ timeout: 15000 });
  ok(galat.length === 0, 'ruang kelas: permainan terbuka tanpa galat ' + galat.join('; '));
  await p.goto(ORIGIN + '/tools/game-studio/?kode=ZZZZZZZZ');
  await p.getByLabel('Nama Panggilan').fill('Bima Uji');
  await p.getByRole('button', { name: 'Masuk ke Ruang' }).click();
  ok(await p.getByText('Kode ruang tidak ditemukan.').waitFor({ timeout: 8000 }).then(() => true, () => false), 'ruang kelas: kode salah dijawab oleh server');
  await c.close();
}

{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'as-'));
  const P = n => Array.from({ length: 5 }, (_, i) => (i < n ? 'pernyataan ' + (i + 1) : ''));
  const S = (no, bentuk, kunci, n, kat = '-') => [no, bentuk, kunci, 'SOAL-' + no, ...P(n), kat, 3, ''];
  const KAT = 'PG Kompleks Kategori (3 Pernyataan)', MCMA = 'PG Kompleks MCMA (5 Pernyataan)', PG = 'PG Sederhana (Option A-E)';
  const baris = [S(1, PG, 'D', 5), S(2, MCMA, '1, 3, 5', 5), S(3, KAT, 'B-S-B', 3, 'Benar / Salah'), S(4, KAT, 'Sesuai, Tidak Sesuai, Sesuai', 3, 'Sesuai / Tidak Sesuai'), S(5, PG, 'B', 3), S(6, KAT, 'Setuju, Tidak Setuju, Tidak Setuju', 3, 'Setuju / Tidak Setuju'), S(7, '', 'C', 3), S(8, KAT, 'Fakta, Non-fakta, Fakta', 3, 'Fakta / Non-fakta'), S(9, PG, '', 5)];
  const harap = { 3: 'Benar, Salah, Benar', 4: 'Sesuai, Tidak Sesuai, Sesuai', 6: 'Setuju, Tidak Setuju, Tidak Setuju', 8: 'Fakta, Non-fakta, Fakta' };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['No', 'Bentuk Soal', 'Kunci', 'Soal', 'Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D', 'Pilihan E', 'Kategori', 'Skor', 'Pembahasan'], ...baris]), 'DATA SOAL');
  const berkas = path.join(dir, 'kunci.xlsx');
  XLSX.writeFile(wb, berkas);
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
  await c.route(ORIGIN + '/api/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await c.addInitScript(() => localStorage.setItem('edu.ai-notice', '1'));
  const p = await c.newPage(), galat = [];
  p.on('pageerror', e => galat.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto(ORIGIN + '/tools/assessment-studio/');
  const lihat = q => q.filter({ visible: true }).first();
  await lihat(p.locator('button', { hasText: 'Impor/Ekspor' })).click();
  await p.locator('input[type=file]').first().setInputFiles(berkas);
  const pesan = p.getByText(/Berhasil membaca/).first();
  await pesan.waitFor({ timeout: 10000 });
  const simpan = await p.evaluate(() => JSON.parse(localStorage.getItem('kumer_soalList')).map(s => [s.tipeSoal, s.kunci]));
  ok(JSON.stringify(simpan) === JSON.stringify([['PG_SEDERHANA', 'D'], ['PGK_MCMA', 'A, C, E'], ['PGK_KATEGORI', harap[3]], ['PGK_KATEGORI', harap[4]], ['PG_SEDERHANA', 'B'], ['PGK_KATEGORI', harap[6]], ['PG_SEDERHANA', 'C'], ['PGK_KATEGORI', harap[8]], ['PG_SEDERHANA', 'A']]), 'impor Excel: tipe dan kunci terbaca seperti di petunjuk ' + JSON.stringify(simpan));
  const teks = await p.locator('body').innerText();
  ok(/Soal 9: kunci belum terbaca/.test(teks) || /catatan perlu dicek/.test(teks), 'impor Excel: kunci kosong diberitahukan');
  ok(!/Semua terbaca dengan benar/.test(teks), 'impor Excel: tidak mengaku semua benar saat ada catatan');
  await lihat(p.locator('button[aria-label="Tutup"]')).click();
  await lihat(p.locator('nav button', { hasText: 'Cetak' })).click();
  const tab = async n => { await p.locator('[role=tab]', { hasText: n }).first().click(); await p.waitForTimeout(400); };
  const tanda = () => p.evaluate(() => [...document.querySelectorAll('main table')].map(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.innerText.trim()); if (h.length !== 4 || !/Pernyataan/.test(h[1])) return null; return [...t.querySelectorAll('tbody tr')].map(r => h[[...r.children].findIndex(x => x.innerText.includes('●'))] || '-').join(', '); }).filter(Boolean));
  const mau = JSON.stringify(Object.values(harap));
  await tab('Naskah Soal');
  await p.locator('button', { hasText: 'Pedoman Guru + Kunci' }).click();
  await p.waitForTimeout(400);
  let t = await tanda();
  ok(JSON.stringify(t) === mau, 'naskah guru: tanda kunci sesuai ' + JSON.stringify(t));
  await tab('Kartu Soal');
  const kartu = [];
  for (const no of [3, 4, 6, 8]) { await p.locator('main select').filter({ has: p.locator(`option[value="${no}"]`) }).first().selectOption(String(no)); await p.waitForTimeout(200); kartu.push((await tanda())[0]); }
  ok(JSON.stringify(kartu) === mau, 'kartu soal: tanda kunci sesuai ' + JSON.stringify(kartu));
  const isi = await p.locator('main').innerText();
  ok(/Daya Pembeda:/.test(isi) && !/0\.4\d|Diterima|\b36\b/.test(isi), 'kartu soal: hasil analisis kosong untuk diisi, bukan angka karangan');
  ok(galat.length === 0, 'assessment: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { c, p, galat } = await guru(b);
  await c.route(u => /\/lib\/|\/library|\/items/.test(u.pathname), r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ author: null, favorites: [], items: [], page: 1, more: false, access: { ok: true, trial: false, uses_month: 0, uses_month_max: null, publish: true } }) }));
  await p.goto(ORIGIN + '/akun/#pustaka/karya');
  const tombol = p.getByRole('group', { name: 'Bagian Pustaka' }).getByRole('button', { name: 'Karya guru' });
  await tombol.waitFor({ timeout: 15000 }).catch(() => undefined);
  ok(await tombol.getAttribute('aria-pressed').catch(() => '') === 'true', 'alamat #pustaka/karya membuka tab Karya guru ' + galat.join('; '));
  await c.close();
}
await selesai(b);
