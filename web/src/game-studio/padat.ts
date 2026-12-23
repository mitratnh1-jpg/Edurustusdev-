const PANJANG = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const PANJANG_BIT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const JARAK = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const JARAK_BIT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const URUTAN = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const BIT_MAKS = 15;

interface Pohon {
  jumlah: number[];
  simbol: number[];
}

function pohon(panjang: number[]): Pohon {
  const jumlah = new Array<number>(BIT_MAKS + 1).fill(0);
  for (const p of panjang) jumlah[p]++;
  let sisa = 1;
  for (let b = 1; b <= BIT_MAKS; b++) {
    sisa = sisa * 2 - jumlah[b];
    if (sisa < 0) throw new Error('data rusak');
  }
  const awal = [0, 0];
  for (let b = 1; b < BIT_MAKS; b++) awal[b + 1] = awal[b] + jumlah[b];
  const simbol: number[] = [];
  panjang.forEach((p, s) => { if (p) simbol[awal[p]++] = s; });
  return { jumlah, simbol };
}

export function mekarkan(isi: Uint8Array, maks: number): Uint8Array {
  let hasil = new Uint8Array(Math.min(maks, 4096));
  let n = 0;
  let i = 0;
  let tampung = 0;
  let sedia = 0;

  const tulis = (v: number) => {
    if (n >= maks) throw new Error('data terlalu besar');
    if (n === hasil.length) {
      const baru = new Uint8Array(Math.min(maks, hasil.length * 2));
      baru.set(hasil);
      hasil = baru;
    }
    hasil[n++] = v;
  };
  const bit = (perlu: number): number => {
    while (sedia < perlu) {
      if (i >= isi.length) throw new Error('data terpotong');
      tampung |= isi[i++] << sedia;
      sedia += 8;
    }
    const v = tampung & ((1 << perlu) - 1);
    tampung >>>= perlu;
    sedia -= perlu;
    return v;
  };
  const baca = (p: Pohon): number => {
    let kode = 0;
    let awal = 0;
    let indeks = 0;
    for (let b = 1; b <= BIT_MAKS; b++) {
      kode |= bit(1);
      const c = p.jumlah[b];
      if (kode - c < awal) {
        const s = p.simbol[indeks + kode - awal];
        if (s === undefined) break;
        return s;
      }
      indeks += c;
      awal = (awal + c) << 1;
      kode <<= 1;
    }
    throw new Error('kode rusak');
  };
  const blok = (huruf: Pohon, jarak: Pohon) => {
    for (;;) {
      const s = baca(huruf);
      if (s === 256) return;
      if (s < 256) {
        tulis(s);
        continue;
      }
      const k = s - 257;
      if (k >= PANJANG.length) throw new Error('data rusak');
      const pjg = PANJANG[k] + bit(PANJANG_BIT[k]);
      const j = baca(jarak);
      if (j >= JARAK.length) throw new Error('data rusak');
      const mundur = JARAK[j] + bit(JARAK_BIT[j]);
      if (mundur > n) throw new Error('data rusak');
      for (let x = 0; x < pjg; x++) tulis(hasil[n - mundur]);
    }
  };

  for (let akhir = 0; !akhir;) {
    akhir = bit(1);
    const jenis = bit(2);
    if (jenis === 0) {
      tampung = 0;
      sedia = 0;
      const pjg = bit(16);
      if (pjg !== (~bit(16) & 0xffff)) throw new Error('data rusak');
      for (let x = 0; x < pjg; x++) tulis(bit(8));
    } else if (jenis === 1) {
      blok(pohon(Array.from({ length: 288 }, (_, s) => (s < 144 ? 8 : s < 256 ? 9 : s < 280 ? 7 : 8))), pohon(new Array<number>(30).fill(5)));
    } else if (jenis === 2) {
      const nHuruf = bit(5) + 257;
      const nJarak = bit(5) + 1;
      const nKode = bit(4) + 4;
      if (nHuruf > 286 || nJarak > 30) throw new Error('data rusak');
      const pendek = new Array<number>(19).fill(0);
      for (let x = 0; x < nKode; x++) pendek[URUTAN[x]] = bit(3);
      const kode = pohon(pendek);
      const panjang: number[] = [];
      while (panjang.length < nHuruf + nJarak) {
        const s = baca(kode);
        if (s < 16) {
          panjang.push(s);
          continue;
        }
        if (s === 16 && !panjang.length) throw new Error('data rusak');
        const ulang = s === 16 ? 3 + bit(2) : s === 17 ? 3 + bit(3) : 11 + bit(7);
        const v = s === 16 ? panjang[panjang.length - 1] : 0;
        for (let x = 0; x < ulang; x++) panjang.push(v);
      }
      if (panjang.length > nHuruf + nJarak || !panjang[256]) throw new Error('data rusak');
      blok(pohon(panjang.slice(0, nHuruf)), pohon(panjang.slice(nHuruf)));
    } else {
      throw new Error('data rusak');
    }
  }
  return hasil.slice(0, n);
}

export async function padatkan(isi: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream !== 'function') return null;
  try {
    const aliran = new Blob([isi as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
    return new Uint8Array(await new Response(aliran).arrayBuffer()).slice(2, -4);
  } catch {
    return null;
  }
}
