import fs from 'node:fs';
import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, KID, UID } from './lib/browser.mjs';

const b = await chromium.launch();

for (const jeda of [0, 60, 120]) {
  const { c, p, db, galat } = await guru(b, { db: { classes: kelasUji(), students: muridUji(30), grades: [] } });
  const s = await c.newCDPSession(p);
  await bukaTab(p, /Nilai/);
  const baris = p.locator('table tbody tr').first();
  await baris.locator('input').first().waitFor({ timeout: 10000 });
  await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const kolom = baris.locator('input'), nilai = ['95', '8', '100', '72', '0'];
  for (let i = 0; i < 5; i++) { await kolom.nth(i).click(); await p.keyboard.type(nilai[i], { delay: jeda }); }
  const desk = baris.locator('textarea');
  await desk.click();
  await p.keyboard.type('Baik sekali', { delay: jeda });
  await desk.evaluate(e => e.setSelectionRange(5, 5));
  await p.keyboard.type('dan tekun ', { delay: jeda });
  await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await p.waitForTimeout(1200);
  const g = db.grades[0] || {};
  ok(JSON.stringify(g.formatif?.slice(0, 3)) === '[95,8,100]' && g.sts === 72 && g.sas === 0, `nilai jeda ${jeda} ms: 95, 8, 100, STS 72, SAS 0 tersimpan utuh`);
  ok(g.deskripsi_merdeka === 'Baik dan tekun sekali', `deskripsi jeda ${jeda} ms: sisipan di tengah tersimpan utuh`);
  ok(await kolom.nth(0).inputValue() === '95' && await kolom.nth(4).inputValue() === '0', `nilai jeda ${jeda} ms: tampilan sama dengan yang diketik`);
  ok((await baris.innerText()).split(/\s+/).includes('52'), `nilai jeda ${jeda} ms: nilai akhir memakai SAS 0 (52)`);
  ok(galat.length === 0, `nilai jeda ${jeda} ms: tanpa galat halaman`);
  if (!jeda) {
    await kolom.nth(3).fill('150');
    await kolom.nth(4).fill('-5');
    await p.waitForTimeout(900);
    ok(db.grades[0].sts === 100 && db.grades[0].sas === 0, 'STS dan SAS dibatasi 0 sampai 100');
  }
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: { classes: kelasUji(), students: muridUji(3), grades: [] } });
  await bukaTab(p, /Nilai/);
  const x = p.locator('table tbody tr').first().locator('input').first();
  await x.waitFor({ timeout: 10000 });
  await x.click();
  await p.keyboard.type('95');
  await p.waitForTimeout(100);
  p.on('dialog', d => setTimeout(() => d.accept(), 100));
  await p.goto('about:blank');
  await p.waitForTimeout(600);
  ok(db.grades[0]?.formatif?.[0] === 95, 'menutup halaman tepat setelah mengetik: nilai tetap terkirim');
  await c.close();
}

{
  const tgl = i => new Date(Date.UTC(2026, 11, 20) - Math.floor(i / 5) * 864e5).toISOString().slice(0, 10);
  const id = (a, i) => `${a}-0000-4000-8000-${String(i).padStart(12, '0')}`;
  const finances = Array.from({ length: 1500 }, (_, i) => ({ id: id('70000000', i), user_id: UID, class_id: KID, tanggal: tgl(i), tipe: 'Pemasukan', kategori: 'Kas Kelas', keterangan: 'Kas ' + i, nominal: 2000, pencatat: 'Guru' }));
  const journals = Array.from({ length: 1200 }, (_, i) => ({ id: id('60000000', i), user_id: UID, class_id: KID, tanggal: tgl(i), mapel: 'Matematika', pertemuan_ke: i + 1, materi_kegiatan: 'Materi ' + i }));
  const { c, p, db } = await guru(b, { db: { classes: kelasUji(), students: muridUji(3), grades: [], finances, journals } });
  await bukaTab(p, /Kas|Keuangan/);
  ok(await p.getByText(/3\.000\.000/).first().waitFor({ timeout: 15000 }).then(() => true, () => false), '1.500 transaksi: saldo Rp3.000.000 lengkap');
  await p.getByRole('button', { name: 'Buka menu' }).click();
  const tombol = p.getByRole('button', { name: /JSON|cadangan|backup/i }).first();
  await tombol.waitFor({ timeout: 5000 });
  const [unduh] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), tombol.click()]);
  const isi = JSON.parse(fs.readFileSync(await unduh.path(), 'utf8'));
  ok(isi.finances.length === 1500 && isi.journals.length === 1200 && isi.students.length === 3, 'cadangan JSON memuat 1.500 transaksi dan 1.200 agenda');
  ok(new Set(isi.finances.map(x => x.id)).size === 1500, 'cadangan JSON tanpa baris ganda');
  await c.close();
  const s2 = await guru(b, { maks: 600, db: { ...db } });
  await bukaTab(s2.p, /Presensi|Absensi/);
  await s2.p.getByRole('button', { name: 'Buka menu' }).click();
  let ada = false;
  s2.p.on('download', () => { ada = true; });
  await s2.p.getByRole('button', { name: /JSON|cadangan|backup/i }).first().click();
  ok(await s2.p.getByText(/belum lengkap, jadi berkas cadangan tidak dibuat/).waitFor({ timeout: 15000 }).then(() => true, () => false) && !ada, 'server memotong baris: cadangan ditolak dengan pesan, bukan berkas setengah');
  await s2.c.close();
}

await selesai(b);
