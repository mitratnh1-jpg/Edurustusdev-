import fs from 'node:fs';
import { chromium, ORIGIN, ROOT, ok, selesai } from './lib/browser.mjs';

const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
await c.route(u => !u.href.startsWith(ORIGIN), x => x.fulfill({ body: '' }));
const p = await c.newPage(), galat = [];
p.on('pageerror', e => galat.push(e.message));
await p.goto(ORIGIN + '/tools/sadira/', { waitUntil: 'load' });
await p.waitForTimeout(800);
ok(galat.length === 0, 'SADIRA Free: halaman terbuka tanpa galat ' + (galat[0] || ''));
ok(await p.locator('#state').getAttribute('aria-busy') !== 'true', 'SADIRA Free: status tidak berhenti di memuat');
await p.fill('#profileName', 'SADIRA Uji');
await p.fill('#webAppUrl', 'https://script.google.com/macros/s/AKfycbxUJIUJIUJIUJIUJIUJIUJIUJIUJIUJIUJI/exec');
await p.click('#saveProfile');
await p.waitForTimeout(600);
ok(await p.locator('#profileSelect option', { hasText: 'SADIRA Uji' }).count() === 1, 'SADIRA Free: alamat sekolah tersimpan di daftar');
await p.reload({ waitUntil: 'load' });
await p.waitForTimeout(600);
ok(await p.locator('#profileSelect option', { hasText: 'SADIRA Uji' }).count() === 1, 'SADIRA Free: tetap ada setelah muat ulang');
const pro = fs.readFileSync(ROOT + 'web/public/tools/sadira/pro/app.js', 'utf8'), free = fs.readFileSync(ROOT + 'web/public/tools/sadira/app.js', 'utf8');
ok(!free.includes('SADIRA_PRO_CONFIG') && pro.includes('SADIRA_PRO_CONFIG'), 'SADIRA Free tidak memakai kode SADIRA PRO');
for (const nama of ['Code.gs', 'Index.html']) {
  await p.locator(`[data-copy="${nama}"]`).click();
  await p.waitForTimeout(700);
  const isi = await p.evaluate(() => navigator.clipboard.readText()), asli = fs.readFileSync(ROOT + 'web/public/tools/sadira/' + nama, 'utf8');
  ok(isi.length > 30000 && isi.replace(/\r/g, '').trim() === asli.replace(/\r/g, '').trim(), `SADIRA Free: salin ${nama} lengkap (${isi.length} karakter)`);
}
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'SADIRA Free: tanpa geser samping');
await selesai(b);
