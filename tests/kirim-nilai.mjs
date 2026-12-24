import { build } from 'esbuild';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

let n = 0;
const ok = (syarat, nama) => { n++; if (!syarat) { console.error('GAGAL:', nama); process.exitCode = 1; } };
const akar = resolve(import.meta.dirname, '../web/src/game-studio');
const dir = mkdtempSync(join(tmpdir(), 'kirim-nilai-'));
const gudang = new Map();
const penyimpanan = { getItem: k => gudang.get(k) ?? null, setItem: (k, v) => gudang.set(k, String(v)), removeItem: k => gudang.delete(k) };
let tuju = '';
globalThis.window = { location: { origin: 'https://edu.rutusdev.com', assign: u => { tuju = u; } } };
globalThis.localStorage = penyimpanan;
globalThis.sessionStorage = penyimpanan;

await build({
  stdin: { contents: ['kirimNilai', 'greenway3d', 'padat'].map(f => `export * from '${akar}/${f}';`).join('\n') + `\nexport { GAME_TEMPLATES } from '${akar}/templates';`, resolveDir: akar, loader: 'ts' },
  bundle: true, format: 'esm', outfile: join(dir, 'uji.mjs'), logLevel: 'error',
});
const M = await import(join(dir, 'uji.mjs'));
const b64 = d => Buffer.from(typeof d === 'string' ? d : JSON.stringify(d)).toString('base64url');
const guru = M.rapikanKirim({ namaGuru: 'Bu Rina', wa: '08123456789', email: 'rina@sekolah.sch.id', grup: 'https://chat.whatsapp.com/AbCdEfGhIjKlMn', skrip: 'https://script.google.com/macros/s/AKfycbTEST/exec' });
const T = M.GAME_TEMPLATES.find(t => (t.config.genre || t.genre) === 'quiz-racing');
const game = { ...T, title: 'Uji', subject: '', className: '', instructions: '' };
const hashDari = u => u.slice(u.indexOf('#'));

