import path from 'node:path';
import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, sesi, ME, KID, UID, ORIGIN, API } from './lib/browser.mjs';

const FOTO = process.env.FOTO, b = await chromium.launch();
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const J = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: HEAD, body: JSON.stringify(x) });
const tunggu = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const cabut = async (c, keadaan) => {
  await c.route(API + '/rest/v1/**', r => { if (r.request().method() === 'OPTIONS' || !keadaan.keluar) return r.fallback(); keadaan.ditolak++; return J(r, { code: 'EDU401', message: 'Sesi berakhir. Silakan masuk lagi.' }, 401); });
  await c.route(API + '/auth/v1/token**', r => { if (r.request().method() === 'OPTIONS') return r.fallback(); keadaan.segar++; return keadaan.hidup ? (keadaan.keluar = false, J(r, { ...sesi, refresh_token: 'baru' })) : J(r, { code: 'refresh_token_not_found', error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }, 400); });
};
const adaSesi = p => p.evaluate(() => Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)));
const SID = '55555555-5555-4555-8555-555555555551';
const isi = () => ({ classes: kelasUji(), students: muridUji(3), attendance_records: [], grades: [], journals: [], attendance_sessions: [{ id: SID, user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: '2026-12-21', mapel: 'Matematika', jam_pelajaran: '07:00 - 08:20', materi: '', kegiatan: '', catatan_kegiatan: '', created_at: '2026-12-21T00:00:00Z' }] });

{
  const { c, p } = await guru(b, { lebar: 320 }), k = { keluar: true, hidup: false, ditolak: 0, segar: 0 };
  await cabut(c, k);
  await p.goto(ORIGIN + '/akun/');
  ok(await p.locator('#masuk').waitFor({ timeout: 15000 }).then(() => true, () => false), 'Akun: sesi yang sudah dicabut kembali ke halaman masuk');
  ok(!(await adaSesi(p)), 'Akun: sesi yang dicabut dihapus dari perangkat');
  await p.waitForTimeout(1500);
  ok(k.segar <= 2 && k.ditolak <= 4, `Akun: tidak meminta berulang-ulang (${k.segar} segar, ${k.ditolak} ditolak)`);
  await c.close();
}

{
  const { c, p } = await guru(b), k = { keluar: true, hidup: true, ditolak: 0, segar: 0 };
  await cabut(c, k);
  await p.goto(ORIGIN + '/akun/');
  ok(await p.getByRole('heading', { name: 'Kuota dan pemakaian' }).first().waitFor({ timeout: 15000 }).then(() => true, () => false) && await adaSesi(p) && k.segar === 1 && !(await p.locator('#masuk').count()), 'Akun: sesi yang masih sah disegarkan sendiri, guru tetap masuk');
  if (FOTO) await p.screenshot({ path: path.join(FOTO, 'akun-tetap.png') });
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: isi() }), k = { keluar: false, hidup: false, ditolak: 0, segar: 0 };
  await cabut(c, k);
  await bukaTab(p, /Presensi|Absensi/);
  const tombol = p.getByRole('group', { name: 'Presensi Murid Uji 1' }).filter({ visible: true }).getByRole('button', { name: 'Sakit' });
  await tombol.waitFor({ timeout: 10000 });
  k.keluar = true;
  await tombol.click();
  ok(await tunggu(async () => !(await adaSesi(p))), 'Hadir: sesi yang dicabut dikeluarkan dari perangkat ini');
  ok(db.attendance_records.length === 0 && await p.evaluate(() => Object.keys(localStorage).some(x => x.startsWith('edu.hadir.tunggu.'))), 'Hadir: presensi yang belum terkirim tetap tersimpan di perangkat');
  ok(await p.getByRole('button', { name: /masuk/i }).or(p.getByRole('link', { name: /masuk/i })).first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'Hadir: guru diarahkan untuk masuk lagi');
  if (FOTO) await p.screenshot({ path: path.join(FOTO, 'hadir-keluar.png') });
  ok(k.segar <= 2, `Hadir: tidak meminta berulang-ulang (${k.segar} segar)`);
  await c.close();
}

for (const [masih, nama] of [[true, 'sesi masih ada, guru tetap masuk'], [false, 'sesi memang berakhir, guru keluar']]) {
  const { c, p } = await guru(b, { db: isi() }), k = { keluar: false, ditolak: 0, segar: 0, tanya: 0 };
  await cabut(c, k);
  await c.route(API + '/auth/v1/token**', r => { if (r.request().method() === 'OPTIONS') return r.fallback(); k.segar++; return J(r, {}); });
  await c.route(API + '/auth/v1/user', r => { if (r.request().method() === 'OPTIONS' || !k.keluar) return r.fallback(); k.tanya++; return masih ? J(r, sesi.user) : J(r, { code: 'session_not_found', error_code: 'session_not_found', message: 'x' }, 403); });
  await bukaTab(p, /Presensi|Absensi/);
  const tombol = p.getByRole('group', { name: 'Presensi Murid Uji 1' }).filter({ visible: true }).getByRole('button', { name: 'Sakit' });
  await tombol.waitFor({ timeout: 10000 });
  k.keluar = true;
  await tombol.click();
  await tunggu(() => k.tanya > 0);
  await p.waitForTimeout(800);
  ok(k.segar === 1 && k.tanya > 0 && !!(await adaSesi(p)) === masih, `Hadir, balasan penyegaran tidak lengkap: ${nama}`);
  await c.close();
}

for (const lebar of [1280, 320]) {
  const { c, p, galat } = await guru(b, { lebar });
  let undangan = [], fresh = 0;
  const ent = { ...ME.entitlement, plan: 'school20', status: 'active' };
  await c.route(API + '/rest/v1/rpc/edu_me', r => r.request().method() === 'OPTIONS' ? r.fallback() : J(r, { ...ME, entitlement: ent, schools: [{ school_id: KID, name: 'Sekolah Uji', capacity: 20, seats: [{ email: 'guru@uji.invalid', owner: true }], invites: undangan }] }));
  await c.route(API + '/rest/v1/rpc/edu_seat_invite', r => { if (r.request().method() === 'OPTIONS') return r.fallback(); undangan = [...undangan, JSON.parse(r.request().postData()).p_email]; return J(r, { ok: true, invited: true }); });
  await c.route(ORIGIN + '/api/edu/me**', r => { const f = r.request().url().includes('fresh'); if (f) fresh++; return J(r, { entitlement: f ? ent : { status: 'none', plan: null, features: [] }, usage: { docs: 0, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } }); });
  await p.goto(ORIGIN + '/akun/#sekolah');
  await p.getByLabel('Email guru').waitFor({ timeout: 15000 });
  ok(await tunggu(() => fresh === 1, 4000), `${lebar} px: kursi yang baru didapat langsung diketahui server aplikasi`);
  await p.getByLabel('Email guru').fill('undangan.guru.dengan.alamat.panjang@sekolah-uji.invalid');
  await p.getByRole('button', { name: 'Tambah guru' }).click();
  await p.getByText('Undangan disimpan.').waitFor({ timeout: 8000 });
  ok(await tunggu(async () => await p.getByText('menunggu guru membuka halaman Akun').count() === 1, 8000) && !(await p.getByText('Guru ditambahkan').count()), `${lebar} px: undangan dijawab dengan kalimat yang sama`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1) && !galat.length, `${lebar} px: tidak melebar, tanpa galat ${galat.join()}`);
  if (FOTO) await p.screenshot({ path: path.join(FOTO, `sekolah-${lebar}.png`) });
  await c.close();
}

await selesai(b);
