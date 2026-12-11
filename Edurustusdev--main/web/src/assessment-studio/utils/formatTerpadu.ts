import { DataMasterItem, DataSoalItem, IdentitasSekolahGuru } from '../types';
import { defaultIdentitas } from '../data/defaultData';
import { parseSoalTeks, soalToMarkdown, CONTOH_SOAL, CONTOH_MASTER, PETUNJUK_ISIAN } from './soalFormat';
import { bacaIdentitasDariPasangan, identitasKePasangan, labelIdentitasDikenal } from './identitasFormat';

/**
 * Format terpadu untuk file Word (.docx) dan teks (.md / .txt): satu file memuat
 * IDENTITAS, lalu tiap soal lengkap dengan kisi-kisinya (CP, ATP, materi, indikator, level, dst.).
 * Excel memuat hal yang sama dalam tiga sheet: IDENTITAS, DATA MASTER, DATA SOAL.
 */

export interface HasilTerpadu {
  identitas: Partial<IdentitasSekolahGuru>;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
  peringatan: string[];
}

const RE_PASANGAN = /^\s*(?:[-*•]\s+)?(?:\*\*|__)?\s*([^:：\n]{2,40}?)\s*(?:\*\*|__)?\s*[:：]\s*(.*)$/;

/** Membaca teks Markdown / hasil ekstrak Word menjadi identitas, data master, dan soal sekaligus. */
export function parseTeksTerpadu(teks: string): HasilTerpadu {
  const hasil = parseSoalTeks(teks);
  const pasangan: [string, string][] = [];
  hasil.pembuka.forEach((baris) => {
    const m = baris.match(RE_PASANGAN);
    if (!m) return;
    const label = m[1].trim();
    const isi = m[2].replace(/\*\*|__/g, '').trim();
    if (isi && labelIdentitasDikenal(label)) pasangan.push([label, isi]);
  });
  return {
    identitas: bacaIdentitasDariPasangan(pasangan),
    masterList: hasil.masterList,
    soalList: hasil.soal,
    peringatan: hasil.peringatan,
  };
}

const PETUNJUK_UMUM = [
  'Cara memakai. Ganti isi contoh dengan data Anda, simpan, lalu unggah lewat tombol Impor/Ekspor di bagian atas aplikasi.',
  'Satu file ini mengisi Identitas, Data Master (CP dan ATP), dan Data Soal sekaligus.',
  'Hapus contoh soal yang tidak dipakai. Untuk menambah soal, salin satu blok (dari judul Soal sampai Kesukaran) lalu ubah isinya.',
  'Jangan memakai tabel atau kotak teks. Ketik biasa, satu baris untuk satu isian. Gambar dari perangkat ditambahkan lewat tombol Edit di aplikasi.',
];

/** Menyusun teks terpadu (Markdown). Baris berawalan "> " adalah petunjuk. */
export function buatTeksTerpadu(
  identitas: IdentitasSekolahGuru,
  master: DataMasterItem[],
  soal: DataSoalItem[],
  opsi: { petunjuk?: boolean } = {}
): string {
  const bagian: string[] = [];
  if (opsi.petunjuk) {
    bagian.push('# PETUNJUK');
    PETUNJUK_UMUM.forEach((p) => bagian.push(`> ${p}`));
    bagian.push('>');
    PETUNJUK_ISIAN.forEach((p) => bagian.push(`> ${p.isian} → ${p.aturan}`));
    bagian.push('');
  }
  bagian.push('# IDENTITAS');
  identitasKePasangan(identitas).forEach(([k, v]) => bagian.push(`${k}: ${v ?? ''}`));
  bagian.push('', '# DATA SOAL', '');
  bagian.push(soalToMarkdown(soal, master));
  return bagian.join('\n') + '\n';
}

/** Template: identitas kosong + tiga soal contoh (PG, MCMA, Benar/Salah) lengkap dengan kisi-kisinya. */
export const buatTemplateTerpadu = (): string =>
  buatTeksTerpadu({ ...defaultIdentitas }, CONTOH_MASTER, CONTOH_SOAL, { petunjuk: true });

/** Kerangka contoh untuk prompt AI: bagian IDENTITAS kosong + contoh soal lengkap. */
export const buatKerangkaContohAI = (): string =>
  buatTeksTerpadu({ ...defaultIdentitas }, CONTOH_MASTER, CONTOH_SOAL);
