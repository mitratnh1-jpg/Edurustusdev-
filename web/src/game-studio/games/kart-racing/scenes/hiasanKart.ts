import type * as Phaser from 'phaser';
import type { BarangGarasi } from '../learning/Garasi';
import { worldToScreen } from '../core/isoProjection';

type Gfx = Phaser.GameObjects.Graphics;

export function gambarLampuKolong(g: Gfx, x: number, y: number, skala: number, warna: number[], waktu: number): void {
  const w = warna[Math.floor(waktu * 1.6) % warna.length];
  const denyut = 1 + Math.sin(waktu * 3) * 0.04;
  for (const [lebar, alfa] of [[176, 0.16], [142, 0.26], [108, 0.34]]) {
    g.fillStyle(w, alfa);
    g.fillEllipse(x, y + 2, lebar * skala * denyut, lebar * 0.52 * skala * denyut);
  }
}

export function gambarBendera(atas: Gfx, bawah: Gfx, st: { x: number; y: number; h: number; z: number }, skala: number, b: BarangGarasi, waktu: number): void {
  const mx = Math.cos(st.h);
  const my = Math.sin(st.h);
  const g = mx + my > 0.15 ? bawah : atas;
  const p = worldToScreen(st.x - mx * 34 * skala, st.y - my * 34 * skala, st.z + 16 * skala);
  const depan = worldToScreen(mx, my).sx;
  const arah = Math.abs(depan) < 0.12 ? 1 : -Math.sign(depan);
  const tinggi = 92 * skala;
  const lebar = 46 * skala;
  const kain = 30 * skala;
  g.lineStyle(3.2 * skala, 0xe2e8f0, 1);
  g.lineBetween(p.sx, p.sy, p.sx, p.sy - tinggi);
  const kolom = 6;
  const baris = b.id === 'finis' ? 3 : 2;
  const titik = (c: number, r: number): [number, number] => {
    const u = c / kolom;
    return [p.sx + arah * lebar * u, p.sy - tinggi + (kain * r) / baris + Math.sin(waktu * 9 - u * 4) * 3.4 * skala * u];
  };
  for (let c = 0; c < kolom; c++) {
    for (let r = 0; r < baris; r++) {
      const petak = b.id === 'finis' ? (c + r) % 2 : b.id === 'merah-putih' ? r : b.id === 'rutu' ? (r === 1 ? 1 : 0) : 0;
      g.fillStyle(b.warna[petak], 1);
      const s = [titik(c, r), titik(c + 1, r), titik(c + 1, r + 1), titik(c, r + 1)];
      g.beginPath();
      s.forEach((q, i) => (i === 0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1])));
      g.closePath();
      g.fillPath();
    }
  }
  if (b.id === 'kawung' || b.id === 'emas') {
    g.fillStyle(b.warna[1], 1);
    for (const c of b.id === 'kawung' ? [1, 3, 5] : [3]) {
      const q = titik(c, 1);
      const j = (b.id === 'kawung' ? 5 : 8) * skala;
      if (b.id === 'emas') g.fillCircle(q[0], q[1], j);
      else for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillEllipse(q[0] + dx * j, q[1] + dy * j, dx ? j * 1.7 : j, dx ? j : j * 1.7);
    }
  }
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(p.sx, p.sy - tinggi, 3 * skala);
}
