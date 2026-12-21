import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { cekLisensi } from './lib-lisensi.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KIT = path.join(ROOT, 'aset-sumber', 'kenney-car-kit');
const GLB_DIR = path.join(KIT, 'Models', 'GLB format');
const OUT = path.join(ROOT, 'web', 'public', 'assets', 'kart');
const TANGGAL_UNDUH = '2026-12-21';
const ZIP_SHA256 = 'fac7dacac5c7874348cf19729af3ef205f3d366493edaf0a827d93f4fdf3d0c4';

const MODEL = { speed: 'kart-oopi', balanced: 'kart-oobi', heavy: 'kart-oozi' };
const WARNA = { merah: 0, oranye: 28, kuning: 50, hijau: 130, biru: 210, ungu: 275 };
const ARAH = 16;
const ELEVASI = 20;
const RENDER = 256;
const FRAME = Number(process.env.KART_FRAME || 96);
const KUALITAS = Number(process.env.KART_Q || 0.72);
const ANGGARAN_KB = 400;

const lisensi = cekLisensi(fs.readFileSync(path.join(KIT, 'License.txt'), 'utf8'));
if (!lisensi.ok) {
  console.error(lisensi.alasan);
  process.exit(1);
}

const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const HTML = `<!doctype html><html><body><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const loader = new GLTFLoader();
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
const cache = new Map();

function hueGeser(img, hue) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i] / 255, g = d.data[i + 1] / 255, b = d.data[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
    if (dl < 0.06 || l > 0.9 || l < 0.32 || d.data[i + 3] === 0) continue;
    const s = l > 0.5 ? dl / (2 - mx - mn) : dl / (mx + mn);
    let h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4;
    h = (h * 60 + 360) % 360;
    if (h < 195 || h > 335 || s < 0.12) continue;
    const nh = hue / 60;
    const s2 = Math.min(0.85, s * 1.5 + 0.1), l2 = Math.min(l, 0.68);
    const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2, p = 2 * l2 - q;
    const f = t => { t = (t + 6) % 6; return t < 1 ? p + (q - p) * t : t < 3 ? q : t < 4 ? p + (q - p) * (4 - t) : p; };
    d.data[i] = f(nh + 2) * 255; d.data[i + 1] = f(nh) * 255; d.data[i + 2] = f(nh - 2) * 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

async function muat(model) {
  if (!cache.has(model)) cache.set(model, await loader.loadAsync('/glb/' + model + '.glb'));
  return cache.get(model);
}

window.renderSheet = async (model, hue, render, frame, elevasi, arah, kualitas) => {
  const gltf = await muat(model);
  const obj = gltf.scene.clone(true);
  let asal = null;
  obj.traverse(n => { if (n.isMesh) { asal = n.material.map; n.material = new THREE.MeshLambertMaterial({ map: null }); } });
  const tex = new THREE.CanvasTexture(hueGeser(asal.image, hue));
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  obj.traverse(n => { if (n.isMesh) n.material.map = tex; });
  const pivot = new THREE.Group();
  pivot.add(obj);
  const scene = new THREE.Scene();
  scene.add(pivot);
  const box = new THREE.Box3().setFromObject(obj);
  const pusat = box.getCenter(new THREE.Vector3());
  obj.position.sub(new THREE.Vector3(pusat.x, 0, pusat.z));
  const radius = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  const tinggi = box.max.y - box.min.y;
  const half = Math.sqrt(radius * radius + (tinggi / 2) * (tinggi / 2)) * 1.04;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.01, 100);
  const el = elevasi * Math.PI / 180;
  const target = new THREE.Vector3(0, tinggi / 2, 0);
  cam.position.set(0, target.y + Math.sin(el) * 20, Math.cos(el) * 20);
  cam.lookAt(target);
  scene.add(cam);
  cam.add(new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 5, 4);
  cam.add(sun);
  renderer.setSize(render, render);
  const sheet = document.createElement('canvas');
  const kol = 4;
  sheet.width = frame * kol; sheet.height = frame * Math.ceil(arah / kol);
  const sx = sheet.getContext('2d');
  sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high';
  for (let n = 0; n < arah; n++) {
    const phi = (n * 360 / arah) * Math.PI / 180;
    pivot.rotation.y = Math.PI / 2 - phi;
    renderer.render(scene, cam);
    sx.drawImage(renderer.domElement, (n % kol) * frame, Math.floor(n / kol) * frame, frame, frame);
  }
  return sheet.toDataURL('image/webp', kualitas);
};

window.renderBayangan = (w, h, kualitas) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.6, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.save(); x.translate(0, h / 2); x.scale(1, h / w); x.translate(0, -w / 2 + 0);
  x.fillStyle = g; x.fillRect(0, 0, w, w);
  x.restore();
  return c.toDataURL('image/webp', kualitas);
};
window.siap = true;
</script></body></html>`;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') {
    res.setHeader('Content-Type', 'text/html');
    res.end(HTML);
    return;
  }
  let file = null;
  if (url.startsWith('/glb/')) file = path.join(GLB_DIR, url.slice(5));
  else if (url.startsWith('/node_modules/three/')) file = path.join(ROOT, url);
  if (!file || !file.startsWith(ROOT) || !fs.existsSync(file)) {
    res.statusCode = 404;
    res.end();
    return;
  }
  res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp')) fs.unlinkSync(path.join(OUT, f));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error('Halaman:', e.message));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForFunction('window.siap === true');

