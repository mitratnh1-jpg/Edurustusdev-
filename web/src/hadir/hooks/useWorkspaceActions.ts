import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ActiveTab,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  NewSessionInput,
} from '../types';
import { downloadJsonBackup } from '../services/supabaseService';
import { useToast } from '../contexts/ToastContext';
import { useDataSource } from './useDataSource';
import { upsertRecordInList } from './useAttendance';
import { useJournalSync } from './useJournals';
import { newId } from './mutationUtils';
import { combineMateriKegiatan } from '../services/journalSync';
import { getSavedPrintConfig } from '../utils/printConfig';
import { getJamPresets } from '../utils/jamPresets';
import type { Workspace } from './useWorkspace';
import { tglPanjang, hariIniIso } from '../../lib/tanggal';
import { hadirBawaan, infoJalur, jalurSesi, judulSesi, rapikanStatus, ringkas } from '../utils/jalur';

interface ActionsOptions {
  workspace: Workspace;
  teacherName: string;
  schoolName: string;
  onNavigate: (tab: ActiveTab) => void;
}

/**
 * Alur yang melibatkan lebih dari satu domain (presensi ↔ jurnal, backup,
 * sinkronisasi). Operasi CRUD satu domain tetap ada di hook domainnya.
 */
export function useWorkspaceActions({ workspace, teacherName, schoolName, onNavigate }: ActionsOptions) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { repo, antrean, isDemo } = useDataSource();
  const {
    classes,
    activeClass,
    activeSession,
    selectSession,
    students,
    sessions,
    sessionsApi,
    recordsApi,
    gradesApi,
  } = workspace;
  const { sessionRecords, saveRecord, hapusRecords } = recordsApi;

  const { syncSession, syncAllClasses, syncSessionId, hapusAgendaSesi } = useJournalSync(teacherName, classes);

  /* ---------------- Presensi ---------------- */

  // Ref ke state terbaru: `updateAttendanceRecord` tetap stabil sehingga baris tabel (React.memo)
  // tidak ikut render ulang setiap ada perubahan presensi pada murid lain.
  const latest = useRef({ activeClass, activeSession, sessionRecords, students });
  useEffect(() => {
    latest.current = { activeClass, activeSession, sessionRecords, students };
  });

  const updateAttendanceRecord = useCallback(
    (studentId: string, status: AttendanceStatus, isian = '') => {
      const { activeClass: cls, activeSession: session, sessionRecords: records, students: list } =
        latest.current;
      if (!cls || !session) return;
      const existing = records.find((r) => r.studentId === studentId);
      const murid = list.find((m) => m.id === studentId);
      const { hapus, keterangan } = ringkas(jalurSesi(session))
        ? rapikanStatus(status, isian, existing, Boolean(murid && hadirBawaan(murid, session, cls)))
        : { hapus: false, keterangan: isian };
      if (hapus) {
        if (!existing) return;
        hapusRecords(cls.id, session.id, [studentId]);
        latest.current = { ...latest.current, sessionRecords: records.filter((r) => r.studentId !== studentId) };
        return;
      }
      const record: AttendanceRecord = {
        id: existing?.id ?? newId(),
        sessionId: session.id,
        studentId,
        status,
        keterangan,
        updatedAt: new Date().toISOString(),
      };
      saveRecord(cls.id, record);
      void syncSession({
        session,
        records: upsertRecordInList(records, record),
        students: list,
      });
      // Ketukan berikutnya (sebelum render ulang) harus melihat catatan ini.
      latest.current = {
        ...latest.current,
        sessionRecords: upsertRecordInList(records, record),
      };
    },
    [saveRecord, hapusRecords, syncSession]
  );

  const setAllHadir = useCallback(
    async (targetSession?: AttendanceSession) => {
      if (!activeClass) {
        showToast('Pilih Rombel Terlebih Dahulu', 'Silakan buat atau pilih kelas aktif terlebih dahulu.');
        return;
      }
      const session = targetSession || activeSession;
      if (!session) {
        showToast(
          'Belum Ada Sesi Pertemuan',
          'Buat sesi presensi terlebih dahulu dengan menekan tombol "+ Buat Absen Baru".'
        );
        return;
      }
      if (students.length === 0) {
        showToast(
          'Kelas Masih Kosong',
          'Belum ada data murid di kelas ini. Silakan tambahkan murid terlebih dahulu di tab "Data Murid".'
        );
        return;
      }

      let current: AttendanceRecord[];
      try {
        current = await recordsApi.loadSessionRecords(session.id);
      } catch {
        showToast('Presensi belum termuat', 'Periksa sambungan, lalu coba lagi. Belum ada yang diubah.');
        return;
      }
      const terisi = new Set(current.map((r) => r.studentId));
      const kosong = students.filter((std) => !terisi.has(std.id));
      const sudah = students.length - kosong.length;
      if (kosong.length === 0) {
        showToast('Presensi sudah terisi', 'Semua murid sudah punya status. Ketuk H, S, I, A, atau D untuk mengubahnya.');
        return;
      }
      const now = new Date().toISOString();
      const tambahan: AttendanceRecord[] = kosong.map((std) => ({
        id: newId(),
        sessionId: session.id,
        studentId: std.id,
        status: 'H',
        keterangan: '',
        updatedAt: now,
      }));

      const cls = activeClass;
      recordsApi.saveRecordsBatch(cls.id, session.id, tambahan);
      void syncSession({ session, records: [...current, ...tambahan], students });

      const urungkan = async () => {
        const kini = await recordsApi.loadSessionRecords(session.id);
        const ids = kini.filter((r) => Date.parse(r.updatedAt) === Date.parse(now) && r.status === 'H').map((r) => r.studentId);
        if (ids.length === 0) return;
        recordsApi.hapusRecords(cls.id, session.id, ids);
        const dibuang = new Set(ids);
        void syncSession({ session, records: kini.filter((r) => !dibuang.has(r.studentId)), students });
        showToast('Dikembalikan', `${ids.length} murid kembali belum diisi.`);
      };
      showToast(
        `${kosong.length} murid ditandai hadir`,
        sudah
          ? `${sudah} murid yang sudah punya status tidak diubah.`
          : `Presensi pertemuan ke-${session.pertemuanKe} terisi untuk semua murid.`,
        { label: 'Urungkan', onClick: () => void urungkan() }
      );
    },
    [activeClass, activeSession, students, recordsApi, syncSession, showToast]
  );

  const createNewSession = useCallback(
    async (custom?: NewSessionInput): Promise<boolean> => {
      if (!activeClass) {
        showToast(
          'Pilih Rombel Terlebih Dahulu',
          'Silakan pilih atau buat rombel kelas sebelum membuat sesi presensi.'
        );
        return false;
      }
      const jalur = custom?.jalur ?? 'mapel';
      const nextNumber = ringkas(jalur) ? 1 :
        custom?.pertemuanKe || sessions.reduce((max, s) => Math.max(max, s.pertemuanKe), 0) + 1;
      const tanggal = custom?.tanggal || hariIniIso();
      const materi = custom?.materi || '';
      const kegiatan = custom?.kegiatan || '';

      const draft: AttendanceSession = {
        id: newId(),
        classId: activeClass.id,
        pertemuanKe: nextNumber,
        tanggal,
        jalur,
        mapel: ringkas(jalur) ? infoJalur(jalur).mapel : custom?.mapel || activeClass.mapel,
        materi,
        kegiatan,
        jamPelajaran: custom?.jamPelajaran || '',
        catatan:
          custom?.catatan ||
          combineMateriKegiatan(materi, kegiatan),
        createdAt: new Date().toISOString(),
      };

      const created = await sessionsApi.createSession(draft);
      if (!created) return false;
      selectSession(created);

      const now = new Date().toISOString();
      const initialRecords: AttendanceRecord[] = custom?.setAllHadir
        ? students.map((std) => ({
            id: newId(),
            sessionId: created.id,
            studentId: std.id,
            status: 'H' as const,
            keterangan: '',
            updatedAt: now,
          }))
        : [];

      // Sesi baru: isi cache sesi langsung agar tidak perlu fetch.
      recordsApi.seedSessionRecords(created.id, initialRecords);
      if (initialRecords.length > 0) {
        recordsApi.saveRecordsBatch(activeClass.id, created.id, initialRecords);
      }
      void syncSession({ session: created, records: initialRecords, students }, { immediate: true });

      if (ringkas(jalur)) {
        showToast(`${infoJalur(jalur).judul} dibuka`, 'Semua murid ditandai hadir. Ketuk S, I, A, atau D untuk yang tidak masuk.');
        return true;
      }
      showToast(
        'Pertemuan baru tersimpan',
        `Pertemuan ke-${nextNumber} (${tglPanjang(tanggal)}) tersimpan. Agendanya menyusul di menu Jurnal.`
      );
      return true;
    },
    [activeClass, sessions, students, sessionsApi, recordsApi, syncSession, selectSession, showToast]
  );

  const updateSession = useCallback(
    async (updated: AttendanceSession): Promise<boolean> => {
      const asal = sessions.find((x) => x.id === updated.id);
      const saved = await sessionsApi.updateSession(updated);
      if (!saved) return false;
      if (ringkas(jalurSesi(saved))) return true;
      showToast(
        'Pertemuan diperbarui',
        `Pertemuan ke-${saved.pertemuanKe} (${tglPanjang(saved.tanggal)}) tersimpan. Agendanya ikut disesuaikan, catatan yang Anda tulis sendiri tetap.`
      );
      const records =
        saved.id === activeSession?.id
          ? sessionRecords
          : await recordsApi.loadSessionRecords(saved.id).catch(() => null);
      if (records) void syncSession({ session: saved, records, students, asal }, { immediate: true });
      return true;
    },
    [sessions, sessionsApi, activeSession?.id, sessionRecords, recordsApi, syncSession, students, showToast]
  );

  const deleteSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return false;
      const harian = ringkas(jalurSesi(target));
      if (!harian && sessions.length <= 1) {
        showToast('Perhatian', 'Minimal harus tersisa 1 sesi pertemuan pada rombel ini.');
        return false;
      }
      const ok = await sessionsApi.deleteSession(target);
      if (!ok) return false;
      if (harian) {
        showToast(`${judulSesi(target)} dihapus`, `${tglPanjang(target.tanggal, true)} kembali belum diabsen.`);
        return true;
      }
      const agenda = await hapusAgendaSesi(target, sessions);
      const lanjut = {
        dihapus: ' Agenda otomatisnya ikut dihapus.',
        disimpan: ' Agendanya memuat tulisan Anda, jadi tetap ada di menu Jurnal.',
        gagal: ' Agendanya belum terhapus. Hapus sendiri lewat menu Jurnal.',
        'tidak-ada': '',
      }[agenda];
      showToast('Pertemuan dihapus', `Pertemuan ke-${target.pertemuanKe} dan presensinya sudah dihapus.${lanjut}`);
      return true;
    },
    [sessions, sessionsApi, hapusAgendaSesi, showToast]
  );

  /* ---------------- Nilai ---------------- */

  const generateAllDescriptions = useCallback(
    () => gradesApi.generateAllDescriptions(students),
    [gradesApi, students]
  );

  const applyRiskDescriptions = useCallback(
    async (descriptions: Map<string, string>) => {
      const ok = await gradesApi.applyDescriptions(descriptions);
      if (ok) onNavigate('penilaian');
    },
    [gradesApi, onNavigate]
  );

  /* ---------------- Jurnal ---------------- */

  const syncAllAttendanceToJournals = useCallback(async () => {
    let gagal = 0;
    try {
      gagal = await syncAllClasses();
    } catch {
      showToast('Presensi belum bisa dibaca', 'Periksa sambungan, lalu coba lagi. Agenda yang ada tidak berubah.');
      return;
    }
    if (gagal > 0) showToast('Sebagian agenda belum tersimpan', `${gagal} pertemuan belum masuk ke jurnal. Periksa sambungan, lalu coba lagi.`);
    else showToast('Agenda sudah sesuai presensi', 'Kehadiran terbaru sudah masuk ke jurnal. Catatan yang Anda tulis sendiri tetap.');
    // Daftar jurnal bisa berubah di server; pastikan tampilan sama dengan sumber data.
    await queryClient.invalidateQueries({ queryKey: ['journals'] });
  }, [syncAllClasses, showToast, queryClient]);

  /* ---------------- Backup & sinkronisasi ---------------- */

  const downloadBackup = useCallback(async () => {
    if (!repo) return;
    try {
      // Satu-satunya jalur yang memuat seluruh kelas — hanya saat backup diminta.
      await antrean?.kirim();
      const snapshot = await repo.snapshot();
      downloadJsonBackup({
        exportDate: new Date().toISOString(),
        school: schoolName,
        profile: await repo.profile.get(),
        printSettings: getSavedPrintConfig(schoolName),
        lessonHours: getJamPresets(),
        aturanPresensi: 'Pada sesi berjalur harian atau bk, murid tanpa catatan presensi berarti hadir. Pada jalur mapel berarti belum diisi.',
        ...snapshot,
      });
      showToast(
        'Arsip data terunduh',
        `Untuk disimpan sendiri, tidak bisa dimuat kembali ke Hadir. Isi: ${snapshot.classes.length} kelas, ${snapshot.students.length} murid, ${snapshot.sessions.length} sesi, ${snapshot.attendanceRecords.length} presensi, ${snapshot.journals.length} agenda, ${snapshot.finances.length} transaksi.`
      );
    } catch (err) {
      showToast(
        'Arsip belum dibuat',
        err instanceof Error && err.message ? err.message : 'Data belum bisa dimuat. Coba lagi sebentar.'
      );
    }
  }, [repo, antrean, schoolName, showToast]);

  const refreshData = useCallback(async () => {
    if (isDemo || !repo) {
      showToast('Mode Uji Coba Demo', 'Aplikasi saat ini berjalan dalam mode lokal & offline.');
      return;
    }
    showToast('Menyinkronkan...', 'Memuat data terbaru dari database cloud.');
    await antrean?.kirim();
    try {
      await queryClient.invalidateQueries({}, { throwOnError: true });
      showToast('Data Telah Disinkronkan', 'Data berhasil diperbarui dari database cloud.');
    } catch {
      showToast('Data belum dimuat ulang', 'Periksa sambungan, lalu coba lagi. Yang tampil masih data terakhir.');
    }
  }, [isDemo, repo, antrean, queryClient, showToast]);

  return {
    updateAttendanceRecord,
    setAllHadir,
    createNewSession,
    updateSession,
    deleteSession,
    generateAllDescriptions,
    applyRiskDescriptions,
    syncAllAttendanceToJournals,
    downloadBackup,
    refreshData,
    syncSessionId,
  };
}
