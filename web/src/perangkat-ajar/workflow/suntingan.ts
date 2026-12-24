import { generatePerangkatAjar, generatePerangkatAjarFromRpp } from '../rpp/utils/atpAndModulGenerator';
import type { ExcelRawRow, ExcelRppRawRow, GeneratedPerangkatAjar, SchoolIdentity } from '../rpp/types';

export type Sumber = { mode: 'cp' | 'rpp'; rawRows: ExcelRawRow[]; rppRows?: ExcelRppRawRow[]; identity: SchoolIdentity };
type Berkunci = { materi: string; kunci?: string };

const rapi = (t: string): string => (t || '').toLowerCase().replace(/\s+/g, ' ').trim();
const acak = (): string => `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function kunciJudul(judul: string, index: number): string {
  return rapi(judul) || `unit-${index + 1}`;
}

export function beriKunci<T extends Berkunci>(rows: T[], opsi: { baru?: boolean; acuan?: Berkunci[]; akhiran?: string } = {}): T[] {
  const pakai = new Set<string>();
  return rows.map((r, i) => {
    const warisan = opsi.acuan?.find((a) => a.kunci && !pakai.has(a.kunci) && rapi(a.materi) === rapi(r.materi))?.kunci;
    const calon = r.kunci || warisan || (opsi.baru ? acak() : kunciJudul(r.materi, i) + (opsi.akhiran ? `|${rapi(opsi.akhiran)}` : ''));
    const kunci = pakai.has(calon) ? acak() : calon;
    pakai.add(kunci);
    return r.kunci === kunci ? r : { ...r, kunci };
  });
}

export function susun(s: Sumber): GeneratedPerangkatAjar {
  const pakaiRpp = s.mode === 'rpp' && !!s.rppRows && s.rppRows.length > 0;
  const baris: Berkunci[] = pakaiRpp ? s.rppRows! : s.rawRows;
  const hasil = pakaiRpp ? generatePerangkatAjarFromRpp(s.rppRows!, s.identity) : generatePerangkatAjar(s.rawRows, s.identity);
  return { ...hasil, modulAjarList: tandai(hasil.modulAjarList, baris) };
}

export function tandai<M extends { kunci?: string }>(modul: M[], baris: Berkunci[]): M[] {
  return modul.map((m, i) => (baris[i]?.kunci && m.kunci !== baris[i].kunci ? { ...m, kunci: baris[i].kunci } : m));
}

const sama = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);
const objek = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function gabungTiga<T>(dasar: T, kini: T, baru: T, tabelMenang: boolean): T {
  if (sama(kini, dasar)) return baru;
  if (sama(baru, dasar)) return kini;
  if (Array.isArray(dasar) && Array.isArray(kini) && Array.isArray(baru) && dasar.length === kini.length && kini.length === baru.length) {
    return kini.map((k, i) => gabungTiga(dasar[i], k, baru[i], tabelMenang)) as T;
  }
  if (objek(dasar) && objek(kini) && objek(baru)) {
    const keluar: Record<string, unknown> = {};
    new Set([...Object.keys(baru), ...Object.keys(kini)]).forEach((k) => {
      keluar[k] = gabungTiga(dasar[k], (kini as Record<string, unknown>)[k], (baru as Record<string, unknown>)[k], tabelMenang);
    });
    return keluar as T;
  }
  return tabelMenang ? baru : kini;
}

export function susunUlang(kini: GeneratedPerangkatAjar | null, lama: Sumber, baru: Sumber): GeneratedPerangkatAjar | null {
  if (!kini) return baru.mode === 'rpp' && baru.rppRows?.length ? susun(baru) : null;
  const hasil = susun(baru);
  const dasar = susun(lama);
  const menang = barisLangsung(barisDari(lama), barisDari(baru));
  return {
    ...hasil,
    modulAjarList: hasil.modulAjarList.map((m) => {
      const i = dasar.modulAjarList.findIndex((d) => d.kunci && d.kunci === m.kunci);
      const milik = i >= 0 ? kini.modulAjarList[i] : undefined;
      if (!milik) return m;
      const isi = gabungTiga(dasar.modulAjarList[i], { ...milik, kunci: m.kunci }, m, menang);
      return { ...isi, id: milik.id, nomorModul: m.nomorModul, identity: m.identity, kunci: m.kunci };
    }),
  };
}

const barisDari = (s: Sumber): Berkunci[] => (s.mode === 'rpp' && s.rppRows?.length ? s.rppRows : s.rawRows);
const KOLOM_JUDUL = new Set(['no', 'kunci', 'materi', 'elemen', 'jp', 'fase', 'kelas', 'semester']);

function barisLangsung(lama: Berkunci[], baru: Berkunci[]): boolean {
  return baru.some((b) => {
    const a = lama.find((x) => x.kunci && x.kunci === b.kunci) as Record<string, unknown> | undefined;
    return !!a && Object.keys(b).some((k) => !KOLOM_JUDUL.has(k) && !sama((b as unknown as Record<string, unknown>)[k], a[k]));
  });
}

const KOLOM_CP: (keyof ExcelRawRow)[] = ['no', 'elemen', 'capaianPembelajaran', 'materi', 'jp', 'fase', 'kelas', 'semester', 'lintasDisiplin', 'tujuanPembelajaran', 'alurPembelajaran', 'kunci'];

export function cpDariRpp(rows: ExcelRppRawRow[]): ExcelRawRow[] {
  return rows.map((r) => Object.fromEntries(KOLOM_CP.map((k) => [k, r[k as keyof ExcelRppRawRow]])) as unknown as ExcelRawRow);
}

export function rppDariCp(cp: ExcelRawRow[], lama: ExcelRppRawRow[]): ExcelRppRawRow[] {
  return cp.map((c) => {
    const asal = c.kunci ? lama.find((r) => r.kunci === c.kunci) : undefined;
    return { ...(asal || { tujuanPembelajaran: '' }), ...c, tujuanPembelajaran: c.tujuanPembelajaran ?? asal?.tujuanPembelajaran ?? '' } as ExcelRppRawRow;
  });
}
