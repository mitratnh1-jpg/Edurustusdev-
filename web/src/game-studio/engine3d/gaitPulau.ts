export const PAHA = 0.22;
export const BETIS = 0.24;
export const TINGGI_ANKEL = 0.09;
export const TINGGI_PINGGUL = 0.545;

const halus = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface IramaLangkah {
  bagianTumpu: number;
  siklusPerDetik: number;
  panjangTumpu: number;
  angkat: number;
}

export function iramaLangkah(laju: number): IramaLangkah {
  const lari = halus(1.8, 5.2, laju);
  const bagianTumpu = 0.62 + (0.27 - 0.62) * lari;
  const panjangTumpu = Math.min(laju * 0.45, 0.4 + 0.1 * lari);
  const siklusPerDetik = laju < 0.05 ? 0 : (laju * bagianTumpu) / Math.max(0.05, panjangTumpu);
  return { bagianTumpu, siklusPerDetik, panjangTumpu, angkat: 0.09 + 0.16 * lari };
}

export function posisiKaki(fase: number, irama: IramaLangkah, hasil: { maju: number; naik: number; tumpu: boolean; jinjit: number }): void {
  const f = ((fase % 1) + 1) % 1;
  const setengah = irama.panjangTumpu / 2;
  if (f < irama.bagianTumpu) {
    const u = f / irama.bagianTumpu;
    hasil.maju = setengah - u * irama.panjangTumpu;
    hasil.naik = 0;
    hasil.tumpu = true;
    hasil.jinjit = halus(0.6, 1, u) * 0.5;
    return;
  }
  const u = (f - irama.bagianTumpu) / (1 - irama.bagianTumpu);
  const e = u * u * (3 - 2 * u);
  hasil.maju = -setengah + e * irama.panjangTumpu;
  hasil.naik = Math.sin(Math.PI * Math.pow(u, 0.8)) * irama.angkat;
  hasil.tumpu = false;
  hasil.jinjit = 0.5 * (1 - halus(0, 0.45, u)) - 0.25 * halus(0.6, 1, u) * irama.angkat * 4;
}

export function tekukKaki(dx: number, dy: number, dz: number, hasil: { pinggulX: number; pinggulZ: number; lutut: number; jangkau: boolean }): void {
  const maks = (PAHA + BETIS) * 0.998;
  const asli = Math.hypot(dx, dy, dz);
  const jarak = Math.max(Math.abs(PAHA - BETIS) + 0.12, Math.min(maks, asli));
  const cosLutut = (jarak * jarak - PAHA * PAHA - BETIS * BETIS) / (2 * PAHA * BETIS);
  const lutut = Math.acos(Math.max(-1, Math.min(1, cosLutut)));
  const condong = Math.atan2(BETIS * Math.sin(lutut), PAHA + BETIS * Math.cos(lutut));
  hasil.pinggulZ = Math.atan2(dx, Math.hypot(dy, dz));
  hasil.pinggulX = Math.atan2(-dz, -dy) - condong;
  hasil.lutut = lutut;
  hasil.jangkau = asli <= maks;
}
