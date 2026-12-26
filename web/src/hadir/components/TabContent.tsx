import React, { Suspense, lazy } from 'react';
import {
  ActiveTab,
  PrintConfig,
  Student,
  TeacherProfile,
} from '../types';
import { AttendanceView } from './AttendanceView';
import { MonthlyRecapView } from './MonthlyRecapView';
import { GradebookView } from './GradebookView';
import { StudentManagementView } from './StudentManagementView';
import { JournalView } from './JournalView';
import { FinanceView } from './FinanceView';
import { DashboardView } from './DashboardView';
import { RiskScoringView } from './RiskScoringView';
import { ProfileView } from './ProfileView';
import { JadwalView } from './jadwal/JadwalView';
import { KerangkaIsi } from './common/Kerangka';
import { GagalMuat } from './common/GagalMuat';
import type { Jadwal } from '../../lib/jadwal';
import type { useJadwal } from '../hooks/useJadwal';
import type { Workspace } from '../hooks/useWorkspace';
import type { useWorkspaceActions } from '../hooks/useWorkspaceActions';
import { useStudentCount } from '../hooks/useStudents';
import { ringkas } from '../utils/jalur';

const PresensiTanggal = lazy(() => import('./attendance/PresensiTanggal').then((m) => ({ default: m.PresensiTanggal })));

interface TabContentProps {
  activeTab: ActiveTab;
  onNavigateTab: (tab: ActiveTab) => void;
  workspace: Workspace;
  actions: ReturnType<typeof useWorkspaceActions>;
  teacher: TeacherProfile;
  schoolName: string;
  printConfig: PrintConfig;
  onUpdateTeacher: (updated: TeacherProfile) => void;
  onUpdatePrintConfig: (config: PrintConfig) => void;
  onLogout: () => void;
  onSaveToCloud: () => void;
  onShowToast: (title: string, desc: string) => void;
  onOpenClassManagement: () => void;
  onOpenWhatsApp: (target?: Student) => void;
  jadwalApi: ReturnType<typeof useJadwal>;
  onMulaiJadwal: (j: Jadwal) => void;
  awalSesi: { mapel: string; jam: string; n: number } | null;
  onAwalDipakai: () => void;
  onMuatUlang: () => void;
}

/**
 * Memilih tampilan sesuai tab aktif dan menyalurkan data yang SUDAH dimuat lazy
 * oleh `useWorkspace`. Tidak ada logika bisnis di sini.
 */
