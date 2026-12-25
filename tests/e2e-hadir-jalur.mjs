import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, KID, UID, ORIGIN } from './lib/browser.mjs';

const b = await chromium.launch();
const hari = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const K2 = '22222222-2222-4222-8222-222222222223';
const kelas = x => ({ ...kelasUji()[0], jalur: ['mapel', 'harian', 'bk'], bk_murid: null, ...x });
const murid = n => muridUji(n).map(m => ({ ...m, created_at: '2026-01-01T00:00:00Z' }));
const pertemuan = { id: '50000000-0000-4000-8000-000000000001', user_id: UID, class_id: KID, pertemuan_ke: 1, tanggal: hari(0), mapel: 'Matematika', jam_pelajaran: '07:00', materi: 'Pecahan', kegiatan: '', catatan_kegiatan: '', created_at: hari(0) + 'T00:00:00Z', jalur: 'mapel' };
const data = x => ({ classes: [kelas(x)], students: murid(30), grades: [], attendance_sessions: [{ ...pertemuan }], attendance_records: [], finances: [], journals: [] });
const bebas = async (p, m) => { const n = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(n <= 0, `${m}: tidak menggulir ke samping`); };
const peran = (p, n) => p.getByRole('group', { name: 'Pilih peran absen' }).getByRole('button', { name: n });
const status = (p, nama, s) => p.locator(`[role=group][aria-label="Presensi ${nama}"]:visible`).first().getByRole('button', { name: s });
const tersimpan = async (db, isi) => { const baca = () => db.attendance_records.map(r => r.status).sort().join(''); for (let i = 0; i < 80 && baca() !== isi; i++) await new Promise(z => setTimeout(z, 100)); return baca() === isi; };
const foto = async (p, n) => { if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/${n}.png`, fullPage: true }); };

for (const lebar of [1300, 320]) {
  const { c, p, tulis, db, galat } = await guru(b, { lebar, tinggi: 800, db: data() });
  await bukaTab(p, /Presensi/);
  await peran(p, /Wali kelas/).waitFor({ timeout: 15000 });
  ok(await p.getByRole('group', { name: 'Pilih peran absen' }).getByRole('button').count() === 3, `${lebar}: tiga peran tampil`);
  await foto(p, `mapel-${lebar}`);
  tulis.length = 0;
  await peran(p, /Wali kelas/).click();
  await p.getByRole('heading', { name: 'Absen harian', exact: true }).waitFor();
  await p.getByRole('button', { name: 'Mulai absen' }).waitFor();
  await bebas(p, `${lebar} sebelum mulai`);
  ok(tulis.length === 0, `${lebar}: membuka absen harian tidak menulis apa pun`);
  await foto(p, `harian-kosong-${lebar}`);
  await p.getByRole('button', { name: 'Mulai absen' }).click();
  await status(p, 'Murid Uji 1', 'Sakit').waitFor();
  const harian = () => db.attendance_sessions.filter(s => s.jalur === 'harian');
  ok(harian().length === 1 && harian()[0].tanggal === hari(0) && db.attendance_records.length === 0, `${lebar}: mulai absen menulis satu baris saja untuk 30 murid`);
  ok(await status(p, 'Murid Uji 30', 'Hadir').getAttribute('aria-pressed') === 'true', `${lebar}: semua murid tampil hadir`);
  await status(p, 'Murid Uji 1', 'Sakit').click();
  await status(p, 'Murid Uji 2', 'Alfa').click();
  ok(await tersimpan(db, 'AS'), `${lebar}: hanya yang tidak masuk yang disimpan`);
  await status(p, 'Murid Uji 2', 'Hadir').click();
  ok(await tersimpan(db, 'S'), `${lebar}: kembali hadir menghapus catatannya`);
  ok(!tulis.some(t => t.t === 'journals'), `${lebar}: absen harian tidak membuat agenda mengajar`);
  await foto(p, `harian-${lebar}`);
  await bebas(p, `${lebar} absen harian`);
  await peran(p, /Guru mapel/).click();
  await p.getByRole('button', { name: /Pertemuan Ke-1/ }).first().waitFor();
  ok(await p.getByRole('heading', { name: 'Absen harian', exact: true }).count() === 0, `${lebar}: absen mapel tidak tercampur absen harian`);
  await peran(p, /Wali kelas/).click();
  ok(await status(p, 'Murid Uji 1', 'Sakit').getAttribute('aria-pressed') === 'true', `${lebar}: isian harian tetap ada`);
  ok(galat.length === 0, `${lebar}: tanpa galat ${galat.join('; ')}`);
  if (lebar === 1300) {
    await p.getByRole('button', { name: 'Cetak' }).click();
    const kertas = p.locator('.print-paper-card');
    await kertas.waitFor();
    const isi = await kertas.innerText();
    ok(/Absen harian/i.test(isi) && !/TATAP MUKA/.test(isi), 'cetak menyebut absen harian');
    await p.reload();
    await bukaTab(p, /Rekap/);
    await p.getByText('PILIH RENTANG PERIODE').waitFor({ timeout: 15000 });
    ok(await peran(p, /Wali kelas/).getAttribute('aria-pressed') === 'true', 'peran terakhir diingat');
    await p.getByRole('heading', { name: 'Rekap absen harian' }).waitFor();
    const baris = await p.locator('tr:visible', { hasText: 'Murid Uji 3' }).first().innerText();
    ok(/100/.test(baris), 'rekap menghitung murid tanpa catatan sebagai hadir');
    await foto(p, 'rekap-harian');
    await bukaTab(p, /Presensi/);
    p.once('dialog', d => d.accept());
    await p.getByRole('button', { name: 'Hapus absen tanggal ini' }).click();
    await p.getByRole('button', { name: 'Mulai absen' }).waitFor();
    ok(harian().length === 0 && db.attendance_sessions.length === 1, 'menghapus absen harian tidak menyentuh pertemuan mapel');
  }
  await c.close();
}

{
  const { c, p, db } = await guru(b, { lebar: 320, tinggi: 800, db: data() });
  await bukaTab(p, /Presensi/);
  await p.getByRole('button', { name: 'Atur peran' }).click();
  const kotak = p.getByRole('dialog', { name: 'Atur peran' });
  await kotak.waitFor();
  await kotak.getByLabel('Murid tertentu').check();
  await kotak.getByText('0 dari 30 murid dipilih.').waitFor();
  await kotak.getByRole('button', { name: 'Simpan peran' }).click();
  ok(/minimal satu murid/.test(await kotak.getByRole('alert').innerText()), 'BK tanpa murid ditolak');
  await kotak.getByLabel(/Murid Uji 4$/).check();
  await kotak.getByLabel(/Murid Uji 7$/).check();
  await foto(p, 'atur-peran-320');
  await bebas(p, '320 atur peran');
  await kotak.getByRole('button', { name: 'Simpan peran' }).click();
  await kotak.waitFor({ state: 'detached' });
  ok(Object.keys(db.classes[0].bk_murid).length === 2, 'murid yang diampu tersimpan di satu baris kelas');
  await peran(p, /Guru BK/).click();
  await p.getByRole('heading', { name: 'Absen BK', exact: true }).waitFor();
  await p.getByLabel(/Kegiatan BK/).fill('Konseling kelompok');
  await p.getByRole('button', { name: 'Mulai absen' }).click();
  await status(p, 'Murid Uji 4', 'Izin').waitFor();
  ok(await p.locator('[role=group][aria-label^="Presensi "]:visible').count() === 2, 'absen BK hanya memuat murid yang diampu');
  ok(db.attendance_sessions.find(s => s.jalur === 'bk')?.materi === 'Konseling kelompok', 'kegiatan BK tersimpan');
  await foto(p, 'bk-320');
  await bebas(p, '320 absen BK');
  await c.close();
}

{
  const db = { classes: [], students: [], grades: [], attendance_sessions: [], attendance_records: [], finances: [], journals: [], teaching_schedules: [] };
  const { c, p } = await guru(b, { lebar: 320, tinggi: 800, db });
  await p.goto(ORIGIN + '/tools/hadir/');
  await p.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ timeout: 15000 });
  await p.getByRole('button', { name: 'Simpan peran dan lanjut' }).click();
  ok(/minimal satu peran/.test(await p.getByRole('alert').first().innerText()), 'peran wajib dipilih');
  await foto(p, 'langkah1-320');
  await bebas(p, '320 langkah peran');
  await p.getByRole('button', { name: /Wali kelas/ }).click();
  await p.getByRole('button', { name: /Guru BK/ }).click();
  ok(await p.getByRole('button', { name: /Wali kelas/ }).getAttribute('aria-pressed') === 'true', 'lebih dari satu peran bisa dipilih');
  await p.getByRole('button', { name: 'Simpan peran dan lanjut' }).click();
  await p.getByRole('heading', { name: /Langkah 2/ }).waitFor();
  ok(await p.getByText('Isi jadwal mapel').count() === 0, 'tanpa peran guru mapel, langkah jadwal tidak diminta');
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: { ...data(), classes: [kelas({ jalur: null }), kelas({ id: K2, nama_kelas: 'VII B', jalur: null })] } });
  await p.goto(ORIGIN + '/tools/hadir/');
  await p.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ timeout: 15000 });
  await foto(p, 'langkah1-banyak');
  await p.getByRole('group', { name: 'Peran di VII B' }).getByRole('button', { name: 'Guru mapel' }).click();
  await p.getByRole('group', { name: 'Peran di VII B' }).getByRole('button', { name: 'Wali kelas' }).click();
  await p.getByRole('button', { name: 'Simpan peran dan lanjut' }).click();
  await p.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ state: 'detached' });
  ok(db.classes.map(x => x.jalur.join()).join('|') === 'mapel|harian', 'kelas lama memilih peran per kelas');
  await c.close();
}

{
  const lama = data(); delete lama.classes[0].jalur; delete lama.classes[0].bk_murid; delete lama.attendance_sessions[0].jalur;
  const { c, p, galat } = await guru(b, { db: lama });
  await bukaTab(p, /Presensi/);
  await p.getByText('Kehadiran murid (30)').waitFor({ timeout: 15000 });
  ok(await p.getByText('Absen sebagai').count() === 0 && galat.length === 0, 'sebelum SQL dipasang, Hadir tetap berjalan seperti biasa');
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: data(), gangguan: (m, t) => (m === 'POST' && t === 'attendance_sessions' ? '23505' : null) });
  await bukaTab(p, /Presensi/);
  await peran(p, /Wali kelas/).click();
  db.attendance_sessions.push({ ...pertemuan, id: '50000000-0000-4000-8000-000000000009', jalur: 'harian', materi: '' });
  await p.getByRole('button', { name: 'Mulai absen' }).click();
  await p.getByText(/sudah dibuat, mungkin dari perangkat lain/).waitFor({ timeout: 5000 });
  await status(p, 'Murid Uji 1', 'Hadir').waitFor({ timeout: 5000 });
  ok(true, 'absen yang sudah dibuka di perangkat lain dimuat, tidak digandakan');
  await c.close();
}

for (const [nama, dipilih] of [['wali kelas saja', ['Wali kelas']], ['ketiga peran', ['Guru mapel', 'Wali kelas', 'Guru BK']]]) {
  const db = { classes: [], students: [], grades: [], attendance_sessions: [], attendance_records: [], finances: [], journals: [], teaching_schedules: [] };
  const { c, p, galat } = await guru(b, { lebar: 390, tinggi: 800, db });
  await p.goto(ORIGIN + '/tools/hadir/');
  await p.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ timeout: 15000 });
  for (const x of dipilih) await p.getByRole('button', { name: new RegExp('^' + x) }).click();
  await p.getByRole('button', { name: 'Simpan peran dan lanjut' }).click();
  await p.getByRole('button', { name: 'Buat kelas', exact: true }).click();
  await p.getByPlaceholder(/X DKV 1/).fill('VII A');
  await p.getByPlaceholder('Contoh: Matematika').fill('Matematika');
  await p.locator('button[type=submit]:visible').last().click();
  await p.getByRole('heading', { name: 'Langkah 2: isi data murid kelas VII A' }).waitFor();
  ok(db.classes.length === 1 && db.classes[0].jalur.join() === ['mapel', 'harian', 'bk'].filter((_, i) => dipilih.includes(['Guru mapel', 'Wali kelas', 'Guru BK'][i])).join(), `${nama}: peran tersimpan bersama kelas`);
  await p.getByRole('button', { name: /Ketik manual/ }).click();
  await p.getByLabel('Nama murid, satu per baris').fill('Murid Satu\nMurid Dua');
  await p.getByRole('button', { name: 'Simpan 2 murid' }).click();
  await p.getByText('2 murid tersimpan').waitFor();
  if (dipilih.includes('Guru mapel')) {
    await p.getByRole('button', { name: 'Lanjut: isi jadwal mapel' }).click();
    ok(await p.getByRole('button', { name: 'Selesai, mulai pakai Hadir' }).isDisabled(), `${nama}: jadwal mapel wajib sebelum selesai`);
    await p.getByRole('button', { name: 'Tambah jadwal' }).click();
    await p.getByRole('dialog').locator('input[type=time]').first().fill('07:00');
    await p.getByRole('dialog').locator('input[type=time]').last().fill('08:20');
    await p.getByRole('button', { name: 'Simpan jadwal' }).click();
    await p.getByText('1 baris jadwal tersimpan').waitFor();
  }
  await p.getByRole('button', { name: 'Selesai, mulai pakai Hadir' }).click();
  await p.getByRole('heading', { name: /^Langkah/ }).waitFor({ state: 'detached' });
  await bukaTab(p, /Presensi/);
  await peran(p, /Wali kelas/).waitFor({ timeout: 15000 });
  ok(await p.getByRole('group', { name: 'Pilih peran absen' }).getByRole('button').count() === dipilih.length, `${nama}: menu Presensi memuat peran yang dipilih saja`);
  ok(galat.length === 0, `${nama}: tanpa galat ${galat.join('; ')}`);
  await c.close();
}

for (const [lebar, tinggi] of [[360, 740], [1180, 760]]) {
  const { c, p, db, galat } = await guru(b, { lebar, tinggi, db: data() });
  await p.goto(ORIGIN + '/akun/?app=1#app/hadir');
  const f = p.frameLocator('iframe');
  await peran(f, /Wali kelas/).click({ timeout: 20000 });
  await f.getByRole('button', { name: 'Mulai absen' }).click();
  await status(f, 'Murid Uji 1', 'Sakit').click();
  await status(f, 'Murid Uji 30', 'Alfa').click();
  ok(await tersimpan(db, 'AS') && db.attendance_sessions.filter(s => s.jalur === 'harian').length === 1, `aplikasi Android ${lebar}: absen harian tersimpan sampai murid terakhir`);
  await f.locator('body').evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(300);
  await foto(p, `android-harian-${lebar}`);
  const hapus = await f.getByRole('button', { name: 'Hapus absen tanggal ini' }).boundingBox(), bulat = await p.locator('.edu-nav-c').boundingBox();
  ok(hapus.y + hapus.height <= bulat.y || hapus.x >= bulat.x + bulat.width || hapus.x + hapus.width <= bulat.x, `aplikasi Android ${lebar}: tombol hapus absen tidak tertutup navigasi (${Math.round(hapus.y + hapus.height)} dan ${Math.round(bulat.y)})`);
  await peran(f, /Guru BK/).click();
  await f.getByRole('heading', { name: /BK/ }).first().waitFor();
  await peran(f, /Guru mapel/).click();
  await f.getByRole('button', { name: /Pertemuan Ke-1/ }).first().waitFor();
  ok(await p.locator('.edu-nav').isVisible(), `aplikasi Android ${lebar}: berganti peran tetap di dalam aplikasi`);
  ok(galat.length === 0, `aplikasi Android ${lebar}: tanpa galat ${galat.join('; ')}`);
  await c.close();
}

{
  const { c, p, db } = await guru(b, { lebar: 360, tinggi: 740, db: { ...data(), classes: [kelas({ jalur: null })] } });
  await p.goto(ORIGIN + '/akun/?app=1#app/hadir');
  const f = p.frameLocator('iframe');
  await f.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ timeout: 20000 });
  await foto(p, 'android-peran-360');
  await f.getByRole('button', { name: /Wali kelas/ }).first().click();
  await f.getByRole('button', { name: 'Simpan peran dan lanjut' }).click();
  await f.getByRole('heading', { name: 'Langkah 1: pilih peran Anda' }).waitFor({ state: 'detached' });
  ok(db.classes[0].jalur.join() === 'harian', 'aplikasi Android: peran wajib tersimpan untuk kelas lama');
  await c.close();
}

await selesai(b);
