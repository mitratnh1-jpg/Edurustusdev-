// Uji Interaksi Kelas tanpa server: format baris, render slide, validasi pertanyaan, estimasi biaya, dan slide biasa di peramban.
// Jalankan: node tests/interaksi-kelas.mjs (bagian peramban dilewati bila Playwright/Chromium tidak tersedia).
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const dir = mkdtempSync(join(tmpdir(), 'ik-'));
const entry = join(dir, 'in.ts'), R = process.cwd();
writeFileSync(entry, `
export { bacaLive, htmlLive, ambilLive, susunBarisLive, ubahLive, contohLiveBaru, idLive, CONTOH_LIVE } from '${R}/web/src/perangkat-ajar/materi/utils/interaksiKelas';
export { renderKaya, periksaKaya, untukCetak } from '${R}/web/src/perangkat-ajar/materi/utils/slideKaya';
export { buildMateriHtml } from '${R}/web/src/perangkat-ajar/materi/utils/materiHtml';
export { KIRIM_KOSONG } from '${R}/web/src/perangkat-ajar/materi/utils/kirimHasil';
export { bersihQ, biayaSesi, LIVE_CODE_RE } from '${R}/worker/live';
`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' }, loader: { '.svg': 'dataurl' } });
const M = await import(out);

const j = M.bacaLive('j', 'Apakah tumbuhan butuh cahaya? | A. Ya | B. Tidak | Kunci: A | Grafik: lingkaran');
ok(j && j.o.length === 2 && j.o[0] === 'Ya' && j.k[0] === 0 && j.g === 'l' && j.m === 0, 'Jajak: pilihan, kunci, grafik lingkaran');
const s = M.bacaLive('j', 'Saya paham materi ini | Jenis: setuju');
ok(s && s.o.length >= 3 && s.k.length === 0, 'Jajak tanpa pilihan memakai preset Jenis dan tanpa kunci');
const mb = M.bacaLive('j', 'Pilih bilangan prima | 2 | 4 | 5 | Kunci: A, C');
ok(mb && mb.m === 1 && mb.k.join() === '0,2', 'lebih dari satu kunci = boleh pilih banyak');
ok(M.bacaLive('j', 'Pertanyaan') .o.length >= 2, 'jajak tanpa pilihan tetap punya pilihan bawaan');
ok(j.id === M.bacaLive('j', 'Apakah tumbuhan butuh cahaya? | Ya | Tidak | Kunci: A | Grafik: lingkaran').id && /^q[a-z0-9]+$/.test(j.id), 'id pertanyaan stabil dari isi');
const h = M.htmlLive(M.bacaLive('b', 'Apa pendapatmu <script>alert(1)</script>?'));
ok(h.includes('data-lq="q') && h.includes('&lt;script&gt;') && !h.includes('<script>'), 'render Jawaban Terbuka meng-escape teks');
const isi = ['[Jajak] Setuju? | Ya | Tidak', '[Terbuka] Mengapa?', '[Curah] Satu kata', '[Polling] Setuju? | Ya | Tidak'].join('\n');
const q = M.ambilLive([{ isi }, { isi: '[Jajak] Soal | a | b', kind: 'soal' }]);
ok(q.length === 3 && q.map(x => x.t).join('') === 'jbc', 'ambilLive: tiga jenis, duplikat & slide soal dilewati');
ok(M.renderKaya(isi).split('data-lq=').length - 1 === 4, 'renderKaya menampilkan kartu interaktif di slide');
ok(M.periksaKaya(['[Jajak] Hanya satu pilihan | Ya']).some(p => /satu pilihan/.test(p)), 'periksa: jajak dengan satu pilihan diberi peringatan');
{
  const sama = (t) => { const a = M.ambilLive([{ isi: t }])[0], b = M.ambilLive([{ isi: M.susunBarisLive(a) }])[0]; return JSON.stringify(a) === JSON.stringify(b); };
  ok(['[Jajak] Setuju? | Ya | Tidak | Kunci: B | Grafik: lingkaran', '[Jajak] Prima | 2 | 4 | 5 | Kunci: A, C', '[Jajak] Paham? | Jenis: paham', '[Terbuka] Mengapa?', '[Curah] Satu kata'].every(sama), 'edit: baris yang disusun ulang terbaca sama persis');
  const aneh = M.ambilLive([{ isi: M.susunBarisLive({ t: 'j', x: 'Mana | benar?', o: ['a|b', '', 'Kunci: B', 'c'], m: 0, k: [3], g: 'b' }) }])[0];
  ok(aneh.x === 'Mana / benar?' && aneh.o.length === 3 && aneh.o[1] === 'Kunci B' && aneh.k.join() === '2', 'edit: tanda | dan kata kunci tidak merusak baris: ' + JSON.stringify(aneh));
  const sl = [{ id: 'a', isi: 'Isi biasa\n[Curah] Satu kata' }, { id: 'b', isi: '[Terbuka] Mengapa?' }, { id: 'c', isi: '[Curah] Satu kata' }, { id: 'd', isi: '[Terbuka] Foto', gambar: 'https://x/y.png' }, { id: 'e', kind: 'soal', isi: '[Curah] Satu kata' }];
  const cr = M.ambilLive(sl), idC = cr.find((v) => v.t === 'c').id;
  const h1 = M.ubahLive(sl, idC, null);
  ok(h1.map((v) => v.id).join('') === 'abde' && h1[0].isi === 'Isi biasa' && h1[3].isi === '[Curah] Satu kata' && !M.ambilLive(h1).some((v) => v.t === 'c'), 'hapus: baris hilang, slide lain dan soal utuh, slide kosong ikut terhapus');
  ok(M.ubahLive(sl, cr.find((v) => v.x === 'Foto').id, null).some((v) => v.id === 'd' && v.isi === ''), 'hapus: slide bergambar tidak ikut terhapus');
  ok(M.ubahLive([sl[1]], cr.find((v) => v.x === 'Mengapa?').id, null).length === 1, 'hapus: slide terakhir tidak menghilang');
  ok(M.ambilLive(M.ubahLive(sl, idC, '[Curah] Dua kata')).filter((v) => v.x === 'Dua kata').length === 1 && sl[0].isi.includes('Satu kata'), 'edit: isi berganti tanpa mengubah data asal');
  const c1 = M.contohLiveBaru('j', []), c2 = M.contohLiveBaru('j', [c1.id]); ok(c1.id !== c2.id && M.ambilLive([c1, c2]).length === 2 && M.ambilLive([c1])[0].id === c1.id, 'tambah dua kali menghasilkan dua pertanyaan yang tampil');
}
ok(M.bersihQ(q) && M.bersihQ(q).length === 3, 'server menerima pertanyaan dari editor');
ok(M.bersihQ([{ id: 'q1', t: 'j', x: 'x', o: ['a'] }]) === null, 'server menolak jajak dengan satu pilihan');
ok(M.bersihQ([{ id: 'Q!', t: 'b', x: 'x' }]) === null && M.bersihQ([{ id: 'q1', t: 'z', x: 'x' }]) === null, 'server menolak id/jenis asing');
ok(M.bersihQ(Array.from({ length: 61 }, (_, i) => ({ id: 'q' + i, t: 'b', x: 'x' }))) === null, 'server menolak lebih dari 60 pertanyaan');
const k = M.bersihQ([{ id: 'q1', t: 'j', x: 'x'.repeat(900), o: ['a', 'b', 'c'], k: [9, 1, 1, -1] }]);
ok(k[0].x.length === 300 && k[0].k.join() === '1', 'server memotong teks dan membuang kunci tidak sah');
ok(M.LIVE_CODE_RE.test('ABC234') && !M.LIVE_CODE_RE.test('ABC10O') && !M.LIVE_CODE_RE.test('abc234'), 'kode 6 karakter tanpa huruf/angka mirip');
const b = M.biayaSesi({ aw: 45 * 60_000, j: 41, in: 4000 });
ok(b.gbs === 337.5 && b.req === 243 && Math.abs(b.usd - (337.5 / 1e6 * 12.5 + 243 / 1e6 * 0.15)) < 1e-6, 'estimasi biaya: 45 menit terjaga = 337,5 GB-s');

const deck = (o = {}) => M.buildMateriHtml({ key: 'ik', judul: 'Uji Interaksi' }, { schoolName: '', fase: '' }, [{ id: 'a', judul: 'Interaksi', isi: '[Jajak] Setuju? | Ya | Tidak | Kunci: A\n[Terbuka] Mengapa?\n[Curah] Satu kata' }], M.KIRIM_KOSONG, o, {});
const html = deck(), polos = M.buildMateriHtml({ key: 'ik', judul: 'P' }, { schoolName: '', fase: '' }, [{ id: 'a', judul: 'X', isi: 'Poin biasa' }], M.KIRIM_KOSONG, {}, {});
ok(html.includes('window.AXL') && html.includes('.lv-o'), 'deck berslide interaktif memuat skrip Interaksi Kelas');
ok(!polos.includes('function standar') && !polos.includes('.lv-o{'), 'deck tanpa slide interaktif tidak bertambah berat');
ok(!/web ?socket|durable/i.test(html.replace(/new WebSocket|WebSocket\(/g, '')), 'teks deck tidak memuat istilah teknis');

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { }
if (chromium) {
  const br = await chromium.launch();
  for (const w of [320, 1280]) {
    const p = await br.newPage({ viewport: { width: w, height: 800 } });
    await p.setContent(html, { waitUntil: 'load' });
    await p.evaluate(() => { const s = [...document.querySelectorAll('#ax .s')]; const i = s.findIndex(x => x.querySelector('.lv')); window.dispatchEvent(new Event('x')); s.forEach((x, j) => x.classList.toggle('on', j === i)); });
    await p.click('.lv-j .lv-o li:nth-child(1)');
    ok(await p.getAttribute('.lv-j .lv-o li:nth-child(1)', 'aria-pressed') === 'true', `[${w}px] slide biasa: murid memilih jawaban jajak`);
    await p.click('.lv-j .lv-sd button');
    ok((await p.textContent('.lv-j .lv-pk')).includes('sesuai kunci'), `[${w}px] tombol Lihat kunci menilai pilihan`);
    await p.fill('.lv-b .lv-ta', 'Karena cahaya penting');
    await p.fill('.lv-c .lv-ta', 'fotosintesis'); await p.click('.lv-c .lv-ir button');
    const lap = await p.evaluate(() => window.AXlv());
    ok(lap.length === 3 && lap[0].includes('A. Ya') && lap[1].includes('cahaya penting') && lap[2].includes('fotosintesis'), `[${w}px] jawaban ikut dalam laporan hasil`);
    const lebar = await p.evaluate(() => [...document.querySelectorAll('.lv')].every(c => c.scrollWidth <= c.clientWidth + 1));
    ok(lebar, `[${w}px] kartu interaktif tidak meluber`);
    await p.close();
  }
  const p2 = await br.newPage();
  await p2.setContent(deck({ lihatLive: true }), { waitUntil: 'load' });
  ok(await p2.locator('.lv-sd').count() === 0 && (await p2.textContent('.lv-cat')).includes('dilihat'), 'mode hanya lihat: tanpa kolom jawaban');
  await br.close();
} else console.log('SKIP uji peramban (Playwright tidak tersedia)');

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
