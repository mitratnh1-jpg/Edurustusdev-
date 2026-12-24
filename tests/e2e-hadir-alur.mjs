import { chromium, guru, kelasUji, muridUji, bukaTab, ok, selesai, KID, UID } from './lib/browser.mjs';

const b = await chromium.launch();
const hari = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const id = (a, i) => `${a}-0000-4000-8000-${String(i).padStart(12, '0')}`;
const sesi = (i, tanggal) => ({ id: id('50000000', i), user_id: UID, class_id: KID, pertemuan_ke: i, tanggal, mapel: 'Matematika', jam_pelajaran: '07:00', materi: 'Materi ' + i, kegiatan: '', catatan_kegiatan: '', created_at: tanggal + 'T00:00:00Z' });
const rek = (s, m, status) => ({ id: id('80000000', s * 1000 + m), session_id: id('50000000', s), student_id: muridUji(m)[m - 1].id, status, keterangan: '', updated_at: '2026-01-01T00:00:00Z' });
const data = () => ({ classes: kelasUji(), students: muridUji(5), grades: [{ id: id('90000000', 1), user_id: UID, class_id: KID, student_id: muridUji(1)[0].id, formatif: [90], sts: 80, sas: 80, deskripsi_merdeka: '' }], attendance_sessions: [sesi(1, hari(-70)), sesi(2, hari(0)), sesi(3, hari(9))], attendance_records: [rek(1, 1, 'A'), rek(1, 2, 'H'), rek(2, 1, 'S'), rek(2, 2, 'I')], finances: [{ id: id('70000000', 1), user_id: UID, class_id: KID, tanggal: hari(0), tipe: 'Pemasukan', kategori: 'Kas Kelas', keterangan: 'Iuran uji', nominal: 25000, pencatat: 'Guru' }], journals: [{ id: id('60000000', 1), user_id: UID, class_id: KID, tanggal: hari(0), mapel: 'Matematika', pertemuan_ke: 2, materi_kegiatan: 'x' }] });
const bebas = async (p, m) => { const n = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(n <= 0, `${m}: tidak menggulir ke samping`); };

