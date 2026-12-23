import { chromium, ok, selesai, guru, ME, ORIGIN, API } from './lib/browser.mjs';

const b = await chromium.launch();
const paket = (code, name, kind, seats, features, students_cap) => ({ code, name, kind, seats, monthly_price: 29000, year_price: 249000, features, docs_limit: 20, storage_mb: 1024, submissions_month: 1200, ...(students_cap === undefined ? {} : { students_cap }) });
const tagihan = x => ({ order_id: '55555555-5555-4555-8555-555555555555', reference: 'EDU-UJI-1', base_amount: 249000, unique_code: 123, total_amount: 249123, status: 'pending', sender_name: null, transfer_date: null, submitted_at: null, review_note: null, created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 864e5).toISOString(), ...x });
const isi = [{ plan: 'guru', name: 'PRO Guru', period: 'year', months: 12, amount: 249000, school_id: null, school_name: null }];
const plans = cap => [paket('guru', 'PRO Guru', 'bundle', 1, ME.entitlement.features, cap ? 200 : undefined), paket('school20', 'PRO Sekolah 20', 'bundle', 20, ME.entitlement.features, cap ? 200 : undefined), paket('hadir', 'Hadir', 'app', 1, ['hadir'], cap ? null : undefined)];

for (const lebar of [1280, 360, 320]) for (const [nama, orders, cap] of [['fungsi database lama', [tagihan({})], false], ['fungsi database baru', [tagihan({ items: isi })], true]]) {
  const { c, p, galat } = await guru(b, { lebar });
  await c.route(API + '/rest/v1/rpc/edu_me', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ...ME, orders, plans: plans(cap) }) }));
  await p.goto(ORIGIN + '/akun/#paket');
  const judul = p.getByRole('heading', { name: 'Tagihan berjalan' });
  await judul.waitFor({ timeout: 15000 }).catch(() => undefined);
  const t = await p.locator('body').innerText();
  ok(await judul.isVisible() && !/gagal ditampilkan/.test(t) && t.includes('EDU-UJI-1') && t.includes('249.123'), `${nama}, ${lebar} px: tagihan tampil`);
  if (cap) {
    ok((t.match(/hingga 200 murid terdaftar/gi) || []).length >= 3, `${nama}, ${lebar} px: batas murid tampil di kartu harga dan tagihan`);
    ok(/Kelas dan murid tanpa batas/.test(t), `${nama}, ${lebar} px: Lisensi Hadir disebut tanpa batas`);
    await p.locator('#plan-guru').getByRole('button').click();
    await p.goto(ORIGIN + '/akun/#keranjang');
    await p.locator('#keranjang').waitFor();
    ok(/hingga 200 murid terdaftar/i.test(await p.locator('#keranjang').innerText()), `${nama}, ${lebar} px: batas murid tampil di keranjang`);
    await p.evaluate(() => localStorage.removeItem('edu.cart'));
  }
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nama}, ${lebar} px: tidak melebar`);
  ok(!galat.length, `${nama}, ${lebar} px: tanpa galat ${galat.join('; ')}`);
  await c.close();
}
await selesai(b);
