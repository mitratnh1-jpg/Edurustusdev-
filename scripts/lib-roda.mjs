import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export function bacaRoda(root) {
  const src = fs.readFileSync(path.join(root, 'web/src/game-studio/games/kart-racing/config/roda.ts'), 'utf8');
  const ambil = nama => {
    const m = src.match(new RegExp(`export const ${nama}[^=]*=\\s*([\\s\\S]*?);\\n`));
    if (!m) throw new Error(`${nama} tidak ditemukan di roda.ts`);
    return new Function(`return (${m[1].replace(/\s+as const/g, '')})`)();
  };
  return { anchor: ambil('RODA_ANCHOR'), sisi: ambil('RODA_FRAME_SISI'), sel: ambil('RODA_SEL'), skala: ambil('RODA_SKALA'), sumber: { id: 'rutu', frame: 4, roda: 0 } };
}

function hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
function rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
async function rataWarna(buf) {
  const { data } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0, hx = 0, hy = 0, ss = 0, vv = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const [h, s, v] = hsv(data[i], data[i + 1], data[i + 2]);
    if (s < 0.12 || v < 0.3) continue;
    n++; hx += Math.cos(h * Math.PI / 180); hy += Math.sin(h * Math.PI / 180); ss += s; vv += v;
  }
  return n ? { h: (Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360, s: ss / n, v: vv / n } : null;
}
async function warnai(buf, dari, ke) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const [h, s, v] = hsv(data[i], data[i + 1], data[i + 2]);
    if (s < 0.3) continue;
    const [r, g, b] = rgb((h - dari.h + ke.h + 360) % 360, Math.min(1, s * ke.s / dari.s), Math.min(1, v * ke.v / dari.v));
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function potongPelek(sheet, FRAME, COLS, fr, [cx, cy, rx, ry], skala, target) {
  const fx = (fr % COLS) * FRAME, fy = Math.floor(fr / COLS) * FRAME;
  const left = Math.floor(fx + cx - rx - 1), top = Math.floor(fy + cy - ry - 1);
  const w = Math.ceil(rx * 2 + 2), h = Math.ceil(ry * 2 + 2);
  const k = target / ry;
  const lebar = Math.round(w * (ry / rx) * skala * k), tinggi = Math.round(h * skala * k);
  const buf = await sharp(sheet).extract({ left, top, width: w, height: h }).resize(lebar, tinggi, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  return { buf, ox: (fx + cx - left) * (ry / rx) * skala * k, oy: (fy + cy - top) * skala * k };
}

async function sel(potong, sel, r) {
  const masker = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sel}" height="${sel}"><defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.5"><stop offset="${(r - 3) / (sel / 2)}" stop-color="#fff"/><stop offset="${(r - 0.5) / (sel / 2)}" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${sel}" height="${sel}" fill="url(#g)"/></svg>`);
  const isi = await sharp({ create: { width: sel, height: sel, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: potong.buf, left: Math.round(sel / 2 - potong.ox), top: Math.round(sel / 2 - potong.oy) }]).png().toBuffer();
  return sharp(isi).composite([{ input: masker, blend: 'dest-in' }]).png().toBuffer();
}

export async function buatRoda({ id, sheet, FRAME, COLS, roda, OUT, root }) {
  const { sel: ukuran, skala, sumber } = roda;
  const potongan = [];
  const lembarSumber = path.join(OUT, `${sumber.id}.webp`);
  const warnaSumber = await rataWarna((await potongPelek(lembarSumber, FRAME, COLS, sumber.frame, roda.anchor[sumber.id][sumber.frame][sumber.roda], skala, roda.anchor[sumber.id][sumber.frame][sumber.roda][3])).buf);
  for (const fr of roda.sisi) {
    for (const a of roda.anchor[id][fr]) {
      const r = a[3] * skala;
      if (id === sumber.id) { potongan.push(await sel(await potongPelek(sheet, FRAME, COLS, fr, a, skala, a[3]), ukuran, r)); continue; }
      const asli = await potongPelek(sheet, FRAME, COLS, fr, a, skala, a[3]);
      const warnaAsli = await rataWarna(asli.buf);
      const pinjam = await potongPelek(lembarSumber, FRAME, COLS, sumber.frame, roda.anchor[sumber.id][sumber.frame][sumber.roda], skala, a[3]);
      if (warnaAsli && warnaSumber) pinjam.buf = await warnai(pinjam.buf, warnaSumber, warnaAsli);
      potongan.push(await sel(pinjam, ukuran, r));
    }
  }
  const file = path.join(OUT, `${id}-roda.png`);
  await sharp({ create: { width: ukuran * potongan.length, height: ukuran, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(potongan.map((input, i) => ({ input, left: i * ukuran, top: 0 })))
    .png({ compressionLevel: 9 }).toFile(file);
  return { berkas: path.relative(root, file).replaceAll('\\', '/'), keterangan: id === sumber.id ? `Pelek ${id} dipotong dari roda asli di sprite pose samping, diputar di dalam game` : `Pelek ${id}: pelek berjari RUTU diwarnai ulang mengikuti warna pelek asli ${id}, dipipihkan sesuai perspektif, diputar di dalam game` };
}
