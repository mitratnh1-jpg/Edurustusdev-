/**
 * Daftar pilihan untuk Generator Prompt (fase, kelas, semester, pendekatan, metode, pendekatan bahasa,
 * bentuk refleksi, dan rubrik penilaian). Satu sumber agar prompt, template Excel, dan dokumentasi sama.
 * Kolom "ket" dipakai sebagai petunjuk bagi AI saat mengisi kolom Excel terkait.
 */
import { FASE_BY_KELAS, FASE_LABEL, JENJANG_LIST, type Jenjang } from '../../rpp/utils/jenjang';

export interface Opsi {
  label: string;
  /** Petunjuk singkat untuk AI (aspek yang dinilai, cara pelaksanaan). */
  ket?: string;
}

export const SEMESTER_OPSI: string[] = ['1 (Ganjil)', '2 (Genap)'];

export const PENDEKATAN_OPSI: string[] = [
  'Deep Learning (Mindful, Meaningful, Joyful)',
  'Saintifik',
  'Kontekstual (CTL)',
  'Berdiferensiasi',
  'TPACK',
  'STEAM',
  'Pembelajaran Sosial dan Emosional (PSE)',
  'Culturally Responsive Teaching',
];

export const METODE_OPSI: string[] = [
  'Problem Based Learning',
  'Project Based Learning',
  'Discovery Learning',
  'Inquiry Learning',
  'Teaching Factory',
  'Cooperative Learning',
  'Flipped Classroom',
  'Diskusi',
  'Demonstrasi',
  'Praktik',
  'Role Play dan Simulasi',
  'Game Based Learning',
];

export const PENDEKATAN_BAHASA_OPSI: Opsi[] = [
  { label: 'Genre-Based Approach (Teaching-Learning Cycle)', ket: 'Building Knowledge of the Field, Modelling, Joint Construction, Independent Construction' },
  { label: 'Text-Based Approach', ket: 'teks dipelajari lewat tujuan sosial, struktur, dan unsur kebahasaan' },
  { label: 'Communicative Language Teaching (CLT)', ket: 'bahasa dilatih lewat komunikasi nyata, bukan hafalan tata bahasa' },
  { label: 'Task-Based Language Teaching (TBLT)', ket: 'pre-task, task cycle, language focus' },
  { label: 'Content and Language Integrated Learning (CLIL)', ket: 'bahasa dan isi materi mapel dipelajari bersamaan' },
  { label: 'Presentation-Practice-Production (PPP)', ket: 'penyajian bahasa, latihan terbimbing, produksi bebas' },
  { label: 'Integrated Skills Approach', ket: 'menyimak, berbicara, membaca, dan menulis dipadukan' },
  { label: 'Scaffolding', ket: 'bantuan bertahap dan dilepas sesuai kemampuan murid' },
  { label: 'Total Physical Response (TPR)', ket: 'bahasa dipelajari lewat gerak dan perintah' },
  { label: 'Whole Language Approach', ket: 'bahasa dipelajari utuh dalam konteks bermakna' },
  { label: 'Pendekatan Literasi', ket: 'membaca, menulis, menyimak, berbicara, dan memirsa' },
  { label: 'Translanguaging', ket: 'bahasa ibu dan bahasa target dimanfaatkan sebagai jembatan' },
  { label: 'Lexical Approach', ket: 'kosakata dan frasa bermakna (chunks) sebagai fokus' },
];

export const REFLEKSI_OPSI: Opsi[] = [
  { label: 'Refleksi 3-2-1', ket: '3 hal dipelajari, 2 hal menarik atau sulit, 1 hal ingin diperbaiki' },
  { label: 'Kaizen', ket: 'satu perbaikan kecil yang akan dilakukan pada pertemuan berikutnya' },
  { label: 'Jurnal Refleksi Murid', ket: 'murid menulis perasaan, tantangan, dan komitmen belajar' },
  { label: 'Exit Ticket', ket: 'satu pertanyaan atau pernyataan singkat sebelum murid keluar kelas' },
  { label: 'Angket Emotikon', ket: 'murid menandai paham, cukup paham, atau belum paham tiap kompetensi' },
  { label: 'KWL (Know-Want-Learned)', ket: 'yang sudah diketahui, ingin diketahui, dan telah dipelajari' },
  { label: 'Start-Stop-Continue', ket: 'hal yang mulai dilakukan, dihentikan, dan dilanjutkan' },
  { label: 'Plus-Minus-Interesting (PMI)', ket: 'sisi positif, sisi kurang, dan hal menarik pembelajaran' },
  { label: 'Refleksi Berpasangan (Think-Pair-Share)', ket: 'murid merenung, berbagi dengan teman, lalu dengan kelas' },
  { label: 'Umpan Balik Teman Sejawat', ket: 'murid memberi dua pujian dan satu saran pada karya teman' },
  { label: 'Penilaian Diri (Checklist)', ket: 'murid mencentang indikator yang sudah dikuasai' },
  { label: 'Jurnal Refleksi Guru', ket: 'guru menilai keterlibatan murid, ketercapaian tujuan, dan efektivitas waktu' },
];

