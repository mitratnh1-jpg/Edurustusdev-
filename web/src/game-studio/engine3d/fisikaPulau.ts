import {
  AKAR_BERINGIN,
  ARCA,
  BERINGIN,
  CANDI,
  CERMIN,
  GUA,
  ISLAND_PLAY_HALF_X,
  ISLAND_PLAY_MAX_Z,
  ISLAND_PLAY_MIN_Z,
  JEMBATAN,
  LAMPU,
  LEBAR_MEDAN,
  PANJANG_MEDAN,
  PRASASTI,
  RUMAH,
  SEGMEN_X,
  SEGMEN_Z,
  STALAGMIT,
  STUPA,
  SUMUR,
  TEBING,
  TUAS,
  ULASAN,
  DINDING_CERUK,
  UNDAK_TEBING,
  WARGA,
  groundHeightAt,
  islandHalfWidthAtZ,
  type IslandLayout,
  type JenisTanaman,
} from './islandWorld';

export const LANGKAH_FISIKA = 1 / 60;
export const JARI_KAPSUL = 0.4;
export const TINGGI_KAPSUL = 1.85;
export const TINGGI_LANGKAH = 0.4;
const GRAVITASI = 19.5;
const PENGALI_JATUH = 1.3;
const LAJU_JATUH_MAKS = 18;
const LERENG_MAKS = Math.cos((50 * Math.PI) / 180);
const TOLERANSI_LOMPAT = 0.1;
const SIMPAN_LOMPAT = 0.14;
const PERCEPATAN = 34;
const PERLAMBATAN = 42;

export type Permukaan = 'pasir' | 'rumput' | 'tanah' | 'batu' | 'kayu';

export interface Tabung {
  bentuk: 'tabung';
  x: number;
  z: number;
  r: number;
  bawah: number;
  atas: number;
  bahan: Permukaan;
  tipis?: boolean;
}

export interface Balok {
  bentuk: 'balok';
  x: number;
  z: number;
  hx: number;
  hz: number;
  sudut: number;
  bawah: number;
  atas: number;
  bahan: Permukaan;
  tipis?: boolean;
}

export interface PetaTinggi {
  jari: number;
  cincin: number;
  sektor: number;
  nilai: Float32Array;
}

export interface Batu {
  bentuk: 'batu';
  x: number;
  z: number;
  r: number;
  skala: number;
  sudut: number;
  dasar: number;
  bawah: number;
  atas: number;
  peta: PetaTinggi;
  bahan: Permukaan;
}

export type Benda = Tabung | Balok | Batu;

export interface Peti {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  sisi: number;
  awal: { x: number; z: number };
}

export interface PintuFisik {
  zona: number;
  z: number;
  dasar: number;
  lebar: number;
  setengah: number;
  buka: number;
}

export interface DuniaFisik {
  benda: Benda[];
  sel: Map<number, Benda[]>;
  peti: Peti[];
  pintu: PintuFisik[];
  jembatan: Balok;
}

export type FaseLompat = 'pijak' | 'naik' | 'turun' | 'mendarat';

export interface Penjelajah {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pijak: boolean;
  fase: FaseLompat;
  sejakPijak: number;
  mintaLompat: number;
  pulih: number;
  hentakan: number;
  dorong: number;
  permukaan: Permukaan;
}

const UKURAN_SEL = 3;
const kunciSel = (cx: number, cz: number) => (cx + 64) * 256 + (cz + 64);

let petakMedan: Float32Array | null = null;

function titikMedan(ix: number, iz: number): number {
  if (!petakMedan) {
    petakMedan = new Float32Array((SEGMEN_X + 1) * (SEGMEN_Z + 1));
    for (let j = 0; j <= SEGMEN_Z; j++) {
      for (let i = 0; i <= SEGMEN_X; i++) {
        petakMedan[j * (SEGMEN_X + 1) + i] = groundHeightAt((i / SEGMEN_X - 0.5) * LEBAR_MEDAN, (j / SEGMEN_Z - 0.5) * PANJANG_MEDAN);
      }
    }
  }
  return petakMedan[iz * (SEGMEN_X + 1) + ix];
}

export function tinggiMedan(x: number, z: number): number {
  const u = Math.max(0, Math.min(SEGMEN_X - 1e-6, (x / LEBAR_MEDAN + 0.5) * SEGMEN_X));
  const v = Math.max(0, Math.min(SEGMEN_Z - 1e-6, (z / PANJANG_MEDAN + 0.5) * SEGMEN_Z));
  const ix = Math.floor(u);
  const iz = Math.floor(v);
  const fx = u - ix;
  const fz = v - iz;
  const a = titikMedan(ix, iz);
  const b = titikMedan(ix, iz + 1);
  const c = titikMedan(ix + 1, iz + 1);
  const d = titikMedan(ix + 1, iz);
  if (fx + fz <= 1) return a + (d - a) * fx + (b - a) * fz;
  return c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
}

