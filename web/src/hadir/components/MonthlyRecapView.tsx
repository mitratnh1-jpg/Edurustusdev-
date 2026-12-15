import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Flame,
  Plus,
} from 'lucide-react';
import {
  Student,
  AttendanceSession,
  AttendanceRecord,
  ClassRoom,
  TeacherProfile,
  PrintConfig,
} from '../types';
import { PrintableDocument } from './PrintableDocument';

interface MonthlyRecapViewProps {
  activeClass?: ClassRoom | null;
  students: Student[];
  sessions: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  teacher: TeacherProfile;
  schoolName: string;
  onOpenClassManagement?: () => void;
  printConfig?: PrintConfig;
}

export const MonthlyRecapView: React.FC<MonthlyRecapViewProps> = ({
  activeClass,
  students,
  sessions,
  attendanceRecords,
  teacher,
  schoolName,
  onOpenClassManagement,
  printConfig,
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Bulan Ini');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortMode, setSortMode] = useState<'no' | 'az' | 'za'>('no');
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);

  const periodPills = [
    { label: 'Triwulan 1', val: 'Triwulan 1' },
    { label: 'Triwulan 2', val: 'Triwulan 2' },
    { label: 'Bulan Ini (Okt)', val: 'Bulan Ini' },
    { label: 'Bulan Lalu (Sep)', val: 'Bulan Lalu' },
    { label: 'Semester Ganjil', val: 'Gasal' },
    { label: 'Satu Tahun Penuh', val: '1 Tahun' },
  ];

  // Class-specific students & sessions (strictly filtered by activeClass.id)
  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass?.id]);

  const classSessions = useMemo(() => {
    if (!activeClass) return [];
    return sessions.filter((s) => s.classId === activeClass.id);
  }, [sessions, activeClass?.id]);

  // Aggregation per student
  const studentRecaps = useMemo(() => {
    return classStudents.map((std) => {
      let h = 0;
      let s = 0;
      let i = 0;
      let a = 0;
      let d = 0;

      // Filter attendance records for active class and this student
      attendanceRecords
        .filter((rec) => rec.studentId === std.id && classSessions.some((sess) => sess.id === rec.sessionId))
        .forEach((rec) => {
          if (rec.status === 'H') h++;
          else if (rec.status === 'S') s++;
          else if (rec.status === 'I') i++;
          else if (rec.status === 'A') a++;
          else if (rec.status === 'D') d++;
        });

      const totalPresenceOpportunities = h + s + i + a + d || 1;
      const percentage = Math.round((h / totalPresenceOpportunities) * 100);

      let keterangan = 'Sangat Baik';
      let ketBg = 'bg-[#dcfce7] text-slate-900 border-[#e5e0da]';
      if (percentage < 75) {
        keterangan = 'Perlu Perhatian Khusus';
        ketBg = 'bg-[#fee2e2] text-rose-950 border-[#e5e0da]';
      } else if (percentage < 85) {
        keterangan = 'Cukup Baik';
        ketBg = 'bg-[#fef9c3] text-amber-950 border-[#e5e0da]';
      } else if (percentage < 95) {
        keterangan = 'Baik';
        ketBg = 'bg-[#e0f2fe] text-sky-950 border-[#e5e0da]';
      }

      return {
        student: std,
        h,
        s,
        i,
        a,
        d,
        percentage,
        keterangan,
        ketBg,
      };
    });
  }, [classStudents, classSessions, attendanceRecords]);

  // Overall class recap metrics
  const overallMetrics = useMemo(() => {
    const totalSesi = classSessions.length;
    let totalH = 0;
    let totalS = 0;
    let totalI = 0;
    let totalA = 0;
    let totalD = 0;

    studentRecaps.forEach((r) => {
      totalH += r.h;
      totalS += r.s;
      totalI += r.i;
      totalA += r.a;
      totalD += r.d;
    });

    const grandTotal = totalH + totalS + totalI + totalA + totalD || 1;
    const avgRate = Math.round((totalH / grandTotal) * 100);

    return { totalSesi, totalH, totalS, totalI, totalA, totalD, avgRate };
  }, [classSessions, studentRecaps]);

  // Filtered and sorted students
  const filteredRecaps = useMemo(() => {
    let list = [...studentRecaps];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((r) => r.student.nama.toLowerCase().includes(q) || r.student.nisn.includes(q));
    }

    if (sortMode === 'az') {
      list.sort((a, b) => a.student.nama.localeCompare(b.student.nama));
    } else if (sortMode === 'za') {
      list.sort((a, b) => b.student.nama.localeCompare(a.student.nama));
    } else {
      list.sort((a, b) => a.student.noUrut - b.student.noUrut);
    }
    return list;
  }, [studentRecaps, searchQuery, sortMode]);

  const handleExportExcel = () => {
    const headers = ['NO', 'NISN', 'NAMA MURID', 'L/P', 'KELAS', 'HADIR', 'SAKIT', 'IZIN', 'ALPA', 'DISPEN', 'PERSENTASE', 'KETERANGAN'];
    const rows = filteredRecaps.map((r, idx) => [
      idx + 1,
      `"${r.student.nisn}"`,
      `"${r.student.nama}"`,
      r.student.gender,
      `"${activeClass?.nama || 'Kelas'}"`,
      r.h,
      r.s,
      r.i,
      r.a,
      r.d,
      `${r.percentage}%`,
      `"${r.keterangan}"`,
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rekap_Presensi_${activeClass?.nama || 'Kelas'}_${selectedPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!activeClass) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto my-6">
        <div className="w-14 h-14 rounded-2xl bg-[#0369a1] border border-[#e5e0da] shadow-sm mx-auto flex items-center justify-center mb-3 text-white">
          <Calendar className="w-7 h-7 text-slate-950" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Belum Ada Rombel / Kelas Aktif</h3>
        <p className="text-xs font-bold text-slate-600 mb-4">
          Silakan buat rombel kelas terlebih dahulu untuk melihat rekapitulasi presensi bulanan.
        </p>
        {onOpenClassManagement && (
          <button
            onClick={onOpenClassManagement}
            className="px-4 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#0284c7] border border-[#e5e0da] shadow-sm font-bold text-xs text-white cursor-pointer inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>+ Buat Rombel Pertama</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Header Card - Vintage Postmodern Neobrutalist */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm relative overflow-hidden">
        {/* Retro Corner Stamp with Fire */}
        <div className="absolute top-0 right-0 bg-[#e0f2fe] border-b border-l border-[#e5e0da] px-3 py-1 rounded-bl-2xl text-[10px] font-mono font-bold text-sky-950 flex items-center gap-1 shadow-xs">
          <Flame className="w-3 h-3 text-orange-600 fill-orange-500" />
          <span>REKAPITULASI PERIODIK</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 sm:pt-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-1.5 flex-wrap">
              <span className="bg-[#fef9c3] text-amber-950 px-2.5 py-0.5 rounded-full border border-[#e5e0da] font-mono text-[11px] shadow-sm">
                {activeClass.nama}
              </span>
              <span>•</span>
              <span className="font-bold text-slate-700">Periode: {selectedPeriod}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Rekapitulasi Absensi Bulanan & Periodik
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
              {schoolName} • Pendidik: {teacher.name} ({teacher.handle})
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-2xl bg-[#fef9c3] hover:bg-[#fde047] text-amber-950 border border-[#e5e0da] shadow-sm text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-900" />
              <span>Ekspor Excel</span>
            </button>
            <button
              onClick={() => setShowPrintModal(true)}
              className="px-3.5 py-2 rounded-2xl bg-[#fee2e2] hover:bg-[#fca5a5] text-rose-950 border border-[#e5e0da] shadow-sm text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Cetak Kertas Rekap Formal A4 Putih"
            >
              <Printer className="w-4 h-4 text-rose-900" />
              <span>Kertas Cetak</span>
            </button>
          </div>
        </div>

        {/* Filter & Period Selector Container */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              <Filter className="w-3.5 h-3.5 text-indigo-700" />
              <span>PILIH RENTANG PERIODE</span>
            </div>

            {/* Quick Period Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {periodPills.map((p) => (
                <button
                  key={p.val}
                  onClick={() => setSelectedPeriod(p.val)}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer border border-[#e5e0da] ${
                    selectedPeriod === p.val
                      ? 'bg-[#dcfce7] text-slate-950 shadow-sm'
                      : 'bg-white hover:bg-[#f4f1ee] text-slate-700 shadow-sm'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 6 Metric Tallies Grid in Pastel Neobrutalism */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Sesi */}
        <div className="bg-[#f4f1ee] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-slate-700 uppercase tracking-wider">
            TOTAL SESI
          </span>
          <p className="text-2xl font-bold text-slate-950 font-mono mt-0.5">
            {overallMetrics.totalSesi}
          </p>
          <span className="text-[10px] font-bold text-slate-500">pertemuan KBM</span>
        </div>

        {/* Hadir */}
        <div className="bg-[#dcfce7] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-slate-900 uppercase tracking-wider">
            HADIR (H)
          </span>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-0.5">
            {overallMetrics.totalH}
          </p>
          <span className="text-[10px] font-bold text-emerald-800">{overallMetrics.avgRate}% kehadiran</span>
        </div>

        {/* Sakit */}
        <div className="bg-[#fef9c3] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-amber-950 uppercase tracking-wider">
            SAKIT (S)
          </span>
          <p className="text-2xl font-bold text-amber-950 font-mono mt-0.5">
            {overallMetrics.totalS}
          </p>
          <span className="text-[10px] font-bold text-amber-800">surat dokter</span>
        </div>

        {/* Izin */}
        <div className="bg-[#ffedd5] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-orange-950 uppercase tracking-wider">
            IZIN (I)
          </span>
          <p className="text-2xl font-bold text-orange-950 font-mono mt-0.5">
            {overallMetrics.totalI}
          </p>
          <span className="text-[10px] font-bold text-orange-800">konfirmasi ortu</span>
        </div>

        {/* Alpa */}
        <div className="bg-[#fee2e2] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-rose-950 uppercase tracking-wider">
            ALPA (A)
          </span>
          <p className="text-2xl font-bold text-rose-950 font-mono mt-0.5">
            {overallMetrics.totalA}
          </p>
          <span className="text-[10px] font-bold text-rose-800">tanpa berita</span>
        </div>

        {/* Dispen */}
        <div className="bg-[#ede9fe] border border-[#e5e0da] rounded-2xl p-3 shadow-sm text-center">
          <span className="text-[10px] font-mono font-bold text-indigo-950 uppercase tracking-wider">
            DISPEN (D)
          </span>
          <p className="text-2xl font-bold text-indigo-950 font-mono mt-0.5">
            {overallMetrics.totalD}
          </p>
          <span className="text-[10px] font-bold text-indigo-800">tugas sekolah</span>
        </div>
      </div>

      {/* Recap Table */}
      <div className="bg-white border border-[#e5e0da] rounded-2xl shadow-sm overflow-hidden">
        {/* Table Filter Top Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Daftar Rekap Kehadiran Murid ({filteredRecaps.length} Murid)
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Data terverifikasi database cloud
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari murid atau NISN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-2xl bg-[#f4f1ee] border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:bg-white "
              />
            </div>

            <div className="flex items-center bg-white p-1 rounded-2xl border border-[#e5e0da] shadow-sm shrink-0 gap-1">
              <button
                onClick={() => setSortMode('no')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'no' ? 'bg-[#dcfce7] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                No
              </button>
              <button
                onClick={() => setSortMode('az')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'az' ? 'bg-[#e0f2fe] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A-Z
              </button>
              <button
                onClick={() => setSortMode('za')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'za' ? 'bg-[#ede9fe] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Z-A
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f4f1ee] text-slate-900 font-bold text-[11px] tracking-wider uppercase border-b border-[#e5e0da]">
                <th className="py-3 px-3 w-10 text-center whitespace-nowrap">NO</th>
                <th className="py-3 px-3 w-24 whitespace-nowrap">NISN</th>
                <th className="py-3 px-4 min-w-[180px]">NAMA MURID</th>
                <th className="py-3 px-2 w-10 text-center whitespace-nowrap">L/P</th>
                <th className="py-3 px-3 min-w-[120px]">KELAS</th>
                <th className="py-3 px-2 min-w-[52px] text-center whitespace-nowrap">
                  <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-[#dcfce7] text-slate-900 border border-[#e5e0da] text-[10px] font-bold shadow-sm">
                    H
                  </span>
                </th>
                <th className="py-3 px-2 min-w-[52px] text-center whitespace-nowrap">
                  <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-[#fef9c3] text-amber-950 border border-[#e5e0da] text-[10px] font-bold shadow-sm">
                    S
                  </span>
                </th>
                <th className="py-3 px-2 min-w-[52px] text-center whitespace-nowrap">
                  <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-[#ffedd5] text-orange-950 border border-[#e5e0da] text-[10px] font-bold shadow-sm">
                    I
                  </span>
                </th>
                <th className="py-3 px-2 min-w-[52px] text-center whitespace-nowrap">
                  <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-[#fee2e2] text-rose-950 border border-[#e5e0da] text-[10px] font-bold shadow-sm">
                    A
                  </span>
                </th>
                <th className="py-3 px-2 min-w-[52px] text-center whitespace-nowrap">
                  <span className="inline-flex items-center justify-center w-7 h-6 rounded-md bg-[#ede9fe] text-indigo-950 border border-[#e5e0da] text-[10px] font-bold shadow-sm">
                    D
                  </span>
                </th>
                <th className="py-3 px-3 w-24 text-center whitespace-nowrap">PERSENTASE</th>
                <th className="py-3 px-3 min-w-[160px] text-center whitespace-nowrap">PREDIKAT KEHADIRAN</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-100">
              {filteredRecaps.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500 font-bold bg-[#f4f1ee]/30">
                    <p className="text-sm text-slate-700 font-bold">
                      {searchQuery ? 'Tidak ada siswa yang sesuai pencarian' : 'Belum Ada Murid Terdaftar di Kelas Ini'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      {searchQuery
                        ? 'Coba kata kunci pencarian lain'
                        : 'Buka tab "Data Murid" untuk mendaftarkan siswa ke kelas ini.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRecaps.map((item, idx) => (
                  <tr key={item.student.id} className="hover:bg-[#f4f1ee]/60 transition-colors">
                    <td className="py-3 px-3 text-center text-slate-600 font-mono font-bold whitespace-nowrap">
                      {item.student.noUrut || idx + 1}
                    </td>
                  <td className="py-3 px-3 font-mono font-medium text-slate-500 whitespace-nowrap">
                    {item.student.nisn}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 min-w-[180px]">
                    <span className="break-words">{item.student.nama}</span>
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap">
                    <span className="inline-block w-6 h-6 rounded-xl bg-[#f4f1ee] text-slate-900 font-bold text-xs leading-6 text-center border border-[#e5e0da] shadow-sm">
                      {item.student.gender}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600 font-bold truncate max-w-[130px]">
                    {activeClass.nama}
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-emerald-900 min-w-[52px]">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-emerald-50 text-slate-900 font-bold border border-emerald-200">
                      {item.h}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-amber-900 min-w-[52px]">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-amber-50 text-amber-950 font-bold border border-amber-200">
                      {item.s}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-orange-900 min-w-[52px]">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-orange-50 text-orange-950 font-bold border border-orange-200">
                      {item.i}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-rose-900 min-w-[52px]">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-rose-50 text-rose-950 font-bold border border-rose-200">
                      {item.a}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-indigo-900 min-w-[52px]">
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-950 font-bold border border-indigo-200">
                      {item.d}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-bold text-slate-900 whitespace-nowrap">
                    {item.percentage}%
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap min-w-[160px]">
                    <span className={`inline-block px-2.5 py-1 rounded-xl border text-[10px] font-bold shadow-sm max-w-full truncate align-middle ${item.ketBg}`}>
                      {item.keterangan}
                    </span>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Formal Printable Document */}
      <PrintableDocument
        type="recap"
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        activeClass={activeClass}
        teacher={teacher}
        schoolName={schoolName}
        printConfig={printConfig}
        students={students}
        sessions={sessions}
        attendanceRecords={attendanceRecords}
      />
    </div>
  );
};
