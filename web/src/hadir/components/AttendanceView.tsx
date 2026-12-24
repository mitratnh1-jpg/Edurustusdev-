import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, GraduationCap, Plus } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  Student,
  AttendanceSession,
  AttendanceRecord,
  AttendanceStatus,
  ClassRoom,
  NewSessionInput,
  TeacherProfile,
  PrintConfig,
} from '../types';
import { PrintableDocument } from './PrintableDocument';
import { AttendanceHeaderCard } from './attendance/AttendanceHeaderCard';
import { SessionSelector } from './attendance/SessionSelector';
import { AttendanceSummaryCards } from './attendance/AttendanceSummaryCards';
import { StudentAttendanceTable, SortMode } from './attendance/StudentAttendanceTable';
import { CreateSessionModal } from './attendance/CreateSessionModal';
import { EditSessionModal } from './attendance/EditSessionModal';
import { computeAttendanceMetrics } from './attendance/attendanceMetrics';
import { buildAttendanceSheets, buildWhatsAppReport } from './attendance/attendanceReports';
import { useUnduhExcel } from '../hooks/useUnduhExcel';

interface AttendanceViewProps {
  activeClass?: ClassRoom | null;
  students: Student[];
  sessions: AttendanceSession[];
  activeSession?: AttendanceSession | null;
  attendanceRecords: AttendanceRecord[];
  onSelectSession: (s: AttendanceSession) => void;
  onUpdateRecord: (studentId: string, status: AttendanceStatus, keterangan?: string) => void;
  onSetAllHadir: (session?: AttendanceSession) => void;
  onSaveToCloud: () => void;
  onCreateNewSession: (customData?: NewSessionInput) => unknown;
  onUpdateSession?: (session: AttendanceSession) => unknown;
  onDeleteSession?: (sessionId: string) => unknown;
  onDeleteStudent?: (studentId: string) => void;
  onOpenWhatsAppModal: (targetStudent?: Student) => void;
  onOpenClassManagement?: () => void;
  schoolName: string;
  teacher?: TeacherProfile;
  printConfig?: PrintConfig;
  awalSesi?: { mapel: string; jam: string; n: number } | null;
  onAwalDipakai?: () => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  activeClass,
  students,
  sessions,
  activeSession: rawActiveSession,
  attendanceRecords,
  onSelectSession,
  onUpdateRecord,
  onSetAllHadir,
  onSaveToCloud,
  onCreateNewSession,
  onUpdateSession,
  onDeleteSession,
  onDeleteStudent,
  onOpenWhatsAppModal,
  onOpenClassManagement,
  schoolName,
  teacher,
  printConfig,
  awalSesi,
  onAwalDipakai,
}) => {
  const unduh = useUnduhExcel();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('no');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [awal, setAwal] = useState<{ mapel: string; jam: string } | null>(null);
  const awalN = useRef(0);
  useEffect(() => {
    if (!awalSesi || awalSesi.n === awalN.current || !activeClass) return;
    awalN.current = awalSesi.n;
    setAwal({ mapel: awalSesi.mapel, jam: awalSesi.jam });
    setIsCreateModalOpen(true);
    onAwalDipakai?.();
  }, [awalSesi, activeClass, onAwalDipakai]);
  const [isEditSessionModalOpen, setIsEditSessionModalOpen] = useState(false);

  // Class-specific students & sessions (strict filter by activeClass.id)
  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass?.id]);

  const classSessions = useMemo(() => {
    if (!activeClass) return [];
    return sessions.filter((s) => s.classId === activeClass.id);
  }, [sessions, activeClass?.id]);

  // Ensure activeSession belongs to activeClass
  const activeSession = useMemo(() => {
    if (!rawActiveSession || !activeClass) return null;
    if (rawActiveSession.classId && rawActiveSession.classId !== activeClass.id) return null;
    return rawActiveSession;
  }, [rawActiveSession, activeClass]);

  const nextSessionNumber = useMemo(
    () => classSessions.reduce((max, s) => Math.max(max, s.pertemuanKe), 0) + 1,
    [classSessions]
  );

  // Map of studentId -> AttendanceRecord (sesi aktif)
  const recordsMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    if (activeSession) {
      attendanceRecords
        .filter((r) => r.sessionId === activeSession.id)
        .forEach((r) => map.set(r.studentId, r));
    }
    return map;
  }, [attendanceRecords, activeSession]);

  const metrics = useMemo(
    () => computeAttendanceMetrics(classStudents, recordsMap),
    [classStudents, recordsMap]
  );

  // Filter & sort students
  const filteredStudents = useMemo(() => {
    let list = [...classStudents];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((s) => s.nama.toLowerCase().includes(q) || s.nisn.includes(q));
    }
    if (sortMode === 'az') list.sort((a, b) => a.nama.localeCompare(b.nama));
    else if (sortMode === 'za') list.sort((a, b) => b.nama.localeCompare(a.nama));
    else list.sort((a, b) => a.noUrut - b.noUrut);
    return list;
  }, [classStudents, searchQuery, sortMode]);

  const handleCopyReport = () => {
    const text = buildWhatsAppReport({
      schoolName,
      activeClass,
      activeSession,
      classStudents,
      recordsMap,
      metrics,
    });
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleExportExcel = () => {
    if (!activeClass || !activeSession) return;
    unduh(
      `Presensi_${activeClass.nama}_Pertemuan_${activeSession.pertemuanKe}`,
      buildAttendanceSheets({ schoolName, activeClass, session: activeSession, students: classStudents, recordsMap, metrics })
    );
  };

  const handleTriggerConfetti = () => {
    onSetAllHadir(activeSession || undefined);
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#a7f3d0', '#fef08a', '#ede9fe', '#bae6fd'],
      });
    } catch {
      // fallback
    }
  };

  // Modal "Buat Absen Baru" dipakai bersama oleh tampilan kosong (belum ada sesi)
  // dan tampilan utama, supaya tombol pembuka modal berfungsi di kedua kondisi.
  const createSessionModal =
    isCreateModalOpen && activeClass ? (
      <CreateSessionModal
        activeClass={activeClass}
        nextSessionNumber={nextSessionNumber}
        sessions={classSessions}
        onClose={() => { setIsCreateModalOpen(false); setAwal(null); }}
        onSubmit={onCreateNewSession}
        awal={awal}
      />
    ) : null;

  if (!activeClass) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto my-6">
        <div className="w-14 h-14 rounded-2xl bg-[#0369a1] border border-[#e5e0da] shadow-sm mx-auto flex items-center justify-center mb-3 text-white">
          <GraduationCap className="w-7 h-7 text-slate-950" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Belum Ada Rombel / Kelas Aktif</h3>
        <p className="text-xs font-bold text-slate-600 mb-4">
          Silakan buat rombel kelas pertama Anda melalui menu Kelola Rombel untuk mulai presensi.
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

  if (!activeSession) {
    return (
      <>
      <div className="bg-white rounded-2xl p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto my-6">
        <div className="w-14 h-14 rounded-2xl bg-[#ede9fe] border border-[#e5e0da] shadow-sm mx-auto flex items-center justify-center mb-3">
          <Calendar className="w-7 h-7 text-indigo-950" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">
          Belum Ada Sesi Presensi ({activeClass.nama})
        </h3>
        <p className="text-xs font-bold text-slate-600 mb-5">
          Buat pertemuan presensi pertama untuk kelas ini sekaligus sinkronkan ke agenda mengajar.
        </p>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-5 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#0284c7] text-white font-bold text-xs border border-[#e5e0da] shadow-sm cursor-pointer inline-flex items-center gap-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Pertemuan Pertama & Agenda</span>
        </button>
      </div>
      {createSessionModal}
      </>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <AttendanceHeaderCard
        activeClass={activeClass}
        schoolName={schoolName}
        onSaveToCloud={onSaveToCloud}
        onCreateSession={() => setIsCreateModalOpen(true)}
        onExportExcel={handleExportExcel}
        onPrint={() => setShowPrintModal(true)}
      >
        <SessionSelector
          classSessions={classSessions}
          activeSession={activeSession}
          onSelectSession={onSelectSession}
          onEditSession={() => setIsEditSessionModalOpen(true)}
        />
      </AttendanceHeaderCard>

      <AttendanceSummaryCards
        activeSession={activeSession}
        classStudents={classStudents}
        metrics={metrics}
        copyFeedback={false}
        onEditSession={() => setIsEditSessionModalOpen(true)}
        onCopyReport={handleCopyReport}
        onSetAllHadir={handleTriggerConfetti}
      />

      <StudentAttendanceTable
        filteredStudents={filteredStudents}
        recordsMap={recordsMap}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortMode={sortMode}
        onSortChange={setSortMode}
        onSetAllHadir={handleTriggerConfetti}
        onUpdateRecord={onUpdateRecord}
        onOpenWhatsAppModal={onOpenWhatsAppModal}
        onDeleteStudent={onDeleteStudent}
      />

      {createSessionModal}

      {isEditSessionModalOpen && onUpdateSession && (
        <EditSessionModal
          session={activeSession}
          sessions={classSessions}
          onClose={() => setIsEditSessionModalOpen(false)}
          onSubmit={onUpdateSession}
          onDeleteSession={onDeleteSession}
        />
      )}

      {/* Formal Printable Document Component */}
      <PrintableDocument
        type="attendance"
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        activeClass={activeClass}
        teacher={teacher}
        schoolName={schoolName}
        printConfig={printConfig}
        session={activeSession}
        sessions={sessions}
        students={students}
        attendanceRecords={attendanceRecords}
      />
    </div>
  );
};