export function petaTinggiDariSegitiga(titik: ArrayLike<number>, indeks: ArrayLike<number>, jari: number, cincin = 26, sektor = 48): PetaTinggi {
  const nilai = new Float32Array((cincin + 1) * sektor).fill(-1);
  for (let t = 0; t < indeks.length; t += 3) {
    const [a, b, c] = [indeks[t] * 3, indeks[t + 1] * 3, indeks[t + 2] * 3];
    const ax = titik[a], ay = titik[a + 1], az = titik[a + 2];
    const bx = titik[b], by = titik[b + 1], bz = titik[b + 2];
    const cx = titik[c], cy = titik[c + 1], cz = titik[c + 2];
    const luas = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(luas) < 1e-9) continue;
    const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx);
    const minZ = Math.min(az, bz, cz), maxZ = Math.max(az, bz, cz);
    for (let i = 0; i <= cincin; i++) {
      const p = (i / cincin) * jari;
      for (let s = 0; s < sektor; s++) {
        const sudut = (s / sektor) * Math.PI * 2;
        const x = Math.cos(sudut) * p;
        const z = Math.sin(sudut) * p;
        if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / luas;
        const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / luas;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = u * ay + v * by + (1 - u - v) * cy;
        const n = i * sektor + s;
        if (y > nilai[n]) nilai[n] = y;
      }
    }
  }
  return { jari, cincin, sektor, nilai };
}

function sampelPeta(p: PetaTinggi, jarak: number, sudut: number): number {
  if (jarak >= p.jari) return -1;
  const i = (jarak / p.jari) * p.cincin;
  const i0 = Math.floor(i);
  const i1 = Math.min(p.cincin, i0 + 1);
  const s = (((sudut / (Math.PI * 2)) % 1) + 1) % 1 * p.sektor;
  const s0 = Math.floor(s) % p.sektor;
  const s1 = (s0 + 1) % p.sektor;
  const fi = i - i0;
  const fs = s - Math.floor(s);
  const n = p.nilai;
  const dalam = n[i0 * p.sektor + s0] * (1 - fs) + n[i0 * p.sektor + s1] * fs;
  const luar = n[i1 * p.sektor + s0] * (1 - fs) + n[i1 * p.sektor + s1] * fs;
  return dalam * (1 - fi) + luar * fi;
}

export function tinggiBatu(b: Batu, x: number, z: number): number {
  const dx = x - b.x;
  const dz = z - b.z;
  const h = sampelPeta(b.peta, Math.hypot(dx, dz) / b.skala, Math.atan2(dz, dx) + b.sudut);
  return h <= 0 ? -Infinity : b.dasar + h * b.skala;
}

function jariBatu(b: Batu, sudutDunia: number, tinggi: number): number {
  const batas = (tinggi - b.dasar) / b.skala;
  const p = b.peta;
  const sudut = sudutDunia + b.sudut;
  for (let i = p.cincin; i >= 0; i--) {
    const jarak = (i / p.cincin) * p.jari;
    if (sampelPeta(p, Math.min(jarak, p.jari - 1e-4), sudut) > Math.max(0.02, batas)) return Math.min(p.jari, jarak + p.jari / p.cincin * 0.5) * b.skala;
  }
  return 0;
}

function atasBenda(b: Benda, x: number, z: number, kelonggaran: number): number {
  if (b.bentuk === 'batu') return tinggiBatu(b, x, z);
  if (b.bentuk === 'tabung') return Math.hypot(x - b.x, z - b.z) <= b.r + kelonggaran ? b.atas : -Infinity;
  const c = Math.cos(b.sudut);
  const s = Math.sin(b.sudut);
  const lx = (x - b.x) * c - (z - b.z) * s;
  const lz = (x - b.x) * s + (z - b.z) * c;
  return Math.abs(lx) <= b.hx + kelonggaran && Math.abs(lz) <= b.hz + kelonggaran ? b.atas : -Infinity;
}

function daftarkan(d: DuniaFisik, b: Benda): void {
  d.benda.push(b);
  const jari = b.bentuk === 'balok' ? Math.hypot(b.hx, b.hz) : b.r;
  const tepi = jari + JARI_KAPSUL + 0.3;
  for (let cx = Math.floor((b.x - tepi) / UKURAN_SEL); cx <= Math.floor((b.x + tepi) / UKURAN_SEL); cx++) {
    for (let cz = Math.floor((b.z - tepi) / UKURAN_SEL); cz <= Math.floor((b.z + tepi) / UKURAN_SEL); cz++) {
      const k = kunciSel(cx, cz);
      const isi = d.sel.get(k);
      if (isi) isi.push(b);
      else d.sel.set(k, [b]);
    }
  }
}

const KOSONG: Benda[] = [];
export function bendaDekat(d: DuniaFisik, x: number, z: number): Benda[] {
  return d.sel.get(kunciSel(Math.floor(x / UKURAN_SEL), Math.floor(z / UKURAN_SEL))) || KOSONG;
}

export function lengkungBatang(t: number): { x: number; y: number } {
  const p = [[0, 0], [0.1, 1.4], [0.45, 2.8], [0.85, 3.95]];
  const y = t * 3.95;
  for (let i = 0; i < 3; i++) {
    if (y <= p[i + 1][1]) {
      const f = (y - p[i][1]) / (p[i + 1][1] - p[i][1]);
      return { x: p[i][0] + (p[i + 1][0] - p[i][0]) * f, y };
    }
  }
  return { x: p[3][0], y: p[3][1] };
}

export const PETI_AWAL = [
  { x: -2.6, z: 55.6, sisi: 0.86 },
  { x: -4, z: 30.4, sisi: 0.92 },
  { x: 4.6, z: 29, sisi: 0.92 },
];

