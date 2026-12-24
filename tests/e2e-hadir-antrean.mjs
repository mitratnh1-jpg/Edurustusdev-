import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, KID, UID, ORIGIN } from './lib/browser.mjs';

const b = await chromium.launch();
const SID = '55555555-5555-4555-8555-555555555551';
const sesiUji = () => [{ id: SID, user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: '2026-12-21', mapel: 'Matematika', jam_pelajaran: '07:00 - 08:20', materi: '', kegiatan: '', catatan_kegiatan: '', created_at: '2026-12-21T00:00:00Z' }];
const dasar = () => ({ classes: kelasUji(), students: muridUji(3), attendance_sessions: sesiUji(), attendance_records: [], grades: [], journals: [] });
const penanda = p => p.getByText(/perubahan belum tersimpan$/);
const tunggu = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const status = db => Object.fromEntries((db.attendance_records || []).map(r => [Number(r.student_id.slice(-3)), r.status]));
const sel = (p, i, j) => p.locator('table tbody tr').nth(i).locator('input').nth(j);
const NAMA = { S: 'Sakit', I: 'Izin', A: 'Alfa' };
const tombolStatus = (p, i, huruf) => p.getByRole('group', { name: `Presensi Murid Uji ${i + 1}` }).filter({ visible: true }).getByRole('button', { name: NAMA[huruf] });

for (const jenis of ['putus', '500', '401', 'rusak']) {
  let nyala = false;
  const { c, p, db, tulis, galat } = await guru(b, { db: dasar(), gangguan: (m, t) => nyala && /attendance_records|grades/.test(t) ? jenis : undefined });
  await bukaTab(p, /Presensi|Absensi/);
  await tombolStatus(p, 0, 'S').waitFor({ timeout: 10000 });
  nyala = true;
  await tombolStatus(p, 0, 'S').click();
  await tombolStatus(p, 1, 'A').click();
  ok(await penanda(p).waitFor({ timeout: 9000 }).then(() => true, () => false), `${jenis}: penanda "belum tersimpan" tampil`);
  ok((await penanda(p).innerText()).startsWith('2 '), `${jenis}: jumlah perubahan disebut`);
  ok(db.attendance_records.length === 0 && tulis.some(x => x.rusak), `${jenis}: server memang belum menerima`);
  nyala = false;
  ok(await tunggu(() => db.attendance_records.length === 2), `${jenis}: terkirim sendiri setelah pulih`);
  ok(JSON.stringify(status(db)) === '{"1":"S","2":"A"}', `${jenis}: status yang tersimpan sama dengan yang diketuk`);
  ok(await penanda(p).waitFor({ state: 'detached', timeout: 5000 }).then(() => true, () => false), `${jenis}: penanda hilang setelah tersimpan`);
  ok(galat.length === 0, `${jenis}: tanpa galat halaman`);
  await c.close();
}

{
  let nyala = false;
  const { c, p, db, tulis } = await guru(b, { db: dasar(), gangguan: (m, t) => nyala && /attendance_records|grades/.test(t) ? 'diam' : undefined });
  await bukaTab(p, /Presensi|Absensi/);
  await tombolStatus(p, 0, 'I').waitFor({ timeout: 10000 });
  nyala = true;
  await tombolStatus(p, 0, 'I').click();
  ok(await penanda(p).waitFor({ timeout: 9000 }).then(() => true, () => false), 'server tidak menjawab: penanda tampil sebelum batas waktu');
  nyala = false;
  ok(await tunggu(() => db.attendance_records.length === 1, 30000), 'server tidak menjawab: dikirim ulang setelah batas waktu');
  await c.close();
}

{
  let nyala = false;
  const { c, p, db } = await guru(b, { db: dasar(), gangguan: (m, t) => nyala && /attendance_records|grades/.test(t) ? 'putus' : undefined });
  await bukaTab(p, /Nilai/);
  await sel(p, 0, 0).waitFor({ timeout: 10000 });
  nyala = true;
  await sel(p, 0, 0).fill('88');
  await sel(p, 1, 3).fill('77');
  await penanda(p).waitFor({ timeout: 9000 });
  let dialog = 0;
  p.on('dialog', d => { dialog++; d.accept(); });
  await p.close({ runBeforeUnload: true });
  await tunggu(() => p.isClosed(), 5000);
  ok(dialog === 1, 'menutup halaman saat ada isian tertahan: peringatan muncul');
  ok(db.grades.length === 0, 'halaman ditutup saat luring: server belum menerima');
  nyala = false;
  const q = await c.newPage();
  await q.goto(ORIGIN + '/tools/hadir/');
  ok(await tunggu(() => db.grades.length === 2), 'dibuka lagi: nilai yang tertahan terkirim sendiri');
  const g = Object.fromEntries(db.grades.map(x => [x.student_id.slice(-1), x]));
  ok(g[1]?.formatif?.[0] === 88 && g[2]?.sts === 77, 'dibuka lagi: nilai yang tersimpan sama dengan yang diketik');
  ok(await tunggu(async () => (await q.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('edu.hadir.tunggu.')).length)) === 0), 'salinan di perangkat dibersihkan setelah terkirim');
  await c.close();
}

