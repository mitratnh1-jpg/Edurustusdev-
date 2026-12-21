import type { Jenjang } from './jenjang';

export type KonteksTemplate = {
  jenjang: Jenjang;
  kelas: string;
  mapel: string;
  jurusan: string;
  topik: string;
  kegiatan: string;
  model: string;
  dimensi: string[];
};

const KUNCI = 'edu.template.impor';
const BATAS_MS = 900_000;
const JENJANG: string[] = ['SD', 'SMP', 'SMA', 'SMK'];

export function bacaKonteksTemplate(): KonteksTemplate | null {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    if (!d || d.app !== 'lesson-planner' || Date.now() - (Number(d.at) || 0) > BATAS_MS) return null;
    if (!JENJANG.includes(d.jenjang) || typeof d.mapel !== 'string' || typeof d.kegiatan !== 'string') return null;
    const teks = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 600) : '');
    return {
      jenjang: d.jenjang,
      kelas: teks(d.kelas),
      mapel: teks(d.mapel),
      jurusan: teks(d.jurusan),
      topik: teks(d.topik),
      kegiatan: teks(d.kegiatan),
      model: teks(d.model),
      dimensi: Array.isArray(d.dimensi) ? d.dimensi.filter((x: unknown): x is string => typeof x === 'string').slice(0, 4).map((x: string) => x.slice(0, 60)) : [],
    };
  } catch {
    return null;
  }
}

export function hapusKonteksTemplate(): void {
  try { localStorage.removeItem(KUNCI); } catch { return; }
}