export const DERMAGA = { hx: 1.6, awal: 62.62, akhir: 70.05, atas: 0.3 };

const BATANG: Partial<Record<JenisTanaman, { r: number; t: number }>> = {
  pohon: { r: 0.46, t: 5.2 },
  bambu: { r: 0.78, t: 5.4 },
  pisang: { r: 0.26, t: 2.4 },
  kamboja: { r: 0.27, t: 1.9 },
  mangrove: { r: 0.62, t: 2.2 },
};

export const RUMAH_BENTUK = { dekHx: 2.4, dekHz: 2.6, dek: 0.8, badanHx: 2.05, badanHz: 1.65, badanZ: -0.7, atap: 3.2 };
export function titikRumah(r: { x: number; z: number; rot: number }, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(r.rot);
  const s = Math.sin(r.rot);
  return { x: r.x + lx * c + lz * s, z: r.z - lx * s + lz * c };
}

function daftarkanLingkungan(d: DuniaFisik, layout: IslandLayout): void {
  const tabung = (p: { x: number; z: number }, r: number, tinggi: number, bahan: Permukaan, tipis = true, dalam = 0.5) => {
    const dasar = groundHeightAt(p.x, p.z);
    daftarkan(d, { bentuk: 'tabung', x: p.x, z: p.z, r, bawah: dasar - dalam, atas: dasar + tinggi, bahan, tipis });
  };
  for (const t of layout.tanaman) {
    const b = BATANG[t.jenis];
    if (b) tabung(t, b.r * t.skala, b.t * t.skala, 'kayu');
  }
  for (const r of RUMAH) {
    const dasar = groundHeightAt(r.x, r.z);
    const b = RUMAH_BENTUK;
    const balok = (lz: number, hx: number, hz: number, bawah: number, atas: number) => {
      const p = titikRumah(r, 0, lz);
      daftarkan(d, { bentuk: 'balok', x: p.x, z: p.z, hx, hz, sudut: r.rot, bawah: dasar + bawah, atas: dasar + atas, bahan: 'kayu' });
    };
    balok(0, b.dekHx, b.dekHz, -0.4, b.dek);
    balok(b.dekHz + 0.28, 0.7, 0.28, -0.4, 0.4);
    balok(b.badanZ, b.badanHx, b.badanHz, b.dek, b.atap);
    balok(-0.35, b.dekHx + 0.2, b.dekHz - 0.2, b.atap, b.atap + 1.5);
  }
  tabung(SUMUR, 0.95, 3.1, 'batu', false);
  tabung(BERINGIN, 1.5, 7, 'kayu', false);
  for (const a of AKAR_BERINGIN) tabung(a, 0.24, 5, 'kayu');
  for (const s of STALAGMIT) tabung(s, s.r, s.t * 0.8, 'batu');
  for (const a of ARCA) {
    tabung(a, 0.82, 0.5, 'batu', false);
    tabung(a, 0.5, 2.4, 'batu');
  }
  for (const c of [...CERMIN, LAMPU]) tabung(c, 0.55, 2.6, 'batu');
  for (const t of TUAS) tabung(t, 0.42, 0.9, 'kayu');
  for (const w of WARGA) tabung(w, 0.42, 1.8, 'tanah');
  for (const u of ULASAN) if (u) tabung(u, 0.6, 1.5, 'batu');
  for (const p of PRASASTI) {
    const dasar = groundHeightAt(p.x, p.z);
    daftarkan(d, { bentuk: 'balok', x: p.x, z: p.z, hx: 0.62, hz: 0.3, sudut: p.rot, bawah: dasar - 0.4, atas: dasar + 1.7, bahan: 'batu' });
  }

  const gz = (GUA.zMin + GUA.zMax) / 2;
  const ghz = (GUA.zMax - GUA.zMin) / 2;
  const lebar = (GUA.luar - GUA.dalam) / 2;
  for (const sx of [-1, 1]) daftarkan(d, { bentuk: 'balok', x: sx * (GUA.dalam + lebar), z: gz, hx: lebar, hz: ghz, sudut: 0, bawah: -1, atas: GUA.atas, bahan: 'batu' });
  daftarkan(d, { bentuk: 'balok', x: 0, z: gz, hx: GUA.dalam, hz: ghz, sudut: 0, bawah: GUA.atap, atas: GUA.atas, bahan: 'batu' });
  daftarkan(d, { bentuk: 'balok', x: TEBING.x, z: TEBING.z, hx: TEBING.hx, hz: TEBING.hz, sudut: 0, bawah: -2, atas: TEBING.atas, bahan: 'batu' });
  daftarkan(d, { bentuk: 'balok', x: UNDAK_TEBING.x, z: UNDAK_TEBING.z, hx: UNDAK_TEBING.hx, hz: UNDAK_TEBING.hz, sudut: 0, bawah: -2, atas: UNDAK_TEBING.atas, bahan: 'batu' });
  for (const t of DINDING_CERUK) daftarkan(d, { bentuk: 'balok', x: t.x, z: t.z, hx: t.hx, hz: t.hz, sudut: 0, bawah: -2, atas: t.atas, bahan: 'batu' });
  daftarkan(d, d.jembatan);

  const dc = groundHeightAt(CANDI.x, CANDI.z);
  for (const t of CANDI.teras) daftarkan(d, { bentuk: 'balok', x: CANDI.x, z: CANDI.z, hx: t.hx, hz: t.hz, sudut: 0, bawah: dc - 1, atas: dc + t.atas, bahan: 'batu' });
  for (const u of STUPA) daftarkan(d, { bentuk: 'tabung', x: u.x, z: u.z, r: 0.36, bawah: dc + u.y - 0.2, atas: dc + u.y + 1, bahan: 'batu', tipis: true });
  const b = CANDI.bilik;
  daftarkan(d, { bentuk: 'balok', x: CANDI.x, z: b.z, hx: b.hx, hz: b.hz, sudut: 0, bawah: dc, atas: dc + b.atas + 1.6, bahan: 'batu' });
  const g = CANDI.tangga;
  for (let i = 0; i < g.jumlah; i++) {
    daftarkan(d, { bentuk: 'balok', x: CANDI.x, z: g.awal - (i + 0.5) * g.dalam, hx: g.hx, hz: g.dalam / 2 + 0.01, sudut: 0, bawah: dc - 1, atas: dc + (i + 1) * g.tinggi, bahan: 'batu' });
  }
}

