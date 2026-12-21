import { ISI_SD } from './sd';
import { ISI_SMP } from './smp';
import { ISI_SMA } from './sma';
import { ISI_SMK } from './smk';
import { DALAM_SD } from './dalam-sd';
import { DALAM_SMP } from './dalam-smp';
import { DALAM_SMA } from './dalam-sma';
import { DALAM_SMK } from './dalam-smk';

export type SoalPg = { q: string; opsi: string[]; benar: number; bahas: string };
export type Miskonsepsi = { keliru: string; benar: string };
export type IsiTopik = {
  no: number;
  topik: string;
  ringkas: string;
  konsep: string[];
  contoh: string;
  soal: SoalPg[];
  pasang: [string, string][];
  tujuan: string[];
  apersepsi: string;
  pemantik: string[];
  mengapa: string;
  terbimbing: { judul: string; langkah: string[] } | null;
  miskonsepsi: Miskonsepsi[];
  soalSulit: SoalPg[];
  tugas: { q: string; pedoman: string } | null;
};

const HURUF = 'abcd';

const kosong = (no: number, topik: string): IsiTopik => ({
  no, topik, ringkas: '', konsep: [], contoh: '', soal: [], pasang: [],
  tujuan: [], apersepsi: '', pemantik: [], mengapa: '', terbimbing: null, miskonsepsi: [], soalSulit: [], tugas: null,
});

const pisah = (s: string): string[] => s.split(' | ').map(x => x.trim()).filter(Boolean);

function pg(isi: string, posisi: number): SoalPg | null {
  const p = isi.split(' ~ ').map(x => x.trim());
  if (p.length !== 7) return null;
  const benar = HURUF.indexOf(p[5].toLowerCase());
  if (benar < 0) return null;
  const tujuan = posisi % 4, opsi = p.slice(1, 5), kunci = opsi.splice(benar, 1)[0];
  opsi.splice(tujuan, 0, kunci);
  return { q: p[0], opsi, benar: tujuan, bahas: p[6] };
}

export function uraiIsi(teks: string): IsiTopik[] {
  const out: IsiTopik[] = [];
  let cur: IsiTopik | null = null;
  for (const mentah of teks.split('\n')) {
    const baris = mentah.trim();
    if (!baris) continue;
    const kode = baris.charAt(0), isi = baris.slice(2).trim();
    if (kode === '@') {
      const m = /^@(\d+)\s+(.+)$/.exec(baris);
      if (!m) continue;
      cur = kosong(Number(m[1]), m[2].trim());
      out.push(cur);
      continue;
    }
    if (!cur) continue;
    if (kode === 'R') cur.ringkas = isi;
    else if (kode === 'K') cur.konsep = pisah(isi);
    else if (kode === 'C') cur.contoh = isi;
    else if (kode === 'S') { const q = pg(isi, cur.no + cur.soal.length); if (q) cur.soal.push(q); }
    else if (kode === 'H') { const q = pg(isi, cur.no + 4 + cur.soalSulit.length); if (q) cur.soalSulit.push(q); }
    else if (kode === 'P') cur.pasang = isi.split(' | ').map(x => x.split(' = ').map(y => y.trim())).filter(x => x.length === 2 && x[0] && x[1]) as [string, string][];
    else if (kode === 'T') cur.tujuan = pisah(isi);
    else if (kode === 'A') cur.apersepsi = isi;
    else if (kode === 'Q') cur.pemantik = pisah(isi);
    else if (kode === 'W') cur.mengapa = isi;
    else if (kode === 'L') {
      const [judul, langkah] = isi.split(' :: ');
      if (judul && langkah) cur.terbimbing = { judul: judul.trim(), langkah: pisah(langkah) };
    } else if (kode === 'M') {
      const [keliru, benar] = isi.split(' ~ ').map(x => x.trim());
      if (keliru && benar) cur.miskonsepsi.push({ keliru, benar });
    } else if (kode === 'U') {
      const [q, pedoman] = isi.split(' ~ ').map(x => x.trim());
      if (q && pedoman) cur.tugas = { q, pedoman };
    }
  }
  return out;
}

function gabung(a: IsiTopik, b: IsiTopik): IsiTopik {
  return {
    ...a,
    tujuan: b.tujuan.length ? b.tujuan : a.tujuan,
    apersepsi: b.apersepsi || a.apersepsi,
    pemantik: b.pemantik.length ? b.pemantik : a.pemantik,
    mengapa: b.mengapa || a.mengapa,
    terbimbing: b.terbimbing || a.terbimbing,
    miskonsepsi: b.miskonsepsi.length ? b.miskonsepsi : a.miskonsepsi,
    soalSulit: b.soalSulit.length ? b.soalSulit : a.soalSulit,
    tugas: b.tugas || a.tugas,
  };
}

let cache: Map<number, IsiTopik> | null = null;

export function semuaIsi(): Map<number, IsiTopik> {
  if (!cache) {
    cache = new Map();
    for (const t of uraiIsi([ISI_SD, ISI_SMP, ISI_SMA, ISI_SMK].join('\n'))) cache.set(t.no, t);
    for (const t of uraiIsi([DALAM_SD, DALAM_SMP, DALAM_SMA, DALAM_SMK].join('\n'))) {
      const a = cache.get(t.no);
      if (a && a.topik === t.topik) cache.set(t.no, gabung(a, t));
    }
  }
  return cache;
}

export function isiTopik(no: number, topik: string): IsiTopik | undefined {
  const t = semuaIsi().get(no);
  return t && t.topik === topik ? t : undefined;
}
