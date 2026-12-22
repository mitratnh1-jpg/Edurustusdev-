import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { cekLisensi } from '../scripts/lib-lisensi.mjs';

let fail = 0;
const ok = (c, n) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + n); if (!c) fail++; };
const root = process.cwd();

ok(cekLisensi('License: (Creative Commons Zero, CC0)').ok, 'CC0 diterima');
ok(!cekLisensi('Creative Commons Attribution 4.0 (CC BY)').ok && cekLisensi('Creative Commons Attribution 4.0 (CC BY)', 'Nama Penulis').ok, 'CC-BY hanya diterima bila atribusi tercatat');
ok(!cekLisensi('Licensed under CC BY-SA 4.0').ok, 'CC-BY-SA ditolak');
ok(!cekLisensi('Creative Commons Attribution-NonCommercial').ok, 'lisensi NC ditolak');
ok(!cekLisensi('GNU General Public License v3').ok, 'GPL ditolak');
ok(!cekLisensi('All rights reserved').ok, 'lisensi tidak dikenali ditolak');

const manifes = JSON.parse(fs.readFileSync(path.join(root, 'web/public/assets/lisensi-aset.json'), 'utf8'));
const wajib = ['nama', 'penulis', 'sumber', 'lisensi', 'tanggal_unduh', 'berkas_asal', 'sha256_berkas_asal', 'modifikasi'];
ok(manifes.aset.length === 4 && manifes.aset.every(a => wajib.every(k => String(a[k] || '').length > 0)), 'empat karakter punya nama, penulis, lisensi, tanggal, berkas asal, SHA-256, dan catatan modifikasi');
const ID = ['rutu', 'arka', 'kira', 'dina'];
const KART = path.join(root, 'web/public/assets/kart');
const paket = path.join(root, 'aset-sumber/karakter-kart-03');
const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(paket, 'model.py'))).digest('hex');
ok(manifes.aset.every(a => a.sha256_berkas_asal === sha), 'SHA-256 model sumber cocok dengan manifes');
ok(['model.py', 'render.py', 'README.md'].every(f => fs.existsSync(path.join(paket, f))), 'model, perender, dan cara membuat ulang ada di aset-sumber');
ok(!/import_scene|bpy\.data\.images\.load|https?:/.test(fs.readFileSync(path.join(paket, 'model.py'), 'utf8') + fs.readFileSync(path.join(paket, 'render.py'), 'utf8')), 'model dibuat murni lewat kode, tanpa gambar atau berkas luar');
const total = manifes.turunan.reduce((s, t) => s + fs.statSync(path.join(root, t.berkas)).size, 0);
ok(manifes.turunan.length === 22 && fs.readdirSync(KART).length === 22 && total <= 900 * 1024, `22 berkas turunan dengan total ${(total / 1024).toFixed(1)} KB (maks 900 KB)`);
ok(fs.readFileSync(path.join(root, 'docs/LISENSI-ASET.md'), 'utf8').includes('Shared Character Pack 03'), 'dokumen lisensi menyebut paket karakter');

const sprites = fs.readFileSync(path.join(root, 'web/src/game-studio/games/kart-racing/config/sprites.ts'), 'utf8');
const kotak = nama => Object.fromEntries([...sprites.match(new RegExp(`${nama} = \\{([^}]*)\\}`))[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], Number(m[2])]));
const RODA = kotak('RODA_KOTAK');
const MUKA = kotak('MUKA_KOTAK');
const ukuran = async f => { const m = await sharp(path.join(KART, f)).metadata(); return `${m.width}x${m.height}`; };
const cek = async (daftar, mau) => (await Promise.all(daftar.map(ukuran))).every(u => u === mau);
ok(await cek(ID.map(i => `${i}.webp`), '768x768'), 'sheet 16 arah tiap pembalap 768x768');
ok(await cek(['roda.webp'], `${RODA.w * RODA.kolom}x${RODA.h * 6}`), 'atlas putaran ban cocok dengan konfigurasi permainan');
ok(await cek(ID.map(i => `${i}-muka.webp`), `${MUKA.w * MUKA.kolom}x${MUKA.h * 5}`), 'atlas lima wajah cocok dengan konfigurasi permainan');
ok(await cek(ID.map(i => `${i}-tokoh.webp`), '960x160'), 'kepala enam ekspresi 960x160 ada untuk empat karakter');

async function piksel(f) {
  const { data, info } = await sharp(path.join(KART, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width };
}
let terpotong = 0;
let kakiMin = 999;
let kakiMaks = 0;
for (const id of ID) {
  const { data, w } = await piksel(`${id}.webp`);
  for (let n = 0; n < 16; n++) {
    let y1 = 0;
    for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
      if (data[((Math.floor(n / 4) * 192 + y) * w + (n % 4) * 192 + x) * 4 + 3] < 40) continue;
      if (x === 0 || y === 0 || x === 191 || y === 191) terpotong++;
      y1 = Math.max(y1, y);
    }
    if (n === 4) { kakiMin = Math.min(kakiMin, y1); kakiMaks = Math.max(kakiMaks, y1); }
  }
}
ok(terpotong === 0, 'tidak ada gambar kart yang menyentuh tepi bingkai atau terpotong di 64 bingkai');
ok(kakiMaks - kakiMin <= 1, `keempat kart berpijak di garis yang sama (selisih ${kakiMaks - kakiMin} piksel)`);

const roda = await piksel('roda.webp');
let bergerak = 0;
for (let arah = 0; arah < 16; arah++) {
  let beda = 0;
  for (let y = 0; y < RODA.h; y++) for (let x = 0; x < RODA.w; x++) {
    const i = f => (((Math.floor((f * 16 + arah) / RODA.kolom)) * RODA.h + y) * roda.w + (arah % RODA.kolom) * RODA.w + x) * 4;
    const a = i(0), b = i(1);
    if (roda.data[a + 3] > 128 && Math.abs(roda.data[a] - roda.data[b]) + Math.abs(roda.data[a + 1] - roda.data[b + 1]) > 40) beda++;
  }
  if (beda > 60) bergerak++;
}
ok(bergerak === 16, `ban terlihat berputar di ${bergerak} dari 16 arah`);

for (const id of ID) {
  const { data, w } = await piksel(`${id}-tokoh.webp`);
  let min = Infinity;
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
    let beda = 0;
    for (let y = 60; y < 150; y++) for (let x = 30; x < 130; x++) {
      const p = (y * w + a * 160 + x) * 4, q = (y * w + b * 160 + x) * 4;
      if (Math.abs(data[p] - data[q]) + Math.abs(data[p + 1] - data[q + 1]) + Math.abs(data[p + 2] - data[q + 2]) > 90) beda++;
    }
    min = Math.min(min, beda);
  }
  ok(min > 90, `${id}: enam ekspresi benar-benar berbeda (selisih terkecil ${min} piksel)`);
}
process.exit(fail ? 1 : 0);
