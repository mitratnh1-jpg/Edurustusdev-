import { IdentitasSekolahGuru } from '../types';
import { defaultIdentitas } from '../data/defaultData';

/**
 * Identitas sebagai pasangan "nama isian" dan "isi". Dipakai bersama oleh sheet IDENTITAS (Excel)
 * dan bagian IDENTITAS pada file Word / teks, jadi ketiga format selalu memuat isian yang sama.
 */
export const identitasKePasangan = (i: IdentitasSekolahGuru): [string, string][] => [
  ['Nama Sekolah', i.namaSekolah],
  ['Jenjang Sekolah', i.jenjangSekolah || ''],
  ['Instansi Atas 1', i.instansiAtas1 || ''],
  ['Instansi Atas 2', i.instansiAtas2 || ''],
  ['Akreditasi', i.akreditasi || ''],
  ['Alamat Sekolah', i.alamatSekolah || ''],
  ['Email Sekolah', i.emailSekolah || ''],
  ['Website Sekolah', i.websiteSekolah || ''],
  ['Kontak Sekolah', i.kontakSekolah || ''],
  ['Kepala Sekolah', i.kepalaSekolah],
  ['NBM Kepala Sekolah', i.nbmKepalaSekolah],
  ['NIP Kepala Sekolah', i.nipKepalaSekolah],
  ['Label Nomor Kepala', i.labelNomorKepala || ''],
  ['Nomor Kepala', i.nomorKepala || ''],
  ['Mata Pelajaran', i.mataPelajaran],
  ['Kurikulum', i.kurikulum],
  ['Fase', i.fase],
  ['Kelas', i.kelas],
  ['Semester', i.semester],
  ['Kelas / Kompetensi', i.kompetensiKeahlian],
  ['Bentuk Tes', i.bentukTes],
  ['Jenjang Tes', i.namaJenjangTesLengkap],
  ['Jumlah Soal', i.jumlahSoal ? String(i.jumlahSoal) : ''],
  ['Alokasi Waktu', i.alokasiWaktu],
  ['Tahun Ajaran', i.tahunAjaran],
  ['Penyusun', i.penyusun],
  ['NIP Penyusun', i.nipPenyusun],
  ['NBM Penyusun', i.nbmPenyusun],
  ['Label Nomor Penyusun', i.labelNomorPenyusun || ''],
  ['Nomor Penyusun', i.nomorPenyusun || ''],
  ['Buku Sumber', i.bukuSumber],
  ['Tanggal Penyusunan', i.tanggalPenyusunan],
  ['Tempat Penyusunan', i.tempatPenyusunan],
  ['Pendekatan', i.pendekatan],
];

/** Daftar nama isian baku (urut), dipakai untuk mengenali baris IDENTITAS di file teks / Word. */
export const LABEL_IDENTITAS: string[] = identitasKePasangan(defaultIdentitas).map(([k]) => k);

const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();
const LABEL_DIKENAL = new Set([...LABEL_IDENTITAS.map(norm), 'kelas / semester']);

/** Apakah nama isian ini termasuk isian Identitas baku (untuk menyaring baris pembuka file teks). */
export const labelIdentitasDikenal = (label: string) => LABEL_DIKENAL.has(norm(label));

