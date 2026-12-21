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

function skinAt(img, x, y) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const i = ((Math.round(y) + dy) * img.w + Math.round(x) + dx) * 4;
    if (img.data[i + 3] > 200) { r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
  }
  return n ? `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})` : '#f1b887';
}

/**
 * Wajah ekspresi digambar lewat kode saat balapan (Phaser Graphics), bukan dibakar ke gambar.
 * Skrip ini hanya menghitung titik mata, mulut, dan warna kulit untuk tiap frame sprite 192 px
 * (sudah memperhitungkan pencerminan), lalu menulis <id>-wajah.json.
 */
export async function buatWajah({ id, dari, views, kotak, skala, FRAME, ARAH, OUT, root, fs }) {
  const L0 = TITIK[dari];
  const hex = c => '#' + c.match(/\d+/g).map(n => Number(n).toString(16).padStart(2, '0')).join('');
  const frames = {};
  for (let i = 0; i < ARAH.length; i++) {
    const vname = ARAH[i].view;
    if (!VIEW_URUT.includes(vname)) continue;
    const v = views[vname];
    const L = L0[vname];
    const k = kotak(v);
    const cw = k.x1 - k.x0;
    const ch = k.y1 - k.y0;
    const w = Math.max(1, Math.round(cw * skala));
    const h = Math.max(1, Math.round(ch * skala));
    const left = Math.round((FRAME - w) / 2);
    const top = FRAME - 6 - h;
    const flip = !!ARAH[i].flip;
    const px = sx => left + (flip ? cw - (sx - k.x0) : sx - k.x0) * skala;
    const py = sy => top + (sy - k.y0) * skala;
    const r1 = n => +n.toFixed(2);
    frames[i] = {
      view: VIEW_URUT.indexOf(vname),
      side: L.eyes.length === 1,
      // Pose sumber menghadap kiri; setelah dicerminkan menghadap kanan.
      facing: flip ? 1 : -1,
      eyes: L.eyes.map(e => [r1(px(e[0])), r1(py(e[1]))]),
      er: [r1(L.er[0] * skala), r1(L.er[1] * skala)],
      mouth: [r1(px(L.mouth[0])), r1(py(L.mouth[1]))],
      mw: r1(L.mw * skala),
      skin: hex(skinAt(v, L.mouth[0], L.mouth[1] - 14)),
    };
  }
  const jsonFile = path.join(OUT, `${id}-wajah.json`);
  fs.writeFileSync(jsonFile, JSON.stringify({ ekspresi: EKSPRESI, frame: FRAME, frames }));
  return [{ berkas: path.relative(root, jsonFile).replaceAll('\\', '/'), keterangan: `Titik wajah ${id} per frame (wajah ekspresi digambar saat balapan)` }];
}
