import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium, ok, selesai, guru, ME, ORIGIN, API, UID, KID, kelasUji, muridUji } from './lib/browser.mjs';

const FOTO = process.env.FOTO, b = await chromium.launch();
const foto = async (p, n, o = {}) => { if (FOTO) await p.screenshot({ path: path.join(FOTO, n + '.png'), ...o }); };
const FITUR = ME.entitlement.features, HARGA = 29000;
const paket = potong => ({ code: 'guru', name: 'PRO Guru', kind: 'bundle', seats: 1, monthly_price: HARGA, quarter_price: HARGA * 3, semester_price: HARGA * 6, year_price: HARGA * 12, year_first_price: HARGA * (12 - potong), year_discount_months: potong, year_discount_once: true, features: FITUR, docs_limit: 20, storage_mb: 1024, submissions_month: 1200, students_cap: 200 });
const jawab = (c, isi) => c.route(API + '/rest/v1/rpc/edu_me', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ...ME, ...isi }) }));
const lebarAman = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

for (const lebar of [1280, 320]) for (const [nama, sisa, total] of [['pertama', 1, '319.000'], ['berikutnya', 0, '348.000']]) {
  const { c, p, galat } = await guru(b, { lebar });
  await jawab(c, { plans: [paket(1)], year_discount_months: sisa });
  await p.goto(ORIGIN + '/akun/#paket');
  await p.locator('#plan-guru').waitFor({ timeout: 15000 });
  ok((await p.locator('#plan-guru').innerText()).includes(total), `${lebar} px, tahunan ${nama}: kartu harga Rp${total}`);
  await p.locator('#plan-guru').getByRole('button').click();
  await p.goto(ORIGIN + '/akun/#keranjang');
  await p.locator('#keranjang select').selectOption('year');
  const t = await p.locator('#keranjang').innerText();
  ok(new RegExp('Subtotal\\s*Rp' + total.replace('.', '\\.')).test(t), `${lebar} px, tahunan ${nama}: subtotal Rp${total}`);
  ok(sisa ? /Sudah dipotong Rp29\.000/.test(t) && /satu kali untuk setiap akun/.test(t) : /sudah dipakai/.test(t) && !/Sudah dipotong/.test(t), `${lebar} px, tahunan ${nama}: keterangan potongan jelas`);
  await foto(p, `keranjang-${nama}-${lebar}`);
  ok(await lebarAman(p) && !galat.length, `${lebar} px, tahunan ${nama}: tidak melebar, tanpa galat ${galat.join()}`);
  await c.close();
}

