import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, KID, UID } from './lib/browser.mjs';

const b = await chromium.launch();
const id = (a, i) => `${a}-0000-4000-8000-${String(i).padStart(12, '0')}`;
const hari = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const sesi = (i, tanggal) => ({ id: id('50000000', i), user_id: UID, class_id: KID, pertemuan_ke: i, tanggal, mapel: 'Matematika', jam_pelajaran: '07.00 - 08.00 WIB', materi: 'Materi ' + i, kegiatan: '', catatan_kegiatan: '', created_at: tanggal + 'T00:00:00Z' });
const jurnal = (i, tanggal, materi, x = {}) => ({ id: id('60000000', i), user_id: UID, class_id: KID, tanggal, mapel: 'Matematika', pertemuan_ke: i, materi_kegiatan: materi, absensi_catatan: '', jam_pelajaran: '07.00', pendidik: 'Guru', semester: '2026/2027 (Ganjil)', classes: { nama_kelas: 'VII A' }, ...x });
const data = x => ({ classes: kelasUji(), students: muridUji(3), ...x });
const mati = (tabel, cara = '500') => { const s = { rusak: true }; return { s, g: (m, t) => (s.rusak && m !== 'GET' && m !== 'HEAD' && t === tabel ? cara : null) }; };
const tunggu = p => p.waitForTimeout(600);

