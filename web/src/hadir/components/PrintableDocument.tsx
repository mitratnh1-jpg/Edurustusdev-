import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import {
  Student,
  AttendanceSession,
  AttendanceRecord,
  GradeRecord,
  JournalEntry,
  FinanceTransaction,
  ClassRoom,
  TeacherProfile,
  PrintConfig,
} from '../types';
import {
  getSavedPrintConfig,
  kopKontak,
  titimangsa,
  parseLogoEmbed,
  TUT_WURI_LOGO_URL,
} from '../utils/printConfig';
import { tglAngka, tglPanjang } from '../../lib/tanggal';

export type PrintableDocumentType =
  | 'attendance'
  | 'recap'
  | 'gradebook'
  | 'journal'
  | 'finance';

interface PrintableDocumentProps {
  type: PrintableDocumentType;
  isOpen?: boolean;
  onClose?: () => void;
  activeClass?: ClassRoom | null;
  teacher?: TeacherProfile | null;
  schoolName: string;
  printConfig?: PrintConfig;
  // Specific data
  students?: Student[];
  session?: AttendanceSession | null;
  sessions?: AttendanceSession[];
  attendanceRecords?: AttendanceRecord[];
  grades?: GradeRecord[];
  journals?: JournalEntry[];
  financeTransactions?: FinanceTransaction[];
}

