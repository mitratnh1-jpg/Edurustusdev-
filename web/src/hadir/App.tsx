import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSupabase } from './lib/supabase';
import { sinkronOtomatis } from '../akun/nilaiHadir';
import { Navbar } from './components/Navbar';
import { Drawer } from './components/Drawer';
import { TabContent } from './components/TabContent';
import { LoginView } from './components/LoginView';
import { WhatsAppModal } from './components/WhatsAppModal';
import { ParentPortalModal } from './components/ParentPortalModal';
import { ClassManagementModal } from './components/ClassManagementModal';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { Footer } from './components/Footer';
import { SetupWizard } from './components/SetupWizard';
import { useStudents } from './hooks/useStudents';
import { useJadwal } from './hooks/useJadwal';
import { JadwalHariIni } from './components/jadwal/JadwalHariIni';
import { jamTeks, type Jadwal } from '../lib/jadwal';
import { getJamPresets } from './utils/jamPresets';

import { ActiveTab, ClassRoom, Student } from './types';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './contexts/ToastContext';
import { useAuthFlow } from './hooks/useAuthFlow';
import { usePublicToken } from './hooks/usePublicToken';
import { usePrintSettings } from './hooks/usePrintSettings';
import { useTeacherProfile } from './hooks/useTeacherProfile';
import { useWorkspace } from './hooks/useWorkspace';
import { useWorkspaceActions } from './hooks/useWorkspaceActions';

// Halaman publik (?p=token) dimuat terpisah agar tidak membebani bundle aplikasi guru.
const PublicSharePage = lazy(() =>
  import('./components/PublicSharePage').then((m) => ({ default: m.PublicSharePage }))
);

type TeacherProfileApi = ReturnType<typeof useTeacherProfile>;
type PrintSettingsApi = ReturnType<typeof usePrintSettings>;

export default function App() {
  // SECURITY: hanya token-based public share (?p=64hex). Mode lama ?portal=... dinonaktifkan.
  const publicToken = usePublicToken();

  if (publicToken) {
    return (
      <Suspense fallback={<AuthLoadingScreen title="Memuat Tautan..." subtitle="Menyiapkan halaman wali murid" />}>
        <PublicSharePage token={publicToken} />
      </Suspense>
    );
  }
  return <TeacherApp />;
}

/** Gerbang autentikasi: loading → login/demo → aplikasi. */
function TeacherApp() {
  const { isAuthenticated, isLoading, isDemoMode } = useAuth();
  const { handleDemoLogin, handleLogout } = useAuthFlow();
  const profileApi = useTeacherProfile();
  const printSettings = usePrintSettings(profileApi.remoteSchool);

  if (isLoading) return <AuthLoadingScreen />;

  if (!isAuthenticated) {
    return (
      <LoginView onDemoLogin={handleDemoLogin} />
    );
  }

  return (
    <AuthenticatedApp
      isDemoMode={isDemoMode}
      profileApi={profileApi}
      printSettings={printSettings}
      onLogout={handleLogout}
    />
  );
}

interface AuthenticatedAppProps {
  isDemoMode: boolean;
  profileApi: TeacherProfileApi;
  printSettings: PrintSettingsApi;
  onLogout: () => void;
}

