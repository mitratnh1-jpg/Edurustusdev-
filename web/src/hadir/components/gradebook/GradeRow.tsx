import React from 'react';
import { GradeRecord, Student } from '../../types';
import { getPredikat } from './gradeCalculations';
import { KolomDeskripsi, KolomNilai } from './KolomIsian';
import { hitungNilai } from '../../utils/nilaiAkhir';

interface GradeRowProps {
  student: Student;
  displayNo: number;
  grade: GradeRecord | undefined;
  formatifColumns: number;
  kkm: number;
  onUpdateGrade: (studentId: string, updatedGrade: Partial<GradeRecord>) => void;
}

/** Satu baris matriks nilai murid (React.memo: hanya baris yang datanya berubah yang dirender ulang). */
export const GradeRow = React.memo(function GradeRow({
  student,
  displayNo,
  grade,
  formatifColumns,
  kkm,
  onUpdateGrade,
}: GradeRowProps) {
  const g = grade;
  const formatifArr = g?.formatif || Array(formatifColumns).fill(null);

  const hasil = hitungNilai(g, formatifColumns);
  const totalSum = hasil ? hasil.jumlahSumatif : '-';
  const finalGrade = hasil ? hasil.akhir : null;

  const predikat = finalGrade !== null ? getPredikat(finalGrade, kkm) : null;

  const handleFormatifChange = (tpIndex: number, val: number | null) => {
    const newFormatif = [...(g?.formatif || Array(formatifColumns).fill(null))];
    newFormatif[tpIndex] = val;
    onUpdateGrade(student.id, { formatif: newFormatif, updatedAt: new Date().toISOString() });
  };

  return (
      <tr key={student.id} className="hover:bg-[#f4f1ee]/60 transition-colors group">
        <td className="py-2.5 px-3 text-center text-slate-600 font-mono font-bold sticky left-0 bg-white group-hover:bg-[#f4f1ee] z-10 border-r border-[#e5e0da]">
          {displayNo}
        </td>
        <td className="py-2.5 px-4 font-bold text-slate-900 sticky left-10 bg-white group-hover:bg-[#f4f1ee] z-10 border-r border-[#e5e0da]">
          <div className="truncate max-w-[170px]">{student.nama}</div>
          <div className="text-[10px] text-slate-500 font-mono font-medium">
            NISN: {student.nisn}
          </div>
        </td>

        {/* Formative Cells */}
        {Array.from({ length: formatifColumns }, (_, tpIdx) => {
          const val = formatifArr[tpIdx];
          return (
            <td key={tpIdx} className="py-2 px-1 text-center border-l border-slate-200">
              <KolomNilai
                nilai={val}
                label={`Formatif ${tpIdx + 1}, ${student.nama}`}
                onSimpan={(v) => handleFormatifChange(tpIdx, v)}
                className="w-12 py-1 text-center font-mono font-bold text-xs rounded-xl border border-[#e5e0da] bg-[#f4f1ee] focus:bg-white transition-all"
              />
            </td>
          );
        })}

        {/* STS */}
        <td className="py-2 px-1 text-center border-l border-[#e5e0da] bg-[#fef9c3]/30">
          <KolomNilai
            nilai={g?.sts}
            label={`STS, ${student.nama}`}
            onSimpan={(v) => onUpdateGrade(student.id, { sts: v, updatedAt: new Date().toISOString() })}
            className="w-12 py-1 text-center font-mono font-bold text-xs rounded-xl border border-[#e5e0da] bg-white"
          />
        </td>

        {/* SAS */}
        <td className="py-2 px-1 text-center border-l border-[#e5e0da] bg-[#fef9c3]/30">
          <KolomNilai
            nilai={g?.sas}
            label={`SAS, ${student.nama}`}
            onSimpan={(v) => onUpdateGrade(student.id, { sas: v, updatedAt: new Date().toISOString() })}
            className="w-12 py-1 text-center font-mono font-bold text-xs rounded-xl border border-[#e5e0da] bg-white"
          />
        </td>

        {/* TOTAL SUM */}
        <td className="py-2.5 px-2 text-center border-l border-[#e5e0da] font-mono font-bold text-sky-950 bg-[#e0f2fe]/40">
          {totalSum}
        </td>

        {/* NILAI AKHIR */}
        <td className="py-2.5 px-2 text-center border-l border-[#e5e0da] font-mono font-bold text-xs text-slate-900 bg-[#dcfce7]/50">
          {finalGrade !== null ? finalGrade : '-'}
        </td>

        {/* PREDIKAT */}
        <td className="py-2.5 px-3 text-center border-l border-[#e5e0da] bg-[#ede9fe]/30">
          {predikat ? (
            <div className={`inline-flex flex-col items-center justify-center px-2 py-0.5 rounded-xl border shadow-sm text-[10px] font-bold ${predikat.bg}`}>
              <span>{predikat.letter}</span>
              <span className="text-[8px] font-bold">{predikat.text}</span>
            </div>
          ) : (
            <span className="text-slate-400 font-mono">-</span>
          )}
        </td>

        {/* CATATAN CAPAIAN KOMPETENSI */}
        <td className="py-2 px-4 border-l border-[#e5e0da]">
          <KolomDeskripsi
            nilai={g?.deskripsi || ''}
            label={`Catatan capaian, ${student.nama}`}
            onSimpan={(deskripsi) => onUpdateGrade(student.id, { deskripsi })}
            className="w-full text-[11px] p-2 rounded-xl border border-[#e5e0da] bg-[#f4f1ee] focus:bg-white resize-none text-slate-900 font-medium leading-tight"
          />
        </td>
      </tr>
  );
});