{
  const g = mati('attendance_sessions');
  const { c, p, db, galat, tulis } = await guru(b, { lebar: 320, tinggi: 700, gangguan: g.g, db: data({ attendance_sessions: [sesi(1, hari(-7)), sesi(2, hari(0))], attendance_records: [] }) });
  await bukaTab(p, /Presensi/);
  await p.getByRole('button', { name: 'Pertemuan baru' }).click();
  ok(await p.locator('.bot-fab').evaluateAll(x => x.every(e => getComputedStyle(e).visibility === 'hidden')), 'tombol asisten tidak menutupi formulir');
  await p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').fill('Materi yang diketik');
  await p.getByPlaceholder(/diskusi kelompok, lalu latihan/).fill('Kegiatan yang diketik');
  await p.getByPlaceholder('Contoh: 07.15 - 09.15').fill('07.00 - 08.00');
  const simpan = p.locator('form button[type=submit]');
  await simpan.click();
  await p.getByText(/Sesi belum bisa dibuat/).first().waitFor({ timeout: 20000 }); await tunggu(p);
  ok(await p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').inputValue() === 'Materi yang diketik' && db.attendance_sessions.length === 2 && tulis.some(x => x.rusak), 'pertemuan baru gagal disimpan: formulir dan isian tetap');
  g.s.rusak = false;
  await simpan.click(); await tunggu(p);
  ok(db.attendance_sessions.length === 3 && !(await p.locator('form button[type=submit]').count()), 'pertemuan baru tersimpan setelah dicoba lagi, formulir tertutup');
  ok(db.attendance_sessions[2].pertemuan_ke === 3 && db.attendance_sessions[2].materi === 'Materi yang diketik', 'nomor pertemuan berikutnya dan materi benar');
  ok((db.journals || []).filter(j => j.id === db.attendance_sessions[2].id).length === 1, 'agenda otomatis dibuat satu kali');
  ok(galat.length === 0, 'pertemuan: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const g = mati('journals');
  const { c, p, db } = await guru(b, { gangguan: g.g, db: data({ attendance_sessions: [], journals: [jurnal(1, '2026-10-05', 'Pecahan'), jurnal(2, '2026-11-09', 'Aljabar'), jurnal(3, '2026-11-16', 'Himpunan')] }) });
  await bukaTab(p, /Jurnal mengajar/);
  await p.getByText('Daftar agenda mengajar (3 pertemuan)').waitFor({ timeout: 15000 });
  await p.locator('select', { has: p.locator('option', { hasText: 'November 2026' }) }).selectOption('2026-11');
  ok(await p.getByText('Aljabar').first().isVisible() && await p.getByText('Pecahan').count() === 0, 'jurnal: saringan bulan bekerja');
  await p.getByRole('button', { name: 'Cetak', exact: true }).click();
  const kertas = p.locator('.print-paper-card');
  await kertas.waitFor({ timeout: 15000 });
  const isi = await kertas.innerText();
  ok(/Aljabar/.test(isi) && /Himpunan/.test(isi) && !/Pecahan/.test(isi), 'jurnal: yang dicetak sama dengan yang disaring');
  await c.close();
  const l = await guru(b, { lebar: 320, tinggi: 700, gangguan: g.g, db });
  await bukaTab(l.p, /Jurnal mengajar/);
  await l.p.getByRole('button', { name: 'Catat agenda' }).click();
  ok(await l.p.locator('form input[type=number]').inputValue() === '4', 'jurnal: nomor pertemuan melanjutkan yang terakhir');
  await l.p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').fill('Agenda ketikan');
  await l.p.locator('form input[placeholder="Contoh: 07.15 - 09.15"]').fill('07.00 - 08.00');
  await l.p.locator('form button[type=submit]').click(); await tunggu(l.p);
  ok(await l.p.getByPlaceholder('Contoh: Teks prosedur, bagian 2').inputValue() === 'Agenda ketikan', 'jurnal gagal disimpan: isian tetap');
  g.s.rusak = false;
  await l.p.locator('form button[type=submit]').click(); await tunggu(l.p);
  const baru = db.journals.find(j => /Agenda ketikan/.test(j.materi_kegiatan));
  ok(db.journals.length === 4 && !baru.absensi_catatan, 'jurnal tersimpan tanpa catatan kehadiran karangan');
  await l.c.close();
}

{
  const g = mati('finances', 'putus');
  const { c, p, db } = await guru(b, { lebar: 320, tinggi: 700, gangguan: g.g, db: data({ finances: [{ id: id('70000000', 1), user_id: UID, class_id: KID, student_id: null, tanggal: hari(0), tipe: 'Pemasukan', kategori: 'Kas Kelas', keterangan: 'Awal', nominal: 10000, pencatat: 'Guru' }] }) });
  await bukaTab(p, /Kas|Keuangan/);
  await p.getByRole('button', { name: 'Catat transaksi' }).first().click();
  await p.locator('#kas-nominal').fill('25000');
  await p.getByPlaceholder(/Iuran kas mingguan/).fill('Iuran ketikan');
  await p.getByRole('button', { name: 'Simpan Transaksi' }).click(); await tunggu(p);
  ok(await p.locator('#kas-nominal').inputValue() === '25000' && db.finances.length === 1, 'kas gagal disimpan: nominal tetap di formulir');
  g.s.rusak = false;
  await p.getByRole('button', { name: 'Simpan Transaksi' }).click(); await tunggu(p);
  ok(db.finances.length === 2 && db.finances[1].nominal === 25000, 'kas tersimpan sekali setelah dicoba lagi');
  await c.close();
}

const isiProfil = async p => {
  await p.getByLabel(/Nama Lengkap/).fill('Guru Uji Lengkap');
  await p.getByLabel(/Satuan Pendidikan/).fill('Sekolah Uji');
  await p.getByLabel('NUPTK').fill('1234567890123456');
  await p.getByLabel('No. WhatsApp').fill('081200000000');
  await p.getByLabel('Mata Pelajaran Utama').fill('IPA');
};
{
  const g = mati('profiles');
  const { c, p, db, tulis } = await guru(b, { gangguan: g.g, db: data({ profiles: [] }) });
  const status = [];
  p.on('response', r => { if (/\/profiles/.test(r.url())) status.push(r.status()); });
  await bukaTab(p, /Profil/);
  await p.getByLabel('NUPTK').waitFor({ timeout: 15000 });
  await tunggu(p);
  ok(status.length > 0 && status.every(s => s < 400), 'profil: akun tanpa profil tidak memunculkan galat 406');
  await isiProfil(p);
  await p.getByRole('button', { name: 'Simpan profil' }).click(); await tunggu(p);
  ok(tulis.some(x => x.rusak) && await p.getByText('Tersimpan!').count() === 0 && await p.getByLabel('NUPTK').inputValue() === '1234567890123456', 'profil gagal disimpan: tidak mengaku tersimpan, isian tetap');
  g.s.rusak = false;
  await p.getByRole('button', { name: 'Simpan profil' }).click();
  await p.getByText('Tersimpan!').waitFor({ timeout: 5000 });
  ok(db.profiles[0]?.nuptk === '1234567890123456' && db.profiles[0].mapel_utama === 'IPA' && !('avatar_url' in db.profiles[0]), 'profil: semua kolom terkirim');
  await bukaTab(p, /Profil/);
  await p.waitForFunction(() => [...document.querySelectorAll('input')].some(e => e.value === '1234567890123456'), null, { timeout: 15000 });
  ok(await p.getByLabel('No. WhatsApp').inputValue() === '081200000000', 'profil: isian masih ada setelah halaman dimuat ulang');
  await c.close();
}
{
  const { c, p, db } = await guru(b, { db: data() });
  await p.route('**/rest/v1/profiles*', async r => {
    if (r.request().method() === 'POST' && /nuptk/.test(r.request().postData() || '')) return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ code: 'PGRST204', message: 'kolom belum ada' }) });
    return r.fallback();
  });
  await bukaTab(p, /Profil/);
  await p.getByLabel('NUPTK').waitFor({ timeout: 15000 }); await tunggu(p);
  await isiProfil(p);
  await p.getByRole('button', { name: 'Simpan profil' }).click();
  ok(await p.getByText(/Belum bisa disimpan: NUPTK, nomor WhatsApp, mata pelajaran utama/).waitFor({ timeout: 8000 }).then(() => true, () => false), 'profil sebelum pembaruan database: menyebut kolom yang belum tersimpan');
  ok(db.profiles[0].nama_lengkap === 'Guru Uji Lengkap', 'profil sebelum pembaruan database: nama tetap tersimpan');
  await c.close();
}