/** Layout utama: hanya mengatur tab aktif, modal, dan menghubungkan hook ke tampilan. */
function AuthenticatedApp({ isDemoMode, profileApi, printSettings, onLogout }: AuthenticatedAppProps) {
  const { showToast } = useToast();
  const { userId } = useAuth();
  const { teacher } = profileApi;
  const { printConfig, schoolName } = printSettings;
  const qc = useQueryClient();
  useEffect(() => {
    if (isDemoMode || !userId) return;
    const sb = getSupabase();
    const api = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
      const { data } = await sb.auth.getSession();
      const r = await fetch('/api/edu/' + path, { ...init, headers: { ...(init.headers as Record<string, string> || {}), Authorization: 'Bearer ' + (data.session?.access_token || '') } });
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<T>;
    };
    sinkronOtomatis(sb, userId, api).then(n => { if (n) { qc.invalidateQueries({ queryKey: ['grades'] }); showToast('Nilai masuk', `${n} nilai dari kuis, lembar kerja, atau materi masuk ke buku nilai.`); } }).catch(() => { });
  }, [isDemoMode, userId]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('presensi');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [targetStudentWA, setTargetStudentWA] = useState<Student | undefined>(undefined);
  const [isParentPortalOpen, setIsParentPortalOpen] = useState(false);

  const workspace = useWorkspace({
    activeTab,
    parentPortalOpen: isParentPortalOpen,
    whatsAppOpen: isWhatsAppModalOpen,
  });
  const actions = useWorkspaceActions({
    workspace,
    teacherName: teacher.name,
    schoolName,
    onNavigate: setActiveTab,
  });

  const { classes, activeClass, activeSession, selectClass, classesApi, studentsApi, recordsApi } =
    workspace;

  const openClassManagement = useCallback(() => setIsClassModalOpen(true), []);
  const jadwalApi = useJadwal(!workspace.isInitialLoading);
  const [awalSesi, setAwalSesi] = useState<{ mapel: string; jam: string; n: number } | null>(null);
  const awalDipakai = useCallback(() => setAwalSesi(null), []);
  const mulaiJadwal = useCallback((j: Jadwal) => {
    const cls = classes.find((c) => c.id === j.classId);
    if (!cls) {
      showToast('Kelas belum ada di Hadir', `Buat kelas ${j.kelas} atau sambungkan jadwal ke kelas yang ada.`);
      setActiveTab('jadwal');
      return;
    }
    if (activeClass?.id !== cls.id) selectClass(cls);
    setActiveTab('presensi');
    setAwalSesi((x) => ({ mapel: j.mapel || cls.mapel, jam: jamTeks(j, getJamPresets()), n: (x?.n || 0) + 1 }));
  }, [classes, activeClass?.id, selectClass, showToast]);
  const dariUrl = useRef(false);
  useEffect(() => {
    if (dariUrl.current || workspace.isInitialLoading || jadwalApi.isLoading) return;
    const q = new URLSearchParams(location.search);
    let simpan = '';
    try { simpan = sessionStorage.getItem('edu.jadwal.mulai') || ''; sessionStorage.removeItem('edu.jadwal.mulai'); } catch { simpan = ''; }
    const id = q.get('jadwal') || (simpan !== 'tab' ? simpan : ''), tab = q.get('tab') || (simpan === 'tab' ? 'jadwal' : '');
    dariUrl.current = true;
    if (!id && tab !== 'jadwal') return;
    q.delete('jadwal'); q.delete('tab');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    const j = id ? jadwalApi.jadwal.find((x) => x.id === id) : undefined;
    if (j) mulaiJadwal(j); else setActiveTab('jadwal');
  }, [workspace.isInitialLoading, jadwalApi.isLoading, jadwalApi.jadwal, mulaiJadwal]);
  const setupStudents = useStudents(activeClass, !workspace.isInitialLoading && !!activeClass);
  const [setupOn, setSetupOn] = useState(false);
  const [setupAdd, setSetupAdd] = useState(false);
  const needSetup = !workspace.isInitialLoading && (classes.length === 0 || (!!activeClass && !setupStudents.isLoading && setupStudents.students.length === 0));
  useEffect(() => { if (needSetup) setSetupOn(true); }, [needSetup]);
  const inSetup = needSetup || setupOn;
  const openParentLink = useCallback(() => setIsParentPortalOpen(true), []);
  const openWhatsApp = useCallback((target?: Student) => {
    setTargetStudentWA(target);
    setIsWhatsAppModalOpen(true);
  }, []);

  const saveToCloudNotice = useCallback(
    () =>
      showToast(
        'Tersimpan di cloud',
        'Data berhasil disimpan ke database cloud.'
      ),
    [showToast]
  );

  const switchToNextClass = () => {
    if (!activeClass || classes.length === 0) return;
    const next = classes[(classes.findIndex((c) => c.id === activeClass.id) + 1) % classes.length];
    selectClass(next);
    showToast('Kelas Berganti', `Sekarang melihat data ${next.nama}`);
  };

  const addClass = async (input: Omit<ClassRoom, 'id'>) => {
    const created = await classesApi.addClass(input);
    if (created) selectClass(created);
  };

  const updateTeacher = async (updated: Parameters<TeacherProfileApi['updateTeacher']>[0]) => {
    const saved = await profileApi.updateTeacher(updated);
    if (saved?.school) printSettings.setSchoolName(saved.school);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfbfa] font-sans">
      {isDemoMode && (
        <div className="bg-[#fef9c3] border-b border-[#e5e0da] px-4 py-2 text-center text-xs font-bold text-amber-950 flex items-center justify-center gap-2 shadow-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <span>
            Mode Simulasi: memakai data contoh di peramban ini, tidak tersimpan ke database cloud.
          </span>
        </div>
      )}

      <Navbar
        onOpenDrawer={() => setIsDrawerOpen(true)}
        classes={classes}
        activeClass={activeClass}
        onSelectClass={selectClass}
        onOpenClassManagement={openClassManagement}
      />

      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeClass={activeClass}
        onSwitchClass={switchToNextClass}
        onOpenClassManagement={openClassManagement}
        onOpenParentLink={openParentLink}
        onRefreshData={actions.refreshData}
        onDownloadBackup={actions.downloadBackup}
        teacher={teacher}
        schoolName={schoolName}
        onLogout={onLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 pb-12">
        {inSetup ? (
          <SetupWizard
            activeClass={classes.length ? activeClass : null}
            students={setupStudents.students}
            onCreateClass={() => { setSetupAdd(true); setIsClassModalOpen(true); }}
            onImport={setupStudents.importStudents}
            onDone={() => setSetupOn(false)}
          />
        ) : <>
        {activeTab === 'presensi' && <JadwalHariIni jadwal={jadwalApi.jadwal} classes={classes} onMulai={mulaiJadwal} onLihat={() => setActiveTab('jadwal')} />}
        <TabContent
          activeTab={activeTab}
          onNavigateTab={setActiveTab}
          workspace={workspace}
          actions={actions}
          teacher={teacher}
          schoolName={schoolName}
          printConfig={printConfig}
          onUpdateTeacher={updateTeacher}
          onUpdatePrintConfig={printSettings.updatePrintConfig}
          onLogout={onLogout}
          onSaveToCloud={saveToCloudNotice}
          onShowToast={showToast}
          onOpenClassManagement={openClassManagement}
          onOpenParentLink={openParentLink}
          onOpenWhatsApp={openWhatsApp}
          jadwalApi={jadwalApi}
          onMulaiJadwal={mulaiJadwal}
          awalSesi={awalSesi}
          onAwalDipakai={awalDipakai}
        />
        </>}
      </main>

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => {
          setIsWhatsAppModalOpen(false);
          setTargetStudentWA(undefined);
        }}
        activeClass={activeClass}
        activeSession={activeSession}
        students={studentsApi.students}
        attendanceRecords={recordsApi.sessionRecords}
        targetStudent={targetStudentWA}
        teacher={teacher}
        schoolName={schoolName}
      />

      <ParentPortalModal
        isOpen={isParentPortalOpen}
        onClose={() => setIsParentPortalOpen(false)}
        activeClass={activeClass}
        students={studentsApi.students}
        attendanceRecords={recordsApi.classRecords}
        grades={workspace.gradesApi.grades}
        finances={workspace.financesApi.finances}
        teacher={teacher}
        schoolName={schoolName}
        userId={userId}
        isDemoMode={isDemoMode}
        // Portal penuh lama dinonaktifkan — hanya tautan token (?p=) yang aman
        onOpenFullPublicPortal={() => {
          setIsParentPortalOpen(false);
          showToast(
            'Portal Publik Aman',
            'Gunakan tautan token (?p=...) yang dibuat dari modal ini. Mode ?portal= sudah dinonaktifkan.'
          );
        }}
      />

      <ClassManagementModal
        isOpen={isClassModalOpen}
        onClose={() => { setIsClassModalOpen(false); setSetupAdd(false); }}
        startAdd={setupAdd}
        classes={classes}
        activeClass={activeClass}
        onSelectClass={selectClass}
        onAddClass={addClass}
        onEditClass={classesApi.editClass}
        onDeleteClass={classesApi.deleteClass}
      />

      <Footer />
    </div>
  );
}
