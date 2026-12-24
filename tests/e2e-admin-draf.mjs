import fs from 'node:fs';
import { chromium, ORIGIN, ok, selesai } from './lib/browser.mjs';
import { build } from 'esbuild';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-draf-'));
await build({ entryPoints: ['shared/entities.ts'], bundle: true, format: 'esm', outfile: tmp + '/e.mjs', logLevel: 'error' });
const E = await import(tmp + '/e.mjs');
const FOTO = process.env.FOTO || '';
const b = await chromium.launch();
let versi = 1;
const cap = () => new Date(1767225600000 + versi * 1000).toISOString();
const simpan = [{ id: 'a1', title: 'Judul awal', slug: 'judul-awal', excerpt: 'Ringkas', body_md: 'Isi awal', status: 'draft', updated_at: cap(), tag_ids: [] }];
const c = await b.newContext({ viewport: { width: 1280, height: 850 }, serviceWorkers: 'block' });
await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
await c.route(ORIGIN + '/api/admin/**', async r => {
  const q = r.request(), u = new URL(q.url()), s = u.pathname.replace('/api/admin/', '').split('/'), m = q.method();
  const J = (x, st = 200) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(x) });
  if (s[0] === 'me') return J({ email: 'admin@uji.invalid', role: 'editor' });
  if (s[0] === 'meta') return J({ entities: E.ENTITIES.filter(e => !e.adminOnly), settings: [], statuses: E.STATUSES, editorStatuses: E.EDITOR_STATUSES });
  if (s[0] !== 'articles') return J(u.searchParams.get('all') ? [] : { rows: [], total: 0, page: 1, per: 20 });
  if (m === 'GET' && s[1]) return J(simpan.find(x => x.id === s[1]));
  if (m === 'GET') return J({ rows: simpan, total: simpan.length, page: 1, per: 20 });
  const d = JSON.parse(q.postData() || '{}');
  if (m === 'POST') { simpan.push({ id: 'a' + (simpan.length + 1), ...d, updated_at: cap() }); return J({ id: 'x' }, 201); }
  const row = simpan.find(x => x.id === s[1]);
  if (d.versi_dibuka && d.versi_dibuka !== row.updated_at) return J({ error: 'changed', detail: 'Konten ini sudah diubah orang lain sejak Anda membukanya. Tulisan Anda masih ada di formulir ini.' }, 409);
  delete d.versi_dibuka; versi++; Object.assign(row, d, { updated_at: cap() }); return J({ ok: true, updated_at: row.updated_at });
});
const p = await c.newPage(), galat = [];
p.on('pageerror', e => galat.push(e.message));
const dialog = []; let jawab = true;
p.on('dialog', d => { dialog.push([d.type(), d.message()]); return jawab ? d.accept() : d.dismiss(); });
const judul = () => p.locator('#f_title');
const tambah = async () => { await p.getByRole('button', { name: '+ Tambah' }).click(); await judul().waitFor(); };
await p.goto(ORIGIN + '/admin/#/articles');
await tambah();
await p.getByRole('button', { name: '← Kembali' }).click();
ok(!dialog.length && await p.getByRole('button', { name: '+ Tambah' }).isVisible(), 'formulir yang belum diubah dapat ditutup tanpa pertanyaan');