{
  const g = mati('teaching_schedules', '500');
  const { c, p, db } = await guru(b, { gangguan: (m, t) => (m === 'DELETE' ? g.g(m, t) : null), db: data() });
  await bukaTab(p, /Jadwal/);
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /Tempel/ }).first().click();
  await p.locator('textarea').first().fill('Hari\tJam\tKelas\tMapel\nSelasa\t08.00 - 09.00\tVII A\tIPA');
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: 'Baca jadwal' }).click();
  p.on('dialog', d => d.accept());
  await p.getByRole('button', { name: 'Ganti semua jadwal' }).click();
  await p.waitForTimeout(2500);
  ok(db.teaching_schedules.some(x => x.id === '44444444-4444-4444-8444-444444444441'), 'ganti jadwal gagal: jadwal lama tidak hilang');
  g.s.rusak = false;
  await p.getByRole('button', { name: 'Ganti semua jadwal' }).click();
  await p.waitForTimeout(1500);
  ok(db.teaching_schedules.every(x => x.hari === 2) && !db.teaching_schedules.some(x => x.id === '44444444-4444-4444-8444-444444444441'), 'ganti jadwal dicoba lagi: hanya jadwal baru yang tersisa');
  await c.close();
}
{
  const { c, p, galat } = await guru(b, { lebar: 320, tinggi: 700, db: { classes: [], students: [] } });
  await bukaTab(p, /Buku nilai|Nilai/);
  await p.getByText('Selesaikan langkah awal dulu').first().waitFor({ timeout: 5000 });
  ok(await p.getByText('Menu ini terbuka sesudahnya', { exact: false }).first().isVisible() && await p.locator('#setup-judul').isVisible(), 'panduan awal: memilih menu dijelaskan alasannya, bukan diam');
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '/panduan-awal.png' });
  ok(galat.length === 0, 'panduan awal: tanpa galat ' + galat.join('; '));
  await c.close();
}
await selesai(b);