export function aturJembatan(d: DuniaFisik, naik: number): void {
  d.jembatan.atas = JEMBATAN.atas - (1 - naik) * JEMBATAN.turun;
  d.jembatan.bawah = d.jembatan.atas - 0.3;
}

export function buatDunia(layout: IslandLayout, petaBatu: PetaTinggi): DuniaFisik {
  const d: DuniaFisik = {
    benda: [], sel: new Map(), peti: [], pintu: [],
    jembatan: { bentuk: 'balok', x: JEMBATAN.x, z: JEMBATAN.z, hx: JEMBATAN.hx, hz: JEMBATAN.hz, sudut: 0, bawah: 0, atas: 0, bahan: 'kayu' },
  };
  aturJembatan(d, 0);
  daftarkanLingkungan(d, layout);
  for (const t of layout.trees) {
    const dasar = groundHeightAt(t.x, t.z);
    for (let i = 0; i < 5; i++) {
      const a = lengkungBatang(i / 5);
      const b = lengkungBatang((i + 1) / 5);
      const tengah = ((a.x + b.x) / 2) * t.scale;
      const jari = 0.22 * (1.3 - 0.58 * ((i + 0.5) / 5)) * t.scale + 0.02;
      daftarkan(d, {
        bentuk: 'tabung', x: t.x + Math.cos(t.rot) * tengah, z: t.z - Math.sin(t.rot) * tengah,
        r: jari, bawah: dasar + a.y * t.scale - (i === 0 ? 0.5 : 0), atas: dasar + b.y * t.scale, bahan: 'kayu', tipis: true,
      });
    }
  }
  let puncak = 0;
  for (const n of petaBatu.nilai) puncak = Math.max(puncak, n);
  for (const r of layout.rocks) {
    const dasar = groundHeightAt(r.x, r.z) - 0.08;
    daftarkan(d, {
      bentuk: 'batu', x: r.x, z: r.z, r: petaBatu.jari * r.scale, skala: r.scale, sudut: r.rot, dasar,
      bawah: dasar - 0.5, atas: dasar + puncak * r.scale, peta: petaBatu, bahan: 'batu',
    });
  }
  for (const p of layout.pillars) {
    const dasar = groundHeightAt(p.x, p.z);
    daftarkan(d, { bentuk: 'balok', x: p.x, z: p.z, hx: 0.625 * p.scale, hz: 0.625 * p.scale, sudut: p.rot, bawah: dasar - 0.5, atas: dasar + 0.5 * p.scale, bahan: 'batu' });
    daftarkan(d, { bentuk: 'tabung', x: p.x, z: p.z, r: 0.5 * p.scale, bawah: dasar, atas: dasar + 3.2 * p.scale, bahan: 'batu', tipis: true });
  }
  for (const g of layout.gates) {
    const dasar = groundHeightAt(0, g.z);
    const sisi = g.halfWidth + 0.55;
    for (const sx of [-1, 1]) {
      daftarkan(d, { bentuk: 'tabung', x: sx * sisi, z: g.z, r: 0.98, bawah: dasar - 0.6, atas: dasar + 0.6, bahan: 'batu' });
      daftarkan(d, { bentuk: 'tabung', x: sx * sisi, z: g.z, r: 0.72, bawah: dasar, atas: dasar + 5.3, bahan: 'batu' });
    }
    daftarkan(d, { bentuk: 'balok', x: 0, z: g.z, hx: g.halfWidth + 1.4, hz: 0.7, sudut: 0, bawah: dasar + 3.98, atas: dasar + 5.02, bahan: 'batu', tipis: true });
    d.pintu.push({ zona: g.zoneIndex + 1, z: g.z, dasar, lebar: g.halfWidth - 0.1, setengah: g.halfWidth, buka: 0 });
  }
  for (const c of layout.checkpoints) {
    const dasar = groundHeightAt(c.x, c.z);
    daftarkan(d, { bentuk: 'tabung', x: c.x, z: c.z, r: 1.05, bawah: dasar - 0.4, atas: dasar + 0.34, bahan: 'batu' });
    daftarkan(d, { bentuk: 'tabung', x: c.x, z: c.z, r: 0.46, bawah: dasar, atas: dasar + 2.5, bahan: 'batu', tipis: true });
  }
  const m = layout.lighthousePos;
  const dm = groundHeightAt(m.x, m.z);
  daftarkan(d, { bentuk: 'tabung', x: m.x, z: m.z, r: 2.5, bawah: dm - 0.6, atas: dm + 1.2, bahan: 'batu' });
  daftarkan(d, { bentuk: 'tabung', x: m.x, z: m.z, r: 2.02, bawah: dm, atas: dm + 12, bahan: 'batu' });
  const h = layout.chestPos;
  const dh = groundHeightAt(h.x, h.z);
  daftarkan(d, { bentuk: 'balok', x: h.x, z: h.z, hx: 0.8, hz: 0.56, sudut: 0, bawah: dh - 0.2, atas: dh + 1.2, bahan: 'kayu' });
  daftarkan(d, {
    bentuk: 'balok', x: 0, z: (DERMAGA.awal + DERMAGA.akhir) / 2, hx: DERMAGA.hx, hz: (DERMAGA.akhir - DERMAGA.awal) / 2,
    sudut: 0, bawah: -0.2, atas: DERMAGA.atas, bahan: 'kayu',
  });
  for (const i of [0, 2, 4, 5]) for (const sx of [-1.35, 1.35]) {
    daftarkan(d, { bentuk: 'tabung', x: sx, z: 63.2 + i * 1.25, r: 0.19, bawah: -1.4, atas: 0.88, bahan: 'kayu', tipis: true });
  }
  for (const p of PETI_AWAL) {
    d.peti.push({ x: p.x, y: tinggiMedan(p.x, p.z), z: p.z, vx: 0, vy: 0, vz: 0, sisi: p.sisi, awal: { x: p.x, z: p.z } });
  }
  return d;
}

