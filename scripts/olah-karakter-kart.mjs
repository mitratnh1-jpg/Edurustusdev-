import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = process.cwd();
const SRC = path.join(root, 'aset-sumber/karakter-kart-03');
const RENDER = path.resolve(process.argv[2] || path.join(SRC, 'render'));
const OUT = path.join(root, 'web/public/assets/kart');
const ANGGARAN_KB = 900;
const FRAME = 192;
const ARAH = 16;
const KOLOM = 4;
const FASE = 4;
const RODA = { x: 0, y: 56, w: 192, h: 128, kolom: 8 };
const MUKA = { x: 48, y: 32, w: 96, h: 64, kolom: 9, arah: 9 };
const RAUT = ['senang', 'semangat', 'fokus', 'kaget', 'sedih'];
const KEPALA = ['santai', ...RAUT];
const TOKOH = [
  { id: 'rutu', nama: 'RUTU', jenjang: 'laki-laki, kart biru-kuning' },
  { id: 'arka', nama: 'ARKA', jenjang: 'laki-laki, kart merah' },
  { id: 'kira', nama: 'KIRA', jenjang: 'perempuan, kart merah muda' },
  { id: 'dina', nama: 'DINA', jenjang: 'perempuan, kart kuning emas' },
];

if (!fs.existsSync(RENDER)) {
  console.error(`Folder render tidak ada: ${RENDER}\nBuat dulu dengan aset-sumber/karakter-kart-03/render.py (lihat README di folder itu).`);
  process.exit(2);
}

const nol = n => String(n).padStart(2, '0');
const kosong = (width, height) => sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });

async function piksel(nama) {
  return sharp(path.join(RENDER, nama)).resize(FRAME, FRAME, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
}

function periksa(data, nama, k) {
  let isi = 0;
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    if (data[(y * FRAME + x) * 4 + 3] < 12) continue;
    isi++;
    const tepi = x < k.x + 1 || y < k.y + 1 || x >= k.x + k.w - 1 || y >= k.y + k.h - 1;
    if (tepi) throw new Error(`${nama} terpotong di (${x}, ${y})`);
  }
  if (isi < 40) throw new Error(`${nama} kosong`);
}

const potong = (data, k) => sharp(data, { raw: { width: FRAME, height: FRAME, channels: 4 } }).extract({ left: k.x, top: k.y, width: k.w, height: k.h }).png().toBuffer();

const turunan = [];
async function simpan(gambar, nama, keterangan, opsi) {
  const f = path.join(OUT, nama);
  await gambar.webp({ effort: 6, smartSubsample: true, ...opsi }).toFile(f);
  turunan.push({ berkas: `web/public/assets/kart/${nama}`, keterangan });
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f));

const penuh = { x: 0, y: 0, w: FRAME, h: FRAME };
for (const t of TOKOH) {
  const lembar = [];
  for (let i = 0; i < ARAH; i++) {
    const d = await piksel(`${t.id}-${nol(i)}.png`);
    periksa(d, `${t.id} arah ${i}`, penuh);
    lembar.push({ input: await potong(d, penuh), left: (i % KOLOM) * FRAME, top: Math.floor(i / KOLOM) * FRAME });
  }
  await simpan(kosong(FRAME * KOLOM, FRAME * (ARAH / KOLOM)).composite(lembar), `${t.id}.webp`, `Sprite ${t.nama} 16 arah, bingkai 192x192, 4x4`, { quality: 72, alphaQuality: 60 });

  const muka = [];
  for (const [b, r] of RAUT.entries()) for (let i = 0; i < MUKA.arah; i++) {
    const d = await piksel(`${t.id}-muka-${r}-${i}.png`);
    periksa(d, `${t.id} muka ${r} ${i}`, MUKA);
    muka.push({ input: await potong(d, MUKA), left: i * MUKA.w, top: b * MUKA.h });
  }
  await simpan(kosong(MUKA.w * MUKA.kolom, MUKA.h * RAUT.length).composite(muka), `${t.id}-muka.webp`, `Wajah ${t.nama} saat balapan: ${RAUT.join(', ')}, masing-masing ${MUKA.arah} arah`, { quality: 66, alphaQuality: 50 });

  const kepala = [];
  for (const [n, r] of KEPALA.entries()) {
    kepala.push({ input: await sharp(path.join(RENDER, `${t.id}-tokoh-${r}.png`)).extract({ left: 60, top: 16, width: 480, height: 480 }).resize(160, 160).png().toBuffer(), left: n * 160, top: 0 });
  }
  const strip = await kosong(160 * KEPALA.length, 160).composite(kepala).png().toBuffer();
  await simpan(sharp(strip), `${t.id}-tokoh.webp`, `Kepala ${t.nama} dengan enam ekspresi (${KEPALA.join(', ')}) untuk game 2D, papan balapan, dan hasil akhir`, { quality: 76, alphaQuality: 70 });
  await simpan(sharp(path.join(RENDER, `${t.id}-tokoh-senang.png`)).extract({ left: 60, top: 16, width: 480, height: 480 }).resize(128, 128), `${t.id}-kepala.webp`, `Potret kepala ${t.nama} untuk pilihan karakter`, { quality: 82 });
  await simpan(sharp(path.join(RENDER, `${t.id}-potret.png`)).resize(192, 192), `${t.id}-potret.webp`, `Potret ${t.nama} bersama kart`, { quality: 82 });
}

