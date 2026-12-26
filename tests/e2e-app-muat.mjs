import { chromium, guru, kelasUji, muridUji, ok, selesai, KID, ORIGIN, UID } from './lib/browser.mjs';

const b = await chromium.launch();
const HP = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true };
const SESI = '55555555-5555-4555-8555-555555555551';
const data = () => ({
  classes: kelasUji(), students: muridUji(12), grades: [],
  attendance_sessions: [{ id: SESI, user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: '2026-12-21', mapel: 'Matematika', jalur: 'mapel', materi: 'Bilangan bulat', kegiatan: '', jam_pelajaran: '1-2' }],
  attendance_records: [],
});
const buka = async (p, hash = '#ruang') => { await p.addInitScript(() => sessionStorage.setItem('edu.app', '1')); await p.goto(ORIGIN + '/akun/' + hash); };
const NAV = { name: 'Navigasi utama' };
const SALAH = /belum memiliki akses|Akun Free|versi Free/i;
const murid = p => p.frameLocator('iframe').getByText('Murid Uji 1', { exact: true }).first();
const ketuk = p => p.locator('.edu-nav [data-id="hadir"]').tap();
const muncul = (l, t = 10000) => l.waitFor({ timeout: t }).then(() => true, () => false);

{
  let putus = false;
  const { c, p, galat } = await guru(b, { konteks: HP, jeda: 900, db: data(), gangguan: (m, t) => putus && t === 'edu_me' && 'putus' });
  await buka(p);
  await p.locator('.rt-hero').waitFor({ timeout: 15000 });
  const muat = await p.locator('.rt-hero').innerText();
  ok(!SALAH.test(muat) && /Menyiapkan data akun/.test(muat), 'saat memuat: tidak menulis akun tanpa akses');
  ok(await muncul(p.getByText('Buka Hadir').first()), 'Beranda selesai dimuat');
  putus = true;
  await p.reload();
  ok(await muncul(p.getByRole('alert').first()), 'gagal terhubung: ada pemberitahuan');
  const gagal = await p.locator('.rt-hero').innerText();
  ok(!SALAH.test(gagal) && /tidak berubah/.test(gagal), 'gagal terhubung: tidak menulis akun tanpa akses');
  ok(await p.locator('main .animate-pulse').count() === 0, 'gagal terhubung: kerangka tidak berkedip terus');
  const lagi = await p.getByRole('button', { name: 'Coba lagi' }).boundingBox();
  ok(lagi && lagi.height >= 40, 'gagal terhubung: tombol Coba lagi mudah ditekan');
  putus = false;
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  ok(await muncul(p.getByText('Buka Hadir').first()), 'internet kembali: Beranda terisi sendiri');
  ok(galat.length === 0, 'Beranda: tanpa galat halaman');
  await c.close();
}

{
  const { c, p, galat } = await guru(b, { konteks: HP, jeda: 250, db: data() });
  await c.route(/\/assets\/(App|AuthContext|QueryProvider)-[^/]+\.js$/, async r => { await new Promise(z => setTimeout(z, 1200)); await r.fallback(); });
  await buka(p);
  await p.getByRole('navigation', NAV).waitFor({ timeout: 15000 });
  await muncul(p.getByText('Buka Hadir').first());
  await p.evaluate(() => {
    window.catat = [];
    const t0 = performance.now();
    const cek = () => {
      const f = document.querySelector('iframe'), d = f && f.contentDocument;
      const tampak = e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 8; };
      const luar = [...document.querySelectorAll('.edu-frame .animate-pulse')].some(tampak);
      const dalam = !!d && [...d.querySelectorAll('.animate-pulse,button')].some(tampak);
      const isi = !!d && /Murid Uji 1\b/.test(d.body ? d.body.innerText : '');
      if (document.querySelector('.edu-frame')) window.catat.push([Math.round(performance.now() - t0), luar || dalam || isi, isi, !!d && !!d.querySelector('.animate-spin')]);
      if (!isi) requestAnimationFrame(cek);
    };
    cek();
  });
  await ketuk(p);
  ok(await muncul(murid(p), 20000), 'Hadir terbuka');
  const catat = await p.evaluate(() => window.catat);
  let kosong = 0;
  for (let i = 1; i < catat.length; i++) if (!catat[i][1]) kosong += catat[i][0] - catat[i - 1][0];
  ok(catat.length > 20 && kosong < 200, `Hadir: tidak ada layar kosong saat memuat (${kosong} ms)`);
  ok(!catat.some(x => x[3]), 'Hadir: memakai kerangka, bukan lingkaran berputar');
  ok(galat.length === 0, 'Hadir: tanpa galat halaman');
  await c.close();
}