export const RUBRIK_OPSI: Opsi[] = [
  { label: 'Rubrik Analitik', ket: 'tiap aspek dinilai terpisah dengan deskripsi per level' },
  { label: 'Rubrik Holistik', ket: 'satu penilaian utuh dengan deskripsi per level' },
  { label: 'Rubrik Unjuk Kerja (Performance)', ket: 'kesiapan, ketepatan langkah, hasil, dan sikap kerja' },
  { label: 'Rubrik Produk / Proyek', ket: 'kesesuaian tema, kualitas isi, kreativitas, dan ketepatan waktu' },
  { label: 'Rubrik Presentasi', ket: 'isi, sistematika, bahasa dan suara, percaya diri, tanya jawab' },
  { label: 'Rubrik Berbicara (Speaking)', ket: 'kelancaran, ketepatan kosakata dan tata bahasa, pelafalan, isi pesan' },
  { label: 'Rubrik Menulis (Writing)', ket: 'isi gagasan, organisasi teks, kosakata dan tata bahasa, ejaan dan tanda baca' },
  { label: 'Rubrik Membaca dan Menyimak', ket: 'pemahaman gagasan utama, rincian, simpulan, dan kosakata dalam konteks' },
  { label: 'Rubrik Diskusi dan Kolaborasi', ket: 'partisipasi, menghargai pendapat, pembagian tugas, kontribusi' },
  { label: 'Rubrik Observasi Sikap dan Profil Lulusan', ket: 'dimensi profil lulusan yang dipilih, diamati selama kegiatan' },
  { label: 'Rubrik Penilaian Diri', ket: 'murid menilai usaha, pemahaman, dan kesulitannya sendiri' },
  { label: 'Rubrik Penilaian Antarteman', ket: 'murid menilai kontribusi dan hasil kerja teman' },
  { label: 'Rubrik Portofolio', ket: 'kelengkapan, perkembangan, kualitas karya, dan refleksi' },
  { label: 'Rubrik KKTP (Berkembang, Cakap, Mahir)', ket: 'tiga level ketercapaian per tujuan pembelajaran' },
  { label: 'Daftar Periksa (Checklist)', ket: 'indikator ya atau tidak untuk keterampilan prosedural' },
  { label: 'Skala Penilaian (Rating Scale)', ket: 'indikator dengan skala 1 sampai 4' },
];

/** Jenjang → fase yang mungkin. Tanpa jenjang, semua fase A-F tampil. */
const FASE_JENJANG: Record<Jenjang, string[]> = {
  SD: ['A', 'B', 'C'],
  SMP: ['D'],
  SMA: ['E', 'F'],
  SMK: ['E', 'F'],
};

export const faseUntukJenjang = (j?: Jenjang | ''): string[] => (j ? FASE_JENJANG[j] : ['A', 'B', 'C', 'D', 'E', 'F']);

export const labelFase = (f: string): string => FASE_LABEL[f] ?? `Fase ${f}`;

/** Daftar kelas (angka romawi) menurut jenjang dan fase yang sudah dipilih. */
export function kelasUntukPilihan(j?: Jenjang | '', fase?: string): string[] {
  const dariJenjang = j ? JENJANG_LIST.find((x) => x.id === j)?.kelas ?? [] : Object.keys(FASE_BY_KELAS);
  return dariJenjang.filter((k) => !fase || FASE_BY_KELAS[k] === fase);
}

export const faseDariKelasPilihan = (kelas: string): string => FASE_BY_KELAS[kelas] ?? '';

/** Cari keterangan AI untuk sebuah pilihan; pilihan ketikan sendiri tidak punya keterangan. */
export function ketOpsi(daftar: Opsi[], label: string): string {
  return daftar.find((o) => o.label === label)?.ket ?? '';
}