export const TabContent: React.FC<TabContentProps> = ({
  activeTab,
  onNavigateTab,
  workspace,
  actions,
  teacher,
  schoolName,
  printConfig,
  onUpdateTeacher,
  onUpdatePrintConfig,
  onLogout,
  onSaveToCloud,
  onShowToast,
  onOpenClassManagement,
  onOpenWhatsApp,
  jadwalApi,
  onMulaiJadwal,
  awalSesi,
  onAwalDipakai,
  onMuatUlang,
}) => {
  const {
    classes,
    activeClass,
    activeSession,
    selectSession,
    jalur,
    students,
    sessions,
    presensiSesi,
    presensiKelas,
    classesApi,
    studentsApi,
    sessionsApi,
    recordsApi,
    gradesApi,
    financesApi,
    journalsApi,
  } = workspace;
  const totalStudents = useStudentCount(activeTab === 'profil');

  // Data tab dimuat lazy: tampilkan indikator muat agar tidak sempat terlihat sebagai "data kosong".
  const isTabLoading =
    workspace.isInitialLoading ||
    {
      presensi: studentsApi.isLoading || sessionsApi.isLoading || recordsApi.isSessionLoading,
      rekap: studentsApi.isLoading || sessionsApi.isLoading || recordsApi.isClassLoading,
      penilaian: studentsApi.isLoading || gradesApi.isLoading,
      murid: studentsApi.isLoading,
      jurnal: journalsApi.isLoading,
      keuangan: studentsApi.isLoading || financesApi.isLoading,
      statistik:
        studentsApi.isLoading ||
        sessionsApi.isLoading ||
        recordsApi.isClassLoading ||
        gradesApi.isLoading ||
        financesApi.isLoading,
      risiko: studentsApi.isLoading || recordsApi.isClassLoading || gradesApi.isLoading,
      profil: false,
      jadwal: false,
      supabase: false,
    }[activeTab];

  if (isTabLoading) return <KerangkaIsi />;

  const kehadiranGagal = sessionsApi.gagal || recordsApi.gagalKelas;
  const tabGagal = {
    presensi: studentsApi.gagal || sessionsApi.gagal || recordsApi.gagalSesi,
    rekap: studentsApi.gagal || kehadiranGagal,
    penilaian: studentsApi.gagal || gradesApi.gagal,
    murid: studentsApi.gagal,
    jurnal: journalsApi.gagal,
    keuangan: studentsApi.gagal || financesApi.gagal,
    statistik: studentsApi.gagal || kehadiranGagal || gradesApi.gagal || financesApi.gagal,
    risiko: studentsApi.gagal || kehadiranGagal || gradesApi.gagal,
    profil: false,
    jadwal: false,
    supabase: false,
  }[activeTab];

  if (tabGagal) return <GagalMuat judul="Data belum bisa dimuat" isi="Periksa koneksi internet. Data Anda di cloud tidak berubah." onCoba={onMuatUlang} />;

  switch (activeTab) {
    case 'presensi':
      if (activeClass && ringkas(jalur))
        return (
          <Suspense fallback={<KerangkaIsi />}>
            <PresensiTanggal
              jalur={jalur}
              activeClass={activeClass}
              students={students}
              sessions={sessions}
              session={activeSession}
              attendanceRecords={presensiSesi}
              tanggal={workspace.tanggalAbsen}
              onTanggal={workspace.setTanggalAbsen}
              onMulai={actions.createNewSession}
              onUbahSesi={actions.updateSession}
              onHapusSesi={actions.deleteSession}
              onUpdateRecord={actions.updateAttendanceRecord}
              onOpenWhatsAppModal={onOpenWhatsApp}
              schoolName={schoolName}
              teacher={teacher}
              printConfig={printConfig}
            />
          </Suspense>
        );
      return (
        <AttendanceView
          activeClass={activeClass}
          students={students}
          sessions={sessions}
          activeSession={activeSession}
          attendanceRecords={presensiSesi}
          onSelectSession={selectSession}
          onUpdateRecord={actions.updateAttendanceRecord}
          onSetAllHadir={actions.setAllHadir}
          onSaveToCloud={onSaveToCloud}
          onCreateNewSession={actions.createNewSession}
          onUpdateSession={actions.updateSession}
          onDeleteSession={actions.deleteSession}
          onOpenWhatsAppModal={onOpenWhatsApp}
          schoolName={schoolName}
          teacher={teacher}
          printConfig={printConfig}
          onOpenClassManagement={onOpenClassManagement}
          awalSesi={awalSesi}
          onAwalDipakai={onAwalDipakai}
        />
      );

    case 'jadwal':
      return (
        <JadwalView
          jadwal={jadwalApi.jadwal}
          isLoading={jadwalApi.isLoading}
          error={jadwalApi.error}
          classes={classes}
          mapelBawaan={teacher.mapelUtama || ''}
          sibuk={jadwalApi.sibuk}
          onSimpan={jadwalApi.simpan}
          onTambahBanyak={jadwalApi.tambahBanyak}
          onHapus={jadwalApi.hapus}
          onMulai={onMulaiJadwal}
        />
      );
    case 'rekap':
      return (
        <MonthlyRecapView
          jalur={jalur}
          activeClass={activeClass}
          students={students}
          sessions={sessions}
          attendanceRecords={presensiKelas}
          teacher={teacher}
          schoolName={schoolName}
          printConfig={printConfig}
          onOpenClassManagement={onOpenClassManagement}
        />
      );

    case 'penilaian':
      return (
        <GradebookView
          activeClass={activeClass}
          students={students}
          grades={gradesApi.grades}
          onUpdateGrade={gradesApi.updateGrade}
          onGenerateAllDescriptions={actions.generateAllDescriptions}
          onSaveToCloud={onSaveToCloud}
          schoolName={schoolName}
          teacher={teacher}
          onUpdateClass={classesApi.editClass}
          printConfig={printConfig}
          onOpenClassManagement={onOpenClassManagement}
        />
      );

    case 'murid':
      return (
        <StudentManagementView
          activeClass={activeClass}
          students={studentsApi.students}
          onAddStudent={studentsApi.addStudent}
          onEditStudent={studentsApi.editStudent}
          onDeleteStudent={studentsApi.deleteStudent}
          onSaveToCloud={onSaveToCloud}
          schoolName={schoolName}
          onAddStudentsBatch={studentsApi.importStudents}
          onOpenClassManagement={onOpenClassManagement}
        />
      );

    case 'jurnal':
      return (
        <JournalView
          journals={journalsApi.journals}
          classes={classes}
          teacher={teacher}
          onAddJournal={journalsApi.addJournal}
          onUpdateJournal={journalsApi.updateJournal}
          onDeleteJournal={journalsApi.deleteJournal}
          onSaveToCloud={onSaveToCloud}
          schoolName={schoolName}
          onSyncAttendance={actions.syncAllAttendanceToJournals}
          printConfig={printConfig}
        />
      );

    case 'keuangan':
      return (
        <FinanceView
          activeClass={activeClass}
          students={students}
          finances={financesApi.finances}
          teacher={teacher}
          schoolName={schoolName}
          printConfig={printConfig}
          onAddTransaction={financesApi.addTransaction}
          onDeleteTransaction={financesApi.deleteTransaction}
          onSaveToCloud={onSaveToCloud}
        />
      );

    case 'statistik':
      return (
        <DashboardView
          activeClass={activeClass}
          students={students}
          sessions={sessions}
          attendanceRecords={presensiKelas}
          grades={gradesApi.grades}
          finances={financesApi.finances}
          onNavigateTab={onNavigateTab}
          schoolName={schoolName}
        />
      );

    case 'risiko':
      return (
        <RiskScoringView
          activeClass={activeClass}
          students={students}
          attendanceRecords={presensiKelas}
          grades={gradesApi.grades}
          onApplyDescriptionsToGrades={actions.applyRiskDescriptions}
          onNavigateTab={onNavigateTab}
        />
      );

    case 'profil':
      return (
        <ProfileView
          teacher={teacher}
          schoolName={schoolName}
          classes={classes}
          totalStudents={totalStudents}
          activeClass={activeClass}
          onUpdateTeacher={onUpdateTeacher}
          onLogout={onLogout}
          onShowToast={onShowToast}
          printConfig={printConfig}
          onUpdatePrintConfig={onUpdatePrintConfig}
        />
      );

    default:
      return null;
  }
};
