import { sebaris } from './util';

export type KelasDaftar = { k: string; n: [string, number][] };

export const MISI_NUSANTARA = ['balap', 'candi', 'sungai', 'laut', 'pulau', 'gua', 'perut', 'jantung'] as const;
export type MisiNusantara = typeof MISI_NUSANTARA[number];

const MAKS_KELAS = 12;
const MAKS_MURID = 60;
const MAKS_NAMA = 400;

const bersih = (v: unknown, maks: number) => sebaris(v, maks + 20).replace(/[<>"`\\]/g, '').trim().slice(0, maks);
const kunci = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function rapikanDaftar(raw: unknown): KelasDaftar[] {
  if (!Array.isArray(raw)) return [];
  const hasil: KelasDaftar[] = [];
  const kelas = new Set<string>();
  let total = 0;
  for (const r of raw.slice(0, MAKS_KELAS)) {
    const o = r && typeof r === 'object' ? r as Record<string, unknown> : {};
    const k = bersih(o.k, 30);
    if (!k || kelas.has(kunci(k)) || !Array.isArray(o.n)) continue;
    const ada = new Set<string>();
    const n: [string, number][] = [];
    for (const x of o.n.slice(0, MAKS_MURID)) {
      const nama = bersih(Array.isArray(x) ? x[0] : '', 60);
      if (nama.length < 2 || ada.has(kunci(nama)) || total >= MAKS_NAMA) continue;
      ada.add(kunci(nama));
      n.push([nama, Math.max(0, Math.min(999, Math.round(Number(x[1]) || 0)))]);
      total++;
    }
    if (!n.length) continue;
    kelas.add(kunci(k));
    hasil.push({ k, n });
  }
  return hasil;
}

export function cariMurid(daftar: KelasDaftar[], kelas: unknown, nama: unknown): { kelas: string; nama: string; id: string } | null {
  const kk = kunci(bersih(kelas, 30));
  const nn = kunci(bersih(nama, 60));
  const i = daftar.findIndex(d => kunci(d.k) === kk);
  const j = i < 0 ? -1 : daftar[i].n.findIndex(x => kunci(x[0]) === nn);
  return j < 0 ? null : { kelas: daftar[i].k, nama: daftar[i].n[j][0], id: `${i}.${j}` };
}

export function rapikanMisi(raw: unknown): MisiNusantara[] {
  const ada = Array.isArray(raw) ? MISI_NUSANTARA.filter(m => raw.includes(m)) : [];
  return ada.length === MISI_NUSANTARA.length ? [] : ada;
}
