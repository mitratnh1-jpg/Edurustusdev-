export type TemplatCetak = 'standar' | 'dinas' | 'bingkai' | 'pita' | 'ringkas' | 'nusantara';

export interface InfoTemplat {
  id: TemplatCetak;
  nama: string;
  ket: string;
}

export const TEMPLAT_CETAK: InfoTemplat[] = [
  { id: 'standar', nama: 'Standar', ket: 'Tampilan bawaan dengan kotak judul kuning.' },
  { id: 'dinas', nama: 'Dinas', ket: 'Hitam putih gaya surat resmi. Paling aman untuk difotokopi.' },
  { id: 'bingkai', nama: 'Bingkai', ket: 'Bingkai ganda di setiap halaman dan judul di tengah.' },
  { id: 'pita', nama: 'Pita', ket: 'Judul biru dan pita di setiap bagian. Cocok untuk printer warna.' },
  { id: 'ringkas', nama: 'Ringkas', ket: 'Garis tipis tanpa blok warna. Paling hemat tinta.' },
  { id: 'nusantara', nama: 'Nusantara', ket: 'Hiasan kawung dan warna sogan khas batik.' },
];

const KUNCI = 'rpp-generator:v1:templat-cetak';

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