export function buatPenjelajah(d: DuniaFisik, x: number, z: number): Penjelajah {
  return {
    x, y: pijakan(d, x, z, 2).y, z, vx: 0, vy: 0, vz: 0, pijak: true, fase: 'pijak', sejakPijak: 0, mintaLompat: 0,
    pulih: 0, hentakan: 0, dorong: 0, permukaan: 'pasir',
  };
}

function permukaanMedan(x: number, z: number, y: number): Permukaan {
  if (z > 42 || y < 0.15) return 'pasir';
  if (z < GUA.zMax && z > -36) return 'batu';
  if (Math.abs(x - Math.sin(z * 0.15) * 0.9) < 2) return 'tanah';
  return z < -52 ? 'batu' : 'rumput';
}

const hasilPijak = { y: 0, bahan: 'pasir' as Permukaan };
export function pijakan(d: DuniaFisik, x: number, z: number, batasAtas: number, kelonggaran = 0, abaikan?: Peti): { y: number; bahan: Permukaan } {
  let y = tinggiMedan(x, z);
  let bahan: Permukaan | null = null;
  for (const b of bendaDekat(d, x, z)) {
    const h = atasBenda(b, x, z, b.bentuk === 'tabung' && b.tipis ? 0 : kelonggaran);
    if (h > y && h <= batasAtas) { y = h; bahan = b.bahan; }
  }
  for (const p of d.peti) {
    if (p === abaikan) continue;
    const s = p.sisi / 2 + kelonggaran;
    const h = p.y + p.sisi;
    if (Math.abs(x - p.x) <= s && Math.abs(z - p.z) <= s && h > y && h <= batasAtas) { y = h; bahan = 'kayu'; }
  }
  hasilPijak.y = y;
  hasilPijak.bahan = bahan || permukaanMedan(x, z, y);
  return hasilPijak;
}

export function normalPijakan(d: DuniaFisik, x: number, z: number, y: number, jarak = 0.12): { x: number; y: number; z: number } {
  const batas = y + TINGGI_LANGKAH;
  const naikX = pijakan(d, x + jarak, z, batas).y - pijakan(d, x - jarak, z, batas).y;
  const naikZ = pijakan(d, x, z + jarak, batas).y - pijakan(d, x, z - jarak, batas).y;
  const nx = -naikX / (2 * jarak);
  const nz = -naikZ / (2 * jarak);
  const l = Math.hypot(nx, 1, nz);
  return { x: nx / l, y: 1 / l, z: nz / l };
}

interface Titik { x: number; z: number; }

function keluarKotak(p: Titik, r: number, x: number, z: number, hx: number, hz: number, sudut: number): boolean {
  const c = Math.cos(sudut);
  const s = Math.sin(sudut);
  const lx = (p.x - x) * c - (p.z - z) * s;
  const lz = (p.x - x) * s + (p.z - z) * c;
  const qx = Math.max(-hx, Math.min(hx, lx));
  const qz = Math.max(-hz, Math.min(hz, lz));
  let dx = lx - qx;
  let dz = lz - qz;
  const j = Math.hypot(dx, dz);
  if (j >= r) return false;
  let tx: number;
  let tz: number;
  if (j > 1e-6) {
    tx = qx + (dx / j) * r;
    tz = qz + (dz / j) * r;
  } else {
    dx = hx - Math.abs(lx);
    dz = hz - Math.abs(lz);
    tx = dx < dz ? Math.sign(lx || 1) * (hx + r) : lx;
    tz = dx < dz ? lz : Math.sign(lz || 1) * (hz + r);
  }
  p.x = x + tx * c + tz * s;
  p.z = z - tx * s + tz * c;
  return true;
}

