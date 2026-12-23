import type { RemedialIsi, SoalBantu } from './types';

export type TahapRemedial = 'prasyarat' | 'penjelasan' | 'penguatan' | 'utama';

export interface CatatanRemedial {
  tahap: TahapRemedial;
  siklus: number;
  isi: RemedialIsi;
  dicoba: number[];
  at: number;
}

const KUNCI = 'rutusdev_remedial_v1';
const MAKS_CATATAN = 40;
const TAHAP: TahapRemedial[] = ['prasyarat', 'penjelasan', 'penguatan', 'utama'];

const bersih = (v: unknown, n: number) =>
  String(v ?? '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export function rapikanSoalBantu(raw: unknown): SoalBantu | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const b = raw as Record<string, unknown>;
  const prompt = bersih(b.prompt, 240);
  const isi = Array.isArray(b.options) ? b.options.slice(0, 4).map(o => bersih(o, 100)) : [];
  const kunci = Number(b.correctIndex);
  if (prompt.length < 4 || !Number.isInteger(kunci) || !isi[kunci]) return undefined;
  const options = isi.filter(Boolean);
  if (options.length < 2) return undefined;
  return { prompt, options, correctIndex: isi.slice(0, kunci).filter(Boolean).length };
}

export function rapikanRemedial(raw: unknown): RemedialIsi {
  if (!raw || typeof raw !== 'object') return {};
  const r = raw as Record<string, unknown>;
  const prasyarat = rapikanSoalBantu(r.prasyarat);
  const penjelasan = bersih(r.penjelasan, 400);
  const penguatan = rapikanSoalBantu(r.penguatan);
  return { ...(prasyarat ? { prasyarat } : {}), ...(penjelasan ? { penjelasan } : {}), ...(penguatan ? { penguatan } : {}) };
}

export function remedialBelumLengkap(r: RemedialIsi): string {
  const rapi = rapikanRemedial(r);
  if (r.prasyarat && !rapi.prasyarat) return 'Soal prasyarat';
  if (r.penguatan && !rapi.penguatan) return 'Soal penguatan';
  return '';
}

export function rapikanMisiRemedial<T extends RemedialIsi>(m: T): T {
  const { prasyarat: _a, penjelasan: _b, penguatan: _c, ...sisa } = m;
  return { ...sisa, ...rapikanRemedial(m) } as T;
}

let memori: Record<string, CatatanRemedial> | null = null;

function semua(): Record<string, CatatanRemedial> {
  if (memori) return memori;
  memori = {};
  if (typeof window === 'undefined') return memori;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KUNCI) || '{}') as Record<string, unknown>;
    for (const [k, v] of Object.entries(raw && typeof raw === 'object' ? raw : {}).slice(-MAKS_CATATAN)) {
      const c = v as Partial<CatatanRemedial> | null;
      if (!c || !TAHAP.includes(c.tahap as TahapRemedial)) continue;
      memori[k] = {
        tahap: c.tahap as TahapRemedial,
        siklus: Math.max(1, Math.floor(Number(c.siklus) || 1)),
        isi: rapikanRemedial(c.isi),
        dicoba: Array.isArray(c.dicoba) ? c.dicoba.filter(n => Number.isInteger(n) && n >= 0 && n < 6) : [],
        at: Number(c.at) || 0,
      };
    }
  } catch {
    memori = {};
  }
  return memori;
}

function simpan(next: Record<string, CatatanRemedial>): void {
  const ids = Object.keys(next);
  if (ids.length > MAKS_CATATAN) {
    ids.sort((a, b) => next[a].at - next[b].at);
    for (const id of ids.slice(0, ids.length - MAKS_CATATAN)) delete next[id];
  }
  memori = next;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KUNCI, JSON.stringify(next));
  } catch {
    void 0;
  }
}

const kunciSoal = (gameId: string, soalId: string) => `${gameId}::${soalId}`;

export function bacaRemedial(gameId: string, soalId: string): CatatanRemedial | null {
  return semua()[kunciSoal(gameId, soalId)] || null;
}

export function mulaiRemedial(gameId: string, soalId: string, isi?: RemedialIsi, pilihan?: number): CatatanRemedial {
  const k = kunciSoal(gameId, soalId);
  const lama = semua()[k];
  const baru = rapikanRemedial(isi);
  const catatan: CatatanRemedial = {
    tahap: 'prasyarat',
    siklus: (lama?.siklus || 0) + 1,
    isi: Object.keys(baru).length ? baru : lama?.isi || {},
    dicoba: Array.from(new Set([...(lama?.dicoba || []), ...(typeof pilihan === 'number' ? [pilihan] : [])])),
    at: Date.now(),
  };
  simpan({ ...semua(), [k]: catatan });
  return catatan;
}

export function majuRemedial(gameId: string, soalId: string, tahap: TahapRemedial): void {
  const k = kunciSoal(gameId, soalId);
  const lama = semua()[k];
  if (!lama || lama.tahap === tahap) return;
  simpan({ ...semua(), [k]: { ...lama, tahap, at: Date.now() } });
}

export function hapusRemedial(gameId: string, soalId: string): void {
  const k = kunciSoal(gameId, soalId);
  if (!semua()[k]) return;
  const next = { ...semua() };
  delete next[k];
  simpan(next);
}

export function sesiDenganRemedial(gameId: string, answeredIds: string[]): string[] {
  const awalan = `${gameId}::`;
  const sah = new Set(answeredIds.map(id => awalan + id));
  const next: Record<string, CatatanRemedial> = {};
  let berubah = false;
  for (const [k, v] of Object.entries(semua())) {
    if (k.startsWith(awalan) && !sah.has(k)) berubah = true;
    else next[k] = v;
  }
  if (berubah) simpan(next);
  return answeredIds.filter(id => !next[awalan + id]);
}

export function urutanAcak(jumlah: number): number[] {
  const urut = Array.from({ length: jumlah }, (_, i) => i);
  for (let i = jumlah - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [urut[i], urut[j]] = [urut[j], urut[i]];
  }
  if (jumlah > 1 && urut.every((v, i) => v === i)) urut.push(urut.shift() as number);
  return urut;
}
