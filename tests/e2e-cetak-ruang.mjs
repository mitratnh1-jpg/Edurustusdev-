import { chromium, guru, ok, selesai, ORIGIN } from './lib/browser.mjs';

const b = await chromium.launch();
const BILAH = '.eh-top,.edu-top-steps,.edu-sub-nav,.ws-nav,.al-nav,.edu-sticky-b';

for (const [lebar, app] of [[320, '?app=1'], [390, '?app=1'], [800, '?app=1'], [1280, '?app=1'], [800, ''], [1280, '']]) {
  const nama = `${app ? 'aplikasi' : 'web'} PRO ${lebar}px`;
  const { c, p, galat } = await guru(b, { lebar, tinggi: 900 });
  for (const slug of ['lesson-planner', 'assessment-studio', 'worksheet-studio', 'quiz-studio']) {
    await p.goto(ORIGIN + '/akun/' + app + '#app/' + slug);
    await p.reload();
    const f = p.frameLocator(`iframe[src*="/tools/${slug}"]`);
    await f.locator('.eh-top').waitFor({ timeout: 20000 });
    await f.locator('.edu-top-steps,.edu-sub-nav,.ws-nav,.al-nav,.edu-sticky-b').first().waitFor({ state: 'attached', timeout: 20000 });

    if (slug === 'lesson-planner') {
      await f.getByRole('button', { name: 'Lewati dulu' }).click();
      await f.getByText('Coba dengan contoh data').click();
      await f.getByRole('button', { name: /AKL/ }).first().click();
      await f.locator('nav button', { hasText: 'Cetak' }).first().click();
      await f.locator('.rt-paper').waitFor();
      await f.getByRole('group', { name: 'Pilih dokumen' }).getByRole('button', { name: 'RPP + Lampiran', exact: true }).click();
      await f.locator('body').evaluate(() => { window.jumlahCetak = 0; window.print = () => { window.jumlahCetak++; }; });
      const tombol = f.getByRole('button', { name: 'Cetak RPP + Lampiran Unit 1' });
      const satu = await tombol.count() === 1;
      await tombol.scrollIntoViewIfNeeded();
      await tombol.click();
      const [diAtas, jumlah, lebih] = await tombol.evaluate((e) => [!!(e.compareDocumentPosition(document.querySelector('.rt-paper')) & 4), window.jumlahCetak, document.documentElement.scrollWidth - innerWidth]);
      if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/cetak-${lebar}${app ? '-app' : ''}.png` });
      const kata = await f.locator('main').innerText();
      ok(satu && jumlah === 1 && diAtas === !!app && /di atas dokumen/.test(kata) === !!app && lebih <= 0, `${nama}: satu tombol cetak ${app ? 'di atas dokumen' : 'di bilah bawah'}`);
      const [kertas, pilihan] = [await f.locator('html').getAttribute('data-paper'), await f.getByRole('group', { name: 'Ukuran kertas' }).count()];
      ok(app ? kertas === 'android' && !pilihan : kertas === 'f4-landscape' && pilihan === 1, `${nama}: kertas ${app ? 'mengikuti jendela cetak' : 'dipilih di halaman'}`);
      await p.emulateMedia({ media: 'print' });
      ok(!(await tombol.isVisible()), `${nama}: tombol cetak tidak ikut tercetak`);
    }

    await p.emulateMedia({ media: 'print' });
    const ikut = await f.locator(BILAH).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.className));
    await p.emulateMedia({ media: 'screen' });
    ok(!ikut.length && await f.locator('.eh-top').isVisible(), `${nama} ${slug}: bilah atas tampil di layar, tidak ikut tercetak ${ikut.join(', ')}`);
  }
  ok(!galat.length, `${nama}: tanpa galat ${galat.join('; ')}`);
  await c.close();
}

const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36';
for (const android of [true, false]) {
  const { c, p } = await guru(b, { lebar: 800, tinggi: 1200 });
  if (android) await p.addInitScript((u) => Object.defineProperty(navigator, 'userAgent', { get: () => u }), UA);
  await p.goto(ORIGIN + '/tools/lesson-planner/');
  await p.getByRole('button', { name: 'Lewati dulu' }).click();
  await p.getByText('Coba dengan contoh data').click();
  await p.getByRole('button', { name: /AKL/ }).first().click();
  await p.locator('nav button', { hasText: 'Cetak' }).first().click();
  await p.locator('.rt-paper').waitFor();
  const lebarKertas = async (landscape) => Number((await p.pdf({ format: 'A4', landscape, preferCSSPageSize: true })).toString('latin1').match(/\/MediaBox\s*\[\s*0 0 ([\d.]+)/)[1]);
  const [potret, lanskap] = [await lebarKertas(false), await lebarKertas(true)];
  ok(android ? Math.abs(potret - 595) < 3 && Math.abs(lanskap - 842) < 3 : Math.abs(potret - 935) < 3 && Math.abs(lanskap - 935) < 3, `${android ? 'Android: dokumen mengikuti kertas jendela cetak' : 'komputer: dokumen memakai kertas pilihan guru'} (${potret}, ${lanskap})`);
  await c.close();
}

await selesai(b);