const roda = [];
for (let f = 1; f < FASE; f++) for (let i = 0; i < ARAH; i++) {
  const d = await piksel(`roda-${f}-${nol(i)}.png`);
  periksa(d, `roda ${f} arah ${i}`, RODA);
  const n = (f - 1) * ARAH + i;
  roda.push({ input: await potong(d, RODA), left: (n % RODA.kolom) * RODA.w, top: Math.floor(n / RODA.kolom) * RODA.h });
}
await simpan(kosong(RODA.w * RODA.kolom, RODA.h * ((ARAH * (FASE - 1)) / RODA.kolom)).composite(roda), 'roda.webp', 'Putaran keempat ban, 3 fase tambahan untuk 16 arah, dipakai bersama semua kart', { quality: 60, alphaQuality: 45 });

const bay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${FRAME}" height="${FRAME}"><defs><radialGradient id="g"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.7" stop-color="#000" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="96" cy="160" rx="82" ry="31" fill="url(#g)"/></svg>`);
await simpan(sharp(bay), 'bayangan.webp', 'Bayangan kart (digambar oleh skrip)', { quality: 80 });

const ukuran = t => fs.statSync(path.join(root, t.berkas)).size;
const total = turunan.reduce((s, t) => s + ukuran(t), 0);
for (const t of turunan) console.log(`${(ukuran(t) / 1024).toFixed(1).padStart(7)} KB  ${t.berkas}`);
console.log(`Total ${(total / 1024).toFixed(1)} KB dalam ${turunan.length} berkas (anggaran ${ANGGARAN_KB} KB)`);

const PAKET = 'Shared Character Pack 03 (RUTU, ARKA, KIRA, DINA)';
const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(SRC, 'model.py'))).digest('hex');
const aset = TOKOH.map(t => ({
  nama: `${t.nama} (${t.jenjang}), karakter bersama Rutusdev Game Studio`,
  penulis: 'Rutusdev (karya orisinal milik proyek)',
  sumber: 'https://edu.rutusdev.com/',
  lisensi: 'Karya orisinal proyek, hak milik Rutusdev',
  url_lisensi: 'https://edu.rutusdev.com/',
  tanggal_unduh: new Date().toISOString().slice(0, 10),
  berkas_asal: 'aset-sumber/karakter-kart-03/model.py',
  sha256_berkas_asal: sha,
  modifikasi: 'Dimodelkan 3D lewat kode milik proyek dan dirender menjadi gambar. Tidak memakai gambar lama, tekstur, model, atau aset pihak ketiga.',
}));
fs.writeFileSync(path.join(root, 'web/public/assets/lisensi-aset.json'), JSON.stringify({
  paket_asal: { nama: PAKET, proyek: 'Rutusdev Game Studio', catatan: 'Model dibuat sendiri lewat kode. Tidak memakai karakter, logo, atau desain kendaraan pihak lain.' },
  aset,
  turunan,
}, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'docs/LISENSI-ASET.md'), [
  '# Lisensi aset Kart Racing',
  '',
  'Dibuat otomatis oleh `scripts/olah-karakter-kart.mjs`. Jangan sunting manual.',
  '',
  `Paket sumber: **${PAKET}**. Karya orisinal proyek Rutusdev, dimodelkan lewat kode di \`aset-sumber/karakter-kart-03/model.py\` tanpa gambar, tekstur, atau model pihak ketiga.`,
  '',
  '| Aset | Penulis | Lisensi |',
  '| --- | --- | --- |',
  ...aset.map(a => `| ${a.nama} | ${a.penulis} | ${a.lisensi} |`),
  '',
  `SHA-256 \`model.py\`: \`${sha}\``,
  '',
  '## Catatan',
  '',
  '- Keempat karakter memakai kart, sudut kamera, cahaya, dan titik pijak yang sama sehingga ukurannya seragam.',
  '- Pengemas menolak bingkai yang menyentuh tepi, jadi gambar terpotong tidak bisa lolos.',
  '- Menambah aset pihak ketiga: hanya CC0 atau CC-BY dengan atribusi tercatat (`scripts/lib-lisensi.mjs`). GPL, CC-BY-SA, dan NC ditolak.',
  '',
  '## Berkas turunan',
  '',
  ...turunan.map(t => `- \`${t.berkas}\`: ${t.keterangan}`),
  '',
].join('\n'));
if (total > ANGGARAN_KB * 1024) { console.error('Melebihi anggaran ukuran'); process.exit(2); }
