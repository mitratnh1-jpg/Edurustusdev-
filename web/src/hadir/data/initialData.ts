import type { Jadwal } from '../../lib/jadwal';
import {
  Student,
  ClassRoom,
  AttendanceSession,
  AttendanceRecord,
  GradeRecord,
  JournalEntry,
  FinanceTransaction,
  TeacherProfile,
} from '../types';

export const initialTeacher: TeacherProfile = {
  name: 'Guru Contoh, S.Pd.',
  email: 'guru@contoh.invalid',
  nip: '000000000000000001',
  nuptk: '0000000000000001',
  school: 'Sekolah Contoh',
  handle: '',
  phone: '620000000000',
  mapelUtama: 'Bahasa Inggris',
  bio: 'Profil contoh untuk mode uji coba. Semua nama dan nomor di mode ini rekaan.',
};

export const INITIAL_CLASS_IDS = {
  class1: 'e7b0a82b-6c47-4952-b883-7c87c92b0e01',
  class2: 'f1c4e9d2-3a58-4b71-9c60-8d9e1f2a3b02',
  class3: 'a2b3c4d5-e6f7-48a9-b0c1-d2e3f4a5b603',
  class4: 'b3c4d5e6-f7a8-49b0-c1d2-e3f4a5b6c704',
  class5: 'c4d5e6f7-a8b9-40c1-d2e3-f4a5b6c7d805',
};

export const initialClasses: ClassRoom[] = [
  {
    id: INITIAL_CLASS_IDS.class1,
    nama: 'X TO 4 - Absen Harian',
    tingkat: 'X',
    jurusan: 'Teknik Otomotif',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    mapel: 'Absen Harian & Kejuruan',
    kkm: 75,
    formatifCount: 5,
    tpTitles: {
      1: 'K3LH & Budaya Kerja Bengkel',
      2: 'Dasar Gambar Teknik Mesin',
      3: 'Pengukuran Alat Presisi',
      4: 'Motor Bakar 4 Langkah',
      5: 'Sistem Kelistrikan Bodi',
    },
  },
  {
    id: INITIAL_CLASS_IDS.class2,
    nama: 'XII TJAT 1',
    tingkat: 'XII',
    jurusan: 'Teknik Jaringan Akses Telekomunikasi',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    mapel: 'Bahasa Inggris',
    kkm: 75,
    formatifCount: 5,
    tpTitles: {
      1: 'Technical Reading Comprehension',
      2: 'Grammar & Technical Structure',
      3: 'Listening Comprehension Vokasi',
      4: 'Workplace Conversation',
      5: 'Standard Operating Procedures',
    },
  },
  {
    id: INITIAL_CLASS_IDS.class3,
    nama: 'XII TKJ 1',
    tingkat: 'XII',
    jurusan: 'Teknik Komputer dan Jaringan',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    mapel: 'Administrasi Infrastruktur Jaringan',
    kkm: 78,
    formatifCount: 5,
    tpTitles: {
      1: 'VLAN & Trunking Switch',
      2: 'Routing Statis & Dinamis OSPF',
      3: 'Bandwidth Management Simple Queue',
      4: 'Firewall & NAT Security',
      5: 'Troubleshooting Jaringan WAN',
    },
  },
  {
    id: INITIAL_CLASS_IDS.class4,
    nama: 'XII TJAT 2',
    tingkat: 'XII',
    jurusan: 'Teknik Jaringan Akses Telekomunikasi',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    mapel: 'Bahasa Inggris',
    kkm: 75,
    formatifCount: 5,
  },
  {
    id: INITIAL_CLASS_IDS.class5,
    nama: 'XII TKJ 3',
    tingkat: 'XII',
    jurusan: 'Teknik Komputer dan Jaringan',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    mapel: 'Bahasa Inggris',
    kkm: 75,
    formatifCount: 5,
  },
];