function keluarBenda(p: Titik, r: number, b: Benda, kaki: number, kepala: number): boolean {
  if (kepala <= b.bawah || kaki >= b.atas) return false;
  if (b.bentuk === 'balok') return keluarKotak(p, r, b.x, b.z, b.hx, b.hz, b.sudut);
  let dx = p.x - b.x;
  const dz = p.z - b.z;
  let j = Math.hypot(dx, dz);
  if (b.bentuk === 'batu' && j > b.r + r) return false;
  const jari = b.bentuk === 'tabung' ? b.r : jariBatu(b, Math.atan2(dz, dx), kaki);
  if (jari <= 0 || j >= jari + r) return false;
  if (j < 1e-5) { dx = 1; j = 1; }
  p.x = b.x + (dx / j) * (jari + r);
  p.z = b.z + (dz / j) * (jari + r);
  return true;
}

function daunPintu(g: PintuFisik): [number, number] {
  const geser = g.buka * (g.setengah + 0.3);
  return [-g.lebar / 2 - geser, g.lebar / 2 + geser];
}

function batasDunia(p: Titik, r: number): void {
  if (p.z > ISLAND_PLAY_MAX_Z && Math.abs(p.x) <= DERMAGA.hx) {
    p.z = Math.min(DERMAGA.akhir - r, p.z);
    const tepi = DERMAGA.hx - 0.12;
    p.x = Math.max(-tepi, Math.min(tepi, p.x));
    return;
  }
  p.z = Math.max(ISLAND_PLAY_MIN_Z, Math.min(ISLAND_PLAY_MAX_Z, p.z));
  const hw = Math.min(ISLAND_PLAY_HALF_X, islandHalfWidthAtZ(p.z) - 0.6);
  p.x = Math.max(-hw, Math.min(hw, p.x));
}

function selesaikanTabrakan(d: DuniaFisik, p: Titik, r: number, kaki: number, kepala: number, zLama: number, zonaTerbuka: number, lewati?: Peti): boolean {
  let kena = false;
  for (let ulang = 0; ulang < 4; ulang++) {
    let gerak = false;
    for (const b of bendaDekat(d, p.x, p.z)) if (keluarBenda(p, r, b, kaki, kepala)) gerak = true;
    for (const g of d.pintu) {
      if (Math.abs(p.z - g.z) > 2.4) continue;
      if (g.zona >= zonaTerbuka) {
        const batas = g.z + 0.85;
        if (p.z < batas && zLama > g.z) { p.z = batas; gerak = true; }
      }
      if (kaki < g.dasar + 3.9 && kepala > g.dasar) {
        for (const x of daunPintu(g)) if (keluarKotak(p, r, x, g.z, g.lebar / 2, 0.16, 0)) gerak = true;
      }
    }
    for (const q of d.peti) {
      if (q === lewati || kaki >= q.y + q.sisi || kepala <= q.y) continue;
      if (keluarKotak(p, r, q.x, q.z, q.sisi / 2, q.sisi / 2, 0)) gerak = true;
    }
    if (!gerak) break;
    kena = true;
  }
  batasDunia(p, r);
  for (const g of d.pintu) if (g.zona >= zonaTerbuka && zLama > g.z) p.z = Math.max(p.z, g.z + 0.85);
  return kena;
}

const titikPeti: Titik = { x: 0, z: 0 };
function petiMuat(d: DuniaFisik, q: Peti, x: number, z: number, zona: number): boolean {
  titikPeti.x = x;
  titikPeti.z = z;
  selesaikanTabrakan(d, titikPeti, q.sisi / 2, q.y + 0.14, q.y + q.sisi, q.z, zona, q);
  if (Math.hypot(titikPeti.x - x, titikPeti.z - z) > 1e-4) return false;
  for (const g of d.pintu) if (Math.abs(z - g.z) < 1.6 && Math.abs(x) < g.setengah + 1.6) return false;
  return pijakan(d, x, z, q.y + 0.3, 0, q).y - q.y < 0.28;
}

function langkahPeti(d: DuniaFisik, dt: number, zona: number): void {
  for (const q of d.peti) {
    if (Math.abs(q.vx) + Math.abs(q.vz) > 0.01) {
      const x = q.x + q.vx * dt;
      const z = q.z + q.vz * dt;
      if (petiMuat(d, q, x, q.z, zona)) q.x = x; else q.vx = 0;
      if (petiMuat(d, q, q.x, z, zona)) q.z = z; else q.vz = 0;
      const gesek = Math.exp(-9 * dt);
      q.vx *= gesek;
      q.vz *= gesek;
    } else { q.vx = 0; q.vz = 0; }
    const lantai = pijakan(d, q.x, q.z, q.y + 0.3, 0, q).y;
    if (q.y > lantai + 0.02) {
      q.vy -= GRAVITASI * dt;
      q.y = Math.max(lantai, q.y + q.vy * dt);
    } else { q.y = lantai; q.vy = 0; }
  }
}