{
  const db = { ...dasar(), grades: muridUji(3).map((m, i) => ({ id: `66666666-6666-4666-8666-00000000000${i}`, user_id: UID, class_id: KID, student_id: m.id, formatif: [], sts: null, sas: null, deskripsi_merdeka: '', updated_at: '2026-12-01T00:00:00Z' })) };
  const laptop = await guru(b, { db });
  const hp = await guru(b, { db });
  for (const x of [laptop, hp]) { await bukaTab(x.p, /Nilai/); await sel(x.p, 0, 0).waitFor({ timeout: 10000 }); }
  for (let i = 0; i < 3; i++) await sel(hp.p, i, 0).fill(String(80 + i));
  await tunggu(() => db.grades.every(g => g.formatif?.[0] != null));
  for (let i = 0; i < 3; i++) { await sel(laptop.p, i, 1).fill(String(60 + i)); await sel(laptop.p, i, 3).fill(String(70 + i)); }
  await tunggu(() => db.grades.every(g => g.sts != null));
  await laptop.p.waitForTimeout(800);
  ok(db.grades.every((g, i) => g.formatif[0] === 80 + i && g.formatif[1] === 60 + i && g.sts === 70 + i), 'dua perangkat: F1 dari HP tetap ada setelah laptop mengisi F2 dan STS');
  ok(await tunggu(async () => await sel(laptop.p, 0, 0).inputValue() === '80'), 'dua perangkat: laptop menampilkan F1 dari HP setelah menyimpan');
  await laptop.c.close(); await hp.c.close();
}

{
  let nyala = false;
  const { c, p, db } = await guru(b, { db: dasar(), gangguan: (m, t) => nyala && /attendance_records/.test(t) ? 'putus' : undefined });
  await bukaTab(p, /Presensi|Absensi/);
  await tombolStatus(p, 0, 'A').waitFor({ timeout: 10000 });
  nyala = true;
  await tombolStatus(p, 0, 'A').click();
  await penanda(p).waitFor({ timeout: 9000 });
  db.attendance_records.push({ id: '77777777-7777-4777-8777-777777777771', session_id: SID, student_id: muridUji(1)[0].id, status: 'I', keterangan: '', updated_at: new Date(Date.now() + 1000).toISOString() });
  nyala = false;
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  ok(await p.getByText(/sudah diubah dari perangkat lain/).waitFor({ timeout: 8000 }).then(() => true, () => false), 'isian lama kalah dari perubahan yang lebih baru, dan guru diberi tahu');
  ok(status(db)[1] === 'I', 'status yang lebih baru tidak tertimpa');
  await c.close();
}

{
  let kode = '42501';
  const { c, p, db } = await guru(b, { lebar: 320, tinggi: 640, db: dasar(), gangguan: (m, t) => m === 'POST' && t === 'attendance_records' ? kode : undefined });
  await bukaTab(p, /Presensi|Absensi/);
  const h = tombolStatus(p, 0, 'S');
  await h.waitFor({ timeout: 10000 });
  await h.click();
  ok(await p.getByText('1 perubahan ditolak').waitFor({ timeout: 8000 }).then(() => true, () => false), 'ditolak server: penanda ditolak tampil');
  const lebar = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(lebar <= 320, `320 px: tidak ada gulir mendatar (${lebar})`);
  if (process.env.GAMBAR) await p.screenshot({ path: process.env.GAMBAR + '/ditolak-320.png' });
  kode = undefined;
  await p.getByRole('button', { name: 'Coba kirim lagi' }).click();
  ok(await tunggu(() => db.attendance_records.length === 1), 'ditolak server: "Coba kirim lagi" menyimpan setelah sebabnya hilang');
  await c.close();
}

{
  const { c, p, db, tulis } = await guru(b, { db: dasar() });
  await bukaTab(p, /Presensi|Absensi/);
  await p.getByRole('button', { name: /semua hadir|sisanya hadir|hadir semua/i }).first().click();
  await tunggu(() => db.attendance_records.length === 3);
  ok(db.attendance_records.length === 3, 'semua hadir: tiga murid tersimpan');
  await p.getByRole('button', { name: 'Urungkan' }).click();
  ok(await tunggu(() => db.attendance_records.length === 0), 'urungkan: presensi dihapus lagi di server');
  ok(tulis.filter(x => x.t === 'attendance_records' && x.m === 'POST').length === 1, 'semua hadir: satu kiriman');
  await c.close();
}

await selesai(b);