export const PrintableDocument: React.FC<PrintableDocumentProps> = ({
  type,
  isOpen = false,
  onClose,
  activeClass,
  teacher,
  schoolName,
  printConfig,
  students = [],
  session,
  sessions = [],
  attendanceRecords = [],
  grades = [],
  journals = [],
  financeTransactions = [],
}) => {
  // Use passed printConfig or load from storage
  const cfg = printConfig || getSavedPrintConfig(schoolName);
  const printableClass: ClassRoom = activeClass || {
    id: '',
    nama: 'Kelas belum dipilih',
    tingkat: '',
    jurusan: '',
    tahunAjaran: '-',
    semester: 'Ganjil',
    mapel: '-',
    kkm: 75,
    formatifCount: 5,
    tpTitles: {},
  };
  const printableTeacher: TeacherProfile = teacher || {
    name: 'Pendidik',
    email: '',
    nip: '-',
    nuptk: '',
    school: schoolName,
    handle: '',
    phone: '',
    mapelUtama: '',
    bio: '',
  };

  // Reference to #print-root element for portal
  const [printTarget, setPrintTarget] = useState<HTMLElement | null>(() => {
    if (typeof document !== 'undefined') {
      let el = document.getElementById('print-root');
      if (!el) {
        el = document.createElement('div');
        el.id = 'print-root';
        document.body.appendChild(el);
      }
      return el;
    }
    return null;
  });

  useEffect(() => {
    if (typeof document !== 'undefined' && !printTarget) {
      let el = document.getElementById('print-root');
      if (!el) {
        el = document.createElement('div');
        el.id = 'print-root';
        document.body.appendChild(el);
      }
      setPrintTarget(el);
    }
  }, [printTarget]);

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const signatureDate = cfg.customDateText?.trim() ? cfg.customDateText.trim() : todayFormatted;

  const handlePrint = () => {
    // Brief timeout to guarantee DOM portal flush before print dialog opens
    setTimeout(() => {
      window.print();
    }, 50);
  };

  const parsedLogo = parseLogoEmbed(cfg.logoEmbedCode);

  // Logo sekolah selalu berupa URL gambar yang dirender lewat <img>; tidak ada HTML/SVG inject.
  const renderSchoolLogo = () => {
    if (parsedLogo.type === 'img' && parsedLogo.content) {
      return (
        <img
          src={parsedLogo.content}
          alt="Logo Sekolah"
          className="max-w-[72px] max-h-[72px] sm:max-w-[82px] sm:max-h-[82px] object-contain mx-auto"
          referrerPolicy="no-referrer"
        />
      );
    }
    return (
      <img
        src={TUT_WURI_LOGO_URL}
        alt="Logo Tut Wuri"
        className="max-w-[70px] max-h-[70px] sm:max-w-[78px] sm:max-h-[78px] object-contain mx-auto"
      />
    );
  };

  const renderTutWuriLogo = () => (
    <img
      src={TUT_WURI_LOGO_URL}
      alt="Lambang Tut Wuri Handayani"
      className="max-w-[70px] max-h-[70px] sm:max-w-[78px] sm:max-h-[78px] object-contain mx-auto"
    />
  );

  const renderLeftSlot = () => {
    if (cfg.logoPosition === 'left') {
      return renderSchoolLogo();
    }
    if (cfg.showTutWuriLogo) {
      return renderTutWuriLogo();
    }
    return <div className="w-4 shrink-0" />;
  };

  const renderRightSlot = () => {
    if (cfg.logoPosition === 'right' || cfg.logoPosition === 'both') {
      return renderSchoolLogo();
    }
    if (cfg.logoPosition === 'left' && cfg.showTutWuriLogo) {
      return renderTutWuriLogo();
    }
    return <div className="w-4 shrink-0" />;
  };

  // Determine Kop border style
  const getKopBorderClass = () => {
    if (cfg.borderStyle === 'solid') return 'border-b-2 border-black';
    if (cfg.borderStyle === 'thick') return 'border-b-4 border-black';
    return 'border-b-4 border-double border-black';
  };

  // Content renderer based on type
  const renderDocumentContent = () => {
    switch (type) {
      case 'attendance': {
        const activeSess = session || sessions[0];
        const recordsMap = new Map<string, AttendanceRecord>();
        if (activeSess) {
          attendanceRecords
            .filter((r) => r.sessionId === activeSess.id)
            .forEach((r) => recordsMap.set(r.studentId, r));
        }

        let hadirCount = 0;
        let sakitCount = 0;
        let izinCount = 0;
        let alpaCount = 0;
        let dispenCount = 0;
        let belumDiabsen = 0;

        students.forEach((s) => {
          const rec = recordsMap.get(s.id);
          const st = rec?.status;
          if (st === 'H') hadirCount++;
          else if (st === 'S') sakitCount++;
          else if (st === 'I') izinCount++;
          else if (st === 'A') alpaCount++;
          else if (st === 'D') dispenCount++;
          else belumDiabsen++;
        });

        const percent = students.length > 0 ? Math.round((hadirCount / students.length) * 100) : 0;

        return (
          <div className="text-black bg-white">
            <div className="text-center mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider underline">
                DAFTAR HADIR MURID PERTEMUAN TATAP MUKA
              </h2>
              <p className="text-xs font-semibold mt-1">
                Pertemuan Ke-{activeSess?.pertemuanKe || 1} • Tanggal:{' '}
                {activeSess ? tglPanjang(activeSess.tanggal, true) : todayFormatted}
              </p>
            </div>

            {/* Meta Table */}
            <table className="w-full text-xs mb-3 border-none">
              <tbody>
                <tr>
                  <td className="w-28 font-semibold py-0.5">Satuan Pendidikan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{cfg.schoolName}</td>
                  <td className="w-28 font-semibold py-0.5">Mata Pelajaran</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5">{activeSess?.mapel || printableClass.mapel}</td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Kelas / Rombel</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableClass.nama}</td>
                  <td className="font-semibold py-0.5">Tahun Ajaran</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">
                    {printableClass.tahunAjaran} ({printableClass.semester})
                  </td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Guru Pengampu</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">{printableTeacher.name}</td>
                  <td className="font-semibold py-0.5">Topik / Materi</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 italic">
                    {activeSess?.catatan || 'Praktikum dan Pembelajaran Tatap Muka'}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Formal Data Table */}
            <table className="w-full text-[11px] border-collapse border border-black mb-4">
              <thead>
                <tr className="bg-slate-100 font-bold text-center">
                  <th className="border border-black py-1.5 px-2 w-10">NO</th>
                  <th className="border border-black py-1.5 px-2 w-28">NISN</th>
                  <th className="border border-black py-1.5 px-3 text-left">NAMA MURID</th>
                  <th className="border border-black py-1.5 px-2 w-12">L/P</th>
                  <th className="border border-black py-1.5 px-2 w-20">STATUS</th>
                  <th className="border border-black py-1.5 px-3 text-left">KETERANGAN / ALASAN</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student, idx) => {
                  const rec = recordsMap.get(student.id);
                  const status = rec?.status || '-';
                  let statusLabel = '-';
                  if (status === 'H') statusLabel = 'Hadir';
                  else if (status === 'S') statusLabel = 'Sakit';
                  else if (status === 'I') statusLabel = 'Izin';
                  else if (status === 'A') statusLabel = 'Alfa';
                  else if (status === 'D') statusLabel = 'Dispen';

                  return (
                    <tr key={student.id} className="text-center even:bg-slate-50/50">
                      <td className="border border-black py-1 px-2 font-mono">{student.noUrut || idx + 1}</td>
                      <td className="border border-black py-1 px-2 font-mono">{student.nisn}</td>
                      <td className="border border-black py-1 px-3 text-left font-medium">
                        {student.nama}
                      </td>
                      <td className="border border-black py-1 px-2 font-mono">{student.gender}</td>
                      <td className="border border-black py-1 px-2 font-bold font-mono">
                        {statusLabel}
                      </td>
                      <td className="border border-black py-1 px-3 text-left italic">
                        {rec?.keterangan || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Summary Statistics Box */}
            <div className="border border-black p-2 mb-6 text-xs bg-slate-50">
              <span className="font-bold underline block mb-1">Rekapitulasi Kehadiran:</span>
              <div className="grid grid-cols-6 gap-2 text-center font-semibold">
                <div>Total Murid: {students.length}</div>
                <div>Hadir (H): {hadirCount}</div>
                <div>Sakit (S): {sakitCount}</div>
                <div>Izin (I): {izinCount}</div>
                <div>Alfa (A): {alpaCount}</div>
                <div>% Kehadiran: {percent}%</div>
              </div>
            </div>
          </div>
        );
      }

      case 'recap': {
        const studentRecaps = students.map((std) => {
          let h = 0;
          let s = 0;
          let i = 0;
          let a = 0;
          let d = 0;

          attendanceRecords
            .filter((rec) => rec.studentId === std.id && sessions.some((sess) => sess.id === rec.sessionId))
            .forEach((rec) => {
              if (rec.status === 'H') h++;
              else if (rec.status === 'S') s++;
              else if (rec.status === 'I') i++;
              else if (rec.status === 'A') a++;
              else if (rec.status === 'D') d++;
            });

          const total = h + s + i + a + d || 1;
          const percentage = Math.round((h / total) * 100);
          return { student: std, h, s, i, a, d, percentage };
        });

        return (
          <div className="text-black bg-white">
            <div className="text-center mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider underline">
                REKAPITULASI PRESENSI & KEHADIRAN MURID
              </h2>
              <p className="text-xs font-semibold mt-1">
                Tahun Ajaran {printableClass.tahunAjaran} • Semester {printableClass.semester}
              </p>
            </div>

            {/* Meta Table */}
            <table className="w-full text-xs mb-3 border-none">
              <tbody>
                <tr>
                  <td className="w-28 font-semibold py-0.5">Satuan Pendidikan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{cfg.schoolName}</td>
                  <td className="w-28 font-semibold py-0.5">Jumlah Sesi Selesai</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5">{sessions.length} Pertemuan</td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Kelas / Rombel</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableClass.nama}</td>
                  <td className="font-semibold py-0.5">Guru Pengampu</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">{printableTeacher.name}</td>
                </tr>
              </tbody>
            </table>

            {/* Formal Recap Table */}
            <table className="w-full text-[11px] border-collapse border border-black mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold text-center">
                  <th className="border border-black py-1.5 px-1 w-8">NO</th>
                  <th className="border border-black py-1.5 px-2 w-24">NISN</th>
                  <th className="border border-black py-1.5 px-3 text-left">NAMA MURID</th>
                  <th className="border border-black py-1.5 px-1 w-10">L/P</th>
                  <th className="border border-black py-1.5 px-1 w-10">H</th>
                  <th className="border border-black py-1.5 px-1 w-10">S</th>
                  <th className="border border-black py-1.5 px-1 w-10">I</th>
                  <th className="border border-black py-1.5 px-1 w-10">A</th>
                  <th className="border border-black py-1.5 px-1 w-10">D</th>
                  <th className="border border-black py-1.5 px-1 w-14">%</th>
                  <th className="border border-black py-1.5 px-2 w-28 text-left">KETERANGAN</th>
                </tr>
              </thead>
              <tbody>
                {studentRecaps.map((item, idx) => (
                  <tr key={item.student.id} className="text-center even:bg-slate-50/50">
                    <td className="border border-black py-1 px-1 font-mono">{item.student.noUrut || idx + 1}</td>
                    <td className="border border-black py-1 px-2 font-mono">{item.student.nisn}</td>
                    <td className="border border-black py-1 px-3 text-left font-medium">
                      {item.student.nama}
                    </td>
                    <td className="border border-black py-1 px-1 font-mono">{item.student.gender}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.h}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.s}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.i}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.a}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.d}</td>
                    <td className="border border-black py-1 px-1 font-mono font-bold">
                      {item.percentage}%
                    </td>
                    <td className="border border-black py-1 px-2 text-left text-[10px]">
                      {item.percentage >= 90
                        ? 'Sangat Baik'
                        : item.percentage >= 80
                        ? 'Baik'
                        : 'Perlu Pembinaan'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'gradebook': {
        const gradeList = students.map((std) => {
          const g = grades.find((gr) => gr.studentId === std.id);
          const validFormatif = (g?.formatif || []).filter(
            (v): v is number => v !== null && !isNaN(v)
          );
          const formatifAvg =
            validFormatif.length > 0
              ? validFormatif.reduce((a, b) => a + b, 0) / validFormatif.length
              : 0;
          const sts = g?.sts ?? (formatifAvg ? Math.round(formatifAvg) : null);
          const sas = g?.sas ?? (formatifAvg ? Math.round(formatifAvg) : null);
          const finalScore = Math.round(formatifAvg * 0.5 + (sts || 0) * 0.25 + (sas || 0) * 0.25);
          return {
            student: std,
            formatif: g?.formatif || [],
            formatifAvg: Math.round(formatifAvg),
            sts,
            sas,
            finalScore,
            deskripsi: g?.deskripsi || 'Mencapai tujuan pembelajaran dengan kriteria baik.',
          };
        });

        return (
          <div className="text-black bg-white">
            <div className="text-center mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider underline">
                BUKU DAFTAR NILAI & CAPAIAN ASESMEN KURIKULUM MERDEKA
              </h2>
              <p className="text-xs font-semibold mt-1">
                Tahun Ajaran {printableClass.tahunAjaran} • Semester {printableClass.semester}
              </p>
            </div>

            {/* Meta Table */}
            <table className="w-full text-xs mb-3 border-none">
              <tbody>
                <tr>
                  <td className="w-28 font-semibold py-0.5">Satuan Pendidikan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{cfg.schoolName}</td>
                  <td className="w-28 font-semibold py-0.5">KKM / Kriteria TP</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5">{printableClass.kkm}</td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Kelas / Rombel</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableClass.nama}</td>
                  <td className="font-semibold py-0.5">Mata Pelajaran</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableClass.mapel}</td>
                </tr>
              </tbody>
            </table>

            {/* Formal Grade Table */}
            <table className="w-full text-[10px] border-collapse border border-black mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold text-center">
                  <th className="border border-black py-1.5 px-1 w-7">NO</th>
                  <th className="border border-black py-1.5 px-2 w-20">NISN</th>
                  <th className="border border-black py-1.5 px-2 text-left">NAMA MURID</th>
                  <th className="border border-black py-1.5 px-1 w-8">L/P</th>
                  <th className="border border-black py-1.5 px-1 w-9">TP 1</th>
                  <th className="border border-black py-1.5 px-1 w-9">TP 2</th>
                  <th className="border border-black py-1.5 px-1 w-9">TP 3</th>
                  <th className="border border-black py-1.5 px-1 w-9">TP 4</th>
                  <th className="border border-black py-1.5 px-1 w-9">TP 5</th>
                  <th className="border border-black py-1.5 px-1 w-10">RATA</th>
                  <th className="border border-black py-1.5 px-1 w-9">STS</th>
                  <th className="border border-black py-1.5 px-1 w-9">SAS</th>
                  <th className="border border-black py-1.5 px-1 w-10 font-black">AKHIR</th>
                  <th className="border border-black py-1.5 px-2 text-left">DESKRIPSI CAPAIAN</th>
                </tr>
              </thead>
              <tbody>
                {gradeList.map((item, idx) => (
                  <tr key={item.student.id} className="text-center even:bg-slate-50/50">
                    <td className="border border-black py-1 px-1 font-mono">{item.student.noUrut || idx + 1}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.student.nisn}</td>
                    <td className="border border-black py-1 px-2 text-left font-medium">
                      {item.student.nama}
                    </td>
                    <td className="border border-black py-1 px-1 font-mono">{item.student.gender}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.formatif[0] ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.formatif[1] ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.formatif[2] ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.formatif[3] ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.formatif[4] ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono font-semibold">
                      {item.formatifAvg || '-'}
                    </td>
                    <td className="border border-black py-1 px-1 font-mono">{item.sts ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono">{item.sas ?? '-'}</td>
                    <td className="border border-black py-1 px-1 font-mono font-bold text-black">
                      {item.finalScore}
                    </td>
                    <td className="border border-black py-1 px-2 text-left text-[9px] italic">
                      {item.deskripsi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'journal': {
        const classJournals = journals.filter(
          (j) => j.classId === printableClass.id || j.className === printableClass.nama
        );
        const listToDisplay = classJournals.length > 0 ? classJournals : journals;

        return (
          <div className="text-black bg-white">
            <div className="text-center mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider underline">
                BUKU AGENDA & JURNAL MENGAJAR HARIAN PENDIDIK
              </h2>
              <p className="text-xs font-semibold mt-1">
                Tahun Ajaran {printableClass.tahunAjaran} • Semester {printableClass.semester}
              </p>
            </div>

            {/* Meta Table */}
            <table className="w-full text-xs mb-3 border-none">
              <tbody>
                <tr>
                  <td className="w-28 font-semibold py-0.5">Satuan Pendidikan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{cfg.schoolName}</td>
                  <td className="w-28 font-semibold py-0.5">Nama Pendidik</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableTeacher.name}</td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Kelas / Rombel</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">{printableClass.nama}</td>
                  <td className="font-semibold py-0.5">NIP / NUPTK</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">{printableTeacher.nip}</td>
                </tr>
              </tbody>
            </table>

            {/* Formal Journal Table */}
            <table className="w-full text-[10px] border-collapse border border-black mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold text-center">
                  <th className="border border-black py-1.5 px-1 w-7">NO</th>
                  <th className="border border-black py-1.5 px-2 w-20">TANGGAL</th>
                  <th className="border border-black py-1.5 px-1 w-16">PERTEMUAN</th>
                  <th className="border border-black py-1.5 px-2 w-20">JAM KE-</th>
                  <th className="border border-black py-1.5 px-2 w-24">KELAS & MAPEL</th>
                  <th className="border border-black py-1.5 px-3 text-left">
                    MATERI / TUJUAN PEMBELAJARAN (TP)
                  </th>
                  <th className="border border-black py-1.5 px-3 text-left w-48">
                    CATATAN KEHADIRAN & DINAMIKA KELAS
                  </th>
                </tr>
              </thead>
              <tbody>
                {listToDisplay.map((j, idx) => (
                  <tr key={j.id || idx} className="text-center even:bg-slate-50/50">
                    <td className="border border-black py-1 px-1 font-mono">{idx + 1}</td>
                    <td className="border border-black py-1 px-2 ">{tglAngka(j.tanggal)}</td>
                    <td className="border border-black py-1 px-1 font-bold">{j.pertemuanKe}</td>
                    <td className="border border-black py-1 px-2">{j.jamPelajaran}</td>
                    <td className="border border-black py-1 px-2 font-semibold text-left">
                      {j.className}
                    </td>
                    <td className="border border-black py-1 px-3 text-left font-medium">
                      {j.materiKegiatan}
                    </td>
                    <td className="border border-black py-1 px-3 text-left text-[9px] italic">
                      {j.absensiCatatan || 'Murid hadir tertib.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'finance': {
        const classTxs = financeTransactions.filter(
          (t) => t.classId === printableClass.id
        );
        let totalPemasukan = 0;
        let totalPengeluaran = 0;
        classTxs.forEach((t) => {
          if (t.tipe === 'Pemasukan') totalPemasukan += t.nominal;
          else totalPengeluaran += t.nominal;
        });
        const saldo = totalPemasukan - totalPengeluaran;

        return (
          <div className="text-black bg-white">
            <div className="text-center mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider underline">
                BUKU REKAPITULASI KAS & TABUNGAN MURID
              </h2>
              <p className="text-xs font-semibold mt-1">
                Tahun Ajaran {printableClass.tahunAjaran} • Semester {printableClass.semester}
              </p>
            </div>

            {/* Meta Table */}
            <table className="w-full text-xs mb-3 border-none">
              <tbody>
                <tr>
                  <td className="w-28 font-semibold py-0.5">Satuan Pendidikan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-bold">{cfg.schoolName}</td>
                  <td className="w-28 font-semibold py-0.5">Total Pemasukan</td>
                  <td className="w-3 py-0.5">:</td>
                  <td className="py-0.5 font-mono text-emerald-800">
                    Rp {totalPemasukan.toLocaleString('id-ID')}
                  </td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Kelas / Rombel</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-bold">{printableClass.nama}</td>
                  <td className="font-semibold py-0.5">Total Pengeluaran</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono text-rose-800">
                    Rp {totalPengeluaran.toLocaleString('id-ID')}
                  </td>
                </tr>
                <tr>
                  <td className="font-semibold py-0.5">Wali Kelas / Guru</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5">{printableTeacher.name}</td>
                  <td className="font-semibold py-0.5 font-bold">Saldo Akhir</td>
                  <td className="py-0.5">:</td>
                  <td className="py-0.5 font-mono font-bold">
                    Rp {saldo.toLocaleString('id-ID')}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Formal Finance Table */}
            <table className="w-full text-[10px] border-collapse border border-black mb-6">
              <thead>
                <tr className="bg-slate-100 font-bold text-center">
                  <th className="border border-black py-1.5 px-1 w-7">NO</th>
                  <th className="border border-black py-1.5 px-2 w-20">TANGGAL</th>
                  <th className="border border-black py-1.5 px-2 w-24">KATEGORI</th>
                  <th className="border border-black py-1.5 px-2 w-16">TIPE</th>
                  <th className="border border-black py-1.5 px-3 text-left">
                    MURID / URAIAN TRANSAKSI
                  </th>
                  <th className="border border-black py-1.5 px-2 text-right w-24">
                    MASUK (RP)
                  </th>
                  <th className="border border-black py-1.5 px-2 text-right w-24">
                    KELUAR (RP)
                  </th>
                </tr>
              </thead>
              <tbody>
                {classTxs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-black py-4 text-center text-slate-500 italic">
                      Belum ada mutasi keuangan untuk kelas ini.
                    </td>
                  </tr>
                ) : (
                  classTxs.map((t, idx) => (
                    <tr key={t.id || idx} className="text-center even:bg-slate-50/50">
                      <td className="border border-black py-1 px-1 font-mono">{idx + 1}</td>
                      <td className="border border-black py-1 px-2 ">{tglAngka(t.tanggal)}</td>
                      <td className="border border-black py-1 px-2">{t.kategori === 'Tabungan Siswa' ? 'Tabungan Murid' : t.kategori}</td>
                      <td className="border border-black py-1 px-2 font-bold font-mono">
                        {t.tipe}
                      </td>
                      <td className="border border-black py-1 px-3 text-left">
                        {t.studentName ? <span className="font-semibold">[{t.studentName}] </span> : null}
                        {t.keterangan}
                      </td>
                      <td className="border border-black py-1 px-2 text-right font-mono">
                        {t.tipe === 'Pemasukan' ? t.nominal.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="border border-black py-1 px-2 text-right font-mono">
                        {t.tipe === 'Pengeluaran' ? t.nominal.toLocaleString('id-ID') : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );
      }
    }
  };

  // The Formal Paper Document (Kertas Siap Cetak Resmi Standar Sekolah - Full Putih)
  const paperSheet = (
    <div id="printable-official-sheet" className="printable-sheet bg-white text-black p-6 sm:p-10 font-serif max-w-[210mm] mx-auto border-0 shadow-none leading-normal">
      {/* Official School Letterhead (Kop Surat Resmi Lengkap) */}
      <div className={`pb-3 mb-4 text-center ${getKopBorderClass()}`}>
        <div className="flex items-center justify-between gap-3 mb-1">
          {/* Logo Sisi Kiri */}
          <div className="w-20 h-20 shrink-0 flex items-center justify-center">
            {renderLeftSlot()}
          </div>

          {/* Teks Identitas Kop Surat Resmi */}
          <div className="flex-1 text-center px-2">
            {cfg.dinasHeader ? (
              <h3 className="text-xs sm:text-[13px] font-bold tracking-widest uppercase leading-snug font-serif text-black">
                {cfg.dinasHeader}
              </h3>
            ) : null}
            {cfg.dinasSubHeader ? (
              <h4 className="text-[10.5px] sm:text-xs font-bold tracking-wider uppercase leading-snug font-serif text-black mt-0.5">
                {cfg.dinasSubHeader}
              </h4>
            ) : null}
            {cfg.schoolName ? (
              <h1 className="text-lg sm:text-2xl font-black tracking-wide uppercase leading-tight font-serif text-black mt-1">
                {cfg.schoolName}
              </h1>
            ) : null}
            {cfg.unitSubHeader ? (
              <p className="text-[10px] sm:text-[11px] font-bold tracking-wide uppercase leading-snug font-serif text-black mt-0.5">
                {cfg.unitSubHeader}
              </p>
            ) : null}
            {cfg.address ? (
              <p className="text-[10px] text-black font-normal leading-tight font-serif mt-1">
                {cfg.address}
              </p>
            ) : null}
            {kopKontak(cfg) ? (
              <p className="text-[9.5px] text-black font-normal leading-tight font-serif mt-0.5">
                {kopKontak(cfg)}
              </p>
            ) : null}
          </div>

          {/* Logo Sisi Kanan */}
          <div className="w-20 h-20 shrink-0 flex items-center justify-center">
            {renderRightSlot()}
          </div>
        </div>
      </div>

      {/* Main Document Content */}
      {renderDocumentContent()}

      {/* Official Signatures Block (Tanda Tangan Pengesahan) */}
      <div className="mt-8 pt-4 grid grid-cols-2 gap-8 text-xs text-center break-inside-avoid font-serif">
        <div>
          <p className="font-semibold">Mengetahui,</p>
          <p className="font-bold">Kepala Sekolah {cfg.schoolName}</p>
          <div className="h-16" />
          <p className="font-bold underline uppercase">{cfg.principalName}</p>
          {cfg.principalNip ? <p className="text-[10px] font-mono">NIP. {cfg.principalNip}</p> : null}
        </div>

        <div>
          <p className="font-semibold">{titimangsa(cfg.documentCity, signatureDate)}</p>
          <p className="font-bold">Guru Mata Pelajaran / Pendidik</p>
          <div className="h-16" />
          <p className="font-bold underline uppercase">{printableTeacher.name}</p>
          {printableTeacher.nip ? <p className="text-[10px] font-mono">NIP. {printableTeacher.nip}</p> : null}
        </div>
      </div>

      {/* Footer Catatan Dokumen */}
      {cfg.footerNote ? (
        <div className="mt-6 pt-2 border-t border-dotted border-black/30 text-[9px] text-black/70 font-mono text-center">
          {cfg.footerNote}
        </div>
      ) : null}
    </div>
  );

  // Screen modal mode (when user previews the document before printing)
  if (isOpen) {
    return (
      <>
        {/* Portal directly to #print-root (starts at page 1 line 1, no web UI bleed) */}
        {printTarget && createPortal(paperSheet, printTarget)}

        {/* Live On-Screen Modal Preview (hidden when printing) */}
        <div className="print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150 no-print">
          <div className="print-modal-dialog bg-white rounded-2xl max-w-4xl w-full max-h-[95vh] flex flex-col shadow-xl border border-[#e5e0da] overflow-hidden my-auto no-print">
            {/* Modal Header */}
            <div className="p-4 bg-[#f4f1ee] border-b border-[#e5e0da] flex items-center justify-between no-print">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#dcfce7] border-2 border-slate-900 shadow-[2px_2px_0px_#1e293b] flex items-center justify-center text-xl shrink-0">
                  📄
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Kertas Dokumen Siap Cetak (Formal A4 Putih Bersih)
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Kop surat resmi • Logo sekolah • Dimulai dari Halaman 1
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 rounded-2xl bg-[#6ee7b7] hover:bg-[#34d399] active:translate-x-[1px] active:translate-y-[1px] text-slate-950 font-black text-xs flex items-center gap-2 border-2 border-slate-900 shadow-[2.5px_2.5px_0px_#1e293b] cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>

                {onClose && (
                  <button
                    onClick={onClose}
                    className="p-2 rounded-2xl bg-[#fee2e2] hover:bg-[#fca5a5] text-rose-950 border-2 border-slate-900 shadow-[2px_2px_0px_#1e293b] cursor-pointer"
                    title="Tutup Pratinjau"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Paper Scroll Area for live screen preview */}
            <div className="print-scroll-container flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-200/80 flex justify-center">
              <div className="print-paper-card bg-white shadow-[0_0_20px_rgba(0,0,0,0.15)] rounded-sm w-full max-w-[210mm]">
                {paperSheet}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  // When modal is not open, do not render or portal anything (prevents accumulation of blank/duplicate pages in #print-root)
  return null;
};