export interface Kendali {
  x: number;
  z: number;
  laju: number;
  tenagaLompat: number;
}

const posisi: Titik = { x: 0, z: 0 };
export function langkahPenjelajah(d: DuniaFisik, k: Penjelajah, i: Kendali, zonaTerbuka: number, dt = LANGKAH_FISIKA): void {
  const lembam = k.pulih > 0 && k.hentakan > 0.35 ? 0.55 : 1;
  const tujuanX = i.x * i.laju * lembam;
  const tujuanZ = i.z * i.laju * lembam;
  const ingin = Math.hypot(tujuanX, tujuanZ);
  const kendali = (ingin > 0.05 ? PERCEPATAN : PERLAMBATAN) * (k.pijak ? 1 : 0.45) * dt;
  const sx = tujuanX - k.vx;
  const sz = tujuanZ - k.vz;
  const s = Math.hypot(sx, sz);
  if (s <= kendali) { k.vx = tujuanX; k.vz = tujuanZ; }
  else { k.vx += (sx / s) * kendali; k.vz += (sz / s) * kendali; }

  k.mintaLompat = Math.max(0, k.mintaLompat - dt);
  k.sejakPijak = k.pijak ? 0 : k.sejakPijak + dt;
  if (k.mintaLompat > 0 && k.sejakPijak <= TOLERANSI_LOMPAT && k.vy <= 0.01) {
    k.vy = i.tenagaLompat;
    k.pijak = false;
    k.fase = 'naik';
    k.sejakPijak = 1;
    k.mintaLompat = 0;
    k.pulih = 0;
  }

  let faktorLereng = 1;
  const laju = Math.hypot(k.vx, k.vz);
  if (k.pijak && laju > 0.1) {
    const n = normalPijakan(d, k.x, k.z, k.y);
    const tanjakan = -(n.x * k.vx + n.z * k.vz) / (laju * n.y);
    if (n.y > LERENG_MAKS) faktorLereng = 1 / Math.hypot(1, tanjakan) * (tanjakan > 0 ? 1 - Math.min(0.25, tanjakan * 0.3) : 1);
  }

  posisi.x = k.x + k.vx * dt * faktorLereng;
  posisi.z = k.z + k.vz * dt * faktorLereng;

  k.dorong = Math.max(0, k.dorong - dt * 5);
  const kakiUji = k.y + (k.pijak ? TINGGI_LANGKAH : 0.12);
  if (ingin > 0.5 && k.pijak) {
    for (const q of d.peti) {
      if (k.y >= q.y + q.sisi - 0.05 || k.y + TINGGI_KAPSUL <= q.y) continue;
      const lx = Math.max(-q.sisi / 2, Math.min(q.sisi / 2, posisi.x - q.x));
      const lz = Math.max(-q.sisi / 2, Math.min(q.sisi / 2, posisi.z - q.z));
      if (Math.hypot(posisi.x - q.x - lx, posisi.z - q.z - lz) > JARI_KAPSUL + 0.03) continue;
      const kx = q.x - k.x;
      const kz = q.z - k.z;
      const arahX = Math.abs(kx) > Math.abs(kz);
      const maju = arahX ? Math.sign(kx) * tujuanX : Math.sign(kz) * tujuanZ;
      if (maju < 0.6) continue;
      const v = Math.min(2.6, maju * 0.55);
      if (arahX) q.vx = Math.sign(kx) * v; else q.vz = Math.sign(kz) * v;
      k.dorong = 1;
    }
  }
  const zLama = k.z;
  const xLama = k.x;
  selesaikanTabrakan(d, posisi, JARI_KAPSUL, kakiUji, k.y + TINGGI_KAPSUL, zLama, zonaTerbuka);
  const gx = (posisi.x - k.x) / dt;
  const gz = (posisi.z - k.z) / dt;
  k.x = posisi.x;
  k.z = posisi.z;
  if (Math.hypot(gx, gz) < laju * faktorLereng * 0.98) {
    k.vx += (gx - k.vx) * 0.5;
    k.vz += (gz - k.vz) * 0.5;
  }

  if (k.pijak) {
    let lantai = pijakan(d, k.x, k.z, k.y + TINGGI_LANGKAH + 0.01);
    if (lantai.y < k.y - 0.06) lantai = pijakan(d, k.x, k.z, k.y + TINGGI_LANGKAH + 0.01, 0.14);
    const turunMaks = 0.12 + Math.hypot(k.x - xLama, k.z - zLama) * 1.6;
    if (lantai.y >= k.y - Math.max(turunMaks, 0.38)) {
      k.y = lantai.y;
      k.vy = 0;
      k.permukaan = lantai.bahan;
      const n = normalPijakan(d, k.x, k.z, k.y);
      if (n.y < LERENG_MAKS) {
        k.vx += n.x * 14 * dt;
        k.vz += n.z * 14 * dt;
      }
    } else {
      k.pijak = false;
      k.fase = 'turun';
      k.vy = 0;
    }
  } else {
    k.vy = Math.max(-LAJU_JATUH_MAKS, k.vy - GRAVITASI * (k.vy < 0 ? PENGALI_JATUH : 1) * dt);
    if (k.vy > 0) {
      for (const b of bendaDekat(d, k.x, k.z)) {
        if (b.bentuk === 'balok' && b.bawah > k.y + TINGGI_KAPSUL - 0.3 && b.bawah < k.y + TINGGI_KAPSUL + k.vy * dt && atasBenda(b, k.x, k.z, JARI_KAPSUL) > -1) k.vy = 0;
      }
    }
    const lama = k.y;
    k.y += k.vy * dt;
    if (k.vy < 0) k.fase = 'turun';
    const lantai = pijakan(d, k.x, k.z, lama + 0.13, k.vy < 0 ? 0.1 : 0);
    if (k.vy <= 0 && k.y <= lantai.y) {
      k.hentakan = Math.min(1, Math.max(0, (-k.vy - 3) / 9));
      k.pulih = 0.14 + k.hentakan * 0.24;
      k.y = lantai.y;
      k.vy = 0;
      k.pijak = true;
      k.fase = 'mendarat';
      k.permukaan = lantai.bahan;
    }
  }
  if (k.pulih > 0) {
    k.pulih = Math.max(0, k.pulih - dt);
    if (k.pulih === 0 && k.pijak) k.fase = 'pijak';
  } else if (k.pijak) k.fase = 'pijak';

  langkahPeti(d, dt, zonaTerbuka);
}

