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

for (const [lebar, penuh] of [[1280, false], [320, false], [320, true]]) {
  const { c, p, galat } = await guru(b, { lebar }), tunggu = { status: 'none', features: [], docs_limit: 0, storage_mb: 0, submissions_month: 0, items: [], trial_pending: true };
  let isi = null, gagal = !penuh && lebar === 320;
  const kirim = (r, x, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
  const ent = () => isi === null ? { ...tunggu, minta_sekolah: true } : penuh ? { ...tunggu, minta_sekolah: false } : { ...ME.entitlement, plan: 'trial', plan_name: 'PRO Gratis', trial: true, items: [] };
  await c.route(API + '/rest/v1/rpc/edu_me', r => kirim(r, { ...ME, entitlement: ent() }));
  const panggil = [];
  await c.route(API + '/rest/v1/rpc/edu_isi_sekolah', r => {
    if (r.request().method() === 'OPTIONS') return kirim(r, {});
    const n = r.request().postDataJSON().p_sekolah; panggil.push(n);
    if (gagal) { gagal = false; return kirim(r, { code: '22023', message: 'Tulis nama sekolah lengkap, misalnya SMP Negeri 1 Contoh.' }, 400); }
    isi = n; return kirim(r, ent());
  });
  await p.goto(ORIGIN + '/akun/');
  const kotak = p.getByLabel('Nama sekolah atau madrasah'), tombol = p.getByRole('button', { name: 'Kirim nama sekolah' }), n = `sekolah ${lebar} px${penuh ? ', jatah habis' : ''}`;
  await kotak.waitFor({ timeout: 15000 });
  ok(await p.getByText('Lengkapi data sekolah').isVisible() && !await p.getByText('Admin sedang memeriksa').count() && await lebarAman(p), `${n}: diminta setelah masuk dan muat di layar`);
  await foto(p, `sekolah-${lebar}${penuh ? '-penuh' : ''}`, { fullPage: true });
  await kotak.fill('SMP'); await tombol.click();
  ok(await p.getByRole('alert').filter({ hasText: 'nama sekolah lengkap' }).isVisible() && !panggil.length, `${n}: isian terlalu pendek ditolak tanpa memanggil server`);
  await kotak.fill('  SMP  Negeri 1 Uji '); await tombol.click();
  if (!penuh && lebar === 320) {
    await p.getByRole('alert').filter({ hasText: 'nama sekolah lengkap' }).waitFor({ timeout: 8000 });
    ok(await kotak.inputValue() === '  SMP  Negeri 1 Uji ' && await tombol.isEnabled(), `${n}: galat server tampil dan isian tidak hilang`);
    await tombol.click();
  }
  await kotak.waitFor({ state: 'detached', timeout: 15000 });
  ok(isi === 'SMP Negeri 1 Uji' && (penuh ? await p.getByText('Admin sedang memeriksa').isVisible() : await p.getByRole('button', { name: /di Hadir|Buka Hadir/ }).first().isVisible()), `${n}: ${penuh ? 'masuk antrean admin' : 'Hadir langsung terbuka'}`);
  ok(await lebarAman(p) && !galat.length, `${n}: tidak melebar, tanpa galat ${galat.join()}`);
  await c.close();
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
  let hilang = 1, menunggu = true, belum = true, dihitung = false, ditandai = false; const minta = [];
  const order = { order_id: O, reference: 'EDU-UJI-9', plan_name: 'PRO Guru', email: 'guru9@uji.invalid', school_name: null, base_amount: 319000, unique_code: 700, total_amount: 319700, status: 'submitted', sender_name: 'Guru', transfer_date: '2026-12-20', review_note: null, created_at: '2026-12-20T00:00:00Z', expires_at: '2026-12-27T00:00:00Z', verified_at: null, submitted_at: '2026-12-23T00:00:00Z' };
  const W = '77777777-7777-4777-8777-777777777777', akun = (id, email, state, menit, lain = {}) => ({ user_id: id, email, name: '', provider: 'google', created_at: new Date(Date.now() - menit * 6e4).toISOString(), last_sign_in_at: null, state, plan_name: null, valid_until: null, classes: 0, students: 0, paid_total: 0, schools: null, sadira: 'none', sadira_free_used: 0, tier: null, source: null, ...lain });
  const pendaftar = [akun(W.replace(/7$/, '1'), 'guru.otomatis@guru.smp.belajar.id', 'trial', 2, { tier: 'gratis', source: 'gratis' }), akun(W, 'baru@uji.invalid', 'pending', 95, { name: 'Guru Baru' }), akun(W.replace(/7$/, '2'), 'belum@uji.invalid', 'pending', 200, { provider: 'email' })];
  const kosong = { rows: [], total: 0, page: 0, limit: 50, all: 0, counts: {} };
  await c.route(ORIGIN + '/api/**', async r => {
    const q = r.request(), u = new URL(q.url()).pathname, J = x => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) }), d = q.method() === 'POST' ? q.postDataJSON() : null;
    minta.push(u + (d?.action ? ':' + d.action : '')); if (d) kirim.push({ u, ...d });
    if (u === '/api/edu/plans') return J({ plans: [paket(1)] });
    if (u.endsWith('/admin/me')) return J({ email: 'admin@uji.invalid', role: 'admin' });
    if (u.endsWith('/admin/meta')) return J({ entities: [], settings: [], statuses: [], editorStatuses: [] });
    if (u.endsWith('/edu/aturan')) return J({ ok: true, result: d.action === 'blokir_daftar' ? { rows: [{ sidik: S, email: 'curang@uji.invalid', user_id: null, actor: 'admin@uji.invalid', reason: 'akun ganda', at: '2026-12-20T00:00:00Z' }] } : { email: 'guru9@uji.invalid' } });
    if (u.endsWith('/edu/users')) return J({ result: { ...kosong, total: 4, all: 4, rows: [...pendaftar.filter(x => !(x.user_id === W && !menunggu)).map(x => x.email === 'belum@uji.invalid' && !belum ? { ...x, state: 'trial', tier: 'gratis', source: 'gratis' } : x), ...(menunggu ? [] : [{ ...pendaftar[1], state: 'trial', tier: 'gratis', source: 'gratis' }]), { user_id: UID, email: 'guru@uji.invalid', name: 'Guru', provider: 'email', created_at: '2026-01-01T00:00:00Z', last_sign_in_at: null, state: 'guru', plan_name: 'PRO Guru', valid_until: null, classes: 1, students: 1, paid_total: 0, schools: null, sadira: 'none', sadira_free_used: 0, tier: 'guru', source: 'bayar' }] } });
    if (u.endsWith('/admin/notif')) return J({ items: [{ id: 'kabar-1', kind: 'signup', title: 'Pendaftar baru', body: 'baru@uji.invalid', created_at: new Date().toISOString() }], unread: 1, last_read: '', live: false });
    if (u.endsWith('/admin/edu/keaktifan')) {
      const G = { user_id: W, email: 'belum.mulai.nama.panjang@uji.invalid', name: 'Guru Belum Mulai', created_at: '2026-11-01T00:00:00Z', hari30: 0, terakhir: null, apps: [], dikirimi_at: null, tolak: false, boleh: true };
      if (d.action === 'hitung') { dihitung = true; return J({ ok: true, result: { ok: true, guru: 3 } }); }
      if (d.action === 'alamat') return J({ result: ditandai ? { sisa: 0, rows: [] } : { sisa: 1, rows: [{ user_id: W, email: G.email }] } });
      if (d.action === 'tandai' || d.action === 'batal') { ditandai = d.action === 'tandai'; return J({ result: { ok: true, jumlah: 1 } }); }
      if (d.action !== 'daftar') return J({ result: { ok: true, jumlah: 1 } });
      return J({ result: { dihitung: dihitung ? new Date().toISOString() : null, jumlah: { sering: 12, sesekali: 7, pasif: 3, belum: 1, baru: 2 }, belum_konfirmasi: 4, total: 1, page: 0, limit: 25, bisa_dikirimi: ditandai ? 0 : 1, rows: d.args.kelompok === 'sering' ? [{ ...G, name: '', email: 'rajin@uji.invalid', hari30: 9, terakhir: '2027-01-01', apps: ['hadir', 'quiz-studio'] }] : [{ ...G, dikirimi_at: ditandai ? new Date().toISOString() : null, boleh: !ditandai }] } });
    }
    if (u.endsWith('/admin/edu/keamanan')) return J({ batas: 20, hari: 30, jam: [{ jam: new Date().toISOString().slice(0, 13), akses: 1200, sering: 30, tebak: 4, pindai: 60 }], ip: [{ ip: '2001:db8:0:0::/64', negara: 'ID', jumlah: 1260, akses: 1200, sering: 0, tebak: 0, pindai: 60, jalur: '/wp-login.php', terakhir: new Date().toISOString() }] });
    if (u.endsWith('/admin/edu/summary')) return J({ configured: true, payments_waiting: 1, signups_waiting: menunggu ? 1 : 0, reports_new: 1 });
    if (u.endsWith('/admin/edu') && d?.action === 'user_detail') return J({ result: { user_id: UID, email: 'guru@uji.invalid', created_at: '2026-01-01T00:00:00Z', last_sign_in_at: null, entitlement: ME.entitlement, account: null, subscriptions: [{ id: 1, plan: 'guru', name: 'PRO Guru', school_id: null, school_name: null, starts_at: '2026-01-01T00:00:00Z', ends_at: '2027-01-01T00:00:00Z', source: 'payment', actor: null, note: null }], orders: [], schools: [], audit: [] } });
    if (u.endsWith('/admin/edu') && d?.action === 'extend') { if (hilang-- > 0) return r.abort('connectionreset'); return J({ ok: true, result: { ok: true, replayed: true } }); }
    if (u.endsWith('/admin/edu') && d) return J({ ok: true, result: { ok: true } });
    if (u.endsWith('/admin/edu')) return J({ configured: true, orders: [order], plans: [paket(1)].map(x => ({ ...x, active: true })), metrics: null, audit: [], recent: [], active: {} });
    if (u.endsWith('/edu/trial')) { if (d?.action === 'approve') { if (d.args.user_id === W) menunggu = false; else belum = false; } return J(d ? { users: menunggu ? [{ user_id: W, email: 'baru@uji.invalid', name: 'Guru Baru', sekolah: 'Madrasah Tsanawiyah Swasta Uji Coba Kabupaten Contoh', created_at: new Date(Date.now() - 95 * 6e4).toISOString(), last_sign_in_at: null }] : [] } : { configured: true, cfg: {}, accounts: 0, with_students: 0, students_full: 0, students_total: 0, sessions_month: 0, records_total: 0, pending: 1, converted: 0, submit_accounts: 0, submit_total: 0 }); }
    return r.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"tidak dipakai di uji ini"}' });
  });
  await p.goto(ORIGIN + '/admin/#/edu_pro');
  const daftar = p.locator('#edu-pendaftar .pro-baris'), menu = n => p.locator('.pro-nav').getByRole('link', { name: n });
  await daftar.nth(3).waitFor({ timeout: 15000 });
  const baris = await daftar.allInnerTexts(), atas = await daftar.first().evaluate(e => e.getBoundingClientRect().top + scrollY);
  ok(/baru@uji\.invalid/.test(baris[0]) && /Menunggu/.test(baris[0]) && /1 jam lalu/.test(baris[0]) && /Mengajar di Madrasah Tsanawiyah Swasta Uji/.test(baris[0]) && /Belum verifikasi email/.test(baris[1]) && /Aktif setelah guru membuka tautan/.test(baris[1]) && /belajar\.id/.test(baris[2]) && /Aktif otomatis/.test(baris[2]), `admin ${lebar} px: pendaftar menunggu paling atas, lalu yang terbaru dengan status yang benar`);
  ok(atas < 850 && !minta.some(x => /\/(health|reports|costs)$|blokir_daftar|\/edu\/trial$/.test(x)), `admin ${lebar} px: pendaftar tampil di layar pertama (${Math.round(atas)} px), laporan berat tidak dimuat`);
  ok(/3/.test(await menu('Perlu tindakan').innerText()) && await p.locator('.pro-nav a').evaluateAll(a => a.length === 5 && a.every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 44 && e.scrollWidth <= e.clientWidth + 1; })) && await lebarAman(p), `admin ${lebar} px: lima menu terlihat utuh dengan jumlah tindakan`);
  await foto(p, `admin-tindakan-${lebar}`, { fullPage: true });
  const melebar = async () => p.evaluate(() => { const t = document.querySelector('.top').getBoundingClientRect(), k = document.querySelector('.top .out').getBoundingClientRect(); return [k.right > t.right + 1, document.documentElement.scrollWidth > innerWidth + 1, ...[...document.querySelectorAll('.content *, main *')].filter(e => !e.closest('.sr-only,.tbl') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName)].filter(Boolean); });
  const biasa = await melebar(), gaya = await p.addStyleTag({ content: '*{font-family:"DejaVu Sans","Liberation Sans",Verdana,sans-serif!important;letter-spacing:.03em!important}' });
  const lebih = await melebar(); await foto(p, `admin-huruf-lebar-${lebar}`, { fullPage: true }); await gaya.evaluate(e => e.remove());
  ok(!biasa.length && !lebih.length, `admin ${lebar} px: kepala halaman dan isi tidak melebar, juga dengan huruf cadangan yang lebih lebar ${[...biasa, ...lebih].join()}`);
  pendaftar[2].verified = true; await p.reload(); await daftar.nth(3).waitFor({ timeout: 15000 });
  const kosongSekolah = await daftar.nth(1).innerText();
  ok(/Belum mengisi sekolah/.test(kosongSekolah) && /mengisi nama sekolah/.test(kosongSekolah) && /3/.test(await menu('Perlu tindakan').innerText()), `admin ${lebar} px: yang belum mengisi sekolah terlihat tanpa menambah angka tindakan`);
  pendaftar[2].verified = false; await p.reload(); await daftar.nth(3).waitFor({ timeout: 15000 });
  await daftar.first().getByRole('button', { name: 'Tolak' }).click();
  await daftar.first().getByRole('button', { name: 'Tolak PRO Gratis' }).click();
  ok(await p.getByText('Isi alasan penolakan minimal 5 karakter.').isVisible() && !kirim.some(x => x.action === 'reject'), `admin ${lebar} px: menolak pendaftar wajib memberi alasan`);
  await daftar.first().getByRole('button', { name: 'Setujui' }).click();
  await p.getByText('PRO Gratis baru@uji.invalid disetujui.').waitFor({ timeout: 10000 });
  await p.waitForFunction(() => !document.querySelector('#edu-pendaftar .tanda') && /^Perlu tindakan\s*2/.test(document.querySelector('.pro-nav a').innerText), null, { timeout: 10000 });
  ok(kirim.some(x => x.action === 'approve' && x.args.user_id === W), `admin ${lebar} px: disetujui sekali ketuk, antrean dan angka menu ikut berkurang`);
  await daftar.first().getByRole('button', { name: 'Setujui belum@uji.invalid' }).click();
  await p.getByText('PRO Gratis belum@uji.invalid disetujui. Aktif setelah guru membuka tautan di emailnya.').waitFor({ timeout: 10000 });
  await daftar.filter({ hasText: 'Disetujui, belum masuk' }).filter({ hasText: 'belum@uji.invalid' }).waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'approve' && x.args.user_id === W.replace(/7$/, '2')), `admin ${lebar} px: pendaftar yang belum verifikasi email bisa disetujui lebih dulu`);
  await p.locator('#edu-bayar').getByRole('button', { name: 'Periksa' }).click();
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
  await p.locator('#edu-lapor summary').click();
  ok(await p.locator('#edu-lapor').getByText('1 laporan belum dibaca').waitFor({ timeout: 8000 }).then(() => true, () => false), `admin ${lebar} px: jumlah laporan halaman murid`);
  await menu('Pengguna').click();
  await p.locator('#edu-customers .pro-baris').nth(3).waitFor({ timeout: 10000 });
  ok(await lebarAman(p), `admin ${lebar} px: daftar pengguna tidak melebar`); await foto(p, `admin-pengguna-${lebar}`, { fullPage: true });
  await p.locator('#edu-customers').getByRole('button', { name: 'Detail guru@uji.invalid' }).click();
  const f = p.locator('details', { hasText: 'Perpanjang akses guru' }).last();
  await f.locator('summary').click(); await f.getByLabel(/Alasan/).fill('uji perpanjang');
  await f.getByRole('button', { name: 'Perpanjang akses guru' }).click();
  await f.getByText(/Koneksi terputus/).waitFor({ timeout: 10000 });
  await f.getByRole('button', { name: 'Perpanjang akses guru' }).click();
  await p.locator('dialog').getByText(/sudah tercatat sebelumnya/).waitFor({ timeout: 10000 }); await foto(p, `admin-detail-${lebar}`);
  const e = kirim.filter(x => x.action === 'extend');
  ok(e.length === 2 && e[0].args.grant_key === e[1].args.grant_key, `admin ${lebar} px: perpanjangan ulang setelah koneksi putus memakai kunci yang sama`);
  await p.keyboard.press('Escape');
  ok(await p.locator('dialog').waitFor({ state: 'detached', timeout: 8000 }).then(() => true, () => false), `admin ${lebar} px: detail akun ditutup dengan Escape`);
  ok(!minta.some(x => /keaktifan/.test(x)), `admin ${lebar} px: keaktifan dimuat hanya saat dibuka`);
  const ak = p.locator('#edu-keaktifan'); await ak.locator('summary').click();
  await ak.getByText(/belum pernah dihitung/).waitFor({ timeout: 10000 }); await ak.getByRole('button', { name: 'Hitung sekarang' }).click();
  await ak.getByText('Guru Belum Mulai').waitFor({ timeout: 10000 });
  ok(await lebarAman(p), `admin ${lebar} px: panel keaktifan tidak melebar`); await ak.scrollIntoViewIfNeeded(); await foto(p, `admin-keaktifan-${lebar}`);
  await ak.getByRole('button', { name: /Sering aktif/ }).click(); await ak.getByText('rajin@uji.invalid').waitFor({ timeout: 10000 });
  ok(/Terakhir aktif 1 Januari 2027, 9 hari dalam 30 hari/.test(await ak.innerText()) && /Hadir, Quiz Studio/.test(await ak.innerText()), `admin ${lebar} px: kelompok sering aktif menampilkan kegiatan terakhir dan aplikasi`);
  await ak.getByRole('button', { name: /Belum mulai/ }).click(); await ak.getByText('Guru Belum Mulai').waitFor({ timeout: 10000 });
  await ak.getByRole('button', { name: 'Tulis email (1)' }).click(); await ak.getByLabel('Judul').fill('Halo & selamat datang');
  const gm = ak.getByRole('link', { name: 'Buka Gmail untuk 1 guru' }); await gm.waitFor({ timeout: 10000 });
  const tuju = new URL(await gm.getAttribute('href'));
  ok(tuju.hostname === 'mail.google.com' && tuju.searchParams.get('bcc') === 'belum.mulai.nama.panjang@uji.invalid' && !tuju.searchParams.get('to') && tuju.searchParams.get('su') === 'Halo & selamat datang' && /BERHENTI/.test(tuju.searchParams.get('body')), `admin ${lebar} px: alamat masuk BCC, judul dan cara berhenti ikut`);
  const surel = await ak.getByRole('link', { name: 'Buka aplikasi email' }).getAttribute('href');
  ok(surel.startsWith('mailto:?bcc=belum.mulai.nama.panjang%40uji.invalid&subject=Halo%20%26%20selamat%20datang&body='), `admin ${lebar} px: aplikasi email juga memakai BCC`);
  ok(await lebarAman(p), `admin ${lebar} px: formulir email tidak melebar`); await ak.locator('#edu-ajakan').scrollIntoViewIfNeeded(); await foto(p, `admin-ajakan-${lebar}`);
  const [tab] = await Promise.all([c.waitForEvent('page', { timeout: 10000 }), gm.click()]); await tab.waitForURL(/mail\.google\.com/, { timeout: 10000 }); await tab.close();
  await ak.getByText(/1 guru ditandai sudah dikirimi/).waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'tandai' && x.args.user_ids.join() === W) && await ak.getByRole('button', { name: 'Tulis email (0)' }).isDisabled(), `admin ${lebar} px: Gmail terbuka dan guru ditandai`);
  await ak.getByRole('button', { name: /batalkan tanda/ }).click(); await ak.getByText('Tanda dibatalkan.').waitFor({ timeout: 10000 });
  await ak.getByRole('button', { name: 'Jangan dikirimi belum.mulai.nama.panjang@uji.invalid' }).click(); await p.waitForTimeout(300);
  ok(kirim.some(x => x.action === 'batal') && kirim.some(x => x.action === 'tolak' && x.args.user_ids.join() === W), `admin ${lebar} px: tanda bisa dibatalkan, guru bisa dikecualikan`);
  const db = p.locator('#edu-blokir'); await db.locator('summary').click();
  await db.getByRole('button', { name: 'Buka blokir' }).click(); await db.getByLabel(/Alasan/).fill('sudah diperiksa'); await foto(p, `admin-blokir-${lebar}`);
  await db.getByRole('button', { name: 'Izinkan email ini lagi' }).click();
  await p.getByText(/Blokir curang@uji\.invalid dibuka/).waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'buka_blokir' && x.args.sidik === S), `admin ${lebar} px: buka blokir`);
  await menu('Paket dan kuota').click();
  const h = p.locator('#edu-plans'); await h.waitFor({ timeout: 10000 }); await foto(p, `admin-paket-${lebar}`, { fullPage: true });
  ok(/319\.000/.test(await h.innerText()) && /348\.000/.test(await h.innerText()), `admin ${lebar} px: tabel harga menampilkan 12 bulan`);
  await h.locator('summary', { hasText: 'Potongan pembayaran 12 bulan' }).click(); await foto(p, `admin-potongan-${lebar}`);
  await h.getByLabel('Potongan (kali harga bulanan)').fill('2'); await h.getByLabel(/Alasan \(wajib/).fill('promo awal tahun');
  await h.getByRole('button', { name: 'Simpan potongan' }).click();
  await p.getByText('Potongan pembayaran 12 bulan diperbarui.').waitFor({ timeout: 10000 });
  ok(kirim.some(x => x.action === 'diskon_tahun' && x.args.bulan === 2 && x.args.sekali === 1) && /290\.000/.test(await h.innerText()), `admin ${lebar} px: potongan tahunan tersimpan dan harga ikut berubah`);
  await menu('Pembayaran').click(); await p.locator('#edu-payments').waitFor({ timeout: 10000 });
  await p.getByLabel(/Cari nominal mutasi/).fill('319700'); ok(await p.locator('.sp-order').count() === 1 && await lebarAman(p), `admin ${lebar} px: cari tagihan dari nominal mutasi`); await foto(p, `admin-pembayaran-${lebar}`, { fullPage: true });
  await p.getByLabel(/Cari nominal mutasi/).fill('111'); ok(await p.locator('.sp-order').count() === 0, `admin ${lebar} px: nominal yang tidak ada tidak menampilkan tagihan`);
  await menu('Laporan').click(); await p.getByText('Ringkasan bisnis').waitFor({ timeout: 10000 });
  ok(!minta.some(x => /\/(health|reports|costs)$/.test(x)), `admin ${lebar} px: laporan dimuat hanya saat dibuka`); await foto(p, `admin-laporan-${lebar}`, { fullPage: true });
  await p.goBack(); ok(await p.locator('#edu-payments').waitFor({ timeout: 10000 }).then(() => true, () => false) && await menu('Pembayaran').getAttribute('aria-current') === 'page', `admin ${lebar} px: tombol kembali ke menu sebelumnya`);
  await p.goto(ORIGIN + '/admin/#/edu_pro/laporan/server'); await p.waitForFunction(() => [...document.querySelectorAll('.pro-lipat[open] > summary')].some(x => /Kesehatan server/.test(x.textContent)), null, { timeout: 10000 });
  ok(minta.some(x => x.endsWith('/health')), `admin ${lebar} px: kabar kesehatan server membuka bagiannya`);
  ok(!minta.some(x => x.endsWith('/keamanan')), `admin ${lebar} px: keamanan dimuat hanya saat dibuka`);
  await p.locator('.pro-lipat > summary', { hasText: 'Keamanan' }).click();
  const aman = p.locator('#edu-keamanan'); await aman.waitFor({ timeout: 10000 });
  const isiAman = await aman.innerText();
  ok(/2001:db8:0:0::\/64/.test(isiAman) && /1\.200 salah akses · 60 mencari celah/.test(isiAman) && /1\.294/.test(isiAman) && await lebarAman(p), `admin ${lebar} px: jaringan mencurigakan tampil dan tidak melebar`);
  await aman.scrollIntoViewIfNeeded(); await foto(p, `admin-keamanan-${lebar}`);
  await p.locator('.nt-bell').click(); await p.locator('.nt-item').first().click();
  ok(await p.locator('#edu-pendaftar').waitFor({ timeout: 10000 }).then(() => true, () => false) && p.url().endsWith('#/edu_pro/tindakan'), `admin ${lebar} px: notifikasi pendaftar membuka daftar pendaftar`);
  ok(!galat.length, `admin ${lebar} px: tanpa galat ${galat.join()}`);
  await c.close();
}
await selesai(b);
