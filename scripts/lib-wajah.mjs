// Membuat atlas ekspresi wajah (tambalan kecil) untuk pembalap Kart Racing dari pose depan, depan-3/4, dan samping.
// Setiap tambalan = potongan wajah asli yang mata, alis, dan mulutnya dilukis ulang, lalu dipasang di atas sprite saat balapan.
import path from 'node:path';
import sharp from 'sharp';

export const EKSPRESI = ['kedip', 'fokus', 'semangat', 'terkejut', 'antusias', 'tegang', 'gembira', 'kecewa'];
export const VIEW_URUT = ['front', 'front-three-quarter', 'side'];

// Titik wajah pada gambar sumber (piksel asli): mata, radius mata, mulut, setengah lebar mulut.
// eyes: satu mata saja untuk pose samping.
const TITIK = {
  rutu: {
    front: { eyes: [[122, 118], [176, 118]], er: [12, 15], mouth: [147, 148], mw: 17 },
    'front-three-quarter': { eyes: [[127, 119], [176, 107]], er: [11, 14], mouth: [160, 145], mw: 15 },
    side: { eyes: [[166, 116]], er: [9, 13], mouth: [159, 149], mw: 11 },
  },
  kira: {
    front: { eyes: [[120, 112], [175, 111]], er: [13, 15], mouth: [155, 142], mw: 16 },
    'front-three-quarter': { eyes: [[111, 102], [154, 99]], er: [11, 14], mouth: [133, 134], mw: 14 },
    side: { eyes: [[149, 106]], er: [9, 12], mouth: [136, 131], mw: 10 },
  },
  arka: {
    front: { eyes: [[142, 112], [192, 112]], er: [12, 13], mouth: [170, 141], mw: 16 },
    'front-three-quarter': { eyes: [[137, 111], [179, 106]], er: [11, 13], mouth: [165, 136], mw: 14 },
    side: { eyes: [[154, 107]], er: [9, 12], mouth: [140, 137], mw: 11 },
  },
};

const LINE = '#2b1a12';
const MOUTH_IN = '#7a1d2a';
const TONGUE = '#e8667a';

function boxView(L) {
  const xs = [...L.eyes.map(e => e[0] - L.er[0] - 10), ...L.eyes.map(e => e[0] + L.er[0] + 10), L.mouth[0] - L.mw - 8, L.mouth[0] + L.mw + 8];
  const ys = [...L.eyes.map(e => e[1] - L.er[1] - 22), L.mouth[1] + 24];
  return { x0: Math.floor(Math.min(...xs)), x1: Math.ceil(Math.max(...xs)), y0: Math.floor(Math.min(...ys)), y1: Math.ceil(Math.max(...ys)) };
}

function skinAt(img, x, y) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const i = ((Math.round(y) + dy) * img.w + Math.round(x) + dx) * 4;
    if (img.data[i + 3] > 200) { r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
  }
  return n ? `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})` : '#f1b887';
}

function drop(x, y, s = 1) {
  return `<path d="M${x} ${y - 9 * s} Q${x - 6 * s} ${y} ${x} ${y + 5 * s} Q${x + 6 * s} ${y} ${x} ${y - 9 * s}Z" fill="#7dd3fc" stroke="#38a3d8" stroke-width="1"/>`;
}