{
  const contoh = ['', 'a', 'halo '.repeat(3000), JSON.stringify(T), 'é中😀'.repeat(50)].map(t => Buffer.from(t));
  for (let i = 0; i < 60; i++) contoh.push(Buffer.from(Array.from({ length: i * 41 }, (_, x) => (i % 3 ? (x * x * 7 + i) % (3 + i * 4) : Math.floor(Math.random() * 256)))));
  ok(contoh.every(c => [0, 1, 6, 9].every(level => Buffer.compare(Buffer.from(M.mekarkan(zlib.deflateRawSync(c, { level }), 100_000)), c) === 0)), 'pembuka kompresi sama dengan zlib');
  ok(contoh.every(c => Buffer.compare(Buffer.from(M.mekarkan(zlib.deflateRawSync(c, { strategy: zlib.constants.Z_FIXED }), 100_000)), c) === 0), 'blok Huffman tetap terbaca');
  const melempar = f => { try { f(); return false; } catch { return true; } };
  ok(melempar(() => M.mekarkan(zlib.deflateRawSync(Buffer.alloc(50_000_000)), 200_000)), 'bom kompresi dihentikan pada batas');
  const asli = zlib.deflateRawSync(Buffer.from(JSON.stringify(T)));
  const mulai = Date.now();
  for (let i = 0; i < 3000; i++) {
    const rusak = Buffer.from(asli.subarray(0, 1 + Math.floor(Math.random() * asli.length)));
    rusak[Math.floor(Math.random() * rusak.length)] ^= 1 << (i % 8);
    try { M.mekarkan(rusak, 200_000); } catch (e) { if (e.constructor !== Error) ok(false, `galat tak terduga ${e}`); }
  }
  ok(Date.now() - mulai < 20_000, 'data acak tidak membuat macet');
}
{
  const url = await M.buatTautanMurid(game, guru);
  const d = M.bacaTautanMurid(hashDari(url));
  ok(url.startsWith('https://edu.rutusdev.com/tools/game-studio/#main=z.') && url.indexOf('?') < 0, 'data murid hanya ada setelah tanda pagar');
  ok(url.length < 2300, `tautan ${url.length} karakter muat di kode QR`);
  ok(d.game.config.missions.length === T.config.missions.length && JSON.stringify(d.kirim) === JSON.stringify(guru), 'soal dan tujuan nilai utuh');
  ok(M.bacaTautanMurid(`#main=${b64(M.dataMurid(game, guru))}`)?.kirim.wa === '628123456789', 'tautan lama tanpa kompresi tetap terbuka');
  const cs = globalThis.CompressionStream;
  globalThis.CompressionStream = undefined;
  const tanpa = await M.buatTautanMurid(game, guru);
  globalThis.CompressionStream = cs;
  ok(!tanpa.includes('#main=z.') && M.bacaTautanMurid(hashDari(tanpa)), 'peramban lama tetap bisa membuat tautan');
  const m = M.dataMurid(game, guru);
  ok(['#main=', '#main=z.', '#main=z.%%%', '#main=!!!', `#main=${'A'.repeat(70_000)}`, `#main=${b64('null')}`, `#main=${b64('[]')}`, `#main=${b64({ v: 1, m: 'x' })}`, `#main=${b64({ v: 2, m: m.m })}`, '#lain='].every(h => M.bacaTautanMurid(h) === null), 'tautan rusak ditolak tanpa galat');
  const banyak = { ...m, t: '<img src=x onerror=alert(1)>'.repeat(20), m: Array.from({ length: 500 }, () => m.m[0]) };
  ok(M.bacaTautanMurid(`#main=${b64(banyak)}`) === null, 'tautan yang terlalu besar ditolak');
  const jahat = M.bacaTautanMurid(`#main=${b64(JSON.stringify({ ...banyak, m: banyak.m.slice(0, 40) }).replace('{', '{"__proto__":{"x":1},'))}`);
  ok(jahat.game.title.length <= 80 && jahat.game.config.missions.length === 20 && ({}).x === undefined, 'judul dipotong, soal dibatasi 20');
}
{
  const salah = [
    { wa: 'javascript:alert(1)' }, { wa: '08123456789?text=x' }, { wa: '123' },
    { email: 'a@b.c?bcc=x@y.z' }, { email: 'a@b.c,x@y.z' }, { email: 'a@b.c&cc=x@y.z' }, { email: 'a b@c.d' },
    { grup: 'https://chat.whatsapp.com.jahat.id/AbCdEfGhIjKl' }, { grup: 'javascript:alert(1)//https://chat.whatsapp.com/AbCdEfGhIjKl' },
    { skrip: 'https://jahat.id/macros/s/AAA/exec' }, { skrip: 'https://script.google.com.jahat.id/macros/s/AAA/exec' }, { skrip: 'http://script.google.com/macros/s/AAA/exec' }, { skrip: 'https://script.google.com@jahat.id/macros/s/AAA/exec' }, { skrip: 'https://script.google.com/macros/s/AAA/dev' },
    { wa: { a: 1 }, email: ['x'], grup: null, skrip: 5 },
  ];
  ok(salah.every(k => !M.adaJalur(M.rapikanKirim(k))), 'tujuan nilai berbahaya dibuang');
  ok(M.rapikanKirim({ skrip: 'https://script.google.com/macros/s/AAA/exec?x=https://jahat.id' }).skrip === 'https://script.google.com/macros/s/AAA/exec', 'parameter tambahan di URL Apps Script dibuang');
  ok(M.rapikanKirim({ namaGuru: 'Bu\u202eaniR\n\n  x' }).namaGuru === 'BuaniR x', 'huruf pembalik arah dibuang dari nama guru');
  const h = { nama: 'Ani & Budi?x=1#y', kelas: '7', skor: 1, skorMaks: 2, benar: 1, salah: 0, soal: 1, detik: 5, percobaan: 1 };
  const mail = M.tautanEmail('a%0Abcc%3Ax@y.id', 'J&cc=x@y.z', h, 'isi&bcc=x@y.z');
  ok(mail.startsWith('mailto:a%250Abcc%253Ax@y.id?subject=') && (mail.match(/&/g) || []).length === 1 && (mail.match(/\?/g) || []).length === 1, 'email tidak bisa disisipi penerima lain');
  const wa = new URL(M.tautanWa('628123456789', 'a&phone=1#x'));
  ok(wa.origin === 'https://wa.me' && wa.pathname === '/628123456789' && [...wa.searchParams].length === 1 && !wa.hash, 'tautan WhatsApp hanya ke nomor guru');
  ok(M.daftarTujuan(guru).map(x => x.join('=')).join('|') === 'WhatsApp=+62 812-3456-789|Email=rina@sekolah.sch.id|Grup WhatsApp=kamu pilih sendiri grup kelasmu|Google Spreadsheet=milik pembuat tautan ini', 'tujuan nilai ditampilkan lengkap ke murid');
  let dipanggil = '';
  globalThis.fetch = async u => { dipanggil = u; return { json: async () => ({ ok: true }) }; };
  ok(!(await M.kirimKeSpreadsheet('https://jahat.id/exec', 'x', h)) && dipanggil === '', 'nilai tidak dikirim ke alamat selain Apps Script');
  ok((await M.kirimKeSpreadsheet(guru.skrip, 'x', h)) && dipanggil === guru.skrip, 'nilai dikirim ke Apps Script guru');
}
{
  const kode = M.skripGameAppsScript();
  const baris = [];
  const kotak = vm.createContext({
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { base64Encode: x => String(x), computeDigest: (_, b) => b, DigestAlgorithm: {}, Charset: {} },
    CacheService: { getScriptCache: () => { const c = kotak.simpan ||= {}; return { get: k => c[k], put: (k, v) => { c[k] = v; } }; } },
    ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'x' }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => ({ appendRow: r => baris.push(r) }) }) },
    Logger: { log() {} },
  });
  vm.runInContext(kode, kotak);
  const kirim = d => kotak.doPost({ postData: { contents: typeof d === 'string' ? d : JSON.stringify(d) } });
  const d = { format: 'rutus-game-submit', game: '=IMPORTXML("https://jahat.id")', nama: '+62', kelas: '@x', skor: 1e9, skorMaks: -4, benar: 159, salah: 'x', soal: 159, detik: 5, percobaan: 0 };
  ok(kirim(d).ok && kirim(d).ok && baris.length === 1, 'kiriman ganda dicatat sekali');
  ok(baris[0].slice(1, 4).every(x => x.startsWith("'")) && baris[0][4] === 100000 && baris[0][5] === 0 && baris[0][6] === 159 && baris[0][7] === 0, 'rumus dinetralkan dan angka dibatasi');
  ok(!kirim('x'.repeat(5000)).ok && !kirim({ ...d, format: 'lain' }).ok && !kirim('{').ok && baris.length === 1, 'kiriman asing ditolak');
}
{
  const url = await M.buatTautanEkspedisi(guru);
  const hash = hashDari(url);
  ok(JSON.stringify(M.bacaTautanEkspedisi(hash)) === JSON.stringify({ kirim: guru, kuis: null }) && url.length < 600, 'tautan game 3D membawa tujuan nilai dan tetap pendek');
  ok(M.bacaTautanEkspedisi('#ekspedisi') && !M.adaJalur(M.bacaTautanEkspedisi('#ekspedisi').kirim), 'tanpa tautan guru, murid memilih penerima sendiri');
  ok(['#ekspedisi=', '#ekspedisix', '#ekspedisi=z.@@', `#ekspedisi=${b64({ v: 1 })}`, `#ekspedisi=${b64({ v: 9, c: {} })}`, `#ekspedisi=${'A'.repeat(5000)}`].every(h => M.bacaTautanEkspedisi(h) === null), 'tautan 3D rusak ditolak');
  gudang.set('edu.greenway.tugas', 'x');
  gudang.set('edu.greenway.kuis', 'soal lama');
  ok(await M.mainEkspedisi(hash, 'Ani', '7A') && tuju === '/game/greenway-3d/' && !gudang.has('edu.greenway.tugas') && M.pemainEkspedisi().nama === 'Ani', 'identitas disimpan di tab murid lalu game dibuka');
  ok(!gudang.has('edu.greenway.kuis'), 'tautan versi bawaan membuang soal lama di perangkat');
  ok(M.hasilEkspedisi() === null, 'belum ada hasil sebelum soal dijawab');

  const mulaiGame = async (isi = {}) => {
    const el = { href: '/', style: {}, classList: { toggle() {} }, addEventListener() {}, remove() {} };
    const keluar = { href: '/' };
    const kabar = {};
    const lokasi = { assign: u => { tuju = u; } };
    const w = { fetch: async () => ({}), requestAnimationFrame() {}, addEventListener: (k, f) => { (kabar[k] ||= []).push(f); }, matchMedia: () => ({ matches: false }) };
    const kode = readFileSync(resolve(import.meta.dirname, '../nusantara-greenway-3d/web-shell/mulai.js'), 'utf8').replace(/__PCK__|__WASM__/g, '1');
    for (const [k, v] of Object.entries(isi)) gudang.set(k, v);
    vm.runInNewContext(kode, { window: w, document: { getElementById: id => (id === 'keluar' ? keluar : el), addEventListener() {}, documentElement: {}, body: el }, sessionStorage: penyimpanan, localStorage: penyimpanan, location: lokasi, navigator: {}, setInterval() {}, setTimeout() {}, console, performance, DecompressionStream: undefined, URL, Blob });
    return { gw: w.gw, keluar, kabar };
  };
  const a = await mulaiGame();
  ok(a.keluar.href === `/tools/game-studio/${hash}` && a.gw.dariGuru() === 1 && a.gw.bisaKirim() === 1, 'tombol Keluar di game kembali ke halaman kirim nilai');
  a.gw.catatNilai(7, 3, 4);
  a.gw.kirimNilai();
  const h = M.hasilEkspedisi();
  ok(tuju === `/tools/game-studio/${hash}` && h.benar === 7 && h.salah === 3 && h.soal === 10 && h.skor === 85 && h.skorMaks === 100 && h.catatan.includes('Bab 4 dari 8'), 'nilai game 3D sampai ke halaman kirim');
  a.gw.catatNilai('9e99', -5, NaN);
  ok(M.hasilEkspedisi().benar <= 1000 && M.hasilEkspedisi().salah === 0, 'nilai aneh dibatasi');
  gudang.set('edu.greenway.hasil', '{"tepat":"<b>","dibantu":{},"detik":"x"}');
  ok(M.hasilEkspedisi() === null, 'catatan nilai rusak diabaikan');
  for (const kembali of ['javascript:alert(1)', 'https://jahat.id/', '//jahat.id', '/tools/game-studio/#ekspedisi=x"onclick', '/tools/game-studio/#ekspedisi=a\nb']) {
    const b = await mulaiGame({ 'edu.greenway.kirim': JSON.stringify({ kembali }) });
    b.gw.kirimNilai();
    ok(b.keluar.href === '/' && tuju === '/tools/game-studio/#ekspedisi', `alamat kembali asing ditolak: ${kembali.slice(0, 20)}`);
  }
  {
    const soal = Array.from({ length: 25 }, (_, i) => ({ ...T.config.missions[i % T.config.missions.length], id: `n${i}`, prompt: `Soal ke-${i + 1}: ${'uraian panjang '.repeat(12)}`, explanation: 'Pembahasan. '.repeat(15) }));
    const set = { ...game, title: 'Pahlawan Daerah', config: { ...T.config, nusantara: true, missions: soal, aturan: { mainUlang: 'dibatasi' } } };
    const panjang = hashDari(await M.buatTautanEkspedisi(guru, set));
    const d = M.bacaTautanEkspedisi(panjang);
    ok(d.kuis.judul === 'Pahlawan Daerah' && d.kuis.missions.length === 20 && d.kuis.aturan.mainUlang === 'dibatasi' && d.kirim.wa === guru.wa, 'tautan editor Nusantara membawa soal, aturan, dan tujuan nilai');
    ok(d.kuis.missions.every((m, i) => m.prompt === soal[i].prompt.trim() && m.correctIndex === soal[i].correctIndex && JSON.stringify(m.options) === JSON.stringify(soal[i].options)), 'soal dan kunci sama dengan isi editor');
    ok(await M.mainEkspedisi(panjang, 'Ani', '7A'), 'murid memulai dari tautan berisi soal');
    const kuis = JSON.parse(gudang.get('edu.greenway.kuis'));
    ok(kuis.judul === 'Pahlawan Daerah' && kuis.soal.length === 20 && kuis.aturan.mainUlang === 'dibatasi', 'soal guru dipasang ke game 3D');
    const g = await mulaiGame();
    ok(g.gw.dariGuru() === 1 && g.keluar.href.length < 700, 'alamat kembali tetap pendek walau tautan soal panjang');
    const pendek = g.keluar.href.slice(g.keluar.href.indexOf('#'));
    ok(M.hashLengkap(pendek) === panjang && M.hashLengkap('#ekspedisi') === '#ekspedisi', 'halaman hasil memakai lagi tautan guru yang lengkap');
    ok(M.bacaTautanEkspedisi(pendek) === null, 'alamat kembali tanpa catatan tab tidak diam-diam memakai soal bawaan');
    const jahat = { v: 1, c: {}, k: { t: '\u202e<b>Judul</b>', m: [{ prompt: '\u202eApa?', options: ['A\u0000', 'B'], correctIndex: 9, jahat: 1 }, { prompt: 'x' }, 5, { prompt: 'Sah atau tidak?', options: ['Ya', 'Bukan'], correctIndex: 1 }] } };
    const bersih = M.bacaTautanEkspedisi(`#ekspedisi=${b64(jahat)}`).kuis;
    ok(bersih.missions.length === 2 && bersih.missions[0].correctIndex === 1 && bersih.missions[0].options[0] === 'A' && !('jahat' in bersih.missions[0]) && !bersih.judul.includes('\u202e'), 'isi tautan Nusantara dibersihkan dan soal rusak dibuang');
    ok([{ m: [] }, { t: 'x' }, 7, { m: 'x' }].every(k => M.bacaTautanEkspedisi(`#ekspedisi=${b64({ v: 1, c: {}, k })}`) === null), 'tautan soal yang rusak ditolak, bukan diganti soal bawaan');
    const enam = { ...game, genre: 'sort-match', config: { ...T.config, genre: 'sort-match', missions: [], sortCategories: ['A', 'B', 'C', 'D', 'E', 'F'], sortItems: [0, 1, 2, 3, 4, 5].map(i => ({ id: `s${i}`, label: `Kartu ${i}`, categoryIndex: i, points: 100 })) } };
    const s = M.bacaTautanMurid(hashDari(await M.buatTautanMurid(enam, guru))).game.config;
    ok(s.sortCategories.length === 6 && s.sortItems.at(-1).categoryIndex === 5, 'enam kategori Sort & Match utuh di tautan walau tanpa soal cadangan');
    ok(M.rapikanDataMurid({ v: 1, g: 'sort-match', m: [], sc: ['A'], si: [] }) === null && M.rapikanDataMurid({ v: 1, g: 'platform', m: [] }) === null, 'tautan tanpa isi tetap ditolak');
  }
  const t = await mulaiGame({ 'edu.greenway.kirim': JSON.stringify({ kembali: `/tools/game-studio/${hash}` }), 'edu.greenway.tugas': JSON.stringify({ token: 'a'.repeat(40), soal: [{ id: 'a' }], dijawab: {}, kembali: `/tools/game-studio/#tugas=${'b'.repeat(32)}&versi=3d` }) });
  gudang.delete('edu.greenway.hasil');
  t.gw.catatNilai(5, 5, 1);
  ok(t.gw.bisaKirim() === 0 && t.gw.dariGuru() === 0 && t.keluar.href.includes('#tugas=') && !gudang.has('edu.greenway.hasil'), 'tugas PRO tetap dinilai server, tanpa form kirim sendiri');
}
{
  const kepala = readFileSync(resolve(import.meta.dirname, '../web/public/_headers'), 'utf8');
  const game3d = kepala.split('/game/greenway-3d/*')[1];
  ok(/script-src 'self' 'wasm-unsafe-eval'; style-src 'self';/.test(game3d) && /connect-src 'self' wss:\/\/edu\.rutusdev\.com;/.test(game3d) && /form-action 'none'/.test(game3d), 'CSP game 3D hanya mengizinkan server sendiri, termasuk ruang main bersama');
}
rmSync(dir, { recursive: true, force: true });
if (!process.exitCode) console.log(`kirim-nilai: ${n} pemeriksaan lulus`);
