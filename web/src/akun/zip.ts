const TABEL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
  return t;
})();

export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABEL[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const potongNama = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || 'tanpa-nama';

export class Zip {
  private isi: BlobPart[] = [];
  private daftar: Uint8Array[] = [];
  private nama = new Set<string>();
  private posisi = 0;

  tambah(folder: string, judul: string, akhiran: string, data: Uint8Array | string): string {
    const b = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    const dasar = (folder ? folder + '/' : '') + potongNama(judul);
    let nama = dasar + akhiran;
    for (let i = 2; this.nama.has(nama.toLowerCase()); i++) nama = `${dasar} (${i})${akhiran}`;
    this.nama.add(nama.toLowerCase());
    const n = new TextEncoder().encode(nama), crc = crc32(b), t = new Date();
    const jam = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1), tgl = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
    const umum = (v: DataView, o: number) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, jam, true); v.setUint16(o + 8, tgl, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true);
    };
    const kepala = new Uint8Array(30 + n.length), kv = new DataView(kepala.buffer);
    kv.setUint32(0, 0x04034b50, true); umum(kv, 4); kepala.set(n, 30);
    const pusat = new Uint8Array(46 + n.length), pv = new DataView(pusat.buffer);
    pv.setUint32(0, 0x02014b50, true); pv.setUint16(4, 20, true); umum(pv, 6); pv.setUint32(42, this.posisi, true); pusat.set(n, 46);
    this.isi.push(kepala, new Blob([b as BlobPart]));
    this.daftar.push(pusat);
    this.posisi += kepala.length + b.length;
    return nama;
  }

  selesai(): Blob {
    const ukuran = this.daftar.reduce((n, x) => n + x.length, 0), akhir = new Uint8Array(22), v = new DataView(akhir.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, this.daftar.length, true); v.setUint16(10, this.daftar.length, true); v.setUint32(12, ukuran, true); v.setUint32(16, this.posisi, true);
    return new Blob([...this.isi, ...this.daftar as BlobPart[], akhir], { type: 'application/zip' });
  }
}
