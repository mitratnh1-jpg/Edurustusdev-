// Mengolah "Rutusdev Kart Racing Character Pack 01" menjadi sprite sheet 8 arah untuk Kart Racing.
//
// Paket sumber hanya punya 4 pose per karakter (depan, depan-3/4, samping, belakang-3/4).
// Pose dicerminkan menjadi 8 arah layar. Arah lurus ke atas (utara) memakai pose belakang-3/4
// karena pose belakang lurus tidak ada di paket. Ganti PNG di aset-sumber lalu jalankan ulang skrip ini.
//
// Pakai: node scripts/olah-karakter-kart.mjs
// Hasil: web/public/assets/kart/<id>.webp (4x2 frame), <id>-potret.webp, bayangan.webp,
//        web/public/assets/lisensi-aset.json dan docs/LISENSI-ASET.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { buatWajah } from './lib-wajah.mjs';
import { buatRoda } from './lib-roda.mjs';

const root = process.cwd();
const SRC = path.join(root, 'aset-sumber/karakter-kart-01');
const OUT = path.join(root, 'web/public/assets/kart');
const FRAME = Number(process.env.KART_FRAME || 192);
const Q = Number(process.env.KART_Q || 82);
const ANGGARAN_KB = Number(process.env.ANGGARAN_KB || 450);
const COLS = 4;

// Urutan frame = arah layar searah jarum jam, mulai dari kanan:
// 0 E, 1 SE, 2 S, 3 SW, 4 W, 5 NW, 6 N, 7 NE
const ARAH = [
  { view: 'side', flip: true },
  { view: 'front-three-quarter', flip: true },
  { view: 'front', flip: false },
  { view: 'front-three-quarter', flip: false },
  { view: 'side', flip: false },
  { view: 'rear-three-quarter', flip: false },
  { view: 'rear-three-quarter', flip: false },
  { view: 'rear-three-quarter', flip: true },
];

const TOKOH = [
  { id: 'rutu', nama: 'RUTU', jenjang: 'SD', dari: 'rutu', hue: 0, pelek: null },
  { id: 'kira', nama: 'KIRA', jenjang: 'SMP', dari: 'kira', hue: 0, pelek: 315 },
  { id: 'arka', nama: 'ARKA', jenjang: 'SMA/SMK', dari: 'arka', hue: 0, pelek: null },
  { id: 'dina', nama: 'DINA', jenjang: 'Rival tambahan (varian warna KIRA)', dari: 'kira', hue: 120, pelek: 75 },
];

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const berkas = (dari, view) => path.join(SRC, 'characters', `${dari}_${view}.png`);

