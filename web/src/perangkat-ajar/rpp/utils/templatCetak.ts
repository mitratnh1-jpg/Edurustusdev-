export type TemplatCetak = 'standar' | 'dinas' | 'bingkai' | 'pita' | 'ringkas' | 'nusantara';

export interface InfoTemplat {
  id: TemplatCetak;
  nama: string;
  ket: string;
}

export const TEMPLAT_CETAK: InfoTemplat[] = [
  { id: 'standar', nama: 'Standar', ket: 'Tampilan bawaan dengan kotak judul berwarna.' },
  { id: 'dinas', nama: 'Dinas', ket: 'Gaya surat resmi dengan garis hitam. Paling aman untuk difotokopi.' },
  { id: 'bingkai', nama: 'Bingkai', ket: 'Bingkai ganda di setiap halaman dan judul di tengah.' },
  { id: 'pita', nama: 'Pita', ket: 'Blok judul dan pita berwarna di setiap bagian. Cocok untuk printer warna.' },
  { id: 'ringkas', nama: 'Ringkas', ket: 'Garis tipis tanpa blok warna. Paling hemat tinta.' },
  { id: 'nusantara', nama: 'Nusantara', ket: 'Hiasan kawung khas batik di judul dan bagian.' },
];

export type WarnaCetak = 'bawaan' | 'biru' | 'toska' | 'hijau' | 'jingga' | 'merah' | 'merah-muda' | 'ungu' | 'cokelat' | 'abu-abu';

export interface PaletCetak {
  tegas: string;
  utama: string;
  muda: string;
  lembut: string;
  aksen: string;
}

export interface InfoWarna {
  id: WarnaCetak;
  nama: string;
  ket: string;
  palet: PaletCetak | null;
}

export const WARNA_CETAK: InfoWarna[] = [
  { id: 'bawaan', nama: 'Bawaan', ket: 'Memakai warna asli tiap templat.', palet: null },
  { id: 'biru', nama: 'Biru', ket: 'Biru laut yang sejuk.', palet: { tegas: '#0c4a6e', utama: '#0369a1', muda: '#bae3f8', lembut: '#ecf7fd', aksen: '#ffc400' } },
  { id: 'toska', nama: 'Toska', ket: 'Segar dan tetap tenang.', palet: { tegas: '#134e4a', utama: '#0f766e', muda: '#b8e8e1', lembut: '#ecf9f7', aksen: '#fb923c' } },
  { id: 'hijau', nama: 'Hijau', ket: 'Cocok untuk madrasah atau tema alam.', palet: { tegas: '#14532d', utama: '#15803d', muda: '#c3ebcf', lembut: '#eefaf1', aksen: '#facc15' } },
  { id: 'jingga', nama: 'Jingga', ket: 'Hangat dan mudah dikenali.', palet: { tegas: '#7c2d12', utama: '#c2410c', muda: '#fed7aa', lembut: '#fff4e8', aksen: '#1d4ed8' } },
  { id: 'merah', nama: 'Merah', ket: 'Senada dengan seragam SD.', palet: { tegas: '#7f1d1d', utama: '#b91c1c', muda: '#fbcfcf', lembut: '#fdf0f0', aksen: '#ffc400' } },
  { id: 'merah-muda', nama: 'Merah muda', ket: 'Lembut dan ceria.', palet: { tegas: '#831843', utama: '#be185d', muda: '#fbcfe8', lembut: '#fdf1f8', aksen: '#ffc400' } },
  { id: 'ungu', nama: 'Ungu', ket: 'Tegas dan berbeda dari yang lain.', palet: { tegas: '#3b1a78', utama: '#6d28d9', muda: '#ddd6fe', lembut: '#f4f1ff', aksen: '#f9a8d4' } },
  { id: 'cokelat', nama: 'Cokelat', ket: 'Senada dengan seragam Pramuka.', palet: { tegas: '#5b2c0a', utama: '#92400e', muda: '#efd9b4', lembut: '#fdf5e4', aksen: '#ca8a04' } },
  { id: 'abu-abu', nama: 'Abu-abu', ket: 'Senada dengan seragam SMA dan SMK, hasilnya tetap jelas di printer hitam putih.', palet: { tegas: '#1f2937', utama: '#475569', muda: '#dde2ea', lembut: '#f4f6f9', aksen: '#94a3b8' } },
];

export const kawung = (dasar: string, bunga: string): string => {
  const daun = [[6, 6, -45], [18, 6, 45], [6, 18, 45], [18, 18, -45]];
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' fill='${dasar}'/>` +
    `<g fill='${bunga}'>${daun.map(([x, y, r]) => `<ellipse cx='${x}' cy='${y}' rx='2.7' ry='6.2' transform='rotate(${r} ${x} ${y})'/>`).join('')}</g>` +
    `<g fill='${dasar}'>${daun.map(([x, y]) => `<circle cx='${x}' cy='${y}' r='.9'/>`).join('')}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
};

export const gayaWarna = (p: PaletCetak): Record<string, string> => ({
  '--w-tegas': p.tegas,
  '--w-utama': p.utama,
  '--w-muda': p.muda,
  '--w-lembut': p.lembut,
  '--w-aksen': p.aksen,
  '--w-kawung': kawung(p.tegas, p.muda),
});

const KUNCI = 'rpp-generator:v1:templat-cetak';
const KUNCI_WARNA = 'rpp-generator:v1:warna-cetak';

export const templatSah = (v: unknown): TemplatCetak =>
  TEMPLAT_CETAK.find((t) => t.id === v)?.id ?? 'standar';

export const bacaTemplat = (): TemplatCetak => {
  try {
    return templatSah(window.localStorage.getItem(KUNCI));
  } catch {
    return 'standar';
  }
};

export const simpanTemplat = (id: TemplatCetak): void => {
  try {
    window.localStorage.setItem(KUNCI, id);
  } catch {
    return;
  }
};

export const warnaSah = (v: unknown): WarnaCetak =>
  WARNA_CETAK.find((w) => w.id === v)?.id ?? 'bawaan';

export const paletWarna = (id: WarnaCetak): PaletCetak | null =>
  WARNA_CETAK.find((w) => w.id === id)?.palet ?? null;

export const bacaWarna = (): WarnaCetak => {
  try {
    return warnaSah(window.localStorage.getItem(KUNCI_WARNA));
  } catch {
    return 'bawaan';
  }
};

export const simpanWarna = (id: WarnaCetak): void => {
  try {
    window.localStorage.setItem(KUNCI_WARNA, id);
  } catch {
    return;
  }
};