{
  const { c, p, db, galat } = await guru(b, { db: data() });
  await p.addInitScript(() => { window.__wa = []; window.open = u => { window.__wa.push(u); return null; }; });
  await bukaTab(p, /Presensi/);
  await p.getByText('Kehadiran murid (5)').waitFor({ timeout: 15000 });
  ok(await p.getByRole('button', { name: /Pertemuan Ke-2 / }).count() > 0, 'presensi terbuka di pertemuan hari ini, bukan pertemuan pertama');
  await p.getByRole('button', { name: 'Semua Hadir' }).click();
  await p.getByText('3 murid ditandai hadir').waitFor({ timeout: 5000 });
  await p.waitForTimeout(500);
  const st = () => db.attendance_records.filter(r => r.session_id === id('50000000', 2)).map(r => r.status).sort().join('');
  ok(st() === 'HHHIS', 'Semua Hadir hanya mengisi yang kosong; S dan I tetap');
  await p.getByRole('button', { name: 'Urungkan' }).click();
  await p.getByText('3 murid kembali belum diisi').waitFor({ timeout: 5000 });
  await p.waitForTimeout(500);
  ok(st() === 'IS', 'Urungkan mengosongkan kembali tiga murid itu saja');
  const baris = p.locator('tr', { hasText: 'Murid Uji 3' }).first();
  await baris.locator('button[title="Kirim WA ke wali murid"]:visible').first().click();
  const kotak = p.getByRole('heading', { name: /Notifikasi WhatsApp/ });
  await kotak.waitFor();
  const isi = p.locator('textarea[readonly]');
  ok(/Murid Uji 3.*belum diisi/s.test(await isi.inputValue()) && !/\*\[Hadir\]\*/.test(await isi.inputValue()), 'WA: murid belum diabsen tidak dilaporkan hadir');
  ok(await p.getByRole('button', { name: 'Kirim WA' }).last().isDisabled(), 'WA: pengiriman ditahan sampai presensi diisi');
  await p.getByRole('button', { name: 'Laporan Grup Kelas' }).click();
  ok(/Belum diisi: 3/.test(await isi.inputValue()) && /Hadir \(H\): 0/.test(await isi.inputValue()), 'WA grup menyebut 3 belum diisi');
  await kotak.locator('xpath=ancestor::div[contains(@class,"justify-between")][1]').getByRole('button').click();
  const baris1 = p.locator('tr', { hasText: 'Murid Uji 1' }).first();
  await baris1.locator('button[title="Kirim WA ke wali murid"]:visible').first().click();
  await kotak.waitFor();
  ok(/Murid Uji 1\*/.test(await isi.inputValue()) && /\[Sakit\]/.test(await isi.inputValue()), 'WA kedua membuka murid yang baru diketuk');
  ok(galat.length === 0, 'presensi: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { c, p } = await guru(b, { db: data() });
  await bukaTab(p, /Rekap/);
  await p.getByText('PILIH RENTANG PERIODE').waitFor({ timeout: 15000 });
  const sesiTotal = async () => (await p.getByText('TOTAL SESI').locator('xpath=..').innerText()).match(/\n(\d+)\n/)[1];
  await p.getByRole('button', { name: 'Semua pertemuan' }).click();
  const semua = await sesiTotal();
  await p.getByRole('button', { name: /^Bulan ini/ }).click();
  const bulan = await sesiTotal();
  ok(semua === '3' && Number(bulan) < 3, `rekap menyaring periode: semua ${semua}, bulan ini ${bulan}`);
  await p.getByRole('button', { name: 'Cetak' }).first().click();
  const kertas = p.locator('.print-paper-card');
  await kertas.waitFor();
  ok(new RegExp(`${bulan} Pertemuan`).test(await kertas.innerText()) && /Periode: Bulan ini/.test(await kertas.innerText()), 'cetak rekap memakai periode yang sama dengan layar');
  await c.close();
}

{
  const { c, p } = await guru(b, { db: data() });
  await bukaTab(p, /Profil/);
  await p.getByRole('button', { name: /Cetak/ }).first().click();
  await p.getByRole('button', { name: /Buka Pratinjau/ }).click();
  const kertas = p.locator('.print-paper-card');
  await kertas.waitFor({ timeout: 15000 });
  const pilih = p.getByLabel('Pertemuan yang dicetak');
  await pilih.waitFor({ timeout: 15000 });
  ok(/Pertemuan Ke-2/.test(await kertas.innerText()), 'menu cetak membuka pertemuan hari ini');
  await pilih.selectOption({ index: 2 });
  ok(/Pertemuan Ke-1/.test(await kertas.innerText()), 'pertemuan yang dicetak dapat dipilih');
  await c.close();
}

const tempel = async (p, teks) => {
  await bukaTab(p, /Daftar murid kelas/);
  await p.getByRole('button', { name: 'Impor' }).click();
  await p.locator('textarea').first().fill(teks);
  await p.getByRole('button', { name: 'Ganti Seluruh Murid' }).click();
};
const daftarBaru = 'No\tNISN\tNama Murid\n1\t0000000002\tMurid Uji 2\n2\t\tMurid Uji 1\n3\t0051234599\tMurid Baru';

{
  const { c, p, db } = await guru(b, { db: data(), lebar: 360, tinggi: 740 });
  await tempel(p, daftarBaru);
  const kirim = p.getByRole('button', { name: /Impor 3 murid sekarang/ });
  ok(await kirim.isDisabled(), 'ganti murid: tombol tertahan sebelum setuju');
  const setuju = p.getByText(/Saya setuju menghapus 3 murid itu beserta 0 presensi dan 0 baris nilai/);
  await setuju.waitFor({ timeout: 8000 });
  await bebas(p, 'persetujuan impor 360 px');
  await setuju.click();
  await kirim.click();
  await p.getByText('Daftar murid diganti').waitFor({ timeout: 8000 });
  const m = db.students.slice().sort((x, y) => x.no_urut - y.no_urut);
  ok(m.map(x => x.nama).join() === 'Murid Uji 2,Murid Uji 1,Murid Baru', 'ganti murid: daftar dan urutan baru tersimpan');
  ok(m[0].id === muridUji(2)[1].id && m[1].id === muridUji(1)[0].id && m[1].nisn === '0000000001', 'ganti murid: identitas lama tetap, presensi dan nilai tidak putus');
  ok(db.attendance_records.length === 4 && db.grades.length === 1, 'ganti murid: presensi dan nilai murid yang tetap masih utuh');
  await c.close();
}
{
  const { c, p, db } = await guru(b, { db: data(), gagalHapus: t => t === 'students' });
  await tempel(p, daftarBaru);
  await p.getByText(/Saya setuju menghapus 3 murid/).click();
  await p.getByRole('button', { name: /Impor 3 murid sekarang/ }).click();
  ok(await p.getByText('Penggantian belum selesai').waitFor({ timeout: 20000 }).then(() => true, () => false), 'ganti murid: sambungan putus dilaporkan belum selesai');
  await p.waitForTimeout(600);
  ok(db.students.length === 6 && await p.getByText('Murid Uji 5').first().isVisible(), 'ganti murid: layar menampilkan keadaan sebenarnya di server');
  await c.close();
}

{
  const dua = data();
  dua.classes.push({ ...kelasUji()[0], id: '22222222-2222-4222-8222-222222222223', nama_kelas: 'VII B' });
  const { c, p, db } = await guru(b, { db: dua, lebar: 320, tinggi: 640 });
  await bukaTab(p, /Presensi Kehadiran harian/);
  await p.locator('header, nav').getByRole('button', { name: /VII A/ }).first().click();
  await p.getByRole('button', { name: /Kelola|Tambah/ }).first().click();
  await p.getByRole('button', { name: 'Hapus kelas VII A' }).click();
  await p.getByText(/juga menghapus 5 murid, 3 pertemuan, 4 presensi, 1 baris nilai, 1 transaksi kas dan tabungan, 1 jurnal, dan 1 jadwal/).waitFor({ timeout: 8000 });
  await bebas(p, 'hapus kelas 320 px');
  const hapus = p.getByRole('button', { name: 'Hapus kelas', exact: true });
  ok(await hapus.isDisabled(), 'hapus kelas: tertahan sampai nama diketik');
  await p.getByLabel(/Ketik VII A/).fill('VII B');
  ok(await hapus.isDisabled(), 'hapus kelas: nama salah tetap tertahan');
  await p.getByLabel(/Ketik VII A/).fill('vii a');
  await hapus.click();
  await p.getByText('Rombel Dihapus').waitFor({ timeout: 8000 });
  ok(db.classes.length === 1 && db.journals.length === 0 && db.teaching_schedules.length === 0, 'hapus kelas: jurnal dan jadwalnya ikut bersih');
  await c.close();
}

{
  const { c, p, db } = await guru(b, { db: data() });
  await bukaTab(p, /Kas|Keuangan/);
  const x = p.getByRole('button', { name: 'Hapus transaksi Iuran uji' });
  await x.waitFor({ timeout: 15000 });
  let pesan = '';
  p.once('dialog', d => { pesan = d.message(); d.dismiss(); });
  await x.click();
  ok(/25\.000/.test(pesan) && /Iuran uji/.test(pesan) && db.finances.length === 1, 'hapus kas bertanya dulu dengan nominal dan keterangan');
  p.once('dialog', d => d.accept());
  await x.click();
  await p.waitForTimeout(500);
  ok(db.finances.length === 0, 'hapus kas berjalan setelah disetujui');
  await c.close();
}
await selesai(b);
