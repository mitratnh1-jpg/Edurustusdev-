import { CONTOH_KAYA, drafDariTeksKaya } from '../perangkat-ajar/materi/utils/slideKaya';
import { DECK_AWAL, slideTersimpanValid, type DeckOpsi, type Slide } from '../perangkat-ajar/materi/utils/materiHtml';
import { migrasiSlideTersimpan } from '../perangkat-ajar/materi/utils/slideRiwayat';

/** Kunci localStorage milik Learning Media Studio (terpisah dari kunci Lesson Planner). */
export const KUNCI_LMS = 'edu.lms.v1';
/** Kunci unit untuk riwayat revisi slide (slideRiwayat) agar tidak bertabrakan dengan unit Lesson Planner. */
export const KUNCI_REVISI_LMS = 'lms-deck';

export type JalurAwal = 'ai' | 'tulis' | 'contoh';

/** Jalur penerima nilai murid. Bentuknya sengaja sama dengan pengaturan kuis Lesson Planner agar KirimNilaiPanel dan kirimDariQuiz dipakai apa adanya. */
export interface DataKirim {
  namaGuru: string;
  waGuru: string;
  waGrup: string;
  emailGuru: string;
  appScriptUrl: string;
}
export const KIRIM_DATA_KOSONG: DataKirim = { namaGuru: '', waGuru: '', waGrup: '', emailGuru: '', appScriptUrl: '' };

export interface DataStudio {
  v: 1;
  judul: string;
  mapel: string;
  kelas: string;
  slides: Slide[];
  opsi: DeckOpsi;
  /** Jalur yang dipilih di layar awal; 'ai' membuat panel AI langsung terbuka. */
  jalur: JalurAwal;
  kirim: DataKirim;
}

const teks = (v: unknown, maks: number): string => (typeof v === 'string' ? v.slice(0, maks) : '');

/** Baca teks tersimpan; data rusak atau bukan milik studio ini → null (layar awal tampil lagi). */
export function bacaDataStudio(mentah: string | null): DataStudio | null {
  if (!mentah) return null;
  try {
    const d = JSON.parse(mentah) as Partial<DataStudio>;
    if (!d || d.v !== 1 || !Array.isArray(d.slides)) return null;
    const valid = d.slides.length ? slideTersimpanValid(d.slides) : [];
    if (!valid) return null;
    const slides = migrasiSlideTersimpan({ deck: valid }).data.deck;
    const jalur: JalurAwal = d.jalur === 'ai' || d.jalur === 'contoh' ? d.jalur : 'tulis';
    const k = (d.kirim && typeof d.kirim === 'object' ? d.kirim : {}) as Partial<DataKirim>;
    const kirim: DataKirim = { namaGuru: teks(k.namaGuru, 80), waGuru: teks(k.waGuru, 30), waGrup: teks(k.waGrup, 120), emailGuru: teks(k.emailGuru, 120), appScriptUrl: teks(k.appScriptUrl, 300) };
    return { v: 1, judul: teks(d.judul, 120), mapel: teks(d.mapel, 80), kelas: teks(d.kelas, 30), slides, opsi: { ...DECK_AWAL, ...(d.opsi && typeof d.opsi === 'object' ? d.opsi : {}) }, jalur, kirim };
  } catch { return null; }
}

export function muatDataStudio(): DataStudio | null {
  try { return bacaDataStudio(localStorage.getItem(KUNCI_LMS)); } catch { return null; }
}

/** Simpan; false bila penyimpanan penuh atau diblokir (pemanggil memberi tahu guru agar mengunduh HTML). */
export function simpanDataStudio(d: DataStudio): boolean {
  try { localStorage.setItem(KUNCI_LMS, JSON.stringify(d)); return true; } catch { return false; }
}

export function hapusDataStudio(): void {
  try { localStorage.removeItem(KUNCI_LMS); } catch { /* abaikan */ }
}

export const idSlideBaru = (): string => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const kosong = (): Slide => ({ id: idSlideBaru(), bagian: 'materi', kind: 'kartu', judul: 'Slide 1', isi: '' });

/** Slide awal sesuai jalur yang dipilih guru di layar awal: AI = kosong (panel AI terbuka), tulis = satu slide kosong, contoh = deck contoh. */
export function slideAwal(jalur: JalurAwal): Slide[] {
  if (jalur === 'ai') return [];
  if (jalur === 'tulis') return [kosong()];
  return drafDariTeksKaya(CONTOH_KAYA).draf.map((d) => ({ id: idSlideBaru(), bagian: 'materi' as const, kind: 'kartu' as const, judul: d.judul, isi: d.isi }));
}

export type TemplateSlide = { judul: string; mapel: string; kelas: string; teks: string };

export function ambilTemplateSlide(): TemplateSlide | null {
  try {
    const d = JSON.parse(localStorage.getItem('edu.template.impor') || 'null');
    if (!d || d.app !== 'learning-media-studio' || Date.now() - (Number(d.at) || 0) > 900_000 || typeof d.teks !== 'string') return null;
    localStorage.removeItem('edu.template.impor');
    return { judul: teks(d.judul, 120), mapel: teks(d.mapel, 80), kelas: teks(d.kelas, 30), teks: teks(d.teks, 20000) };
  } catch { return null; }
}

export function dataDariTemplate(t: TemplateSlide): DataStudio {
  const slides = drafDariTeksKaya(t.teks).draf.map((d) => ({ id: idSlideBaru(), bagian: 'materi' as const, kind: 'kartu' as const, judul: d.judul, isi: d.isi }));
  return { v: 1, judul: t.judul || 'Media pembelajaran', mapel: t.mapel, kelas: t.kelas, slides, opsi: DECK_AWAL, jalur: 'tulis', kirim: KIRIM_DATA_KOSONG };
}