function svgEkspresi(nama, L, skin) {
  const [rx, ry] = L.er;
  const [mx, my] = L.mouth;
  const eyes = L.eyes;
  const side = eyes.length === 1;
  const cover = (e, k = 1) => `<ellipse cx="${e[0]}" cy="${e[1]}" rx="${rx * 1.18 * k}" ry="${ry * 1.2 * k}" fill="${skin}"/>`;
  const coverMouth = `<ellipse cx="${mx}" cy="${my + 2}" rx="${L.mw + 9}" ry="16" fill="${skin}"/>`;
  const closed = e => `<path d="M${e[0] - rx} ${e[1] + ry * 0.2} Q${e[0]} ${e[1] + ry * 0.75} ${e[0] + rx} ${e[1] + ry * 0.2}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`;
  const happy = e => `<path d="M${e[0] - rx} ${e[1] + 4} Q${e[0]} ${e[1] - ry * 0.95} ${e[0] + rx} ${e[1] + 4}" fill="none" stroke="${LINE}" stroke-width="3.4" stroke-linecap="round"/>`;
  // alis: tanda arah inner (sisi hidung). Mata kiri layar: inner di kanan; mata kanan layar: inner di kiri.
  const brow = (e, idx, mode) => {
    const inner = side ? 1 : idx === 0 ? 1 : -1;
    const o = -inner;
    const x1 = e[0] + o * (rx + 2), x2 = e[0] + inner * (rx * 0.9);
    const y = e[1] - ry - 8;
    const dy = mode === 'down' ? [-5, 4] : mode === 'worried' ? [4, -6] : mode === 'raised' ? [-1, -1] : [0, 0];
    if (mode === 'raised') return `<path d="M${x1} ${y - 3} Q${e[0]} ${y - 11} ${x2} ${y - 3}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`;
    return `<path d="M${x1} ${y + dy[0]} L${x2} ${y + dy[1]}" stroke="${LINE}" stroke-width="3.6" stroke-linecap="round"/>`;
  };
  const brows = mode => eyes.map((e, i) => brow(e, i, mode)).join('');
  const openSmile = `${coverMouth}<path d="M${mx - L.mw} ${my - 4} Q${mx} ${my + 19} ${mx + L.mw} ${my - 4} Q${mx} ${my - 1} ${mx - L.mw} ${my - 4}Z" fill="${MOUTH_IN}" stroke="${LINE}" stroke-width="1.6"/><ellipse cx="${mx}" cy="${my + 8}" rx="${L.mw * 0.45}" ry="4" fill="${TONGUE}"/>`;
  const blush = eyes.map(e => `<ellipse cx="${e[0] + (side ? 4 : 0)}" cy="${e[1] + ry + 9}" rx="${rx * 0.7}" ry="4.5" fill="rgba(255,105,120,0.5)"/>`).join('');
  const sparkle = e => `<path d="M${e[0] - 4} ${e[1] - 4} l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z" fill="#fff"/>`;
  switch (nama) {
    case 'kedip':
      return eyes.map(e => cover(e) + closed(e)).join('');
    case 'fokus':
      return `${brows('down')}${coverMouth}<path d="M${mx - L.mw * 0.7} ${my + 1} Q${mx} ${my + 5} ${mx + L.mw * 0.7} ${my - 2}" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'semangat':
      return `${brows('down')}${openSmile}`;
    case 'terkejut':
      return `${brows('raised')}${coverMouth}<ellipse cx="${mx}" cy="${my + 4}" rx="${L.mw * 0.42}" ry="10" fill="${MOUTH_IN}" stroke="${LINE}" stroke-width="2"/><ellipse cx="${mx}" cy="${my + 9}" rx="${L.mw * 0.24}" ry="4" fill="${TONGUE}"/>${drop(eyes[eyes.length - 1][0] + rx + 4, eyes[0][1] - ry - 4)}`;
    case 'antusias':
      return `${blush}${eyes.map(sparkle).join('')}${openSmile}`;
    case 'tegang':
      return `${brows('worried')}${coverMouth}<path d="M${mx - L.mw * 0.7} ${my + 3} q${L.mw * 0.18} -5 ${L.mw * 0.35} 0 t${L.mw * 0.35} 0 t${L.mw * 0.35} 0 t${L.mw * 0.35} 0" fill="none" stroke="${LINE}" stroke-width="2.8" stroke-linecap="round"/>${drop(eyes[eyes.length - 1][0] + rx + 6, eyes[0][1] - ry + 2, 0.9)}`;
    case 'gembira':
      return `${eyes.map(e => cover(e) + happy(e)).join('')}${blush}${openSmile}`;
    case 'kecewa':
      return `${brows('worried')}${coverMouth}<path d="M${mx - L.mw * 0.55} ${my + 6} Q${mx} ${my - 4} ${mx + L.mw * 0.55} ${my + 6}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>${drop(eyes[0][0] - 2, eyes[0][1] + ry + 8, 0.8)}`;
    default:
      return '';
  }
}

/**
 * views: peta nama view -> { data, w, h } (RGBA mentah). kotak: fungsi kotak isi. skala: skala sprite.
 * Mengembalikan { berkas, json } dan menulis atlas + json.
 */
