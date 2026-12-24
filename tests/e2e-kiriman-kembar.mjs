import { chromium, ok, selesai, guru, ME, ORIGIN, API } from './lib/browser.mjs';

const b = await chromium.launch(), H = { 'access-control-allow-origin': '*' }, FOTO = process.env.FOTO;
const plans = [{ code: 'guru', name: 'PRO Guru', kind: 'bundle', seats: 1, monthly_price: 29000, features: ME.entitlement.features, docs_limit: 20, storage_mb: 1024, submissions_month: 1200 }];
const tagihan = { order_id: '55555555-5555-4555-8555-555555555555', reference: 'EDU-UJI-1', base_amount: 87000, unique_code: 123, total_amount: 87123, status: 'submitted', sender_name: 'Guru Uji', transfer_date: null, submitted_at: new Date().toISOString(), created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 864e5).toISOString(), review_note: null, items: [{ plan: 'guru', name: 'PRO Guru', period: 'quarter', months: 3, amount: 87000, school_id: null, school_name: null }] };
const kirim = (id, name, x = {}) => ({ id, kind: 'quiz', quiz_id: 'k1', title: 'Kuis Pecahan', name, cls: '7A', num: '', status: 'done', created_at: new Date().toISOString(), result: { score: 80, correct: 8, wrong: 2, manual_pending: 0 }, ...x });
for (const lebar of [1280, 320]) {
  const { c, p, galat } = await guru(b, { lebar });
  await c.route(API + '/rest/v1/rpc/edu_me', r => r.fulfill({ contentType: 'application/json', headers: H, body: JSON.stringify({ ...ME, entitlement: { ...ME.entitlement, provisional: false }, orders: [tagihan], plans, sementara_habis: true }) }));
  await c.route(ORIGIN + '/api/edu/**', r => { const u = new URL(r.request().url()).pathname; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(/\/results$/.test(u) ? { results: [kirim('a', 'Siti Uji', { kembar: true }), kirim('b', 'Siti Uji', { kembar: true, result: { score: 10, correct: 1, wrong: 9, manual_pending: 0 } }), kirim('c', 'Budi Uji')] } : /collectors$/.test(u) ? { collectors: [{ id: 'kumpul0001', label: 'Kelas 7A', active: 1, results: 3, quizzes: 1, created_at: new Date().toISOString() }] } : {}) }); });
  const jepret = async (n, el) => FOTO && el.screenshot({ path: `${FOTO}/${n}-${lebar}.png` });
  await p.goto(ORIGIN + '/akun/#paket'); const kartu = p.locator('article', { hasText: 'EDU-UJI-1' }); await kartu.waitFor({ timeout: 15000 });
  ok(/Akses sementara hanya diberikan sekali/.test(await kartu.innerText()), `${lebar} px: tagihan menjelaskan akses sementara tidak diberikan lagi`); await jepret('tagihan', kartu);
  await p.locator('#plan-guru').getByRole('button').first().click(); await p.goto(ORIGIN + '/akun/#keranjang'); await p.getByRole('button', { name: 'Lanjut ke checkout' }).click();
  const k = p.locator('#keranjang'), t = await k.innerText(); ok(/tidak diberikan lagi/.test(t) && !/langsung terbuka/.test(t), `${lebar} px: checkout tidak menjanjikan akses langsung`); await jepret('checkout', k);
  await p.goto(ORIGIN + '/akun/#pengumpul'); await p.reload(); 
  await p.getByText('Ada kiriman dengan nama dan kelas yang sama').waitFor({ timeout: 15000 }).catch(() => undefined);
  ok(await p.getByText('Ada kiriman dengan nama dan kelas yang sama').isVisible(), `${lebar} px: rekap memberi tahu ada nama kembar`);
  ok(await p.getByText('Perlu dicek: nama sama').count() === 2, `${lebar} px: hanya dua kiriman kembar yang bertanda`);
  if (FOTO) await p.screenshot({ path: `${FOTO}/rekap-${lebar}.png`, fullPage: true });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${lebar} px: tidak melebar`);
  ok(!galat.length, `${lebar} px: tanpa galat ${galat.join('; ')}`); await c.close();
}
await selesai(b);