await tambah(); await judul().fill('Artikel panjang yang belum disimpan');
jawab = false; await p.getByRole('button', { name: '← Kembali' }).click();
ok(dialog.length === 1 && /belum disimpan/.test(dialog[0][1]) && await judul().inputValue() === 'Artikel panjang yang belum disimpan', 'tombol Kembali bertanya, batal keluar mempertahankan tulisan');
await p.locator('.side').getByRole('button', { name: 'Kategori', exact: true }).click();
ok(dialog.length === 2 && await judul().isVisible() && p.url().endsWith('#/articles'), 'pindah menu bertanya dan dapat dibatalkan');
await p.evaluate(() => { location.hash = '/tags'; }); await p.waitForTimeout(300);
ok(dialog.length === 3 && await judul().isVisible() && p.url().endsWith('#/articles'), 'tombol mundur peramban juga bertanya, sekali saja');
jawab = true; await p.locator('.side').getByRole('button', { name: 'Kategori', exact: true }).click();
await p.getByRole('heading', { name: 'Kategori' }).waitFor(); ok(dialog.length === 4, 'setuju keluar berpindah menu');
await p.locator('.side').getByRole('button', { name: 'Artikel', exact: true }).click(); await p.getByRole('button', { name: '+ Tambah' }).waitFor();
await p.evaluate(() => {
  for (const n of ['appendChild', 'insertBefore']) { const asli = Node.prototype[n]; Node.prototype[n] = function (...a) { const h = asli.apply(this, a); if (window.saatMuncul === undefined && document.querySelector('#f_title')) window.saatMuncul = !!document.querySelector('.draf'); return h; }; }
});
await tambah();
ok(await p.evaluate(() => window.saatMuncul) === true, 'tawaran draf muncul bersamaan dengan formulir');
ok(await p.locator('.draf').isVisible() && await judul().inputValue() === '', 'draf ditawarkan, tidak dipasang diam-diam');
if (FOTO) { await p.setViewportSize({ width: 320, height: 700 }); await p.screenshot({ path: FOTO + '/admin-draf-320.png' }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320 px tanpa geser samping'); await p.setViewportSize({ width: 1280, height: 850 }); await p.screenshot({ path: FOTO + '/admin-draf-1280.png' }); }
await p.getByRole('button', { name: 'Pulihkan' }).click();
ok(await judul().inputValue() === 'Artikel panjang yang belum disimpan', 'draf dapat dipulihkan');

await judul().fill('Judul sebelum dimuat ulang');
await p.reload(); await tambah();
ok(dialog.some(d => d[0] === 'beforeunload'), 'memuat ulang halaman memunculkan peringatan peramban');
await p.getByRole('button', { name: 'Pulihkan' }).click();
ok(await judul().inputValue() === 'Judul sebelum dimuat ulang', 'tulisan terakhir tidak hilang setelah halaman dimuat ulang');
await p.locator('#f_slug').fill('judul-baru');
await p.getByRole('button', { name: 'Simpan', exact: true }).click(); await p.getByRole('button', { name: '+ Tambah' }).waitFor();
await tambah(); ok(!(await p.locator('.draf').count()), 'draf dihapus setelah tersimpan');
const n = dialog.length; await p.getByRole('button', { name: '← Kembali' }).click(); ok(dialog.length === n, 'setelah tersimpan tidak bertanya lagi');

const buka = async () => { await p.locator('tr', { hasText: 'Judul awal' }).getByRole('button', { name: 'Ubah' }).click(); await judul().waitFor(); };
await buka();
Object.assign(simpan[0], { title: 'Judul dari rekan' }); versi++; simpan[0].updated_at = cap();
await p.locator('#f_excerpt').fill('Ringkasan saya');
await p.getByRole('button', { name: 'Simpan', exact: true }).click(); await p.getByText('sudah diubah orang lain').waitFor();
ok(simpan[0].title === 'Judul dari rekan' && await p.locator('#f_excerpt').inputValue() === 'Ringkasan saya', 'perubahan rekan tidak tertimpa dan tulisan sendiri tetap ada');
if (FOTO) { await p.setViewportSize({ width: 320, height: 700 }); await p.getByText('sudah diubah orang lain').scrollIntoViewIfNeeded(); await p.screenshot({ path: FOTO + '/admin-bentrok-320.png' }); await p.setViewportSize({ width: 1280, height: 850 }); }
await p.getByRole('button', { name: 'Muat versi terbaru' }).click(); await p.waitForFunction(() => document.querySelector('#f_title').value === 'Judul dari rekan');
ok(await p.locator('.draf').isVisible(), 'memuat versi terbaru menyimpan tulisan sendiri sebagai draf');
await p.getByRole('button', { name: 'Buang' }).click();
await p.locator('#f_excerpt').fill('Ringkasan baru');
await p.getByRole('button', { name: 'Simpan', exact: true }).click(); await p.getByText('Tersimpan.').waitFor();
await p.locator('#f_excerpt').fill('Ringkasan kedua');
await p.getByRole('button', { name: 'Simpan', exact: true }).click(); await p.waitForTimeout(300);
ok(simpan[0].excerpt === 'Ringkasan kedua' && simpan[0].title === 'Judul dari rekan', 'simpan dua kali berturut-turut tidak dianggap bentrok');
versi++; simpan[0].updated_at = cap();
await p.locator('#f_excerpt').fill('Tetap pakai punya saya');
await p.getByRole('button', { name: 'Simpan', exact: true }).click(); await p.getByRole('button', { name: 'Timpa dengan tulisan saya' }).click(); await p.getByText('Tersimpan.').waitFor();
ok(simpan[0].excerpt === 'Tetap pakai punya saya', 'menimpa hanya terjadi setelah dipilih dan dikonfirmasi');
ok(!galat.length, 'tidak ada galat halaman ' + galat.join(' | '));
fs.rmSync(tmp, { recursive: true, force: true });
await selesai(b);
