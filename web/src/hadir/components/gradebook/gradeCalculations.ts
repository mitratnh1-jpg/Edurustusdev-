import { GradeRecord, Student } from '../../types';
import { hitungNilai } from '../../utils/nilaiAkhir';
import { lebarKolom, type Sel, type SheetExcel } from '../../utils/unduhExcel';

/** Predikat Kurikulum Merdeka berdasarkan nilai akhir & KKM. */
export function getPredikat(score: number, kkm: number) {
  if (score >= 90) return { letter: 'A', text: 'Sangat Baik', bg: 'bg-[#bbf7d0] text-slate-900 border-[#e5e0da]' };
  if (score >= 80) return { letter: 'B', text: 'Baik', bg: 'bg-[#bae6fd] text-sky-950 border-[#e5e0da]' };
  if (score >= kkm) return { letter: 'C', text: 'Cukup', bg: 'bg-[#fef08a] text-amber-950 border-[#e5e0da]' };
  return { letter: 'D', text: 'Perlu Bimbingan', bg: 'bg-[#fecdd3] text-rose-950 border-[#e5e0da]' };
}

/** Statistik kelas: rata-rata, jumlah tuntas, persentase ketuntasan. */
export function computeClassStats(
classStudents: Student[],
gradesMap: Map<string, GradeRecord>,
formatifColumns: number,
kkm: number
) {
  let totalScoreSum = 0;
  let studentsWithScores = 0;
  let tuntasCount = 0;

  classStudents.forEach((s) => {
    const g = gradesMap.get(s.id);
    const hasil = hitungNilai(g, formatifColumns);
    if (!hasil) return;
    studentsWithScores++;
    totalScoreSum += hasil.akhir;
    if (hasil.akhir >= kkm) tuntasCount++;
  });

  const classAverage = studentsWithScores > 0 ? (totalScoreSum / studentsWithScores).toFixed(1) : '0';
  const tuntasPercent = studentsWithScores > 0 ? Math.round((tuntasCount / studentsWithScores) * 100) : 0;

  return { classAverage, tuntasCount, studentsWithScores, tuntasPercent };
}

/** Lembar Excel buku nilai (sesuai urutan/filter yang tampil). */
export function buildGradesSheets(
  filteredStudents: Student[],
  gradesMap: Map<string, GradeRecord>,
  formatifColumns: number,
  kkm: number
): SheetExcel[] {
  const baris: Sel[][] = [[
    'No',
    'NISN',
    'Nama Murid',
    ...Array.from({ length: formatifColumns }, (_, i) => `TP ${i + 1}`),
    'STS',
    'SAS',
    'Nilai Akhir',
    'Predikat',
    'Catatan Capaian Kompetensi',
  ]];

  filteredStudents.forEach((s, idx) => {
    const g = gradesMap.get(s.id);
    const hasil = hitungNilai(g, formatifColumns);
    const kolomTp: Sel[] = Array.from({ length: formatifColumns }, (_, i) => g?.formatif?.[i] ?? '');

    baris.push([
      idx + 1,
      s.nisn || '',
      s.nama,
      ...kolomTp,
      g?.sts ?? '',
      g?.sas ?? '',
      hasil ? hasil.akhir : '-',
      hasil ? getPredikat(hasil.akhir, kkm).letter : '-',
      g?.deskripsi || '',
    ]);
  });

  return [{ nama: 'Nilai', baris, lebar: lebarKolom(baris) }];
}