const tulis = (nama, dataUrl) => {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, nama), buf);
  return buf.length;
};

let total = 0;
const hasil = [];
for (const [kelas, model] of Object.entries(MODEL)) {
  for (const [warna, hue] of Object.entries(WARNA)) {
    const url = await page.evaluate(([m, h, r, f, e, a, q]) => window.renderSheet(m, h, r, f, e, a, q), [model, hue, RENDER, FRAME, ELEVASI, ARAH, KUALITAS]);
    const nama = `${kelas}-${warna}.webp`;
    const bytes = tulis(nama, url);
    total += bytes;
    hasil.push({ nama, kelas, warna, model, bytes });
  }
}
total += tulis('bayangan.webp', await page.evaluate(([w, h, q]) => window.renderBayangan(w, h, q), [128, 64, 0.8]));
await browser.close();
server.close();

const pakai = [...new Set(Object.values(MODEL))].map(m => `${m}.glb`).concat('Textures/colormap.png');
const aset = pakai.map(f => {
  const berkas = path.join(GLB_DIR, f);
  const nama = path.basename(f);
  return {
    nama: nama.replace(/\.(glb|png)$/, ''),
    penulis: 'Kenney',
    sumber: 'https://kenney.nl/assets/car-kit',
    lisensi: lisensi.lisensi,
    url_lisensi: lisensi.url,
    tanggal_unduh: TANGGAL_UNDUH,
    berkas_asal: `Car Kit 3.1: Models/GLB format/${f}`,
    sha256_berkas_asal: sha(berkas),
    modifikasi: f.endsWith('.png')
      ? 'Warna ungu pada tekstur digeser (hue) untuk 6 varian warna kart saat dirender; tekstur asli tidak diubah di repo.'
      : 'Dirender menjadi sprite 16 arah (tiap 22,5 derajat, elevasi kamera 20 derajat, latar transparan) dengan Three.js; tidak ada perubahan pada model.',
  };
});
const manifes = {
  diperbarui: TANGGAL_UNDUH,
  kebijakan: 'Hanya CC0, atau CC-BY dengan atribusi tercatat. GPL, CC-BY-SA, dan NC ditolak.',
  paket_asal: { nama: 'Kenney Car Kit 3.1', sha256_zip: ZIP_SHA256, salinan_di_repo: 'aset-sumber/kenney-car-kit/' },
  aset,
  turunan: hasil.map(h => ({ berkas: `web/public/assets/kart/${h.nama}`, dari: `${h.model}.glb`, ukuran_byte: h.bytes })),
  halaman_kredit: '/tools/game-studio/?kredit=1',
};
fs.mkdirSync(path.join(ROOT, 'web', 'public', 'assets'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'web', 'public', 'assets', 'lisensi-aset.json'), JSON.stringify(manifes, null, 2) + '\n');

const baris = aset.map(a => `| ${a.nama} | ${a.penulis} | ${a.sumber} | ${a.lisensi} | ${a.tanggal_unduh} | \`${a.berkas_asal}\` | \`${a.sha256_berkas_asal}\` | ${a.modifikasi} |`).join('\n');
fs.writeFileSync(path.join(ROOT, 'docs', 'LISENSI-ASET.md'), `# Lisensi aset

Berkas ini dibuat oleh \`scripts/render-kart-sprites.mjs\` bersama \`web/public/assets/lisensi-aset.json\`. Jangan diedit manual; ubah skripnya lalu jalankan ulang.

## Kebijakan

- Hanya aset berlisensi CC0, atau CC-BY dengan atribusi yang tercatat di manifes.
- GPL, CC-BY-SA, dan lisensi NonCommercial (NC) ditolak. \`scripts/lib-lisensi.mjs\` memeriksa \`License.txt\` paket sumber dan menghentikan render bila tidak memenuhi.
- \`npm run test:aset\` memeriksa manifes, SHA-256 berkas asal, dan anggaran ukuran sprite.

## Paket sumber

Kenney Car Kit 3.1, penulis Kenney (https://kenney.nl), lisensi CC0 1.0 (${lisensi.url}). SHA-256 zip unduhan: \`${ZIP_SHA256}\`. Salinan model GLB, pratinjau, dan License.txt ada di \`aset-sumber/kenney-car-kit/\`.

## Aset yang dipakai

| Nama | Penulis | URL sumber | Lisensi | Tanggal unduh | Berkas asal | SHA-256 berkas asal | Catatan modifikasi |
| --- | --- | --- | --- | --- | --- | --- | --- |
${baris}

## Berkas turunan

Sprite sheet 4 x 4 (16 arah) WebP per kelas kart dan warna, ditambah \`bayangan.webp\`, di \`web/public/assets/kart/\`. Total ${(total / 1024).toFixed(1)} KB dari anggaran ${ANGGARAN_KB} KB.

Karakter di halaman Kredit (Game Studio) menyebut Kenney.nl, meski CC0 tidak mewajibkannya.
`);

console.log(JSON.stringify({ sheet: hasil.length, total_kb: Number((total / 1024).toFixed(1)), anggaran_kb: ANGGARAN_KB, frame: FRAME }, null, 2));
if (total > ANGGARAN_KB * 1024) {
  console.error('Melebihi anggaran ukuran. Kecilkan KART_FRAME atau KART_Q.');
  process.exit(2);
}
