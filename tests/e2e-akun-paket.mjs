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
{
  const gis = `window.google={accounts:{id:{initialize(){},cancel(){},renderButton(el,o){
    window.__gambar=(window.__gambar||0)+1;
    el.innerHTML='';
    const luar=document.createElement('div'),bingkai=document.createElement('iframe');
    luar.style.cssText='position:relative';
    bingkai.style.cssText='display:block;position:relative;top:0;left:0;height:44px;width:'+(o.width+20)+'px;border:0;margin:-2px -10px';
    bingkai.srcdoc='<body style="margin:0"><div style="box-sizing:border-box;margin:2px 10px;height:40px;width:'+o.width+'px;border:1px solid #dadce0;border-radius:4px;font:500 14px sans-serif">Login sebagai Guru</div>';
    luar.append(bingkai);el.append(luar);
  }}}};`;
  const ukur = p => p.evaluate(() => {
    const f = document.querySelector('.au-gis iframe').getBoundingClientRect(), k = document.querySelector('.au-gis > div').getBoundingClientRect(), i = document.querySelector('#em').getBoundingClientRect();
    const d = document.querySelector('.au-gis iframe').contentDocument.querySelector('div').getBoundingClientRect();
    const kiri = f.left + d.left, kanan = f.left + d.right;
    return { utuh: kiri >= k.left - .5 && kanan <= k.right + .5 && d.right <= f.width + .5, rata: Math.abs((kiri + kanan) / 2 - (i.left + i.right) / 2) <= 1, penuh: Math.abs(d.width - Math.min(400, Math.floor(i.width))) <= 1, luber: document.documentElement.scrollWidth - innerWidth };
  });
  const c = await b.newContext({ viewport: { width: 763, height: 1100 }, serviceWorkers: 'block' });
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.request().url().startsWith('https://accounts.google.com/gsi/client') ? r.fulfill({ contentType: 'text/javascript', body: gis }) : r.fulfill({ body: '' }));
  const p = await c.newPage();
  for (const mode of ['masuk', 'daftar']) {
    await p.setViewportSize({ width: 763, height: 1100 });
    await p.goto(ORIGIN + '/akun/');
    await p.waitForSelector('.au-gis iframe');
    if (mode === 'daftar') { await p.click('.au-ghost'); await p.waitForSelector('#pw2'); await p.waitForSelector('.au-gis iframe'); }
    for (const w of [763, 1280, 1024, 700, 390, 320]) {
      await p.setViewportSize({ width: w, height: 900 });
      await p.waitForTimeout(500);
      const x = await ukur(p);
      ok(x.utuh && x.rata && x.penuh && x.luber <= 0, `Tombol Google utuh dan rata (${mode}, ${w} px) ${JSON.stringify(x)}`);
    }
  }
  await c.close();
}
for (const lebar of [1280, 320]) {
  const c = await b.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block' });
  const kirim = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await c.route(u => !u.href.startsWith(ORIGIN), r => {
    const q = r.request(), u = new URL(q.url()), jawab = (status, body) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
    if (u.hostname === 'challenges.cloudflare.com') return r.fulfill({ contentType: 'text/javascript', body: "const w=[];window.turnstile={render(el,o){w.push(o);setTimeout(()=>o.callback('uji'),50);return String(w.length-1)},reset(i){setTimeout(()=>w[i].callback('uji'),50)},remove(){}};" });
    if (!u.pathname.startsWith('/auth/v1/')) return r.fulfill({ headers: cors, body: '' });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.pathname.endsWith('/signup')) return jawab(200, { id: '66666666-6666-4666-8666-666666666666', email: 'uji@contoh.test', identities: [] });
    if (u.pathname.endsWith('/resend')) { kirim.push(q.postDataJSON()); return jawab(200, {}); }
    return jawab(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
  });
  const p = await c.newPage(), galat = [];
  p.on('pageerror', e => galat.push(e.message));
  await p.goto(ORIGIN + '/akun/');
  await p.click('.au-ghost');
  await p.fill('#nm', 'Guru Uji');
  await p.fill('#em', 'uji@contoh.test');
  await p.fill('#pw', 'SandiUji12345');
  await p.fill('#pw2', 'SandiUji12345');
  await p.check('#agree');
  await p.click('button[type=submit]');
  const judul = p.getByRole('heading', { name: 'Satu langkah lagi: konfirmasi email' });
  await judul.waitFor({ timeout: 10000 }).catch(() => undefined);
  ok(await judul.isVisible() && (await p.locator('.au-konfirmasi').innerText()).includes('uji@contoh.test') && await p.locator('dialog[role=alertdialog][open]').count() === 1, `kartu konfirmasi email tampil sesudah daftar (${lebar} px)`);
  ok(await p.locator('.au-konfirmasi .au-tsw').evaluate(e => parseFloat(e.style.minHeight)) === (lebar < 400 ? 140 : 65), `ruang verifikasi di kartu sesuai lebarnya (${lebar} px)`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `kartu konfirmasi tidak melebar (${lebar} px)`);
  if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/konfirmasi-${lebar}.png`, fullPage: false });
  await p.getByRole('button', { name: 'Kirim ulang email' }).click();
  await p.getByText('Email konfirmasi dikirim ulang.').waitFor({ timeout: 10000 }).catch(() => undefined);
  ok(kirim.length === 1 && kirim[0].type === 'signup' && kirim[0].email === 'uji@contoh.test', `kirim ulang meminta email konfirmasi (${lebar} px)`);
  await p.keyboard.press('Escape');
  await judul.waitFor({ state: 'detached' }).catch(() => undefined);
  ok(await judul.count() === 0, `Escape menutup kartu (${lebar} px)`);
  await p.fill('#pw', 'SandiUji12345');
  await p.fill('#pw2', 'SandiUji12345');
  await p.click('button[type=submit]');
  await p.getByRole('button', { name: 'Sudah dikonfirmasi, masuk' }).click();
  await p.locator('#pw2').waitFor({ state: 'detached' });
  await p.locator('#pw').waitFor();
  ok(await p.inputValue('#em') === 'uji@contoh.test', `kembali ke halaman masuk dengan email terisi (${lebar} px)`);
  await p.fill('#pw', 'SandiUji12345');
  await p.click('button[type=submit]');
  await judul.waitFor({ timeout: 10000 }).catch(() => undefined);
  ok(await judul.isVisible(), `masuk sebelum konfirmasi menampilkan kartu yang sama (${lebar} px)`);
  ok(!galat.length, `kartu konfirmasi tanpa galat (${lebar} px) ${galat.join('; ')}`);
  await c.close();
}
await selesai(b);
