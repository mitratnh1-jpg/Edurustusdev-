import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSupabase } from './lib/supabase';
import { sinkronOtomatis } from '../akun/nilaiHadir';
import { Navbar } from './components/Navbar';
import { Drawer } from './components/Drawer';
import { TabContent } from './components/TabContent';
import { LoginView } from './components/LoginView';
import { WhatsAppModal } from './components/WhatsAppModal';
import { ClassManagementModal } from './components/ClassManagementModal';
import { KerangkaAplikasi, KerangkaIsi } from './components/common/Kerangka';
import { GagalMuat } from './components/common/GagalMuat';
import { Footer } from './components/Footer';
import { SetupWizard } from './components/SetupWizard';
import { useStudents } from './hooks/useStudents';
import { useJadwal } from './hooks/useJadwal';
import { JadwalHariIni } from './components/jadwal/JadwalHariIni';
import { jamTeks, untukKelas, type Jadwal } from '../lib/jadwal';
import { getJamPresets } from './utils/jamPresets';

import { ActiveTab, ClassRoom, Jalur, Student } from './types';
import { PilihJalur } from './components/jalur/PilihJalur';
import { belumBerperan, punyaJalur } from './utils/jalur';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './contexts/ToastContext';
import { useAuthFlow } from './hooks/useAuthFlow';
import { usePrintSettings } from './hooks/usePrintSettings';
import { useTeacherProfile } from './hooks/useTeacherProfile';
import { useWorkspace } from './hooks/useWorkspace';
import { useWorkspaceActions } from './hooks/useWorkspaceActions';
import { usePengirimAntrean } from './hooks/useAntrean';
import { PenandaSimpan } from './components/common/PenandaSimpan';

const AturPeran = lazy(() => import('./components/jalur/AturPeran').then((m) => ({ default: m.AturPeran })));

type TeacherProfileApi = ReturnType<typeof useTeacherProfile>;
type PrintSettingsApi = ReturnType<typeof usePrintSettings>;

export default function App() {
  return <TeacherApp />;
}