export function mintaLompat(k: Penjelajah): void {
  k.mintaLompat = SIMPAN_LOMPAT;
}

export function pulihkanPeti(d: DuniaFisik, hanya?: number[]): void {
  for (const [i, q] of d.peti.entries()) {
    if (hanya && !hanya.includes(i)) continue;
    q.x = q.awal.x;
    q.z = q.awal.z;
    q.y = tinggiMedan(q.x, q.z);
    q.vx = q.vy = q.vz = 0;
  }
}

export function jarakKamera(d: DuniaFisik, ax: number, ay: number, az: number, bx: number, by: number, bz: number, jari = 0.35): number {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const panjang = Math.hypot(dx, dy, dz);
  let t = 1;
  const potong = (x: number, z: number, hx: number, hz: number, sudut: number, bulat: number, bawah: number, atas: number) => {
    let t0 = 0;
    let t1 = t;
    const ys = [bawah - jari, atas + jari];
    if (Math.abs(dy) < 1e-6) { if (ay < ys[0] || ay > ys[1]) return; }
    else {
      const a = (ys[0] - ay) / dy;
      const b = (ys[1] - ay) / dy;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 >= t1) return;
    if (bulat > 0) {
      const r = bulat + jari;
      const ox = ax - x;
      const oz = az - z;
      const A = dx * dx + dz * dz;
      const B = ox * dx + oz * dz;
      const C = ox * ox + oz * oz - r * r;
      const D = B * B - A * C;
      if (A < 1e-9) { if (C > 0) return; }
      else {
        if (D <= 0) return;
        t0 = Math.max(t0, (-B - Math.sqrt(D)) / A);
        t1 = Math.min(t1, (-B + Math.sqrt(D)) / A);
      }
    } else {
      const c = Math.cos(sudut);
      const s = Math.sin(sudut);
      const o = [(ax - x) * c - (az - z) * s, (ax - x) * s + (az - z) * c];
      const v = [dx * c - dz * s, dx * s + dz * c];
      const h = [hx + jari, hz + jari];
      for (let i = 0; i < 2; i++) {
        if (Math.abs(v[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return; continue; }
        const a = (-h[i] - o[i]) / v[i];
        const b = (h[i] - o[i]) / v[i];
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
    }
    if (t0 < t1 && t0 < t) t = Math.max(0, t0);
  };
  for (const b of d.benda) {
    if (b.bentuk === 'balok' && b.tipis) continue;
    if (b.bentuk === 'balok') potong(b.x, b.z, b.hx, b.hz, b.sudut, 0, b.bawah, b.atas);
    else if (b.bentuk === 'batu') potong(b.x, b.z, 0, 0, 0, b.r * 0.62, b.bawah, b.atas);
    else if (!b.tipis) potong(b.x, b.z, 0, 0, 0, b.r, b.bawah, b.atas);
  }
  for (const g of d.pintu) for (const x of daunPintu(g)) potong(x, g.z, g.lebar / 2, 0.16, 0, 0, g.dasar, g.dasar + 3.9);
  const langkah = 12;
  for (let i = 1; i <= langkah; i++) {
    const f = (i / langkah) * t;
    if (ay + dy * f < tinggiMedan(ax + dx * f, az + dz * f) + jari) { t = Math.max(0, f - t / langkah); break; }
  }
  return t * panjang;
}

export function keluarkanKamera(d: DuniaFisik, p: { x: number; y: number; z: number }, jari = 0.3): void {
  for (const b of bendaDekat(d, p.x, p.z)) {
    if (b.bentuk === 'tabung' && b.tipis && p.y > b.bawah - jari && p.y < b.atas + jari) keluarBenda(p, jari, b, p.y, p.y + 0.01);
    if (b.bentuk === 'balok' && b.tipis && p.y > b.bawah - jari && p.y < b.atas + jari && Math.abs(p.x - b.x) < b.hx + jari && Math.abs(p.z - b.z) < b.hz + jari) p.y = b.atas + jari;
  }
  p.y = Math.max(p.y, tinggiMedan(p.x, p.z) + 0.6, 0.35);
}
