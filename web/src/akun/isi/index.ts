import { ISI_SD } from './sd';
import { ISI_SMP } from './smp';
import { ISI_SMA } from './sma';
import { ISI_SMK } from './smk';

export type SoalPg = { q: string; opsi: string[]; benar: number; bahas: string };
export type IsiTopik = { no: number; topik: string; ringkas: string; konsep: string[]; contoh: string; soal: SoalPg[]; pasang: [string, string][] };

const HURUF = 'abcd';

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
      cur = { no: Number(m[1]), topik: m[2].trim(), ringkas: '', konsep: [], contoh: '', soal: [], pasang: [] };
      out.push(cur);
      continue;
    }
    if (!cur) continue;
    if (kode === 'R') cur.ringkas = isi;
    else if (kode === 'K') cur.konsep = isi.split(' | ').map(x => x.trim()).filter(Boolean);
    else if (kode === 'C') cur.contoh = isi;
    else if (kode === 'S') {
      const p = isi.split(' ~ ').map(x => x.trim());
      if (p.length !== 7) continue;
      const benar = HURUF.indexOf(p[5].toLowerCase());
      if (benar < 0) continue;
      const tujuan = (cur.no + cur.soal.length) % 4, opsi = p.slice(1, 5), kunci = opsi.splice(benar, 1)[0];
      opsi.splice(tujuan, 0, kunci);
      cur.soal.push({ q: p[0], opsi, benar: tujuan, bahas: p[6] });
    } else if (kode === 'P') {
      cur.pasang = isi.split(' | ').map(x => x.split(' = ').map(y => y.trim())).filter(x => x.length === 2 && x[0] && x[1]) as [string, string][];
    }
  }
  return out;
}

let cache: Map<number, IsiTopik> | null = null;

export function isiTopik(no: number, topik: string): IsiTopik | undefined {
  if (!cache) {
    cache = new Map();
    for (const t of uraiIsi([ISI_SD, ISI_SMP, ISI_SMA, ISI_SMK].join('\n'))) cache.set(t.no, t);
  }
  const t = cache.get(no);
  return t && t.topik === topik ? t : undefined;
}
