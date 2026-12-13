/**
 * Apersepsi/pemantik dan materi lampiran (dari kolom Excel atau panel di Langkah 2).
 * Satu sumber data dipakai bersama oleh RPP cetak (Kegiatan Awal dan Lampiran 1), slide HTML materi,
 * dan prompt AI, supaya semuanya selalu sama. Satu baris = satu butir (satu kartu di slide HTML).
 *
 * Format yang dikenali pada setiap baris:
 *   Apersepsi dan Pemantik : "Apersepsi: ...", "Pemantik: ...", atau kalimat bebas
 *   Materi Lampiran        : "Judul: uraian" (judul sebelum titik dua ditebalkan) atau kalimat bebas
 */

const PENANDA = /^\s*(?:\d{1,2}\s*[.)]|[-•*–—▪●])\s+/;

/** Pecah teks menjadi butir: satu per baris; nomor/bullet di awal baris dibuang. */
export function parseButir(text?: string | null): string[] {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(PENANDA, '').trim())
    .filter((l) => l && l !== '-');
}

export const parseApersepsi = parseButir;
export const parseMateriLampiran = parseButir;

/** Butir bernomor untuk satu sel Excel; bisa dibaca ulang oleh parser. */
export const butirToExcelCell = (butir: string[]): string => butir.map((b, i) => `${i + 1}. ${b}`).join('\n');

/**
 * Cadangan apersepsi untuk data lama yang belum punya kolom Apersepsi dan Pemantik:
 * ambil langkah Kegiatan Awal yang memuat kata apersepsi atau pemantik.
 */
export function apersepsiDariKegiatanAwal(langkah: string[]): string[] {
  return langkah.filter((l) => /apersepsi|pemantik|pertanyaan pembuka|mengaitkan/i.test(l));
}
