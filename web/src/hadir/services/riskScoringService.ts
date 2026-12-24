import { Student, AttendanceRecord, GradeRecord, RiskLevel, RiskPrediction, ClassRoom } from '../types';
import { hitungNilai } from '../utils/nilaiAkhir';
import { buildGradeDescription } from './journalSync';

export const BATAS_PERHATIAN = { tinggi: 60, sedang: 35, rendah: 15 } as const;

const jepit = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function poinNilai(nilai: number, kkm: number): number {
  if (nilai < kkm) return Math.min(70, 35 + (kkm - nilai) * 1.5);
  const ruang = Math.max(1, Math.min(10, 100 - kkm));
  return jepit(10 * (1 - (nilai - kkm) / ruang), 0, 10);
}

function tingkat(skor: number): RiskLevel {
  if (skor >= BATAS_PERHATIAN.tinggi) return 'Tinggi';
  if (skor >= BATAS_PERHATIAN.sedang) return 'Sedang';
  if (skor >= BATAS_PERHATIAN.rendah) return 'Rendah';
  return 'Aman';
}

const SARAN: Record<RiskLevel, string> = {
  Tinggi: 'Bicarakan dengan murid dan walinya, lalu jadwalkan pendampingan untuk materi yang belum tuntas.',
  Sedang: 'Pantau dua pekan ke depan dan beri latihan tambahan atau tutor sebaya.',
  Rendah: 'Beri umpan balik berkala pada tugas dan kehadirannya.',
  Aman: 'Pertahankan. Tawarkan pengayaan bila murid siap.',
  'Belum ada data': 'Isi presensi atau nilai dulu agar murid ini bisa dilihat perkembangannya.',
};

export function computeRiskScore(
  student: Student,
  classroom: ClassRoom,
  attendances: AttendanceRecord[],
  gradeRecord?: GradeRecord
): RiskPrediction {
  const kkm = classroom.kkm || 75;
  const presensi = attendances.filter((a) => a.studentId === student.id && a.status);
  const jumlah = (...kode: string[]) => presensi.filter((a) => kode.includes(a.status)).length;
  const total = presensi.length;
  const alpa = jumlah('A');
  const izinSakit = jumlah('S', 'I');
  const hasil = hitungNilai(gradeRecord, classroom.formatifCount);
  const nilai = hasil?.akhir ?? null;
  const kehadiran = total > 0 ? Math.round((jumlah('H', 'D') / total) * 100) : null;
  const dasar = {
    studentId: student.id,
    studentName: student.nama,
    nisn: student.nisn,
    nilai,
    kehadiran,
    autoReportDescription: buildGradeDescription(student.nama, nilai, kkm),
  };

  if (nilai === null && kehadiran === null) {
    return { ...dasar, riskScore: 0, riskLevel: 'Belum ada data', keyFactors: [], suggestedAction: SARAN['Belum ada data'] };
  }

  const pembagi = Math.max(total, 5);
  const formatif = hasil?.formatif ?? [];
  const turun = formatif.length >= 2 ? formatif[0] - formatif[formatif.length - 1] : 0;
  const skor =
    (nilai === null ? 0 : poinNilai(nilai, kkm)) +
    Math.min(60, (alpa / pembagi) * 200) +
    jepit((izinSakit / pembagi - 0.1) * 60, 0, 15) +
    (turun > 10 ? Math.min(10, turun / 2) : 0);
  const riskScore = Math.round(jepit(skor, 0, 100));
  const riskLevel = tingkat(riskScore);

  const keyFactors: string[] = [];
  if (nilai === null) keyFactors.push('Belum ada nilai. Penilaian ini hanya dari presensi.');
  else if (nilai < kkm) keyFactors.push(`Nilai akhir sementara ${nilai}, di bawah KKM ${kkm}.`);
  else keyFactors.push(`Nilai akhir sementara ${nilai}, sudah mencapai KKM ${kkm}.`);
  if (kehadiran === null) keyFactors.push('Belum ada presensi. Penilaian ini hanya dari nilai.');
  if (alpa > 0) keyFactors.push(`Alpa ${alpa} kali dari ${total} pertemuan.`);
  if (izinSakit / pembagi > 0.1) keyFactors.push(`Sakit atau izin ${izinSakit} kali dari ${total} pertemuan.`);
  if (turun > 10) keyFactors.push(`Nilai formatif turun ${Math.round(turun)} angka dari yang pertama ke yang terakhir.`);
  else if (turun < -10) keyFactors.push(`Nilai formatif naik ${Math.round(-turun)} angka dari yang pertama ke yang terakhir.`);

  return { ...dasar, riskScore, riskLevel, keyFactors, suggestedAction: SARAN[riskLevel] };
}
