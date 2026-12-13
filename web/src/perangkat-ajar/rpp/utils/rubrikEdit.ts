/**
 * Bantu sunting rubrik penilaian (Lampiran 3). Tidak ada rubrik bawaan: isinya dari kolom Excel "Rubrik Penilaian"
 * (dibuat AI lewat prompt Langkah 1) atau diketik manual di editor. Satu format teks dipakai bersama
 * (lihat materi/utils/rubrikRefleksi.ts), jadi hasil editor otomatis ikut ke Excel, RPP cetak, dan slide HTML.
 *
 * Kolom tabel rekap nilai (Lampiran 4) diturunkan dari aspek rubrik yang sama sehingga keduanya selalu selaras.
 */
import { parseRubrik, type RubrikTabel } from '../../materi/utils/rubrikRefleksi';

export const LEVEL_EMPAT = ['Sangat Baik (4)', 'Baik (3)', 'Cukup (2)', 'Perlu Bimbingan (1)'];

/** Rubrik kosong dengan 4 level: kerangka saja, tanpa isi bawaan. */
export function rubrikBaru(): RubrikTabel {
  return { nama: 'Rubrik Penilaian', level: [...LEVEL_EMPAT], baris: [{ aspek: '', skor: LEVEL_EMPAT.map(() => '') }] };
}

/** Isi sel tidak boleh memuat pemisah format ("::", "|", ";"), dan satu sel satu baris. */
const bersih = (v: string): string => v.replace(/::|[|;]/g, ' - ').replace(/\s+/g, ' ').trim();

/** Susun ulang daftar rubrik menjadi teks sel Excel (satu rubrik per baris). Aspek kosong dibuang. */
export function rubrikKeTeks(daftar: RubrikTabel[]): string {
  return daftar
    .filter((r) => bersih(r.nama) || r.baris.some((b) => bersih(b.aspek)))
    .map((r) => {
      const nama = bersih(r.nama) || 'Rubrik Penilaian';
      const baris = r.baris.filter((b) => bersih(b.aspek) || b.skor.some((s) => bersih(s)));
      if (baris.length === 0 || r.level.length === 0) return `${nama} ::`;
      const kepala = ['Aspek', ...r.level.map((l) => bersih(l) || '-')].join(' | ');
      const isi = baris.map((b) => [bersih(b.aspek) || '-', ...r.level.map((_, i) => bersih(b.skor[i] ?? ''))].join(' | '));
      return `${nama} :: ${[kepala, ...isi].join(' ; ')}`;
    })
    .join('\n');
}

/** Skor tertinggi sebuah rubrik: angka dalam kurung pada judul level ("Baik (3)"), selain itu jumlah level. */
export function skorMaksRubrik(r: RubrikTabel): number {
  const angka = r.level.map((l) => Number(/\((\d+)\)\s*$/.exec(l)?.[1])).filter((n) => Number.isFinite(n) && n > 0);
  return angka.length > 0 ? Math.max(...angka) : Math.max(1, r.level.length);
}

export interface KolomRekap {
  aspek: string;
  maks: number;
}

/** Kolom tabel rekap nilai: satu per aspek dari semua rubrik, maksimal 8 agar tabel tetap terbaca di kertas. */
export function kolomRekap(teks?: string): { kolom: KolomRekap[]; total: number } {
  const kolom: KolomRekap[] = [];
  for (const r of parseRubrik(teks)) {
    const maks = skorMaksRubrik(r);
    for (const b of r.baris) {
      const a = b.aspek.trim();
      if (a && kolom.length < 8) kolom.push({ aspek: a, maks });
    }
  }
  return { kolom, total: kolom.reduce((n, k) => n + k.maks, 0) };
}

/** Ada rubrik bertabel yang dapat dicetak? */
export const rubrikAdaTabel = (teks?: string): boolean => parseRubrik(teks).some((r) => r.baris.length > 0);
