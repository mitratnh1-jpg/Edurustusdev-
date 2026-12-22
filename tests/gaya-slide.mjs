import { buildSync } from 'esbuild';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import http from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const R = process.cwd(), dir = fs.mkdtempSync(join(tmpdir(), 'gaya-'));
const U = `${R}/web/src/perangkat-ajar/materi/utils`;
buildSync({
  stdin: { contents: `export * from '${U}/materiHtml'; export * from '${U}/gayaDeck'; export { dataDariTemplate } from '${R}/web/src/learning-media-studio/simpanan'; export { slideTeks } from '${R}/web/src/akun/templateTurunan'; export { TEMPLATE_KURIKULUM } from '${R}/web/src/akun/templateKurikulum';`, resolveDir: R, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'm.mjs'), logLevel: 'error', define: { 'import.meta.env': '{}' },
});
const M = await import(join(dir, 'm.mjs'));
const GAYA = Object.keys(M.WARNA_BAWAAN);
const pilih = process.argv.find((x) => x.startsWith('--gaya='))?.slice(7);
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const kontras = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

ok(GAYA.length === 17 && M.GAYA_TAMBAHAN.length === 12, `jumlah gaya ${GAYA.length}`);
for (const g of GAYA) { const w = M.WARNA_BAWAAN[g]; ok(kontras(w.bg, w.huruf) >= 7, `${g}: warna bawaan kontras ${kontras(w.bg, w.huruf).toFixed(1)}`); }

const tpl = (id) => { const k = M.TEMPLATE_KURIKULUM.find((x) => x.id === id); return M.dataDariTemplate({ judul: k.topik, mapel: k.mapel, kelas: k.kelas, teks: M.slideTeks(k) }).slides; };
const slides = [
  ...tpl('kur-60'),
  ...tpl('kur-83').slice(4, 8),
  { id: 'x1', bagian: 'materi', judul: 'Bacaan biasa', isi: 'Air: mengalir ke tempat rendah.\nApi: panas dan bercahaya.\nTanah tempat tumbuhan hidup.' },
  { id: 'x2', bagian: 'materi', judul: 'Tabel', isi: 'Aspek | Udara | Air\nBentuk | gas | cair\nContoh | angin | sungai', role: 'comparison', layout: 'comparison', keyMessage: 'Udara dan air berbeda wujud.' },
  { id: 'x3', bagian: 'materi', judul: 'Alur', isi: 'Pedal ditekan\nTekanan diteruskan\nKampas menjepit', role: 'process', layout: 'process', keyMessage: 'Tekanan fluida meneruskan gaya.', visualIntent: { type: 'process', purpose: 'Alur', subject: 'Rem', keyElements: ['Pedal', 'Master', 'Kaliper'], relationships: ['Pedal -> Master : gaya'], labels: ['gaya'], accuracyNotes: ['Prinsip umum'], altText: 'Alur rem' } },
  { id: 'x4', bagian: 'materi', judul: 'Bacaan', isi: 'Teks', role: 'explanation', layout: 'reading', keyMessage: 'Baca dengan cermat.', content: [{ type: 'reading', heading: 'Sungai', paragraphs: ['Sungai mengalir ke laut.'], source: 'Buku guru' }, { type: 'audio', label: 'river', text: 'river', language: 'en-GB', kind: 'vocabulary', meaning: 'sungai' }] },
  { id: 'x5', bagian: 'materi', judul: 'Rangkuman', isi: 'Air penting bagi kehidupan.', role: 'summary', layout: 'summary', keyMessage: 'Jaga air.' },
];

const audit = () => {
  const urai = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return [0, 0, 0, 0]; const v = m[1].split(/[ ,/]+/).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; };
  const campur = (a, b) => { const k = a[3]; return [0, 1, 2].map((i) => a[i] * k + b[i] * (1 - k)).concat(1); };
  const L = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const dasar = window.__bg;
  const salah = [];
  const s = document.querySelector('#ax .s.on');
  const kumpul = [s, document.querySelector('#ax .n')];
  for (const akar of kumpul) {
    const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) {
      if (!t.data.trim() || /^[\p{Extended_Pictographic}\s\uFE0F]+$/u.test(t.data)) continue;
      const e = t.parentElement, cs = getComputedStyle(e);
      if (['SCRIPT', 'STYLE', 'OPTION'].includes(e.tagName) || cs.visibility === 'hidden' || !e.getClientRects().length || e.disabled) continue;
      const lapis = []; let op = 1;
      for (let p = e; p; p = p.parentElement) {
        const c = getComputedStyle(p); const b = urai(c.backgroundColor);
        if (p.id === 'ax') { lapis.push([...dasar, 1]); break; }
        if (b[3] > 0) { lapis.push(b); if (b[3] === 1) break; }
        op *= Number(c.opacity);
      }
      let bg = lapis.pop() || [255, 255, 255, 1];
      while (lapis.length) bg = campur(lapis.pop(), bg);
      const warna = e.closest('svg') ? urai(cs.fill) : urai(cs.color);
      const fg = campur([warna[0], warna[1], warna[2], warna[3] * op], bg);
      const [a, b] = [L(fg), L(bg)].sort((x, y) => y - x); const r = (a + 0.05) / (b + 0.05);
      const besar = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && Number(cs.fontWeight) >= 700);
      if (r < (besar ? 3 : 4.5)) salah.push(`${e.tagName}.${e.className?.baseVal ?? e.className} "${t.data.trim().slice(0, 24)}" ${r.toFixed(2)}`);
    }
  }
  const luber = [...s.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 2 && !e.closest('svg')).slice(0, 2).map((e) => `${e.tagName}.${e.className}`);
  return { salah: [...new Set(salah)], luber: s.scrollWidth > s.clientWidth + 1 ? luber.concat(`scroll ${s.scrollWidth}/${s.clientWidth}`) : [] };
};

