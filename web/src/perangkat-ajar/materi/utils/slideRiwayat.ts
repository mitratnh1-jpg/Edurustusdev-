/**
 * Riwayat revisi slide lintas sesi (Wave 7A) dan migrasi penyimpanan (schemaVersion).
 * Bagian murni (tanpa localStorage) diuji; pembungkus penyimpanan selalu try/catch karena localStorage bisa diblokir/penuh.
 */
import type { Slide } from './materiHtml';
import { SLIDE_SCHEMA_VERSION } from './slideModel';

export interface Revisi { id: string; waktu: number; label: string; jumlah: number; slides: Slide[] }

export const BATAS_RIWAYAT = { snapshot: 8, byteTotal: 400_000 } as const;

const NS = 'rpp-generator';
const kunciRiwayat = (unitKey: string) => `${NS}:rev:${String(unitKey).replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 80)}`;

/** Tambah snapshot. Tidak menambah bila identik dengan yang terakhir; membuang yang tertua bila melebihi batas jumlah/ukuran. */
export function tambahRevisi(daftar: Revisi[], slides: Slide[], label: string, waktu: number): Revisi[] {
  const json = JSON.stringify(slides);
  const terakhir = daftar[daftar.length - 1];
  if (terakhir && JSON.stringify(terakhir.slides) === json) return daftar;
  let out = [...daftar, { id: `r${waktu.toString(36)}${daftar.length}`, waktu, label: label.slice(0, 80) || 'Titik revisi', jumlah: slides.length, slides: JSON.parse(json) as Slide[] }];
  while (out.length > BATAS_RIWAYAT.snapshot) out = out.slice(1);
  while (out.length > 1 && JSON.stringify(out).length > BATAS_RIWAYAT.byteTotal) out = out.slice(1);
  return out;
}

export function muatRiwayat(unitKey: string): Revisi[] {
  try {
    const raw = window.localStorage.getItem(kunciRiwayat(unitKey));
    const j = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(j) ? j.filter((r): r is Revisi => !!r && typeof r === 'object' && typeof (r as Revisi).id === 'string' && Array.isArray((r as Revisi).slides)).slice(-BATAS_RIWAYAT.snapshot) : [];
  } catch { return []; }
}

export function simpanRiwayat(unitKey: string, daftar: Revisi[]): boolean {
  try { window.localStorage.setItem(kunciRiwayat(unitKey), JSON.stringify(daftar)); return true; } catch { return false; }
}

// ---------------------------------------------------------------------------
// Migrasi schemaVersion penyimpanan slide
// ---------------------------------------------------------------------------

const adaFieldInstruksional = (s: Slide) => !!(s.role || s.layout || s.content?.length || s.visualIntent || s.keyMessage || s.objectiveIds?.length);

/**
 * Beri tanda schemaVersion 2 hanya pada slide yang MEMANG sudah memuat field instruksional. Slide lama tidak diubah
 * sama sekali (tampilannya tetap), dan versi di masa depan (> 2) tidak disentuh. Idempoten.
 */
export function migrasiSlideTersimpan(data: Record<string, Slide[]>): { data: Record<string, Slide[]>; diubah: number } {
  let diubah = 0;
  const out: Record<string, Slide[]> = {};
  for (const [kunci, daftar] of Object.entries(data || {})) {
    out[kunci] = Array.isArray(daftar) ? daftar.map((s) => {
      if (!s || typeof s !== 'object' || s.schemaVersion !== undefined || !adaFieldInstruksional(s)) return s;
      diubah++;
      return { ...s, schemaVersion: SLIDE_SCHEMA_VERSION };
    }) : daftar;
  }
  return { data: out, diubah };
}

const KUNCI_MARKER = `${NS}:slides-schema`;
const KUNCI_BACKUP = `${NS}:backup:slides`;

/**
 * Jalankan migrasi sekali per peramban, DENGAN backup. Backup ditulis dulu; bila gagal ditulis, migrasi dibatalkan dan
 * data asli dikembalikan apa adanya. Hanya 2 backup terakhir disimpan.
 */
export function migrasiDenganBackup(data: Record<string, Slide[]>): Record<string, Slide[]> {
  try {
    const ls = window.localStorage;
    if (Number(ls.getItem(KUNCI_MARKER)) >= SLIDE_SCHEMA_VERSION) return data;
    const hasil = migrasiSlideTersimpan(data);
    if (hasil.diubah > 0) {
      const asli = JSON.stringify(data);
      if (asli.length > 2_000_000) return data;
      ls.setItem(`${KUNCI_BACKUP}:${Date.now()}`, asli);
      const lama = Object.keys(ls).filter((k) => k.startsWith(`${KUNCI_BACKUP}:`)).sort();
      lama.slice(0, Math.max(0, lama.length - 2)).forEach((k) => ls.removeItem(k));
    }
    ls.setItem(KUNCI_MARKER, String(SLIDE_SCHEMA_VERSION));
    return hasil.data;
  } catch { return data; }
}