{
  const { c, p } = await guru(b, { lebar: 320 });
  await jawab(c, { entitlement: { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0, suspended: true, blocked: true } });
  await p.goto(ORIGIN + '/akun/');
  await p.getByText('diblokir admin').waitFor({ timeout: 15000 });
  ok(await p.locator('#masuk').isVisible() && await p.evaluate(() => { const r = document.querySelector('#masuk [role=alert]').getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; }), 'akun diblokir dikeluarkan ke halaman masuk dengan penjelasan');
  await foto(p, 'diblokir-320');
  await c.close();
  for (const [kirim, harap] of [['User is banned', 'diblokir admin'], ['Database error saving new user', 'Email ini tidak bisa dipakai'], ['Error confirming user', 'masuk dengan akun itu']]) {
    const k = await b.newContext({ viewport: { width: 320, height: 850 }, serviceWorkers: 'block' }), q = await k.newPage();
    await k.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
    await k.route(ORIGIN + '/api/**', r => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await q.goto(ORIGIN + '/akun/?error=server_error&error_description=' + encodeURIComponent(kirim));
    ok(await q.getByText(harap).first().waitFor({ timeout: 15000 }).then(() => true, () => false), `kembali dari Google "${kirim}" diterjemahkan`);
    if (kirim === 'Error confirming user') {
      await q.getByRole('button', { name: 'Daftar sekarang' }).click();
      await q.locator('#nm').fill('Guru Uji');
      ok(await q.locator('#masuk').getByText('email sch.id dan belajar.id').first().waitFor({ timeout: 8000 }).then(() => true, () => false) && await lebarAman(q), 'daftar: menjelaskan email yang langsung aktif, muat di 320 px');
      await q.locator('#em').fill('uji+dua@gmail.com');
      await q.locator('#masuk form').evaluate(f => f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
      ok(await q.getByText('tanpa tanda +').first().waitFor({ timeout: 8000 }).then(() => true, () => false), 'daftar: alamat bertanda + diminta memakai email utama');
    }
    await k.close();
  }
}

for (const putus of [false, true]) {
  const { c, p } = await guru(b, { db: { classes: kelasUji(), students: muridUji(1205), grades: muridUji(2).map(m => ({ id: m.id.replace('333', '555'), user_id: UID, class_id: KID, student_id: m.id, sts: 88 })), journals: [{ id: 'j1', user_id: UID, class_id: KID, tanggal: '2026-12-01', materi_kegiatan: '=Bilangan, bulat' }] }, gangguan: (m, t) => putus && t === 'journals' ? '500' : '' });
  const gz = Buffer.from((await import('node:zlib')).gzipSync(JSON.stringify({ soal: 'Ibu kota Jawa Barat' })));
  let jatah = 0;
  await c.route(ORIGIN + '/api/edu/**', r => {
    const u = new URL(r.request().url()).pathname, J = x => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) });
    if (u.endsWith('/export')) return J({ docs: [{ app: 'quiz-studio', slot: 'utama', title: 'Kuis: Bab 1/2' }], files: [{ key: 'k1.png', name: 'peta.png' }], collectors: [{ id: 'kol', label: 'Kelas VII', results: 1 }] });
    if (u.endsWith('/docs/quiz-studio/utama')) return r.fulfill({ contentType: 'application/octet-stream', body: gz });
    if (u.endsWith('/results')) return J({ results: [{ id: 'a', name: 'Murid Uji 1', cls: 'VII A', num: '1', title: 'Kuis', kind: 'quiz', result: { score: 90 }, created_at: '2026-12-01T01:00:00Z' }] });
    jatah++; return J({ entitlement: ME.entitlement, usage: { docs: 1, doc_bytes: 0, files: 0, file_bytes: 0, submissions_month: 0, month: '2026-12' } });
  });
  await c.route(ORIGIN + '/media/edu/k1.png', r => r.fulfill({ contentType: 'image/png', body: Buffer.from('gambar-uji') }));
  await p.goto(ORIGIN + '/akun/#hapus-akun');
  const dl = p.waitForEvent('download', { timeout: 30000 });
  await p.getByRole('button', { name: 'Unduh ekspor data dulu' }).click();
  const f = await dl, dir = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'ekspor-')), z = path.join(dir, 'e.zip');
  await f.saveAs(z);
  const py = s => execFileSync('python3', ['-I', '-c', `import zipfile,sys,json\nz=zipfile.ZipFile(sys.argv[1])\n${s}`, z], { encoding: 'utf8' });
  const isi = JSON.parse(py('assert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode("utf-8","replace") for n in z.namelist()}))'));
  if (putus) {
    ok(/jurnal/.test(isi['TIDAK-LENGKAP.txt'] || '') && await p.getByText(/bagian belum ikut/).isVisible(), 'ekspor tidak lengkap disebut di layar dan di dalam ZIP');
  } else {
    ok(f.suggestedFilename().endsWith('.zip') && !isi['TIDAK-LENGKAP.txt'], 'ekspor satu berkas ZIP utuh');
    ok(isi['hadir/murid.csv'].trim().split('\r\n').length === 1206, 'ekspor memuat semua murid lebih dari 1.000');
    ok(/Murid Uji 1/.test(isi['hadir/nilai.csv']) && /VII A/.test(isi['hadir/nilai.csv']) && /88/.test(isi['hadir/nilai.csv']), 'nilai memuat nama murid dan kelas');
    ok(/"'=Bilangan, bulat"/.test(isi['hadir/jurnal.csv']), 'jurnal ikut dan aman dibuka di Excel');
    ok(/Ibu kota Jawa Barat/.test(isi['cadangan/Quiz Studio - Kuis- Bab 1-2.json'] || ''), 'isi cadangan kuis ikut');
    ok(/Murid Uji 1,VII A,1,Kuis,quiz,90/.test(isi['jawaban-murid/Kelas VII.csv']) && isi['berkas/peta.png'] === 'gambar-uji', 'jawaban murid dan berkas unggahan ikut');
    ok(await p.getByText(/^Selesai\./).isVisible(), 'layar menyebut ekspor selesai');
  }
  fs.rmSync(dir, { recursive: true });
  await c.close();
}