{
  const { c, p } = await guru(b, { konteks: HP, db: data() });
  await buka(p);
  await muncul(p.getByText('Buka Hadir').first());
  await c.setOffline(true);
  await c.route(ORIGIN + '/tools/**', r => r.abort('internetdisconnected'));
  await ketuk(p);
  const kartu = p.getByRole('alert').filter({ hasText: 'Tidak ada internet' });
  ok(await muncul(kartu), 'tanpa internet: Hadir menampilkan pesan, bukan layar kosong');
  ok(await p.locator('.edu-frame .animate-pulse').count() === 0, 'tanpa internet: kerangka berhenti');
  const tb = await p.getByRole('button', { name: 'Coba lagi' }).boundingBox();
  ok(tb && tb.height >= 40, 'tanpa internet: tombol Coba lagi mudah ditekan');
  await p.getByRole('button', { name: 'Coba lagi' }).tap();
  ok(await muncul(kartu), 'tanpa internet: Coba lagi tetap menampilkan pesan');
  await c.unroute(ORIGIN + '/tools/**');
  await c.setOffline(false);
  ok(await muncul(murid(p), 20000), 'internet kembali: Hadir terbuka sendiri');
  ok(await kartu.count() === 0, 'internet kembali: pesan hilang');
  await c.setOffline(true);
  await p.waitForTimeout(500);
  ok(await murid(p).isVisible() && await kartu.count() === 0, 'internet putus di tengah kerja: Hadir yang sudah terbuka tidak ditutup');
  await c.close();
}

for (const cara of ['putus', '500']) {
  let rusak = true;
  const { c, p } = await guru(b, { konteks: HP, db: data(), gangguan: (m, t) => rusak && t === 'classes' && m === 'GET' && cara });
  await buka(p, '#app/hadir');
  const f = p.frameLocator('iframe');
  const kartu = f.getByRole('alert').filter({ hasText: 'Data kelas belum bisa dimuat' });
  ok(await muncul(kartu, 20000), `daftar kelas gagal (${cara}): ada pesan yang jelas`);
  const teks = await f.locator('body').innerText();
  ok(!/Buat kelas|langkah awal/i.test(teks), `daftar kelas gagal (${cara}): guru tidak disuruh membuat kelas baru`);
  rusak = false;
  await f.getByRole('button', { name: 'Coba lagi' }).tap();
  ok(await muncul(murid(p), 20000), `daftar kelas gagal (${cara}): Coba lagi memuat data`);
  await c.close();
}

{
  const { c, p } = await guru(b, { db: { ...data(), classes: [], students: [] } });
  await p.goto(ORIGIN + '/tools/hadir/');
  ok(await muncul(p.getByRole('button', { name: /Buat kelas/ }).first(), 20000), 'guru baru tanpa kelas: tetap diarahkan membuat kelas');
  await c.close();
}

{
  const ukur = () => [...document.querySelectorAll('button,select,input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file])')]
    .map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && r.height && !e.closest('.sr-only'))
    .filter(([, r]) => r.height < 40 || r.width < 36).map(([e, r]) => `${(e.innerText || e.getAttribute('aria-label') || e.placeholder || e.type).trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  const { c, p } = await guru(b, { konteks: HP, db: data() });
  await buka(p, '#app/hadir');
  await muncul(murid(p), 20000);
  const bingkai = () => p.frames().find(x => x.url().includes('/tools/hadir'));
  for (const tab of [null, /Rekap/, /Nilai/, /Jurnal/, /Kas|Keuangan/, /Murid/]) {
    if (tab) {
      const f = p.frameLocator('iframe');
      await f.getByRole('button', { name: 'Buka menu' }).tap();
      await f.getByRole('dialog', { name: 'Menu Hadir' }).getByRole('button', { name: tab }).first().tap();
      await p.waitForTimeout(700);
    }
    const kecil = await bingkai().evaluate(ukur);
    ok(kecil.length === 0, `HP, ${tab ? tab.source : 'Presensi'}: semua tombol cukup besar${kecil.length ? ' -> ' + kecil.length + ': ' + [...new Set(kecil)].slice(0, 12).join(' | ') : ''}`);
    ok(await bingkai().evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `HP, ${tab ? tab.source : 'Presensi'}: tanpa geser samping`);
  }
  await c.close();
}

for (const s of ['worksheet-studio', 'quiz-studio', 'assessment-studio', 'lesson-planner', 'learning-media-studio']) {
  const { c, p } = await guru(b, { konteks: HP, db: data(), init: () => { window.geser = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.geser += e.value; })).observe({ type: 'layout-shift', buffered: true }); } });
  await c.route(/\/edu-app\.js$/, async r => { await new Promise(z => setTimeout(z, 500)); await r.fallback(); });
  await buka(p, '#app/' + s);
  await p.locator('iframe').waitFor({ state: 'attached', timeout: 20000 });
  await p.waitForTimeout(3500);
  const g = await p.frames().find(x => x.url().includes('/tools/')).evaluate(() => window.geser);
  ok(g < 0.1, `${s}: isi tidak melompat saat dimuat (${g.toFixed(3)})`);
  await c.close();
}

await selesai(b);
