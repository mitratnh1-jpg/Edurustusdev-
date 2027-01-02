import { chromium, guru, ok, selesai, ORIGIN } from './lib/browser.mjs';

const TEMPLAT = ['Standar', 'Dinas', 'Bingkai', 'Pita', 'Ringkas', 'Nusantara'];
const KERTAS = ['F4 Lanskap', 'F4 Potret', 'A4 Lanskap', 'A4 Potret'];
const KUNCI = 'rpp-generator:v1:templat-cetak';
const KUNCI_WARNA = 'rpp-generator:v1:warna-cetak';
const WARNA = ['Bawaan', 'Biru', 'Toska', 'Hijau', 'Jingga', 'Merah', 'Merah muda', 'Ungu', 'Cokelat', 'Abu-abu'];

const b = await chromium.launch();

const siapkan = async (lebar, pro) => {
  const { c, p, galat } = await guru(b, { lebar, tinggi: 900, init: pro ? () => { window.EDU_RUANG = true; } : undefined });
  await p.goto(ORIGIN + '/tools/lesson-planner/');
  await p.getByRole('button', { name: 'Lewati dulu' }).click();
  await p.getByText('Coba dengan contoh data').click();
  await p.getByRole('button', { name: /AKL/ }).first().click();
  await p.waitForFunction(() => /"rppRows"|sintaksPendahuluan/.test(JSON.stringify({ ...localStorage })));
  await p.evaluate(() => {
    const k = 'rpp-generator:v1:identity';
    const e = JSON.parse(localStorage.getItem(k));
    Object.assign(e.data, { schoolName: 'Sekolah Uji', alamatLengkap: 'Jl. Contoh No. 1', namaGuru: 'Guru Uji', namaKepalaSekolah: 'Kepala Uji', tahunPelajaran: '2026/2027' });
    localStorage.setItem(k, JSON.stringify(e));
  });
  await p.reload();
  await keCetak(p);
  return { c, p, galat };
};
const keCetak = async (p) => {
  await p.locator('nav button', { hasText: 'Cetak' }).first().click();
  await p.locator('.rt-paper').waitFor();
};
const pilih = (p, grup, nama) => p.getByRole('group', { name: grup }).getByRole('button', { name: nama, exact: true }).click();
const isi = (p) => p.locator('.rt-paper').evaluate((e) => e.textContent);
const halaman = async (p) => (await p.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g).length;
const kontrasRendah = (p) => p.evaluate(() => {
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 1;
  const g = kanvas.getContext('2d', { willReadFrequently: true });
  const baca = (w) => { g.clearRect(0, 0, 1, 1); g.fillStyle = w; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const terang = (w) => { const [r, h, bl] = w.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * h + 0.0722 * bl; };
  const latar = (e) => {
    const lapis = [];
    for (let x = e; x; x = x.parentElement) lapis.push(baca(getComputedStyle(x).backgroundColor));
    return lapis.reverse().reduce((bawah, [r, h, bl, a]) => [r * a + bawah[0] * (1 - a), h * a + bawah[1] * (1 - a), bl * a + bawah[2] * (1 - a)], [255, 255, 255]);
  };
  return [...document.querySelectorAll('.rt-paper :is(thead th, .dok-label, .dok-bagian, .dok-judul *, .dok-alur *, [class*="print:border-black"])')]
    .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent)))
    .map((e) => { const [x, y] = [terang(baca(getComputedStyle(e).color)), terang(latar(e))].sort((m, n) => n - m); return [(x + 0.05) / (y + 0.05), e.textContent.trim().slice(0, 30)]; })
    .filter(([k]) => k < 4.5)
    .map(([k, t]) => `${t} ${k.toFixed(1)}`);
});