export async function buatWajah({ id, dari, views, kotak, skala, FRAME, COLS, ARAH, OUT, root, fs }) {
  const L0 = TITIK[dari];
  const boxes = Object.fromEntries(VIEW_URUT.map(v => [v, boxView(L0[v])]));
  const cellW = Math.max(...VIEW_URUT.map(v => Math.round((boxes[v].x1 - boxes[v].x0) * skala))) + 2;
  const cellH = Math.max(...VIEW_URUT.map(v => Math.round((boxes[v].y1 - boxes[v].y0) * skala))) + 2;
  const atlasW = cellW * EKSPRESI.length;
  const atlasH = cellH * VIEW_URUT.length;
  const comps = [];
  const patchSize = {};
  for (let vi = 0; vi < VIEW_URUT.length; vi++) {
    const vname = VIEW_URUT[vi];
    const v = views[vname];
    const L = L0[vname];
    const b = boxes[vname];
    const skin = skinAt(v, L.mouth[0], L.mouth[1] - 14);
    const w = Math.round((b.x1 - b.x0) * skala);
    const h = Math.round((b.y1 - b.y0) * skala);
    patchSize[vname] = { w, h };
    for (let ei = 0; ei < EKSPRESI.length; ei++) {
      const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${v.w}" height="${v.h}">${svgEkspresi(EKSPRESI[ei], L, skin)}</svg>`);
      const base = sharp(v.data, { raw: { width: v.w, height: v.h, channels: 4 } });
      // Lukis di atas gambar asli, lalu pakai alfa asli sebagai topeng agar tidak keluar dari siluet.
      const painted = await base.composite([{ input: svg }]).png().toBuffer();
      const alpha = await sharp(v.data, { raw: { width: v.w, height: v.h, channels: 4 } }).extractChannel(3).png().toBuffer();
      const masked = await sharp(painted).removeAlpha().joinChannel(alpha).png().toBuffer();
      const crop = await sharp(masked).extract({ left: b.x0, top: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
      comps.push({ input: crop, left: ei * cellW, top: vi * cellH });
    }
  }
  const atlasFile = path.join(OUT, `${id}-wajah.webp`);
  await sharp({ create: { width: atlasW, height: atlasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(comps).webp({ quality: 72, alphaQuality: 80, effort: 6 }).toFile(atlasFile);

  // Letak tambalan pada tiap frame 192 px (pusat tambalan, dalam piksel frame) dan apakah dicerminkan.
  const frames = {};
  for (let i = 0; i < ARAH.length; i++) {
    const vname = ARAH[i].view;
    if (!VIEW_URUT.includes(vname)) continue;
    const v = views[vname];
    const k = kotak(v);
    const cw = k.x1 - k.x0;
    const ch = k.y1 - k.y0;
    const w = Math.max(1, Math.round(cw * skala));
    const h = Math.max(1, Math.round(ch * skala));
    const left = Math.round((FRAME - w) / 2);
    const top = FRAME - 6 - h;
    const b = boxes[vname];
    const cxSrc = (b.x0 + b.x1) / 2 - k.x0;
    const cySrc = (b.y0 + b.y1) / 2 - k.y0;
    const flip = !!ARAH[i].flip;
    const fx = left + (flip ? (cw - cxSrc) : cxSrc) * skala;
    const fy = top + cySrc * skala;
    frames[i] = { view: VIEW_URUT.indexOf(vname), flip, x: +fx.toFixed(2), y: +fy.toFixed(2) };
  }
  const json = { ekspresi: EKSPRESI, cellW, cellH, frame: FRAME, frames, patch: patchSize };
  const jsonFile = path.join(OUT, `${id}-wajah.json`);
  fs.writeFileSync(jsonFile, JSON.stringify(json));
  return [
    { berkas: path.relative(root, atlasFile).replaceAll('\\', '/'), keterangan: `Atlas ekspresi wajah ${id} (${EKSPRESI.length} ekspresi x 3 pose)` },
    { berkas: path.relative(root, jsonFile).replaceAll('\\', '/'), keterangan: `Letak tambalan wajah ${id} per frame` },
  ];
}