for (const lebar of [1280, 320]) {
  const c = await b.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block' }), p = await c.newPage(), kirim = [], galat = [];
  p.on('pageerror', e => galat.push(e.message)); p.on('dialog', d => d.accept());
  await c.route(u => !u.href.startsWith(ORIGIN), r => r.fulfill({ body: '' }));
  const O = '66666666-6666-4666-8666-666666666666', S = 'a'.repeat(64);
  let hilang = 1;
  const order = { order_id: O, reference: 'EDU-UJI-9', plan_name: 'PRO Guru', email: 'guru9@uji.invalid', school_name: null, base_amount: 319000, unique_code: 700, total_amount: 319700, status: 'submitted', sender_name: 'Guru', transfer_date: '2026-12-20', review_note: null, created_at: '2026-12-20T00:00:00Z', expires_at: '2026-12-27T00:00:00Z', verified_at: null, submitted_at: '2026-12-23T00:00:00Z' };
  const kosong = { rows: [], total: 0, page: 0, limit: 50, all: 0, counts: {} };
  await c.route(ORIGIN + '/api/**', async r => {
    const q = r.request(), u = new URL(q.url()).pathname, J = x => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }), d = q.method() === 'POST' ? q.postDataJSON() : null;
    if (d) kirim.push({ u, ...d });
    if (u === '/api/edu/plans') return J({ plans: [paket(1)] });
    if (u.endsWith('/admin/me')) return J({ email: 'admin@uji.invalid', role: 'admin' });
    if (u.endsWith('/admin/meta')) return J({ entities: [], settings: [], statuses: [], editorStatuses: [] });
    if (u.endsWith('/edu/aturan')) return J({ ok: true, result: d.action === 'blokir_daftar' ? { rows: [{ sidik: S, email: 'curang@uji.invalid', user_id: null, actor: 'admin@uji.invalid', reason: 'akun ganda', at: '2026-12-20T00:00:00Z' }] } : { email: 'guru9@uji.invalid' } });
    if (u.endsWith('/edu/users')) return J({ result: { ...kosong, total: 1, all: 1, rows: [{ user_id: UID, email: 'guru@uji.invalid', name: 'Guru', provider: 'email', created_at: '2026-01-01T00:00:00Z', last_sign_in_at: null, state: 'guru', plan_name: 'PRO Guru', valid_until: null, classes: 1, students: 1, paid_total: 0, schools: null, sadira: 'none', sadira_free_used: 0, tier: 'guru', source: 'bayar' }] } });
    if (u.endsWith('/admin/edu') && d?.action === 'user_detail') return J({ result: { user_id: UID, email: 'guru@uji.invalid', created_at: '2026-01-01T00:00:00Z', last_sign_in_at: null, entitlement: ME.entitlement, account: null, subscriptions: [{ id: 1, plan: 'guru', name: 'PRO Guru', school_id: null, school_name: null, starts_at: '2026-01-01T00:00:00Z', ends_at: '2027-01-01T00:00:00Z', source: 'payment', actor: null, note: null }], orders: [], schools: [], audit: [] } });
    if (u.endsWith('/admin/edu') && d?.action === 'extend') { if (hilang-- > 0) return r.abort('connectionreset'); return J({ ok: true, result: { ok: true, replayed: true } }); }
    if (u.endsWith('/admin/edu') && d) return J({ ok: true, result: { ok: true } });
    if (u.endsWith('/admin/edu')) return J({ configured: true, orders: [order], plans: [paket(1)].map(x => ({ ...x, active: true })), metrics: null, audit: [], recent: [], active: {} });
    if (u.endsWith('/edu/trial')) return J(d ? { users: [{ user_id: UID, email: 'baru@uji.invalid', name: 'Baru', created_at: '2026-12-20T00:00:00Z', last_sign_in_at: null }] } : { configured: true, cfg: {}, accounts: 0, with_students: 0, students_full: 0, students_total: 0, sessions_month: 0, records_total: 0, pending: 1, converted: 0, submit_accounts: 0, submit_total: 0 });
    return r.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"tidak dipakai di uji ini"}' });
  });
  await p.goto(ORIGIN + '/admin/#/edu_pro');
  const kartu = p.locator('.sp-order').first();
  await kartu.waitFor({ timeout: 15000 });
  await kartu.getByLabel('Catatan (wajib saat menolak)').fill('bukti transfer palsu');
  await kartu.getByLabel(/Ada indikasi kecurangan/).check();
  await kartu.scrollIntoViewIfNeeded(); await foto(p, `admin-tolak-${lebar}`);
  ok(await kartu.getByRole('button', { name: 'Konfirmasi lunas' }).isDisabled(), `admin ${lebar} px: tidak bisa mengonfirmasi lunas saat blokir dicentang`);
  await kartu.getByRole('button', { name: 'Tolak dan blokir' }).click();
  await p.getByText(/guru9@uji\.invalid diblokir/).waitFor({ timeout: 10000 });
  const urut = kirim.filter(x => ['payment_reject', 'blokir'].includes(x.action));
  ok(urut.length === 2 && urut[1].args.order_id === O && urut[1].args.reason === 'bukti transfer palsu', `admin ${lebar} px: tolak lalu blokir pemilik tagihan`);
  await p.locator('#edu-customers').getByRole('button', { name: 'Detail' }).click();
  const f = p.locator('details', { hasText: 'Perpanjang akses guru' }).last();
  await f.locator('summary').click(); await f.getByLabel(/Alasan/).fill('uji perpanjang');
  await f.getByRole('button', { name: 'Perpanjang akses guru' }).click();
  await f.getByText(/Koneksi terputus/).waitFor({ timeout: 10000 });
  await f.getByRole('button', { name: 'Perpanjang akses guru' }).click();
  await p.getByText(/sudah tercatat sebelumnya/).waitFor({ timeout: 10000 });
  const e = kirim.filter(x => x.action === 'extend');
  ok(e.length === 2 && e[0].args.grant_key === e[1].args.grant_key, `admin ${lebar} px: perpanjangan ulang setelah koneksi putus memakai kunci yang sama`);
  const db = p.locator('#edu-blokir'); await db.scrollIntoViewIfNeeded();
  await db.getByRole('button', { name: 'Buka blokir' }).click(); await db.getByLabel(/Alasan/).fill('sudah diperiksa'); await foto(p, `admin-blokir-${lebar}`);
  await db.getByRole('button', { name: 'Izinkan email ini lagi' }).click();
  await p.getByText(/Blokir curang@uji\.invalid dibuka/).waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'buka_blokir' && x.args.sidik === S), `admin ${lebar} px: buka blokir`);
  const h = p.locator('#edu-plans'); await h.scrollIntoViewIfNeeded();
  ok(/319\.000/.test(await h.innerText()) && /348\.000/.test(await h.innerText()), `admin ${lebar} px: tabel harga menampilkan 12 bulan`);
  await h.locator('summary', { hasText: 'Potongan pembayaran 12 bulan' }).click(); await foto(p, `admin-potongan-${lebar}`);
  await h.getByLabel('Potongan (kali harga bulanan)').fill('2'); await h.getByLabel(/Alasan \(wajib/).fill('promo awal tahun');
  await h.getByRole('button', { name: 'Simpan potongan' }).click();
  await p.getByText('Potongan pembayaran 12 bulan diperbarui.').waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'diskon_tahun' && x.args.bulan === 2 && x.args.sekali === 1) && /290\.000/.test(await h.innerText()), `admin ${lebar} px: potongan tahunan tersimpan dan harga ikut berubah`);
  ok(!galat.length, `admin ${lebar} px: tanpa galat ${galat.join()}`);
  await c.close();
}
await selesai(b);
