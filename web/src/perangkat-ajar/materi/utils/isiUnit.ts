import type { WorkflowUnit } from '../../workflow/types';
import { parseLkpd } from './lkpd';
import { parseRefleksi } from './rubrikRefleksi';
import { apersepsiDariKegiatanAwal, parseApersepsi, parseMateriLampiran } from './apersepsiMateri';
import { getLangkahKegiatanAwal } from '../../rpp/utils/kegiatanAwal';

export interface UnitMateri { key: string; judul: string; jp?: string; elemen?: string; modul?: WorkflowUnit['modul'] }

export const ok = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.trim() !== '-';
export const baris = (v: unknown): string[] => (ok(v) ? v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : []);
export const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter(ok).map((s) => s.trim()) : []);

/** Butir apersepsi unit: kolom Excel; cadangan untuk data lama = langkah Kegiatan Awal yang memuat apersepsi/pemantik. */
export function apersepsiUnit(unit: WorkflowUnit): string[] {
  const r = unit.modul.rppFormat;
  const langsung = parseApersepsi(r?.apersepsiPemantik);
  if (langsung.length) return langsung;
  return apersepsiDariKegiatanAwal(getLangkahKegiatanAwal(r?.pengalamanBelajar, unit.judul));
}

/** Butir materi unit: kolom Excel "Materi Lampiran"; cadangan = bahan bacaan Lampiran 1. */
export function materiUnit(unit: WorkflowUnit): string[] {
  const r = unit.modul.rppFormat;
  const langsung = parseMateriLampiran(r?.materiLampiran);
  if (langsung.length) return langsung;
  const bb = r?.lampiran?.bahanBacaan;
  return [
    ...baris(bb?.pengantarFungsi),
    ...(ok(bb?.analogiIlustrasi) ? [`Analogi: ${bb?.analogiIlustrasi}`] : []),
    ...(bb?.pembahasan1 && ok(bb.pembahasan1.uraian) ? [`${bb.pembahasan1.judul || 'Pembahasan 1'}: ${bb.pembahasan1.uraian}`] : []),
    ...(bb?.pembahasan2 && ok(bb.pembahasan2.uraian) ? [`${bb.pembahasan2.judul || 'Pembahasan 2'}: ${bb.pembahasan2.uraian}`] : []),
  ];
}

const REFLEKSI_BAWAAN = [
  'Apa konsep terpenting yang kamu pahami hari ini? Jelaskan dengan bahasamu sendiri dan beri satu contoh.',
  'Bagian mana yang masih sulit atau membingungkan? Mengapa?',
  'Bagaimana kamu akan menerapkan materi ini, dan apa yang akan kamu perbaiki pada pertemuan berikutnya?',
];

/** Refleksi murid dari data unit: kolom "LKPD Refleksi", lalu pertanyaan jurnal RPP, lalu cadangan. "Bentuk Refleksi" jadi petunjuk. */
export function refleksiUnit(unit: UnitMateri): { pertanyaan: string[]; petunjuk: string[] } {
  const r = unit.modul?.rppFormat;
  const lkpd = parseLkpd(r?.lkpdIsi).refleksi.filter(ok);
  const jurnal = arr(r?.refleksiGuruDanPesertaDidik?.refleksiPesertaDidik?.pertanyaanJurnal);
  const pertanyaan = (lkpd.length ? lkpd : jurnal.length ? jurnal : REFLEKSI_BAWAAN).slice(0, 5);
  const petunjuk = parseRefleksi(r?.bentukRefleksi)
    .filter((x) => !/guru/i.test(x.nama))
    .map((x) => (x.cara ? `${x.nama}: ${x.cara}` : x.nama));
  return { pertanyaan, petunjuk };
}