const br = await chromium.launch();
for (const g of GAYA.filter((x) => !pilih || pilih.split(',').includes(x))) {
  const html = M.buildMateriHtml({ key: 'g', judul: 'Air dan Kehidupan' }, { schoolName: 'SD Contoh', fase: 'C' }, slides, { ...M.KIRIM_KOSONG, wa: '628123456789' }, { ...M.DECK_AWAL, gaya: g }, {});
  const lain = M.GAYA_TAMBAHAN.filter((x) => x.kode !== g).filter((x) => html.includes(`#ax.${x.kelas}{`));
  ok(lain.length === 0, `${g}: hanya memuat CSS gaya terpilih`);
  const hex = M.WARNA_BAWAAN[g].bg, rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (const [lebar, tinggi] of [[320, 640], [1280, 800]]) {
    const ctx = await br.newContext({ viewport: { width: lebar, height: tinggi }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const galat = [];
    p.on('pageerror', (e) => galat.push(e.message));
    await p.route(/^https?:/, (r) => r.abort());
    await p.setContent(html.replace('<body>', '<body><script>window.AXB=null</script>'));
    await p.evaluate((b) => { window.__bg = b; const a = document.getElementById('ax'); a.classList.add('fs'); }, rgb);
    const n = await p.locator('#ax .s').count(); const buruk = new Set(), luber = new Set();
    for (let k = 0; k < n; k++) {
      await p.evaluate((j) => { document.querySelectorAll('#ax .s').forEach((s, i) => { s.classList.toggle('on', i === j); s.classList.toggle('l', i < j); }); }, k);
      const h = await p.evaluate(audit); h.salah.forEach((x) => buruk.add(x)); h.luber.forEach((x) => luber.add(`${k}: ${x}`));
      if (k === 0 || k === 6 || k === 9 || k === 14) await p.screenshot({ path: join(dir, `${g}-${lebar}-${k}.png`) });
    }
    ok(buruk.size === 0, `${g} ${lebar}: kontras ${[...buruk].slice(0, 6).join(' | ')}`);
    ok(luber.size === 0, `${g} ${lebar}: meluber ${[...luber].slice(0, 4).join(' | ')}`);
    ok(!galat.length, `${g} ${lebar}: galat ${galat}`);
    await ctx.close();
  }
}
const DIST = join(R, 'web/dist');
if (!pilih && fs.existsSync(DIST)) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const srv = http.createServer((rq, rs) => {
    let f = normalize(decodeURIComponent(rq.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    const l = join(DIST, f); if (!l.startsWith(DIST) || !fs.existsSync(l) || fs.statSync(l).isDirectory()) { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'content-type': MIME[extname(l)] || 'application/octet-stream' }); fs.createReadStream(l).pipe(rs);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  for (const lebar of [320, 1280]) {
    const c = await br.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block' });
    await c.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
    const g = await c.newPage(); g.setDefaultTimeout(8000); const galat = []; g.on('pageerror', (e) => galat.push(e.message));
    await g.goto(`http://127.0.0.1:${srv.address().port}/tools/learning-media-studio/`, { waitUntil: 'load' });
    await g.getByLabel(/Judul atau topik/).fill('Uji Gaya'); await g.getByLabel('Mata pelajaran').fill('IPA'); await g.getByLabel('Kelas', { exact: true }).fill('VII');
    await g.getByRole('button', { name: /Mulai/ }).last().click();
    const lanjut = g.getByRole('button', { name: /Mengerti|Setuju|Saya paham/ }).first(); if (await lanjut.isVisible().catch(() => false)) await lanjut.click();
    await g.getByRole('button', { name: 'Gaya', exact: true }).click();
    const kotak = g.getByRole('region', { name: 'Gaya tampilan' });
    ok(await kotak.getByRole('radiogroup').first().getByRole('radio').count() === GAYA.length, `editor ${lebar}: semua gaya tampil`);
    for (const x of M.GAYA_TAMBAHAN) await kotak.getByRole('radio', { name: new RegExp('^\\S*\\s*' + x.nama) }).click();
    ok(await kotak.getByRole('radio', { name: /Piksel/ }).getAttribute('aria-checked') === 'true', `editor ${lebar}: gaya terpilih ditandai`);
    ok(await g.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0 && !galat.length, `editor ${lebar}: tidak meluber, tanpa galat ${galat}`);
    await kotak.screenshot({ path: join(dir, `editor-${lebar}.png`) }); await c.close();
  }
  srv.close();
}
await br.close();
console.log(`Tangkapan layar: ${dir}\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