/** Gerbang autentikasi: loading → login/demo → aplikasi. */
function TeacherApp() {
  const { isAuthenticated, isLoading, isDemoMode } = useAuth();
  const { handleDemoLogin, handleLogout } = useAuthFlow();
  const profileApi = useTeacherProfile();
  const printSettings = usePrintSettings(profileApi.remoteSchool);

  if (isLoading) return <KerangkaAplikasi />;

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

  const workspace = useWorkspace({
    activeTab,
    whatsAppOpen: isWhatsAppModalOpen,
  });
  const actions = useWorkspaceActions({
    workspace,
    teacherName: teacher.name,
    schoolName,
    onNavigate: setActiveTab,
  });
  usePengirimAntrean(actions.syncSessionId);

  const { classes, activeClass, activeSession, selectClass, classesApi, jalur, pilihJalur } = workspace;
  const [aturPeran, setAturPeran] = useState(false);
  const [peranAwal, setPeranAwal] = useState<Jalur[] | null>(null);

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
    if (!punyaJalur(cls, 'mapel')) {
      showToast('Anda belum menjadi guru mapel di kelas ini', `Pilih peran Guru mapel untuk ${cls.nama}, lalu mulai presensinya lagi.`);
      setAturPeran(true);
      return;
    }
    if (activeClass?.id !== cls.id) selectClass(cls);
    pilihJalur('mapel', [cls]);
    setActiveTab('presensi');
    setAwalSesi((x) => ({ mapel: j.mapel || cls.mapel, jam: jamTeks(j, getJamPresets()), n: (x?.n || 0) + 1 }));
  }, [classes, activeClass?.id, selectClass, pilihJalur, showToast]);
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
  const needStudents = !!activeClass && !setupStudents.isLoading && setupStudents.students.length === 0;
  const kurangJadwal = (cls: ClassRoom) =>
    punyaJalur(cls, 'mapel') &&
    jadwalApi.termuat &&
    !jadwalApi.error &&
    untukKelas(jadwalApi.jadwal, { id: cls.id, nama: cls.nama, mapel: cls.mapel }).length === 0;
  const needJadwal = !!activeClass && !setupStudents.isLoading && setupStudents.students.length > 0 && kurangJadwal(activeClass);
  const needPeran = classes.some(belumBerperan);
  const dasarGagal = classesApi.gagal || setupStudents.gagal;
  const muatUlang = useCallback(() => { void qc.refetchQueries({ type: 'active', predicate: (q) => q.state.data === undefined }); }, [qc]);
  const needSetup = !workspace.isInitialLoading && !dasarGagal && (classes.length === 0 || needPeran || needStudents || needJadwal);
  const simpanPeran = async (pilihan: Record<string, Jalur[]> | Jalur[] | null): Promise<boolean> => {
    if (!pilihan || Array.isArray(pilihan)) { setPeranAwal(pilihan); return true; }
    const ok = await classesApi.simpanJalur(classes.filter((c) => pilihan[c.id]).map((c) => ({ ...c, jalur: pilihan[c.id] })));
    if (ok && activeClass) setSetupOn(needStudents || (setupStudents.students.length > 0 && kurangJadwal({ ...activeClass, jalur: pilihan[activeClass.id] ?? activeClass.jalur })));
    return ok;
  };
  const tampilJalur = workspace.jalurSiap && (activeTab === 'presensi' || activeTab === 'rekap');
  useEffect(() => { if (needSetup) setSetupOn(true); }, [needSetup]);
  const inSetup = needSetup || setupOn;
  const pilihTab = useCallback((t: ActiveTab) => {
    if (inSetup) { showToast('Selesaikan langkah awal dulu', 'Pilih peran, isi data murid, lalu isi jadwal mapel bila Anda mengajar. Menu ini terbuka sesudahnya.'); return; }
    setActiveTab(t);
  }, [inSetup, showToast]);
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
    const created = await classesApi.addClass(classes.length ? input : { ...input, jalur: peranAwal ?? undefined });
    if (created) selectClass(created);
    return created;
  };

  const updateTeacher = async (updated: Parameters<TeacherProfileApi['updateTeacher']>[0]) => {
    const saved = await profileApi.updateTeacher(updated);
    if (saved?.school) printSettings.setSchoolName(saved.school);
    return saved;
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
        siap={!workspace.isInitialLoading && !classesApi.gagal}
      />

      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={pilihTab}
        activeClass={activeClass}
        onSwitchClass={switchToNextClass}
        onOpenClassManagement={openClassManagement}
        onRefreshData={actions.refreshData}
        onDownloadBackup={actions.downloadBackup}
        teacher={teacher}
        schoolName={schoolName}
        onLogout={onLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 pb-12">
        {workspace.isInitialLoading ? <KerangkaIsi /> : dasarGagal ? (
          <GagalMuat judul="Data kelas belum bisa dimuat" isi="Periksa koneksi internet. Kelas dan murid Anda di cloud tidak berubah." onCoba={muatUlang} />
        ) : inSetup ? (
          <SetupWizard
            peranAwal={peranAwal}
            onPeran={simpanPeran}
            key={classes.length ? activeClass?.id : 'tanpa-kelas'}
            activeClass={classes.length ? activeClass : null}
            students={setupStudents.students}
            onCreateClass={() => { setSetupAdd(true); setIsClassModalOpen(true); }}
            onImport={setupStudents.importStudents}
            onDone={() => setSetupOn(false)}
            classes={classes}
            jadwal={jadwalApi.jadwal}
            jadwalError={jadwalApi.error}
            mapelBawaan={teacher.mapelUtama || ''}
            sibuk={jadwalApi.sibuk}
            onSimpanJadwal={jadwalApi.simpan}
            onTambahBanyakJadwal={jadwalApi.tambahBanyak}
          />
        ) : <>
        {tampilJalur && <PilihJalur classes={classes} activeClass={activeClass} jalur={jalur} onPilih={pilihJalur} onPilihKelas={selectClass} onAtur={() => setAturPeran(true)} />}
        {activeTab === 'presensi' && jalur === 'mapel' && <JadwalHariIni jadwal={jadwalApi.jadwal} classes={classes} onMulai={mulaiJadwal} onLihat={() => setActiveTab('jadwal')} />}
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
            onOpenWhatsApp={openWhatsApp}
          jadwalApi={jadwalApi}
          onMulaiJadwal={mulaiJadwal}
          awalSesi={awalSesi}
          onAwalDipakai={awalDipakai}
          onMuatUlang={muatUlang}
        />
        </>}
      </main>

      <PenandaSimpan />

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => {
          setIsWhatsAppModalOpen(false);
          setTargetStudentWA(undefined);
        }}
        activeClass={activeClass}
        activeSession={activeSession}
        students={workspace.students}
        attendanceRecords={workspace.presensiSesi}
        targetStudent={targetStudentWA}
        teacher={teacher}
        schoolName={schoolName}
      />

      {aturPeran && (
        <Suspense fallback={null}>
          <AturPeran classes={classes} onClose={() => setAturPeran(false)} onSimpan={classesApi.simpanJalur} />
        </Suspense>
      )}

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
        onHitungIsi={classesApi.hitungIsi}
      />

      <Footer />
    </div>
  );
}