export const INITIAL_STUDENT_IDS: string[] = [
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
  '20000000-0000-4000-8000-000000000006',
  '20000000-0000-4000-8000-000000000007',
  '20000000-0000-4000-8000-000000000008',
  '20000000-0000-4000-8000-000000000009',
  '20000000-0000-4000-8000-000000000010',
  '20000000-0000-4000-8000-000000000011',
  '20000000-0000-4000-8000-000000000012',
  '20000000-0000-4000-8000-000000000013',
  '20000000-0000-4000-8000-000000000014',
  '20000000-0000-4000-8000-000000000015',
  '20000000-0000-4000-8000-000000000016',
  '20000000-0000-4000-8000-000000000017',
  '20000000-0000-4000-8000-000000000018',
  '20000000-0000-4000-8000-000000000019',
  '20000000-0000-4000-8000-000000000020',
  '20000000-0000-4000-8000-000000000021',
  '20000000-0000-4000-8000-000000000022',
  '20000000-0000-4000-8000-000000000023',
  '20000000-0000-4000-8000-000000000024',
  '20000000-0000-4000-8000-000000000025',
  '20000000-0000-4000-8000-000000000026',
  '20000000-0000-4000-8000-000000000027',
  '20000000-0000-4000-8000-000000000028',
  '20000000-0000-4000-8000-000000000029',
  '20000000-0000-4000-8000-000000000030',
  '20000000-0000-4000-8000-000000000031',
  '20000000-0000-4000-8000-000000000032',
  '20000000-0000-4000-8000-000000000033',
];

