import type Phaser from 'phaser';
import type { Emotion } from '../core/Emotion';

/** Titik wajah satu frame sprite (piksel frame 192), dihitung oleh scripts/lib-wajah.mjs. */
export interface TitikWajah {
  view: number;
  side: boolean;
  facing: number;
  eyes: Array<[number, number]>;
  er: [number, number];
  mouth: [number, number];
  mw: number;
  skin: string;
}

const INK = 0x2b1a12;
const PUPIL = 0x1f1410;
const IRIS = 0x5a3320;
const WHITE = 0xffffff;
const MOUTH = 0x7a1d2a;
const TONGUE = 0xe8667a;
const BLUSH = 0xff6f81;
const SWEAT = 0x7dd3fc;

const warna = (hex: string): number => parseInt(hex.slice(1), 16);

/**
 * Menggambar wajah ekspresi vektor di atas sprite. Semua koordinat dalam piksel frame, relatif terhadap titik asal (ox, oy)
 * yang sudah diatur lewat posisi/skala/rotasi Graphics, sehingga tajam pada ukuran apa pun.
 * `emotion` null berarti hanya kedip.
 */
export function gambarWajah(g: Phaser.GameObjects.Graphics, t: TitikWajah, emotion: Emotion | 'kedip', ox: number, oy: number): void {
  const skin = warna(t.skin);
  const [rx, ry] = t.er;
  const mx = t.mouth[0] - ox, my = t.mouth[1] - oy;
  const mw = t.mw;
  const eyes = t.eyes.map(e => [e[0] - ox, e[1] - oy] as [number, number]);
  const inner = (i: number) => (t.side ? -t.facing : i === 0 ? 1 : -1); // arah ke hidung
  const lw = Math.max(1.6, rx * 0.34);
  const mouthCover = emotion !== 'kedip';

  // Tutup mata asli, lalu gambar mata baru dengan garis tebal agar terbaca dari jauh.
  const cover = (e: [number, number], k = 1.3) => { g.fillStyle(skin, 1); g.fillEllipse(e[0], e[1], rx * 2 * k, ry * 2 * k); };
  const eyeOpen = (e: [number, number], size = 1, look = 0, lid = 0) => {
    cover(e);
    g.fillStyle(WHITE, 1); g.fillEllipse(e[0], e[1], rx * 1.9 * size, ry * 1.95 * size);
    g.fillStyle(IRIS, 1); g.fillEllipse(e[0] + look * rx * 0.3, e[1] + ry * 0.08, rx * 1.15 * size, ry * 1.4 * size);
    g.fillStyle(PUPIL, 1); g.fillEllipse(e[0] + look * rx * 0.3, e[1] + ry * 0.08, rx * 0.7 * size, ry * 0.9 * size);
    g.fillStyle(WHITE, 1); g.fillCircle(e[0] + look * rx * 0.3 - rx * 0.28, e[1] - ry * 0.3, Math.max(0.9, rx * 0.26));
    g.lineStyle(lw, INK, 1);
    g.beginPath(); g.arc(e[0], e[1] + ry * 0.1, rx * 0.98 * size, Math.PI * 1.08, Math.PI * 1.92); g.strokePath();
    if (lid > 0) { g.fillStyle(skin, 1); g.fillRect(e[0] - rx * 1.05, e[1] - ry * 1.05, rx * 2.1, ry * (0.35 + lid)); g.lineStyle(lw, INK, 1); g.lineBetween(e[0] - rx, e[1] - ry * 0.7 + ry * lid, e[0] + rx, e[1] - ry * 0.7 + ry * lid); }
  };
  const eyeClosed = (e: [number, number]) => { cover(e); g.lineStyle(lw * 1.2, INK, 1); g.beginPath(); g.arc(e[0], e[1] - ry * 0.25, rx * 0.9, Math.PI * 0.12, Math.PI * 0.88); g.strokePath(); };
  const eyeHappy = (e: [number, number]) => { cover(e); g.lineStyle(lw * 1.25, INK, 1); g.beginPath(); g.arc(e[0], e[1] + ry * 0.45, rx * 0.95, Math.PI * 1.12, Math.PI * 1.88); g.strokePath(); };
  const brow = (e: [number, number], i: number, kind: 'down' | 'worried' | 'raised' | 'flat') => {
    const d = inner(i);
    const y = e[1] - ry * 1.5;
    const xo = e[0] - d * rx * 1.15, xi = e[0] + d * rx * 0.95;
    g.lineStyle(lw * 1.35, INK, 1);
    if (kind === 'raised') { g.beginPath(); g.arc(e[0], y + ry * 0.9, rx * 1.1, Math.PI * 1.15, Math.PI * 1.85); g.strokePath(); return; }
    const [a, b] = kind === 'down' ? [-ry * 0.55, ry * 0.45] : kind === 'worried' ? [ry * 0.45, -ry * 0.6] : [0, 0];
    g.lineBetween(xo, y + a, xi, y + b);
  };
  const eyeAll = (fn: (e: [number, number], i: number) => void) => eyes.forEach((e, i) => fn(e, i));
  const blush = () => eyes.forEach(e => { g.fillStyle(BLUSH, 0.5); g.fillEllipse(e[0] + (t.side ? t.facing * rx * 0.3 : 0), e[1] + ry * 1.9, rx * 1.4, ry * 0.7); });
  const drop = (x: number, y: number, s = 1) => { g.fillStyle(SWEAT, 1); g.fillTriangle(x, y - ry * 1.1 * s, x - rx * 0.5 * s, y + ry * 0.1 * s, x + rx * 0.5 * s, y + ry * 0.1 * s); g.fillCircle(x, y + ry * 0.2 * s, rx * 0.5 * s); g.lineStyle(1, 0x38a3d8, 1); g.strokeCircle(x, y + ry * 0.2 * s, rx * 0.5 * s); };
  const mouthCoverDraw = () => { g.fillStyle(skin, 1); g.fillEllipse(mx, my + 1, (mw + 5) * 2.1, ry * 1.9); };
  const mouthOpen = (wide = 1, tall = 1) => {
    mouthCoverDraw();
    const w = mw * wide, hgt = ry * 1.1 * tall;
    g.fillStyle(MOUTH, 1); g.beginPath(); g.moveTo(mx - w, my - hgt * 0.35); g.lineTo(mx + w, my - hgt * 0.35);
    for (let a = 0; a <= 10; a++) { const th = (a / 10) * Math.PI; g.lineTo(mx + w * Math.cos(th), my - hgt * 0.35 + hgt * 1.6 * Math.sin(th)); }
    g.closePath(); g.fillPath();
    g.fillStyle(TONGUE, 1); g.fillEllipse(mx, my + hgt * 0.8, w * 0.8, hgt * 0.6);
    g.lineStyle(lw * 0.8, INK, 1); g.lineBetween(mx - w, my - hgt * 0.35, mx + w, my - hgt * 0.35);
  };
  const mouthLine = (curve: number, w = 0.75) => {
    mouthCoverDraw(); g.lineStyle(lw * 1.1, INK, 1);
    g.beginPath(); g.moveTo(mx - mw * w, my + curve * ry * 0.5);
    for (let a = 1; a <= 8; a++) { const u = a / 8; g.lineTo(mx - mw * w + 2 * mw * w * u, my + curve * ry * 0.5 - curve * ry * Math.sin(u * Math.PI)); }
    g.strokePath();
  };

  switch (emotion) {
    case 'kedip': eyeAll(eyeClosed); return;
    case 'fokus':
      eyeAll((e, i) => { eyeOpen(e, 1, t.facing * 0.5, 0.45); brow(e, i, 'down'); });
      mouthCoverDraw(); g.lineStyle(lw * 1.1, INK, 1); g.lineBetween(mx - mw * 0.7, my + ry * 0.2, mx + mw * 0.7, my - ry * 0.1); return;
    case 'semangat':
      eyeAll((e, i) => { eyeOpen(e, 1.05, t.facing * 0.3); brow(e, i, 'down'); });
      mouthOpen(0.95, 1); return;
    case 'terkejut':
      eyeAll((e, i) => { eyeOpen(e, 1.2); g.fillStyle(WHITE, 1); brow(e, i, 'raised'); });
      mouthCoverDraw(); g.fillStyle(MOUTH, 1); g.fillEllipse(mx, my + ry * 0.35, mw * 0.8, ry * 1.8); g.fillStyle(TONGUE, 1); g.fillEllipse(mx, my + ry * 0.9, mw * 0.5, ry * 0.6); g.lineStyle(lw * 0.8, INK, 1); g.strokeEllipse(mx, my + ry * 0.35, mw * 0.8, ry * 1.8);
      drop(eyes[eyes.length - 1][0] + rx * 1.6, eyes[0][1] - ry * 0.4); return;
    case 'antusias':
      eyeAll(e => { eyeOpen(e, 1.15); g.fillStyle(WHITE, 1); g.fillCircle(e[0] + rx * 0.3, e[1] + ry * 0.35, Math.max(0.8, rx * 0.2)); });
      blush(); mouthOpen(1.05, 1.1); return;
    case 'tegang':
      eyeAll((e, i) => { eyeOpen(e, 0.95, -t.facing * 1.2); brow(e, i, 'worried'); });
      mouthCoverDraw(); g.lineStyle(lw, INK, 1); g.beginPath(); g.moveTo(mx - mw * 0.7, my + ry * 0.1);
      for (let a = 1; a <= 14; a++) { const u = a / 14; g.lineTo(mx - mw * 0.7 + mw * 1.4 * u, my + ry * 0.1 + Math.sin(u * Math.PI * 3) * ry * 0.35); }
      g.strokePath(); drop(eyes[eyes.length - 1][0] + rx * 1.7, eyes[0][1] - ry * 0.2, 0.9); return;
    case 'gembira':
      eyeAll(eyeHappy); blush(); mouthOpen(1.1, 1.2); return;
    case 'kecewa':
      eyeAll((e, i) => { eyeOpen(e, 1, 0, 0.3); brow(e, i, 'worried'); });
      mouthLine(-1.2, 0.6); drop(eyes[0][0] - rx * 0.3, eyes[0][1] + ry * 1.5, 0.8); void mouthCover; return;
    default: return;
  }
}
