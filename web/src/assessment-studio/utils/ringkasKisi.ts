import type { DataMasterItem } from '../types';

const dua = (n: number): string => String(n).padStart(2, '0');

export function rentang(nomor: number[]): string {
  const keluar: string[] = [];
  [...nomor].sort((a, b) => a - b).forEach((n, i, semua) => {
    if (i > 0 && n === semua[i - 1] + 1) return;
    let akhir = n;
    while (semua.includes(akhir + 1)) akhir++;
    keluar.push(akhir > n ? `${dua(n)} - ${dua(akhir)}` : dua(n));
  });
  return keluar.join(', ');
}

type Baris = { teks: string; nomor: string };

function kumpulkan(baris: DataMasterItem[], ambil: (m: DataMasterItem) => string): Baris[] {
  const peta = new Map<string, number[]>();
  baris.forEach((m) => {
    const t = (ambil(m) || '').trim();
    if (t) peta.set(t, [...(peta.get(t) || []), m.no]);
  });
  return [...peta].map(([teks, nomor]) => ({ teks, nomor: rentang(nomor) }));
}

export function ringkasKisi(master: DataMasterItem[]) {
  const kelompok: DataMasterItem[][] = [];
  [...master].sort((a, b) => a.no - b.no).forEach((m) => {
    const akhir = kelompok[kelompok.length - 1];
    const lama = akhir?.[0];
    if (lama && lama.materi === m.materi && lama.elemen === m.elemen) akhir.push(m);
    else kelompok.push([m]);
  });
  const beda = (baris: DataMasterItem[], ambil: (m: DataMasterItem) => string) => kumpulkan(baris, ambil).map((x) => x.teks);
  return kelompok.map((baris) => ({
    materi: baris[0].materi,
    elemen: baris[0].elemen,
    cp: kumpulkan(baris, (m) => m.capaianPembelajaran),
    ipk: kumpulkan(baris, (m) => m.ipk),
    indikator: kumpulkan(baris, (m) => m.indikatorSoal),
    bentukSoal: beda(baris, (m) => m.bentukTes),
    nomorRentang: rentang(baris.map((m) => m.no)),
    levelKognitif: beda(baris, (m) => m.levelKognitif).sort(),
    deepLearning: beda(baris, (m) => m.deepLearningDimension),
  }));
}