{
  const { c, p, galat } = await siapkan(1300);
  const grup = p.getByRole('group', { name: 'Templat cetak' });
  ok((await grup.getByRole('button').allInnerTexts()).join() === TEMPLAT.join(), 'enam pilihan templat tampil');
  ok(await grup.getByRole('button', { name: 'Standar' }).getAttribute('aria-pressed') === 'true', 'bawaan tetap Standar');
  ok(await p.locator('.rt-paper[data-templat]').count() === 0, 'Standar tidak memakai gaya baru');

  for (const dok of ['ATP', 'RPP + Lampiran', 'Lampiran saja', 'Penilaian Proses', 'ATP + Semua RPP']) {
    await pilih(p, 'Pilih dokumen', dok);
    await pilih(p, 'Templat cetak', 'Standar');
    const asli = await isi(p);
    const hal = {}, daftar = dok === 'ATP + Semua RPP' ? ['F4 Lanskap', 'A4 Potret'] : KERTAS;
    for (const k of daftar) { await pilih(p, 'Ukuran kertas', k); hal[k] = await halaman(p); }
    for (const t of TEMPLAT.slice(1)) {
      await pilih(p, 'Templat cetak', t);
      const sama = (await isi(p)) === asli;
      const beda = [];
      for (const k of daftar) { await pilih(p, 'Ukuran kertas', k); const n = await halaman(p); if (n > Math.ceil(hal[k] * 1.25) + 1) beda.push(`${k} ${hal[k]} jadi ${n}`); }
      const layar = await kontrasRendah(p);
      await p.emulateMedia({ media: 'print' });
      const cetak = await kontrasRendah(p);
      await p.emulateMedia({ media: null });
      ok(sama && !beda.length && !layar.length && !cetak.length, `${dok} · ${t}: isi sama, jumlah halaman wajar, tulisan terbaca ${[...beda, ...layar, ...cetak].slice(0, 4).join('; ')}`);
    }
  }

  const KUNCI_NAMA = 'rpp-generator:v1:nama-dokumen';
  await pilih(p, 'Ukuran kertas', 'A4 Potret');
  await pilih(p, 'Pilih dokumen', 'ATP');
  ok(await p.getByRole('group', { name: 'Nama dokumen' }).count() === 0, 'nama dokumen: tidak ada di ATP');
  await pilih(p, 'Pilih dokumen', 'RPP + Lampiran');
  const judul = () => p.locator('.dok-judul h2').first().evaluate((e) => e.textContent);
  ok(await judul() === 'RENCANA PELAKSANAAN PEMBELAJARAN (RPP)' && /LEMBAR PENGESAHAN RPP DEEP LEARNING: /.test(await isi(p)) && /LAMPIRAN RPP PENDEKATAN DEEP LEARNING/.test(await isi(p)), 'nama dokumen: bawaan tetap RPP');
  for (const [n, j, s] of [['Perencanaan Pembelajaran', 'DOKUMEN PERENCANAAN PEMBELAJARAN', 'PERENCANAAN PEMBELAJARAN'], ['Modul Ajar', 'MODUL AJAR', 'MODUL AJAR'], ['RPM', 'RENCANA PEMBELAJARAN MENDALAM (RPM)', 'RPM']]) {
    await pilih(p, 'Nama dokumen', n);
    const t = await isi(p);
    ok(await judul() === j && t.includes(`LEMBAR PENGESAHAN ${s} DEEP LEARNING: `) && t.includes(`LAMPIRAN ${s} PENDEKATAN DEEP LEARNING`) && !/\bRPP\b/.test(t), `nama dokumen: ${n} mengganti judul, pengesahan, dan lampiran`);
  }
  await pilih(p, 'Nama dokumen', 'Tulis sendiri');
  ok(await judul() === 'RENCANA PELAKSANAAN PEMBELAJARAN (RPP)', 'nama dokumen: tulisan kosong kembali ke RPP');
  await p.getByLabel('Tulis nama dokumen').fill('Rancangan <b>Uji</b>');
  ok(await judul() === 'RANCANGAN <B>UJI</B>' && await p.locator('.dok-judul h2 b').count() === 0, 'nama dokumen: tulisan guru tampil apa adanya sebagai teks');
  await p.getByLabel('Tulis nama dokumen').fill('W'.repeat(90));
  ok((await judul()).length === 60 && await p.locator('.dok-judul h2').first().evaluate((e) => e.scrollWidth <= e.clientWidth), 'nama dokumen: dibatasi 60 huruf dan tidak keluar kotak');
  await p.getByLabel('Tulis nama dokumen').fill('Rancangan Uji');
  await p.reload();
  await keCetak(p);
  ok(await judul() === 'RANCANGAN UJI', 'nama dokumen: diingat setelah dimuat ulang');
  await p.evaluate((k) => localStorage.setItem(k, '{"id":"x","teks":5}'), KUNCI_NAMA);
  await p.reload();
  await keCetak(p);
  ok(await judul() === 'RENCANA PELAKSANAAN PEMBELAJARAN (RPP)', 'nama dokumen: simpanan rusak kembali ke RPP');

  await pilih(p, 'Templat cetak', 'Nusantara');
  await p.reload();
  await keCetak(p);
  ok(await p.locator('.rt-paper[data-templat="nusantara"]').count() === 1, 'pilihan diingat setelah dimuat ulang');
  await p.evaluate((k) => localStorage.setItem(k, '"><b>x'), KUNCI);
  await p.reload();
  await keCetak(p);
  ok(await grup.getByRole('button', { name: 'Standar' }).getAttribute('aria-pressed') === 'true', 'simpanan rusak kembali ke Standar');
  await p.evaluate((k) => localStorage.setItem(k, 'hijau'), KUNCI_WARNA);
  await p.reload();
  await keCetak(p);
  ok(await p.getByRole('group', { name: 'Warna templat' }).count() === 0 && await p.locator('.rt-paper[data-warna]').count() === 0, 'Free: pilihan warna tidak ada dan simpanan warna PRO diabaikan');
  ok(galat.length === 0, 'tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { c, p, galat } = await siapkan(1300, true);
  const grup = p.getByRole('group', { name: 'Warna templat' });
  ok((await grup.getByRole('button').allInnerTexts()).map((t) => t.trim()).join() === WARNA.join(), 'PRO: Bawaan dan sembilan warna tampil');
  ok(await grup.getByRole('button', { name: 'Bawaan' }).getAttribute('aria-pressed') === 'true' && await p.locator('.rt-paper[data-warna]').count() === 0, 'PRO: awalnya memakai warna asli templat');
  await pilih(p, 'Ukuran kertas', 'A4 Lanskap');
  const rupa = () => p.locator('.rt-paper').evaluate((e) => ['.dok-judul', '.dok-judul h2', 'thead tr', '.dok-bagian', '.dok-label'].map((s) => { const x = e.querySelector(s); if (!x) return ''; const g = getComputedStyle(x); return g.color + g.backgroundColor + g.borderLeftColor; }).join('|'));
  for (const dok of ['ATP', 'RPP + Lampiran']) {
    await pilih(p, 'Pilih dokumen', dok);
    for (const t of TEMPLAT) {
      await pilih(p, 'Templat cetak', t);
      await pilih(p, 'Warna templat', 'Bawaan');
      const [teks, hal, asli] = [await isi(p), await halaman(p), await rupa()];
      const lihat = new Set([asli]), buruk = [];
      for (const w of WARNA.slice(1)) {
        await pilih(p, 'Warna templat', w);
        lihat.add(await rupa());
        if (await isi(p) !== teks) buruk.push(`${w}: isi berubah`);
        const layar = await kontrasRendah(p);
        await p.emulateMedia({ media: 'print' });
        const cetak = await kontrasRendah(p);
        await p.emulateMedia({ media: null });
        buruk.push(...[...layar, ...cetak].map((x) => `${w}: ${x}`));
      }
      const n = await halaman(p);
      if (n !== hal) buruk.push(`halaman ${hal} jadi ${n}`);
      await pilih(p, 'Warna templat', 'Bawaan');
      ok(lihat.size === WARNA.length && await rupa() === asli && !buruk.length, `PRO ${dok} · ${t}: sembilan warna berbeda, isi dan halaman sama, tulisan terbaca ${buruk.slice(0, 4).join('; ')}`);
    }
  }
  await pilih(p, 'Templat cetak', 'Pita');
  ok(await p.locator('.dok-judul').first().evaluate((e) => getComputedStyle(e).borderLeftColor) === 'rgb(255, 196, 0)', 'Pita: strip aksen kuning tampil');
  await pilih(p, 'Warna templat', 'Toska');
  await p.reload();
  await keCetak(p);
  ok(await grup.getByRole('button', { name: 'Toska' }).getAttribute('aria-pressed') === 'true' && await p.locator('.rt-paper[data-templat="pita"][data-warna]').count() === 1, 'PRO: templat dan warna diingat setelah dimuat ulang');
  await p.evaluate((k) => localStorage.setItem(k, 'red;}</style><b>'), KUNCI_WARNA);
  await p.reload();
  await keCetak(p);
  ok(await grup.getByRole('button', { name: 'Bawaan' }).getAttribute('aria-pressed') === 'true' && await p.locator('.rt-paper[data-warna]').count() === 0, 'PRO: simpanan warna rusak kembali ke Bawaan');
  ok(galat.length === 0, 'PRO: tanpa galat ' + galat.join('; '));
  await c.close();
}

{
  const { c, p, galat } = await guru(b, { lebar: 390, tinggi: 900 });
  await p.goto(ORIGIN + '/akun/#app/lesson-planner');
  await p.reload();
  const f = p.frameLocator('iframe[src*="/tools/lesson-planner"]');
  await f.getByRole('button', { name: 'Lewati dulu' }).click();
  await f.getByText('Coba dengan contoh data').click();
  await f.getByRole('button', { name: /AKL/ }).first().click();
  await f.locator('nav button', { hasText: 'Cetak' }).first().click();
  await f.getByRole('group', { name: 'Warna templat' }).getByRole('button', { name: 'Hijau' }).click();
  ok(await f.locator('.rt-paper[data-warna]').count() === 1 && !galat.length, 'ruang kerja PRO di akun: warna bisa dipilih ' + galat.join('; '));
  await c.close();
}

for (const lebar of [320, 390, 768]) {
  const { c, p, galat } = await siapkan(lebar, true);
  const lebih = [];
  for (const t of TEMPLAT) {
    await pilih(p, 'Templat cetak', t);
    const n = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (n > 0) lebih.push(`${t} ${n}px`);
  }
  await pilih(p, 'Nama dokumen', 'Tulis sendiri');
  const lebarNama = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (lebarNama > 0) lebih.push(`nama ${lebarNama}px`);
  if (process.env.FOTO) await p.getByRole('region', { name: 'Pengaturan cetak' }).screenshot({ path: `${process.env.FOTO}/nama-${lebar}.png` });
  const warna = await p.getByRole('group', { name: 'Warna templat' }).getByRole('button').evaluateAll((l) => l.every((e) => e.offsetHeight >= 36 && e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= document.documentElement.clientWidth));
  const kotak = warna && await p.getByRole('group', { name: 'Templat cetak' }).getByRole('button').evaluateAll((l) => l.every((e) => e.offsetWidth >= 44 && e.offsetHeight >= 44 && e.scrollWidth <= e.clientWidth));
  ok(!lebih.length && kotak && !galat.length, `layar ${lebar}px: tidak melebar, tombol cukup besar ${lebih.join(', ')} ${galat.join('; ')}`);
  await c.close();
}

await selesai(b);
