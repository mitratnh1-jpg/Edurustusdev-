// Roda berputar mandiri untuk Kart Racing: atlas 8 frame (32x32) dari aset-sumber/roda-kart, pelek disesuaikan warna tiap pembalap.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function hsl2rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/** hue: warna pelek tujuan (derajat); null = pakai warna asli (kuning). */
export async function buatRoda({ id, hue, OUT, root }) {
  const { data, info } = await sharp(path.join(root, 'aset-sumber/roda-kart/wheel-spin.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (hue != null) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 8) continue;
      const [h, s, l] = rgb2hsl(data[i], data[i + 1], data[i + 2]);
      if (s < 0.35 || h < 25 || h > 65) continue; // hanya pelek kuning/oranye; karet dan jari abu-abu tetap
      const [r, g, b] = hsl2rgb(hue, s, l);
      data[i] = r; data[i + 1] = g; data[i + 2] = b;
    }
  }
  const file = path.join(OUT, `${id}-roda.png`);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ palette: true, compressionLevel: 9 }).toFile(file);
  return { berkas: path.relative(root, file).replaceAll('\\', '/'), keterangan: `Atlas roda berputar ${id} (8 frame 32x32)` };
}