const RAW_STUDENT_NAMES: { nama: string; gender: 'L' | 'P'; nisn: string; kontakOrtu: string; catatan: string }[] = [
  { nama: 'Adi Contoh', gender: 'L', nisn: '0000000001', kontakOrtu: '620000000001', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Ayu Contoh', gender: 'P', nisn: '0000000002', kontakOrtu: '620000000002', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Bagas Contoh', gender: 'L', nisn: '0000000003', kontakOrtu: '620000000003', catatan: 'Senang praktik langsung.' },
  { nama: 'Bela Contoh', gender: 'P', nisn: '0000000004', kontakOrtu: '620000000004', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Candra Contoh', gender: 'L', nisn: '0000000005', kontakOrtu: '620000000005', catatan: '' },
  { nama: 'Citra Contoh', gender: 'P', nisn: '0000000006', kontakOrtu: '620000000006', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Dimas Contoh', gender: 'L', nisn: '0000000007', kontakOrtu: '620000000007', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Dewi Contoh', gender: 'P', nisn: '0000000008', kontakOrtu: '620000000008', catatan: 'Senang praktik langsung.' },
  { nama: 'Eko Contoh', gender: 'L', nisn: '0000000009', kontakOrtu: '620000000009', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Elsa Contoh', gender: 'P', nisn: '0000000010', kontakOrtu: '620000000010', catatan: '' },
  { nama: 'Fajar Contoh', gender: 'L', nisn: '0000000011', kontakOrtu: '620000000011', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Fitri Contoh', gender: 'P', nisn: '0000000012', kontakOrtu: '620000000012', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Galih Contoh', gender: 'L', nisn: '0000000013', kontakOrtu: '620000000013', catatan: 'Senang praktik langsung.' },
  { nama: 'Gita Contoh', gender: 'P', nisn: '0000000014', kontakOrtu: '620000000014', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Hafiz Contoh', gender: 'L', nisn: '0000000015', kontakOrtu: '620000000015', catatan: '' },
  { nama: 'Hana Contoh', gender: 'P', nisn: '0000000016', kontakOrtu: '620000000016', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Indra Contoh', gender: 'L', nisn: '0000000017', kontakOrtu: '620000000017', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Intan Contoh', gender: 'P', nisn: '0000000018', kontakOrtu: '620000000018', catatan: 'Senang praktik langsung.' },
  { nama: 'Joko Contoh', gender: 'L', nisn: '0000000019', kontakOrtu: '620000000019', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Jihan Contoh', gender: 'P', nisn: '0000000020', kontakOrtu: '620000000020', catatan: '' },
  { nama: 'Kevin Contoh', gender: 'L', nisn: '0000000021', kontakOrtu: '620000000021', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Kirana Contoh', gender: 'P', nisn: '0000000022', kontakOrtu: '620000000022', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Lukman Contoh', gender: 'L', nisn: '0000000023', kontakOrtu: '620000000023', catatan: 'Senang praktik langsung.' },
  { nama: 'Lestari Contoh', gender: 'P', nisn: '0000000024', kontakOrtu: '620000000024', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Maulana Contoh', gender: 'L', nisn: '0000000025', kontakOrtu: '620000000025', catatan: '' },
  { nama: 'Mega Contoh', gender: 'P', nisn: '0000000026', kontakOrtu: '620000000026', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Naufal Contoh', gender: 'L', nisn: '0000000027', kontakOrtu: '620000000027', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Nadia Contoh', gender: 'P', nisn: '0000000028', kontakOrtu: '620000000028', catatan: 'Senang praktik langsung.' },
  { nama: 'Oki Contoh', gender: 'L', nisn: '0000000029', kontakOrtu: '620000000029', catatan: 'Perlu pendampingan membaca.' },
  { nama: 'Putri Contoh', gender: 'P', nisn: '0000000030', kontakOrtu: '620000000030', catatan: '' },
  { nama: 'Panji Contoh', gender: 'L', nisn: '0000000031', kontakOrtu: '620000000031', catatan: 'Aktif saat diskusi kelompok.' },
  { nama: 'Rani Contoh', gender: 'P', nisn: '0000000032', kontakOrtu: '620000000032', catatan: 'Perlu diingatkan membawa buku.' },
  { nama: 'Rangga Contoh', gender: 'L', nisn: '0000000033', kontakOrtu: '620000000033', catatan: 'Senang praktik langsung.' },
];

export const initialStudents: Student[] = RAW_STUDENT_NAMES.map((s, idx) => ({
  id: INITIAL_STUDENT_IDS[idx],
  nisn: s.nisn,
  noUrut: idx + 1,
  nama: s.nama,
  gender: s.gender,
  classId: INITIAL_CLASS_IDS.class1,
  kontakOrtu: s.kontakOrtu,
  catatan: s.catatan,
}));

export const INITIAL_SESSION_IDS = {
  session44: '30000000-0000-4000-8000-000000000044',
  session43: '30000000-0000-4000-8000-000000000043',
  session42: '30000000-0000-4000-8000-000000000042',
  session41: '30000000-0000-4000-8000-000000000041',
};

export const initialSessions: AttendanceSession[] = [
  {
    id: INITIAL_SESSION_IDS.session44,
    classId: INITIAL_CLASS_IDS.class1,
    pertemuanKe: 44,
    tanggal: '2026-10-12',
    mapel: 'Absen Harian & Pemeliharaan Sistem',
    catatan: 'Pertemuan sesi pagi, evaluasi keselamatan kerja bengkel',
    createdAt: '2026-10-12T07:00:00Z',
  },
  {
    id: INITIAL_SESSION_IDS.session43,
    classId: INITIAL_CLASS_IDS.class1,
    pertemuanKe: 43,
    tanggal: '2026-10-10',
    mapel: 'Sistem Injeksi Otomotif',
    catatan: 'Pengujian scanner OBD-II dan pembacaan fault code',
    createdAt: '2026-10-10T07:00:00Z',
  },
  {
    id: INITIAL_SESSION_IDS.session42,
    classId: INITIAL_CLASS_IDS.class1,
    pertemuanKe: 42,
    tanggal: '2026-10-08',
    mapel: 'Kelistrikan Bodi',
    catatan: 'Praktik perakitan lampu kepala dan relay',
    createdAt: '2026-10-08T07:00:00Z',
  },
  {
    id: INITIAL_SESSION_IDS.session41,
    classId: INITIAL_CLASS_IDS.class1,
    pertemuanKe: 41,
    tanggal: '2026-10-05',
    mapel: 'Sistem Rem ABS',
    catatan: 'Bleeding hidrolik dan pengujian sensor kecepatan roda',
    createdAt: '2026-10-05T07:00:00Z',
  },
];

// Generate attendance records for session 44 with full UUID format
export const initialAttendanceRecords: AttendanceRecord[] = initialStudents.map((std, idx) => {
  let status: 'H' | 'S' | 'I' | 'A' | 'D' = 'H';
  let keterangan = '';

  if (std.id === INITIAL_STUDENT_IDS[4]) {
    status = 'I';
    keterangan = 'Izin urusan keluarga';
  } else if (std.id === INITIAL_STUDENT_IDS[6]) {
    status = 'S';
    keterangan = 'Sakit, ada surat';
  } else if (std.id === INITIAL_STUDENT_IDS[3]) {
    status = 'A';
    keterangan = 'Tanpa keterangan';
  }

  const hexSuffix = String(idx + 1).padStart(12, '0');
  return {
    id: `40000000-0044-4000-8000-${hexSuffix}`,
    sessionId: INITIAL_SESSION_IDS.session44,
    studentId: std.id,
    status,
    keterangan,
    updatedAt: '2026-10-12T07:30:00Z',
  };
});

// Initial grades reflecting Kurikulum Merdeka with full UUID format
export const initialGrades: GradeRecord[] = initialStudents.map((std, idx) => {
  let formatif: (number | null)[] = [85, 88, 90, 84, 86];
  let sts: number | null = 86;
  let sas: number | null = 88;

  if (idx === 0) {
    formatif = [75, 78, 70, 72, 70];
    sts = 72;
    sas = 68;
  } else if (idx === 3) {
    formatif = [45, 40, 42, 38, 40];
    sts = 40;
    sas = 40;
  } else if (idx === 4) {
    formatif = [20, 18, 22, 15, 18];
    sts = 18;
    sas = 18;
  } else if (idx === 5) {
    formatif = [42, 40, 45, 38, 40];
    sts = 40;
    sas = 40;
  } else if (idx === 6 || idx === 7 || idx === 8 || idx === 9) {
    formatif = [60, 58, 62, 55, 58];
    sts = 58;
    sas = 58;
  } else if (idx >= 10 && idx <= 12) {
    formatif = [28, 25, 30, 22, 25];
    sts = 25;
    sas = 25;
  } else if (idx % 3 === 0) {
    formatif = [92, 95, 94, 90, 96];
    sts = 94;
    sas = 95;
  } else if (idx % 2 === 0) {
    formatif = [82, 85, 80, 84, 86];
    sts = 85;
    sas = 82;
  }

  const avg = formatif.filter((v): v is number => v !== null).reduce((a, b) => a + b, 0) / (formatif.length || 1);
  let deskripsi = '';
  if (avg >= 85) {
    deskripsi = `Menunjukkan pemahaman sangat unggul dalam TP 1-3 serta mahir mengaplikasikan keselamatan kerja bengkel secara mandiri.`;
  } else if (avg >= 75) {
    deskripsi = `Menunjukkan pencapaian kompetensi yang baik pada sebagian besar tujuan pembelajaran, perlu penguatan lanjutan pada TP 4.`;
  } else {
    deskripsi = `Perlu bimbingan dan pendampingan intensif (remedial) dalam pemahaman konseptual dan praktik kerja TP 1 - TP 5.`;
  }

  const hexSuffix = String(idx + 1).padStart(12, '0');
  return {
    id: `50000000-0000-4000-8000-${hexSuffix}`,
    studentId: std.id,
    classId: INITIAL_CLASS_IDS.class1,
    formatif,
    sts,
    sas,
    deskripsi: `${std.nama} ${deskripsi}`,
    updatedAt: '2026-10-12T08:00:00Z',
  };
});

export const initialJournals: JournalEntry[] = [
  {
    id: '60000000-0000-4000-8000-000000000001',
    tanggal: '2026-10-12',
    pendidik: 'Guru Contoh, S.Pd.',
    mapel: 'Bahasa Inggris',
    classId: INITIAL_CLASS_IDS.class2,
    className: 'XII TJAT 1',
    pertemuanKe: 10,
    jamPelajaran: '13:00 - 13:40 WIB',
    materiKegiatan: 'Latihan Soal TKA: Drill soal TKA Kemendikbudristek Bahasa Inggris & Analisis Teks Prosedural Teknik.',
    absensiCatatan: 'Hadir: 30, sakit: 1 (Bela Contoh), izin: 1 (Candra Contoh).',
    semester: 'Ganjil',
  },
  {
    id: '60000000-0000-4000-8000-000000000002',
    tanggal: '2026-10-12',
    pendidik: 'Guru Contoh, S.Pd.',
    mapel: 'Bahasa Inggris',
    classId: INITIAL_CLASS_IDS.class2,
    className: 'XII TJAT 1',
    pertemuanKe: 4,
    jamPelajaran: '07:15 - 09:15 WIB',
    materiKegiatan: 'Latihan Soal TKA: Drill soal TKA Kemendikbudristek Bahasa Inggris bagian Reading Comprehension.',
    absensiCatatan: 'Semua murid hadir.',
    semester: 'Ganjil',
  },
  {
    id: '60000000-0000-4000-8000-000000000003',
    tanggal: '2026-10-12',
    pendidik: 'Guru Contoh, S.Pd.',
    mapel: 'Bahasa Inggris',
    classId: INITIAL_CLASS_IDS.class5,
    className: 'XII TKJ 3',
    pertemuanKe: 6,
    jamPelajaran: '09:30 - 10:30 WIB',
    materiKegiatan: 'Latihan Soal TKA Kemendikbudristek: Struktur Grammar Bahasa Inggris Teknik.',
    absensiCatatan: 'Hadir: 31, izin: 1.',
    semester: 'Ganjil',
  },
  {
    id: '60000000-0000-4000-8000-000000000004',
    tanggal: '2026-10-12',
    pendidik: 'Guru Contoh, S.Pd.',
    mapel: 'Bahasa Inggris',
    classId: INITIAL_CLASS_IDS.class3,
    className: 'XII TKJ 1',
    pertemuanKe: 8,
    jamPelajaran: '10:30 - 11:30 WIB',
    materiKegiatan: 'Latihan Soal TKA Kemendikbudristek: Drill listening & dialog kontekstual kejuruan.',
    absensiCatatan: 'Hadir: 29, sakit: 2, alpa: 1.',
    semester: 'Ganjil',
  },
  {
    id: '60000000-0000-4000-8000-000000000005',
    tanggal: '2026-10-08',
    pendidik: 'Guru Contoh, S.Pd.',
    mapel: 'Bahasa Inggris',
    classId: INITIAL_CLASS_IDS.class4,
    className: 'XII TJAT 2',
    pertemuanKe: 2,
    jamPelajaran: '07:15 - 09:15 WIB',
    materiKegiatan: 'Drill soal TKA Kemendikbudristek Bahasa Inggris & Penguatan Kosakata Vokasi.',
    absensiCatatan: 'Hadir: 30, sakit: 2.',
    semester: 'Ganjil',
  },
];

export const initialFinances: FinanceTransaction[] = [
  {
    id: '70000000-0000-4000-8000-000000000001',
    tanggal: '2026-10-12',
    classId: INITIAL_CLASS_IDS.class1,
    tipe: 'Pemasukan',
    kategori: 'Kas Kelas',
    keterangan: 'Iuran kas kelas minggu kedua',
    nominal: 275000,
    pencatat: 'Guru Contoh, S.Pd.',
  },
  {
    id: '70000000-0000-4000-8000-000000000002',
    tanggal: '2026-10-12',
    classId: INITIAL_CLASS_IDS.class1,
    tipe: 'Pemasukan',
    kategori: 'Tabungan Siswa',
    keterangan: 'Setoran tabungan Adi Contoh',
    nominal: 15000,
    pencatat: 'Guru Contoh, S.Pd.',
    studentId: INITIAL_STUDENT_IDS[0],
    studentName: 'Adi Contoh',
  },
];

export const initialSchedules: Jadwal[] = [
  { id: 'd3a10000-0000-4000-8000-000000000001', classId: INITIAL_CLASS_IDS.class1, hari: 1, mulai: '07:00', selesai: '08:20', kelas: 'X TO 4 - Absen Harian', mapel: 'Absen Harian & Kejuruan', ruang: '', catatan: '' },
  { id: 'd3a10000-0000-4000-8000-000000000002', classId: INITIAL_CLASS_IDS.class2, hari: 2, mulai: '09:30', selesai: '10:50', kelas: 'XII TJAT 1', mapel: 'Bahasa Inggris', ruang: 'R.12', catatan: '' },
  { id: 'd3a10000-0000-4000-8000-000000000003', classId: INITIAL_CLASS_IDS.class3, hari: 3, mulai: '07:00', selesai: '08:20', kelas: 'XII TKJ 1', mapel: 'Administrasi Infrastruktur Jaringan', ruang: 'Lab TKJ', catatan: '' },
  { id: 'd3a10000-0000-4000-8000-000000000004', classId: INITIAL_CLASS_IDS.class2, hari: 4, mulai: '10:00', selesai: '11:20', kelas: 'XII TJAT 1', mapel: 'Bahasa Inggris', ruang: 'R.12', catatan: '' },
  { id: 'd3a10000-0000-4000-8000-000000000005', classId: INITIAL_CLASS_IDS.class1, hari: 5, mulai: '07:30', selesai: '08:50', kelas: 'X TO 4 - Absen Harian', mapel: 'Absen Harian & Kejuruan', ruang: '', catatan: '' },
];