/** Membaca pasangan nama isian dan isi menjadi sebagian identitas. Isi yang kosong dilewati. */
export function bacaIdentitasDariPasangan(pasangan: [string, string][]): Partial<IdentitasSekolahGuru> {
  const hasil: Partial<IdentitasSekolahGuru> = {};

  pasangan.forEach(([label, nilai]) => {
    const key = norm(label);
    const val = String(nilai ?? '').trim();
    if (!key || !val) return;

    // Isian yang namanya persis (dicek lebih dulu agar tidak tertangkap aturan "mengandung" di bawah)
    const persis: Record<string, keyof IdentitasSekolahGuru> = {
      'instansi atas 1': 'instansiAtas1',
      'instansi atas 2': 'instansiAtas2',
      akreditasi: 'akreditasi',
      'alamat sekolah': 'alamatSekolah',
      'email sekolah': 'emailSekolah',
      'website sekolah': 'websiteSekolah',
      'kontak sekolah': 'kontakSekolah',
      'label nomor kepala': 'labelNomorKepala',
      'nomor kepala': 'nomorKepala',
      'label nomor penyusun': 'labelNomorPenyusun',
      'nomor penyusun': 'nomorPenyusun',
      kelas: 'kelas',
    };
    if (persis[key]) {
      (hasil as any)[persis[key]] = val;
      return;
    }

    if (key.includes('nama sekolah')) hasil.namaSekolah = val;
    else if (key.includes('jenjang sekolah')) {
      const v = val.toUpperCase();
      hasil.jenjangSekolah =
        v.includes('SMK') || v.includes('MAK') ? 'SMK/MAK'
        : v.includes('SMA') || v === 'MA' || v.includes('ALIYAH') ? 'SMA/MA'
        : v.includes('SMP') || v.includes('MTS') || v.includes('TSANAWIYAH') ? 'SMP/MTs'
        : v.includes('SD') || v === 'MI' || v.includes('IBTIDAIYAH') ? 'SD/MI'
        : '';
    } else if (key.includes('kepala sekolah') && !key.includes('nbm') && !key.includes('nip')) hasil.kepalaSekolah = val;
    else if (key.includes('nbm kepala')) hasil.nbmKepalaSekolah = val;
    else if (key.includes('nip kepala')) hasil.nipKepalaSekolah = val;
    else if (key.includes('mata pelajaran')) hasil.mataPelajaran = val;
    else if (key.includes('kurikulum')) hasil.kurikulum = val;
    else if (key.includes('fase')) hasil.fase = val;
    else if (key.includes('kelas / semester') || key.includes('semester')) {
      if (val.includes('/')) {
        const [kelas, semester] = val.split('/');
        if (kelas?.trim()) hasil.kelas = kelas.trim();
        if (semester?.trim()) hasil.semester = semester.trim();
      } else {
        hasil.semester = val;
      }
    } else if (key.includes('kompetensi')) hasil.kompetensiKeahlian = val;
    else if (key.includes('bentuk tes')) hasil.bentukTes = val;
    else if (key.includes('jenjang tes')) {
      hasil.namaJenjangTesLengkap = val;
      if (val.includes('TKA') || val.toLowerCase().includes('akademik')) hasil.jenjangTes = 'TKA';
      else if (val.includes('ASTS') || val.includes('PSTS') || val.includes('PTS') || val.includes('Tengah')) hasil.jenjangTes = 'ASTS';
      else if (val.includes('ASAJ') || val.includes('PSAJ') || val.includes('Akhir Jenjang')) hasil.jenjangTes = 'ASAJ';
      else if (val.includes('ASAT') || val.includes('Akhir Tahun') || val.includes('Kenaikan')) hasil.jenjangTes = 'ASAT';
      else if (val.includes('ASAS') || val.includes('PSAS') || val.includes('PAS') || val.includes('Akhir Semester')) hasil.jenjangTes = 'ASAS';
    } else if (key.includes('jumlah soal')) {
      const n = parseInt(val, 10);
      if (!isNaN(n)) hasil.jumlahSoal = n;
    } else if (key.includes('alokasi waktu')) hasil.alokasiWaktu = val;
    else if (key.includes('tahun ajaran')) hasil.tahunAjaran = val;
    else if (key.includes('nip penyusun')) hasil.nipPenyusun = val;
    else if (key.includes('nbm penyusun')) hasil.nbmPenyusun = val;
    else if (key.includes('tanggal penyusunan')) hasil.tanggalPenyusunan = val;
    else if (key.includes('tempat penyusunan')) hasil.tempatPenyusunan = val;
    else if (key.includes('penyusun')) hasil.penyusun = val;
    else if (key.includes('buku sumber')) hasil.bukuSumber = val;
    else if (key.includes('pendekatan')) hasil.pendekatan = val;
  });

  return hasil;
}
