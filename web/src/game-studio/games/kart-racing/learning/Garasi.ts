export type BagianGarasi = 'lampu' | 'jejak' | 'bendera';

export interface BarangGarasi {
  id: string;
  nama: string;
  tingkat: number;
  warna: number[];
}

export interface PilihanGarasi {
  lampu: string;
  jejak: string;
  bendera: string;
}

export interface TampilanGarasi {
  lampu: number[];
  jejak: number[];
  bendera: BarangGarasi | null;
}

export const GARASI: Record<BagianGarasi, { judul: string; isi: BarangGarasi[] }> = {
  lampu: {
    judul: 'Lampu kolong',
    isi: [
      { id: 'mati', nama: 'Mati', tingkat: 1, warna: [] },
      { id: 'biru', nama: 'Biru laut', tingkat: 1, warna: [0x38bdf8] },
      { id: 'hijau', nama: 'Hijau daun', tingkat: 2, warna: [0x4ade80] },
      { id: 'jingga', nama: 'Jingga senja', tingkat: 3, warna: [0xfb923c] },
      { id: 'ungu', nama: 'Ungu anggrek', tingkat: 5, warna: [0xc084fc] },
      { id: 'pelangi', nama: 'Pelangi', tingkat: 7, warna: [0xf87171, 0xfacc15, 0x4ade80, 0x38bdf8, 0xc084fc] },
    ],
  },
  jejak: {
    judul: 'Jejak turbo',
    isi: [
      { id: 'api', nama: 'Api', tingkat: 1, warna: [0xfb923c, 0xfde047] },
      { id: 'laut', nama: 'Ombak', tingkat: 2, warna: [0x38bdf8, 0xe0f2fe] },
      { id: 'daun', nama: 'Daun', tingkat: 4, warna: [0x4ade80, 0xbef264] },
      { id: 'bunga', nama: 'Kelopak bunga', tingkat: 6, warna: [0xf472b6, 0xfbcfe8] },
    ],
  },
  bendera: {
    judul: 'Bendera',
    isi: [
      { id: 'tanpa', nama: 'Tanpa', tingkat: 1, warna: [] },
      { id: 'merah-putih', nama: 'Merah Putih', tingkat: 1, warna: [0xdc2626, 0xffffff] },
      { id: 'rutu', nama: 'Biru RUTU', tingkat: 3, warna: [0x0369a1, 0x7dd3fc] },
      { id: 'kawung', nama: 'Kawung', tingkat: 5, warna: [0x7c4a2d, 0xf2d9a7] },
      { id: 'finis', nama: 'Kotak finis', tingkat: 6, warna: [0x111827, 0xffffff] },
      { id: 'emas', nama: 'Emas juara', tingkat: 8, warna: [0xeab308, 0xfef08a] },
    ],
  },
};

export const GARASI_BAWAAN: PilihanGarasi = { lampu: 'mati', jejak: 'api', bendera: 'tanpa' };

const KUNCI = 'rutusdev.game-studio.kart-garasi.v1';

export function sahkanGarasi(masukan: unknown, tingkat: number): PilihanGarasi {
  const d = (masukan && typeof masukan === 'object' ? masukan : {}) as Partial<PilihanGarasi>;
  const pilih = (bagian: BagianGarasi): string => {
    const b = GARASI[bagian].isi.find(x => x.id === d[bagian]);
    return b && b.tingkat <= tingkat ? b.id : GARASI_BAWAAN[bagian];
  };
  return { lampu: pilih('lampu'), jejak: pilih('jejak'), bendera: pilih('bendera') };
}

export function bacaGarasi(tingkat: number): PilihanGarasi {
  try {
    return sahkanGarasi(JSON.parse(localStorage.getItem(KUNCI) || 'null'), tingkat);
  } catch {
    return { ...GARASI_BAWAAN };
  }
}

export function simpanGarasi(p: PilihanGarasi): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    return;
  }
}

export function tampilanGarasi(p: PilihanGarasi): TampilanGarasi {
  const cari = (bagian: BagianGarasi) => GARASI[bagian].isi.find(x => x.id === p[bagian]);
  const jejak = cari('jejak')?.warna || [];
  const bendera = cari('bendera');
  return { lampu: cari('lampu')?.warna || [], jejak: jejak.length ? jejak : GARASI.jejak.isi[0].warna, bendera: bendera && bendera.warna.length ? bendera : null };
}

export function barangBaru(dari: number, ke: number): string[] {
  if (ke <= dari) return [];
  return (Object.keys(GARASI) as BagianGarasi[]).flatMap(b => GARASI[b].isi.filter(x => x.tingkat > dari && x.tingkat <= ke).map(x => `${GARASI[b].judul} ${x.nama}`));
}
