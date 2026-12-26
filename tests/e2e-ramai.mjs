import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, sesi, API, KID, UID, ORIGIN } from './lib/browser.mjs';

const b = await chromium.launch();
const REF = new URL(API).hostname.split('.')[0], KUNCI = `sb-${REF}-auth-token`;
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': '*' };
const J = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: HEAD, body: JSON.stringify(x) });
const RAMAI = { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' };
const adaSesi = p => p.evaluate(k => !!localStorage.getItem(k), KUNCI);
const muncul = (l, t = 15000) => l.waitFor({ timeout: t }).then(() => true, () => false);
const kedaluwarsa = c => c.addInitScript(([k, v]) => { if (!sessionStorage.getItem('uji.basi')) { sessionStorage.setItem('uji.basi', '1'); localStorage.setItem(k, v); } }, [KUNCI, JSON.stringify({ ...sesi, expires_at: 1000 })]);
const jalurToken = (c, jawab) => c.route(API + '/auth/v1/token**', r => r.request().method() === 'OPTIONS' ? J(r, {}) : jawab(r));

for (const [nama, alamat, siap] of [
  ['Akun', '/akun/', p => p.getByRole('heading', { name: 'Kuota dan pemakaian' }).first()],
  ['Hadir', '/tools/hadir/', p => p.getByText('Murid Uji 1', { exact: true }).filter({ visible: true }).first()],
]) {
  const { c, p } = await guru(b, { db: { classes: kelasUji(), students: muridUji(2), attendance_sessions: [{ id: '55555555-5555-4555-8555-555555555551', user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: '2026-12-21', mapel: 'Matematika' }], attendance_records: [], grades: [], journals: [] } });
  let n = 0;
  await kedaluwarsa(c);
  await jalurToken(c, r => ++n <= 2 ? J(r, RAMAI, 429) : J(r, sesi));
  await p.goto(ORIGIN + alamat);
  ok(await muncul(siap(p), 25000), `${nama}: server ramai saat memperpanjang sesi, guru tetap masuk`);
  ok(await adaSesi(p) && n === 3, `${nama}: dicoba lagi dengan jeda (${n} permintaan)`);
  await c.close();
}

{
  const { c, p } = await guru(b);
  let n = 0, ramai = true;
  await kedaluwarsa(c);
  await jalurToken(c, r => { n++; return ramai ? J(r, RAMAI, 429) : J(r, sesi); });
  await p.goto(ORIGIN + '/akun/');
  ok(await muncul(p.getByRole('alert').filter({ hasText: 'Anda belum keluar' }), 45000), 'Akun: server ramai terus, guru diberi tahu bahwa ia belum keluar');
  ok(await adaSesi(p), 'Akun: sesi di perangkat tidak dihapus');
  ok(n <= 12, `Akun: tidak membanjiri server (${n} permintaan)`);
  ramai = false;
  ok(await muncul(p.getByRole('heading', { name: 'Kuota dan pemakaian' }).first(), 100000), 'Akun: terbuka sendiri setelah server lega');
  await c.close();
}

{
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ramai-')), 'm.mjs');
  buildSync({ stdin: { contents: "export { friendly } from './lib';", resolveDir: new URL('../web/src/akun', import.meta.url).pathname, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', define: { 'import.meta.env': '{}' }, banner: { js: 'globalThis.window ||= globalThis;' } });
  const { friendly } = await import(pathToFileURL(out).href);
  for (const [asal, pola] of [
    ['Request rate limit reached', /jaringan ini.*1 menit/], ['email rate limit exceeded', /folder spam/],
    ['For security purposes, you can only request this after 42 seconds.', /folder spam/], ['{}', /sedang sibuk/], ['HTTP 503', /sedang sibuk/],
    ['Processing this request timed out, please retry after a moment.', /sedang sibuk/], ['Invalid login credentials', /salah/], ['Email not confirmed', /belum dikonfirmasi/],
  ]) ok(pola.test(friendly(asal)), 'Pesan masuk: ' + asal);
}

const dasar = () => ({ classes: kelasUji(), students: muridUji(3), attendance_sessions: [], attendance_records: [], grades: [], journals: [] });
const buatSesi = async p => {
  await bukaTab(p, /Presensi|Absensi/);
  await p.getByRole('button', { name: /Buat Pertemuan Pertama/ }).click();
  const f = p.getByRole('dialog');
  for (const x of await f.locator('input[required],textarea[required]').all()) if (!(await x.inputValue())) await x.fill('Uji');
  await f.getByRole('button', { name: /Buat & Sinkronkan/ }).click();
  return f;
};

{
  let n = 0;
  const { c, p, db } = await guru(b, { db: dasar(), gangguan: (m, t) => m === 'POST' && t === 'attendance_sessions' && ++n <= 2 ? '500' : undefined });
  await buatSesi(p);
  ok(await muncul(p.getByText('Server sedang sibuk').first(), 8000), 'Buat sesi: guru diberi tahu sedang dicoba lagi');
  ok(await muncul(p.getByText('Pertemuan baru tersimpan').first(), 20000), 'Buat sesi: berhasil sendiri setelah server pulih');
  ok(db.attendance_sessions.length === 1 && n === 3, `Buat sesi: satu sesi, ${n} permintaan`);
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: dasar() });
  let n = 0;
  await c.route(API + '/rest/v1/attendance_sessions**', r => {
    if (r.request().method() !== 'POST') return r.fallback();
    if (++n === 1) { db.attendance_sessions.push(r.request().postDataJSON()); return r.abort('connectionreset'); }
    return J(r, { code: '23505', message: 'duplicate key' }, 409);
  });
  await buatSesi(p);
  ok(await muncul(p.getByText('Pertemuan baru tersimpan').first(), 20000), 'Buat sesi: jawaban hilang di jalan, sesi yang sudah ada dipakai');
  ok(db.attendance_sessions.length === 1 && n === 2, 'Buat sesi: jawaban hilang tidak membuat sesi ganda');
  await c.close();
}

{
  let n = 0;
  const { c, p } = await guru(b, { db: dasar(), gangguan: (m, t) => { if (m !== 'POST' || t !== 'attendance_sessions') return undefined; n++; return 'P0001'; } });
  const f = await buatSesi(p);
  ok(await muncul(p.getByText('Ditolak oleh uji.').first(), 8000) && n === 1, 'Buat sesi: penolakan kuota tidak dicoba ulang');
  ok(await f.isVisible(), 'Buat sesi: isian formulir tetap ada');
  await c.close();
}

{
  let n = 0;
  const { c, p, db } = await guru(b, { db: dasar(), gangguan: (m, t) => { if (m !== 'POST' || t !== 'attendance_sessions') return undefined; n++; return '500'; } });
  const f = await buatSesi(p);
  ok(await muncul(p.getByText(/belum bisa dibuat/).first(), 30000), 'Buat sesi: server sibuk terus, pesan jelas');
  ok(await f.isVisible() && db.attendance_sessions.length === 0 && n === 4, `Buat sesi: berhenti setelah ${n} permintaan, isian tetap ada`);
  await c.close();
}

await selesai(b);
