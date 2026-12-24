import path from 'node:path';
import { chromium, ok, selesai, guru, sesi, UID, ORIGIN, API } from './lib/browser.mjs';

const FOTO = process.env.FOTO, b = await chromium.launch(), REF = new URL(API).hostname.split('.')[0], UB = '22222222-2222-4222-8222-222222222222';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const sesiB = { ...sesi, access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UB, role: 'authenticated', exp: sesi.expires_at }) + '.c2ln', user: { ...sesi.user, id: UB, email: 'guru-b@uji.invalid' } };
const foto = async (p, n) => { if (FOTO) await p.screenshot({ path: path.join(FOTO, n + '.png') }); };

for (const lebar of [1280, 320]) {
  const { c, p, galat } = await guru(b, { lebar });
  await c.addInitScript(([k, v]) => { try { const s = localStorage.getItem('uji.siapa'); if (s === 'B') localStorage.setItem(k, v); if (s === '-') localStorage.removeItem(k); } catch { return; } }, [`sb-${REF}-auth-token`, JSON.stringify(sesiB)]);
  const masuk = async (siapa, app) => {
    await p.goto(ORIGIN + '/privacy/').catch(() => undefined);
    await p.evaluate(s => localStorage.setItem('uji.siapa', s), siapa);
    await p.goto(ORIGIN + '/akun/#app/' + app); await p.reload();
    await p.locator('iframe.ruang-frame').waitFor({ timeout: 15000 }); await p.waitForTimeout(1500);
    return p.frameLocator('iframe.ruang-frame');
  };
  const isiLs = k => p.evaluate(x => localStorage.getItem(x), k);
  const lembar = () => p.evaluate(() => new Promise(ya => { const r = indexedDB.open('rutus-worksheet'); let baru = false; r.onupgradeneeded = () => { baru = true; r.transaction.abort(); }; r.onerror = () => ya(baru ? [] : ['galat']); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('kv')) { db.close(); return ya([]); } const q = db.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => { db.close(); ya(q.result.map(String)); }; }; }));

  await masuk('A', 'worksheet-studio');
  ok(await isiLs('edu.naskah.pemilik') === UID, `${lebar} px: naskah yang sudah ada menjadi milik akun yang masuk`);
  await p.evaluate(() => new Promise((ya, tidak) => {
    localStorage.setItem('kumer_identitas', JSON.stringify({ sekolah: 'SEKOLAH-A' })); localStorage.setItem('edu.quizstudio.pages', '{"q1":"alamat-a"}');
    const r = indexedDB.open('rutus-worksheet', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => tidak(r.error);
    r.onsuccess = () => { const db = r.result, t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put({ id: 'naskah-a', title: 'LEMBAR RAHASIA A', level: 'SMP', subject: '', version: 1, updated: 1, blocks: [] }, 'ws:naskah-a'); t.oncomplete = () => { db.close(); ya(); }; };
  }));

  await masuk('B', 'assessment-studio');
  ok(await isiLs('edu.naskah.pemilik') === UB && !(await isiLs('kumer_identitas') || '').includes('SEKOLAH-A') && !(await isiLs('edu.quizstudio.pages') || '').includes('alamat-a') && !(await lembar()).includes('ws:naskah-a'), `${lebar} px: akun lain di komputer yang sama tidak melihat naskah maupun tautan akun sebelumnya`);
  await p.evaluate(() => localStorage.setItem('kumer_identitas', JSON.stringify({ sekolah: 'SEKOLAH-B' })));

  await masuk('A', 'worksheet-studio');
  ok((await isiLs('kumer_identitas')).includes('SEKOLAH-A') && (await isiLs('edu.quizstudio.pages')).includes('alamat-a') && (await lembar()).includes('ws:naskah-a'), `${lebar} px: pemilik masuk lagi, semua naskah dan tautannya kembali`);

  await p.evaluate(u => localStorage.setItem('edu.naskah.pemilik', '!' + u), UID);
  await p.evaluate(u => new Promise(ya => { const r = indexedDB.open('edu-naskah-akun', 1); r.onsuccess = () => { const db = r.result, t = db.transaction('akun', 'readwrite'); t.objectStore('akun').put({ ls: { kumer_identitas: '{"sekolah":"SEKOLAH-A"}' }, idb: {}, at: 1 }, u); t.oncomplete = () => { db.close(); ya(); }; }; }), UID);
  await p.evaluate(() => localStorage.removeItem('kumer_identitas'));
  await masuk('A', 'assessment-studio');
  ok((await isiLs('kumer_identitas') || '').includes('SEKOLAH-A') && await isiLs('edu.naskah.pemilik') === UID, `${lebar} px: pemindahan yang terputus dilanjutkan, naskah tidak hilang`);

  await p.goto(ORIGIN + '/akun/#ruang'); await p.waitForTimeout(1200);
  const keluar = async () => { await p.getByRole('button', { name: 'Menu aplikasi' }).first().click(); await p.getByRole('menuitem', { name: 'Keluar' }).click(); };
  await keluar();
  const lbr = p.getByRole('dialog', { name: 'Keluar dari akun' }); await lbr.waitFor({ timeout: 8000 });
  await foto(p, `keluar-${lebar}`);
  const gaya = await lbr.evaluate(e => ({ latar: getComputedStyle(e).backgroundColor, tirai: getComputedStyle(e.parentElement).backgroundColor, x: getComputedStyle(e.querySelector('.tombol-keluar')).backgroundColor }));
  ok(gaya.latar === 'rgb(250, 247, 242)' && gaya.tirai !== 'rgba(0, 0, 0, 0)' && gaya.x === 'rgb(220, 38, 38)', `${lebar} px: lembar punya latar, tirai, dan X merah`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${lebar} px: lembar Keluar tidak melebar`);
  await p.evaluate(() => localStorage.setItem('uji.siapa', '-'));
  await lbr.getByRole('button', { name: 'Keluar dan hapus naskah' }).click();
  await p.locator('#masuk').waitFor({ timeout: 10000 });
  ok(!(await isiLs('kumer_identitas')) && !(await isiLs('edu.quizstudio.pages')) && !(await isiLs('edu.naskah.pemilik')) && !(await lembar()).length, `${lebar} px: Keluar dan hapus naskah mengosongkan perangkat`);
  ok(!galat.length, `${lebar} px: tanpa galat ${galat.join()}`);
  await c.close();
}
await selesai(b);