async function muat(dari, view) {
  const { data, info } = await sharp(berkas(dari, view)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

// Kotak isi (piksel tidak transparan) supaya pivot di dasar roda dan tengah badan.
function kotak(img) {
  let x0 = img.w, y0 = img.h, x1 = 0, y1 = 0;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    if (img.data[(y * img.w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

// Menggeser hanya warna jenuh pink/ungu/biru (kart); kulit, rambut, seragam, dan roda tidak berubah.
async function geserWarna(png, derajat) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (data[i + 3] < 8 || d < 0.2 || mx < 0.25) continue;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h < 195 || h > 345) continue;
    const nh = ((h + derajat) % 360) / 60;
    const l = (mx + mn) / 2, sat = d / (1 - Math.abs(2 * l - 1));
    const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs((nh % 2) - 1)), m = l - c / 2;
    const [rr, gg, bb] = nh < 1 ? [c, x, 0] : nh < 2 ? [x, c, 0] : nh < 3 ? [0, c, x] : nh < 4 ? [0, x, c] : nh < 5 ? [x, 0, c] : [c, 0, x];
    data[i] = Math.round((rr + m) * 255); data[i + 1] = Math.round((gg + m) * 255); data[i + 2] = Math.round((bb + m) * 255);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f));

const turunan = [];
for (const t of TOKOH) {
  const views = {};
  for (const v of ['front', 'front-three-quarter', 'side', 'rear-three-quarter']) views[v] = await muat(t.dari, v);
  // Satu skala per karakter agar ukuran antar-arah konsisten.
  let maks = 0;
  for (const v of Object.values(views)) { const k = kotak(v); maks = Math.max(maks, k.x1 - k.x0, k.y1 - k.y0); }
  const skala = (FRAME - 16) / maks;
  const sheet = sharp({ create: { width: FRAME * COLS, height: FRAME * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  const komposit = [];
  for (let i = 0; i < ARAH.length; i++) {
    const v = views[ARAH[i].view];
    const k = kotak(v);
    const cw = k.x1 - k.x0;
    const ch = k.y1 - k.y0;
    let img = sharp(v.data, { raw: { width: v.w, height: v.h, channels: 4 } }).extract({ left: k.x0, top: k.y0, width: cw, height: ch });
    if (ARAH[i].flip) img = img.flop();
    const w = Math.max(1, Math.round(cw * skala));
    const h = Math.max(1, Math.round(ch * skala));
    let buf = await img.resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
    if (t.hue) buf = await geserWarna(buf, t.hue);
    // Pivot: tengah horizontal, dasar roda 6 px dari bawah frame.
    const cx = (i % COLS) * FRAME + Math.round((FRAME - w) / 2);
    const cy = Math.floor(i / COLS) * FRAME + FRAME - 6 - h;
    komposit.push({ input: buf, left: cx, top: cy });
  }
  const file = path.join(OUT, `${t.id}.webp`);
  await sheet.composite(komposit).webp({ quality: Q, alphaQuality: 90, effort: 6 }).toFile(file);
  turunan.push({ berkas: path.relative(root, file).replaceAll('\\', '/'), keterangan: `Sprite sheet 8 arah ${t.nama}, frame ${FRAME}x${FRAME}, ${COLS}x2` });

  turunan.push(await buatRoda({ id: t.id, hue: t.pelek, OUT, root }));

  // Atlas ekspresi wajah (DINA memakai atlas KIRA karena wajahnya sama).
  if (t.id !== 'dina') turunan.push(...await buatWajah({ id: t.id, dari: t.dari, views, kotak, skala, FRAME, COLS, ARAH, OUT, root, fs }));

  // Potret untuk menu pilih karakter (pose depan).
  const front = views.front;
  const kf = kotak(front);
  let por = sharp(front.data, { raw: { width: front.w, height: front.h, channels: 4 } }).extract({ left: kf.x0, top: kf.y0, width: kf.x1 - kf.x0, height: kf.y1 - kf.y0 }).resize({ height: 168 });
  let pb = await por.png().toBuffer();
  if (t.hue) pb = await geserWarna(pb, t.hue);
  const pf = path.join(OUT, `${t.id}-potret.webp`);
  await sharp(pb).webp({ quality: 80, effort: 6 }).toFile(pf);
  turunan.push({ berkas: path.relative(root, pf).replaceAll('\\', '/'), keterangan: `Potret ${t.nama}` });
}

// Bayangan: elips lembut buram.
const bay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${FRAME}" height="${FRAME}"><defs><radialGradient id="g"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.7" stop-color="#000" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${FRAME / 2}" cy="${FRAME - 24}" rx="${FRAME * 0.34}" ry="${FRAME * 0.13}" fill="url(#g)"/></svg>`);
await sharp(bay).webp({ quality: 80 }).toFile(path.join(OUT, 'bayangan.webp'));
turunan.push({ berkas: 'web/public/assets/kart/bayangan.webp', keterangan: 'Bayangan kart (digambar oleh skrip)' });

const total = turunan.reduce((s, t) => s + fs.statSync(path.join(root, t.berkas)).size, 0);
console.log(`Total ${(total / 1024).toFixed(1)} KB dalam ${turunan.length} berkas (anggaran ${ANGGARAN_KB} KB)`);

const man = JSON.parse(fs.readFileSync(path.join(SRC, 'asset-manifest.json'), 'utf8'));
const tanggal = new Date().toISOString().slice(0, 10);
const aset = TOKOH.filter(t => t.id !== 'dina').map(t => ({
  nama: `${t.nama} (${t.jenjang}), karakter pembalap Rutusdev Kart Racing`,
  penulis: 'Rutusdev (karya orisinal milik proyek)',
  sumber: 'https://edu.rutusdev.com/',
  lisensi: 'Karya orisinal proyek, hak milik Rutusdev',
  url_lisensi: 'https://edu.rutusdev.com/',
  tanggal_unduh: tanggal,
  berkas_asal: `rutusdev_kart_racing_character_pack_01.zip: characters/${t.dari}_*.png`,
  sha256_berkas_asal: sha(berkas(t.dari, 'front')),
  modifikasi: 'Potongan 4 pose dipangkas, diseragamkan skala dan pivot, dicerminkan menjadi 8 arah, dikemas WebP. Tidak ada pose belakang lurus: arah utara memakai belakang-3/4.',
}));
fs.writeFileSync(path.join(root, 'web/public/assets/lisensi-aset.json'), JSON.stringify({
  paket_asal: { nama: man.package, proyek: man.project, catatan: 'Konsep orisinal; dibuat khusus untuk Rutusdev Kart Racing. Tidak memakai karakter, logo, atau desain kendaraan pihak lain.' },
  aset,
  turunan,
}, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'docs/LISENSI-ASET.md'), [
  '# Lisensi aset Kart Racing',
  '',
  'Dibuat otomatis oleh `scripts/olah-karakter-kart.mjs`. Jangan sunting manual.',
  '',
  `Paket sumber: **${man.package}** (${man.project}). Karya orisinal milik proyek Rutusdev, disimpan di \`aset-sumber/karakter-kart-01/\`.`,
  '',
  '| Aset | Penulis | Lisensi | SHA-256 berkas asal (pose depan) |',
  '| --- | --- | --- | --- |',
  ...aset.map(a => `| ${a.nama} | ${a.penulis} | ${a.lisensi} | \`${a.sha256_berkas_asal}\` |`),
  '',
  '## Catatan',
  '',
  '- Gambar sumber dibuat sebagai konsep dan potongan latarnya otomatis; tepi transparan sudah diperiksa pada latar gelap.',
  '- Setiap karakter hanya punya 4 pose. Delapan arah dibuat dengan mencerminkan pose; arah utara memakai pose belakang-3/4.',
  '- Menambah aset pihak ketiga: hanya CC0 atau CC-BY dengan atribusi tercatat (`scripts/lib-lisensi.mjs`). GPL, CC-BY-SA, dan NC ditolak.',
  '',
  '## Berkas turunan',
  '',
  ...turunan.map(t => `- \`${t.berkas}\`: ${t.keterangan}`),
  '',
].join('\n'));
if (total > ANGGARAN_KB * 1024) { console.error('Melebihi anggaran ukuran'); process.exit(2); }
