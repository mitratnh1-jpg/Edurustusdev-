/**
 * useWorkspace — satu-satunya sumber kebenaran (state) untuk alur terpadu ATP → Materi → RPP.
 *
 * Bagian atas hook ini adalah logika aplikasi RPP asli (data CP/ATP/RPP, identitas sekolah, editor,
 * penyimpanan otomatis di browser). Bagian bawah ("Alur terpadu") menambahkan:
 *   - langkah aktif (step) dan isian generator materi per unit,
 *   - pasangan unit ATP ↔ modul RPP,
 *   - penyimpanan tautan hasil materi ke Lampiran RPP.
 */

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  DEFAULT_SCHOOL_IDENTITY,
  isLegacyDemoIdentity,
  MajorSample,
} from '../rpp/utils/sampleData';
import { faseDariKelas, getJenjang, kelasUntuk, normalisasiKelas } from '../rpp/utils/jenjang';
import {
  ExcelRawRow,
  ExcelRppRawRow,
  ParsedExcelResult,
  SchoolIdentity,
  ModulAjarData,
  GeneratedPerangkatAjar,
  LampiranMedia,
} from '../rpp/types';
import { pesanBerkas } from '../../lib/berkas';
import { loadStored, saveStored, clearAllStored, getStoredSizeKb } from '../rpp/utils/persistence';
import type { PromptFormData } from '../materi/types';
import {
  EMPTY_MATERI,
  WORKFLOW_STEPS,
  type MateriState,
  type WorkflowStep,
  type WorkflowUnit,
} from './types';
import {
  buildPrefill,
  buildUnits,
  composeForm,
  pickUnitFields,
  sanitizeMateri,
  splitPatch,
} from './bridge';

import { beriKunci, cpDariRpp, rppDariCp, susun, susunUlang, tandai, type Sumber } from './suntingan';

export type { DataMode, DocumentMode };

type DataMode = 'cp' | 'rpp';
type DocumentMode = 'atp_only' | 'modul_selected' | 'lampiran_selected' | 'modul_all' | 'both_separate' | 'penilaian_proses';

const DOCUMENT_MODES: DocumentMode[] = ['atp_only', 'modul_selected', 'lampiran_selected', 'modul_all', 'both_separate', 'penilaian_proses'];

/** Bentuk data yang disimpan di browser (lihat utils/persistence.ts). */
interface StoredRows {
  rawRows: ExcelRawRow[];
  rppRows?: ExcelRppRawRow[];
  mode: DataMode;
}

interface StoredUi {
  documentMode: DocumentMode;
  selectedModulIndex: number;
  watermarkOpacity: number;
  step?: WorkflowStep;
}

function isPerangkatValid(p: unknown): p is GeneratedPerangkatAjar {
  const x = p as GeneratedPerangkatAjar | null;
  return !!x && Array.isArray(x.atpList) && Array.isArray(x.modulAjarList) && x.modulAjarList.length > 0;
}

/**
 * Keadaan awal aplikasi: KOSONG. Tidak ada data ATP/RPP dan identitas sekolah kosong.
 * Guru mengisi identitas sendiri.
 */
function buildDefaultState() {
  return {
    identity: DEFAULT_SCHOOL_IDENTITY,
    rawRows: [] as ExcelRawRow[],
    rppRows: undefined as ExcelRppRawRow[] | undefined,
    mode: 'cp' as DataMode,
    customPerangkat: null as GeneratedPerangkatAjar | null,
    customModulAjar: null as ModulAjarData | null,
    documentMode: 'atp_only' as DocumentMode,
    selectedModulIndex: 0,
    watermarkOpacity: 0.5,
    step: 'atp' as WorkflowStep,
    materi: EMPTY_MATERI as MateriState,
  };
}

/**
 * Membaca data editan yang tersimpan di browser. Setiap bagian divalidasi; bagian yang rusak
 * atau tidak ada diganti data awal sehingga aplikasi tidak pernah gagal dibuka karena data lama.
 */
function readInitialState() {
  const fallback = buildDefaultState();
  try {
    const storedIdentity = loadStored<SchoolIdentity>('identity');
    // Identitas contoh lama yang tidak pernah diubah dikosongkan otomatis (guru sekolah lain tidak
    // perlu menghapusnya satu per satu).
    const wasLegacyDemo = isLegacyDemoIdentity(storedIdentity);
    const identity: SchoolIdentity =
      storedIdentity && typeof storedIdentity === 'object' && !wasLegacyDemo
        ? {
            ...DEFAULT_SCHOOL_IDENTITY,
            ...storedIdentity,
            // Data lama belum punya jenjang: tebak dari program keahlian dan kelas agar isian tidak berubah
            jenjang: getJenjang(storedIdentity),
          }
        : DEFAULT_SCHOOL_IDENTITY;

    const storedRows = loadStored<StoredRows>('rows');
    const hasRows = !!storedRows && Array.isArray(storedRows.rawRows);

    const ui = loadStored<StoredUi>('ui');
    const uiState = {
      documentMode:
        ui && DOCUMENT_MODES.includes(ui.documentMode) ? ui.documentMode : fallback.documentMode,
      selectedModulIndex:
        ui && Number.isInteger(ui.selectedModulIndex) && ui.selectedModulIndex >= 0
          ? ui.selectedModulIndex
          : fallback.selectedModulIndex,
      watermarkOpacity:
        ui && typeof ui.watermarkOpacity === 'number' && ui.watermarkOpacity >= 0 && ui.watermarkOpacity <= 1
          ? ui.watermarkOpacity
          : fallback.watermarkOpacity,
      step:
        ui && ui.step && WORKFLOW_STEPS.includes(ui.step) ? ui.step : fallback.step,
      materi: sanitizeMateri(loadStored<MateriState>('materi')),
    };

    if (!hasRows) {
      // Belum ada data tabel tersimpan: mulai kosong, tetapi tetap hormati identitas & tampilan tersimpan
      return {
        ...fallback,
        identity,
        ...uiState,
      };
    }

    const rppRows =
      Array.isArray(storedRows.rppRows) && storedRows.rppRows.length > 0 ? beriKunci(storedRows.rppRows) : undefined;
    const rawRows = beriKunci(storedRows.rawRows);
    const mode: DataMode = storedRows.mode === 'cp' || !rppRows ? 'cp' : 'rpp';

    let customPerangkat: GeneratedPerangkatAjar | null = null;
    const storedPerangkat = loadStored<GeneratedPerangkatAjar>('perangkat');
    if (isPerangkatValid(storedPerangkat) && !wasLegacyDemo) {
      customPerangkat = { ...storedPerangkat, modulAjarList: tandai(storedPerangkat.modulAjarList, mode === 'rpp' && rppRows ? rppRows : rawRows) };
    } else if (mode === 'rpp' && rppRows) {
      // Hasil editan tidak tersedia: susun ulang dari tabel RPP yang tersimpan
      customPerangkat = susun({ mode, rawRows, rppRows, identity });
    }

    const storedModul = loadStored<ModulAjarData>('modul');
    const customModulAjar =
      storedModul && typeof storedModul === 'object' && customPerangkat
        ? wasLegacyDemo
          ? { ...storedModul, identity }
          : storedModul
        : null;

    return {
      identity,
      rawRows,
      rppRows,
      mode,
      customPerangkat,
      customModulAjar,
      ...uiState,
    };
  } catch {
    return fallback;
  }
}

export function useWorkspace() {
  // Data awal dibaca sekali dari penyimpanan browser (localStorage), sehingga hasil editan tetap ada setelah refresh
  const [initial] = useState(readInitialState);

  // Langkah aktif (ATP → Materi → RPP) dan isian generator materi per unit
  const [step, setStep] = useState<WorkflowStep>(initial.step);
  const [materi, setMateri] = useState<MateriState>(initial.materi);

  const [identity, setIdentity] = useState<SchoolIdentity>(initial.identity);
  const [rawRows, setRawRows] = useState<ExcelRawRow[]>(initial.rawRows);
  const [rppRows, setRppRows] = useState<ExcelRppRawRow[] | undefined>(initial.rppRows);
  const [currentDataMode, setCurrentDataMode] = useState<DataMode>(initial.mode);
  
  // Custom generated package when RPP format or specific edits are loaded
  const [customPerangkat, setCustomPerangkat] = useState<GeneratedPerangkatAjar | null>(initial.customPerangkat);

  const [customModulAjar, setCustomModulAjar] = useState<ModulAjarData | null>(initial.customModulAjar);

  // Document separation modes:
  // - 'atp_only': Dokumen ATP saja (terpisah)
  // - 'modul_selected': Dokumen Modul Ajar terpilih (dipilah per materi)
  // - 'lampiran_selected': Dokumen Lampiran & LKPD terpilih
  // - 'modul_all': Semua Modul Ajar terpisah berurutan
  // - 'both_separate': Keduanya dengan pemisah halaman
  const [documentMode, setDocumentMode] = useState<DocumentMode>(initial.documentMode);
  const [selectedModulIndex, setSelectedModulIndex] = useState<number>(initial.selectedModulIndex);
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(initial.watermarkOpacity);

  const [isIdentityModalOpen, setIsIdentityModalOpen] = useState(false);
  const [isGuidelineModalOpen, setIsGuidelineModalOpen] = useState(false);
  const [isRppEditorOpen, setIsRppEditorOpen] = useState(false);
  const [isExcelGuideModalOpen, setIsExcelGuideModalOpen] = useState(false);
  const [rppEditorInitialTab, setRppEditorInitialTab] = useState<'desain' | 'sintaks' | 'eksplorasi' | 'asesmen' | 'lampiran'>('sintaks');
  const [notification, setNotification] = useState<string | null>(null);

  const [urungkan, setUrungkan] = useState<(() => void) | null>(null);
  const notifTimer = useRef<number | undefined>(undefined);
  const showNotification = (msg: string, urung?: () => void) => {
    window.clearTimeout(notifTimer.current);
    setNotification(msg);
    setUrungkan(urung ? () => urung : null);
    notifTimer.current = window.setTimeout(() => { setNotification(null); setUrungkan(null); }, urung ? 15000 : 4000);
  };

  // ---------------------------------------------------------------------------
  // Penyimpanan otomatis ke browser (localStorage)
  // ---------------------------------------------------------------------------
  const [storageStatus, setStorageStatus] = useState<'ok' | 'quota' | 'unavailable' | 'error'>('ok');
  const [savedKb, setSavedKb] = useState<number>(() => getStoredSizeKb());
  const storageWarnedRef = useRef(false);

  // Selalu menunjuk ke kondisi data terbaru, agar penyimpanan saat menutup/refresh halaman tidak memakai data lama
  const snapshotRef = useRef({
    step,
    materi,
    identity,
    rawRows,
    rppRows,
    currentDataMode,
    customPerangkat,
    customModulAjar,
    documentMode,
    selectedModulIndex,
    watermarkOpacity,
  });
  snapshotRef.current = {
    step,
    materi,
    identity,
    rawRows,
    rppRows,
    currentDataMode,
    customPerangkat,
    customModulAjar,
    documentMode,
    selectedModulIndex,
    watermarkOpacity,
  };

  const persistNow = useCallback(() => {
    const snap = snapshotRef.current;
    const results = [
      saveStored('identity', snap.identity),
      saveStored<StoredRows>('rows', {
        rawRows: snap.rawRows,
        rppRows: snap.rppRows,
        mode: snap.currentDataMode,
      }),
      saveStored('perangkat', snap.customPerangkat),
      saveStored('modul', snap.customModulAjar),
      saveStored('materi', snap.materi),
      saveStored<StoredUi>('ui', {
        step: snap.step,
        documentMode: snap.documentMode,
        selectedModulIndex: snap.selectedModulIndex,
        watermarkOpacity: snap.watermarkOpacity,
      }),
    ];

    const failure = results.find((r) => !r.ok);
    if (failure && 'reason' in failure) {
      setStorageStatus(failure.reason);
      if (!storageWarnedRef.current) {
        storageWarnedRef.current = true;
        showNotification(
          failure.reason === 'quota'
            ? '⚠️ Data terlalu besar untuk disimpan otomatis di browser. Gunakan Ekspor Excel agar hasil editan tidak hilang.'
            : failure.reason === 'unavailable'
              ? '⚠️ Penyimpanan browser tidak tersedia (mode privat atau diblokir). Hasil editan akan hilang saat refresh, gunakan Ekspor Excel.'
              : '⚠️ Gagal menyimpan otomatis di browser. Gunakan Ekspor Excel agar hasil editan tidak hilang.'
        );
      }
    } else {
      storageWarnedRef.current = false;
      setStorageStatus('ok');
      setSavedKb(getStoredSizeKb());
    }
  }, []);

  // Simpan setiap ada perubahan data (ditunda sebentar agar tidak menulis berulang saat mengetik/menggeser slider)
  useEffect(() => {
    const timer = window.setTimeout(persistNow, 500);
    return () => window.clearTimeout(timer);
  }, [
    identity,
    rawRows,
    rppRows,
    currentDataMode,
    customPerangkat,
    customModulAjar,
    documentMode,
    selectedModulIndex,
    watermarkOpacity,
    step,
    materi,
    persistNow,
  ]);

  // Simpan seketika saat halaman di-refresh, ditutup, atau tab disembunyikan, supaya perubahan terakhir tidak hilang
  useEffect(() => {
    const flush = () => persistNow();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') persistNow();
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistNow]);

  // Hapus data tersimpan dan kembali ke data awal aplikasi
  const handleResetStoredData = () => {
    const confirmed = window.confirm(
      'Hapus semua hasil editan yang tersimpan di browser dan kembali ke keadaan kosong?\n\nTindakan ini tidak dapat dibatalkan. Ekspor ke Excel terlebih dahulu jika data masih diperlukan.'
    );
    if (!confirmed) return;
    clearAllStored();
    const fresh = buildDefaultState();
    setIdentity(fresh.identity);
    setRawRows(fresh.rawRows);
    setRppRows(fresh.rppRows);
    setCurrentDataMode(fresh.mode);
    setCustomPerangkat(fresh.customPerangkat);
    setCustomModulAjar(fresh.customModulAjar);
    setDocumentMode(fresh.documentMode);
    setSelectedModulIndex(fresh.selectedModulIndex);
    setWatermarkOpacity(fresh.watermarkOpacity);
    setStep(fresh.step);
    setMateri(fresh.materi);
    setWelcomeDismissed(false);
    showNotification('Data tersimpan dihapus. Aplikasi kembali kosong.');
  };

  // Base generation from rows & identity
  const activePerangkat = useMemo(() => {
    if (customPerangkat) {
      return customPerangkat;
    }
    return susun({ mode: 'cp', rawRows, identity });
  }, [customPerangkat, rawRows, identity]);

  const currentAtpList = activePerangkat.atpList;
  const currentModulAjarList = activePerangkat.modulAjarList;

  // Active Modul Ajar for the selected index
  const safeModulIndex = Math.min(selectedModulIndex, Math.max(0, currentModulAjarList.length - 1));
  const activeModulAjar = customModulAjar || currentModulAjarList[safeModulIndex] || currentModulAjarList[0];

  const sumberKini: Sumber = { mode: currentDataMode, rawRows, rppRows, identity };
  const ambilCadangan = () => {
    const c = { identity, rawRows, rppRows, currentDataMode, customPerangkat, customModulAjar, selectedModulIndex };
    return () => {
      setIdentity(c.identity);
      setRawRows(c.rawRows);
      setRppRows(c.rppRows);
      setCurrentDataMode(c.currentDataMode);
      setCustomPerangkat(c.customPerangkat);
      setCustomModulAjar(c.customModulAjar);
      setSelectedModulIndex(c.selectedModulIndex);
      showNotification('Rencana sebelumnya dikembalikan.');
    };
  };
  const setujuGanti = (jumlah: number, contoh: string[]): boolean => {
    if (currentModulAjarList.length === 0) return true;
    const judul = contoh.filter(Boolean).slice(0, 3).join(', ');
    return window.confirm(
      `Ganti rencana yang sekarang?\n\nSekarang: ${currentModulAjarList.length} unit (${currentModulAjarList.slice(0, 3).map((m) => m.judulMateri).join(', ')}).\nPengganti: ${jumlah} unit (${judul}).\n\nATP dan RPP yang sudah disunting akan diganti seluruhnya.`
    );
  };

  // Handle uploaded result from Excel file (template tunggal ATP+RPP, atau format CP lama)
  const handleExcelUploaded = (result: ParsedExcelResult): boolean => {
    if (!setujuGanti(result.cpRows.length, result.cpRows.map((r) => r.materi))) {
      showNotification('Rencana yang sekarang tetap dipakai. Berkas tidak dimuat.');
      return false;
    }
    const urung = currentModulAjarList.length > 0 ? ambilCadangan() : undefined;
    // Jenjang: dari keterangan Excel; bila kelasnya jelas SD/SMP tetapi identitas bukan, ikuti kelasnya
    let jenjang = result.detectedJenjang ?? getJenjang(identity);
    const kelasBaru = normalisasiKelas(result.detectedClass);
    if (kelasBaru && !kelasUntuk(jenjang).includes(kelasBaru)) {
      if (['I', 'II', 'III', 'IV', 'V', 'VI'].includes(kelasBaru)) jenjang = 'SD';
      else if (['VII', 'VIII', 'IX'].includes(kelasBaru)) jenjang = 'SMP';
    }
    const kelas = kelasBaru || identity.kelas;
    const updatedIdentity: SchoolIdentity = {
      ...identity,
      jenjang,
      mataPelajaran: result.detectedSubject || identity.mataPelajaran,
      kelas,
      fase: result.detectedPhase || faseDariKelas(kelas) || identity.fase,
      semester: result.detectedSemester || identity.semester,
      kategoriMapel: jenjang === 'SMK' && result.detectedCategory ? result.detectedCategory : identity.kategoriMapel,
    };
    const acuan = currentDataMode === 'rpp' && rppRows ? rppRows : rawRows;
    const lain = acuan.length > 0 && (updatedIdentity.kelas !== identity.kelas || updatedIdentity.mataPelajaran !== identity.mataPelajaran);
    const opsiKunci = lain ? { akhiran: `${updatedIdentity.mataPelajaran} ${updatedIdentity.kelas}` } : { acuan };
    const cpBaru = beriKunci(result.cpRows, opsiKunci);
    setIdentity(updatedIdentity);
    setRawRows(cpBaru);
    setCustomModulAjar(null);
    setSelectedModulIndex(0);

    if (result.fileType === 'rpp' && result.rppRows && result.rppRows.length > 0) {
      const rppBaru = tandai(result.rppRows, cpBaru);
      setRppRows(rppBaru);
      setCurrentDataMode('rpp');
      setCustomPerangkat(susun({ mode: 'rpp', rawRows: cpBaru, rppRows: rppBaru, identity: updatedIdentity }));
      showNotification(`Excel dimuat: ${rppBaru.length} unit. ATP dan RPP langsung terisi dari kolom yang Anda isi.`, urung);
    } else {
      setRppRows(undefined);
      setCurrentDataMode('cp');
      setCustomPerangkat(null);
      showNotification(`Excel dimuat: ${result.cpRows.length} unit. ATP dan draf RPP disusun otomatis.`, urung);
    }
    return true;
  };

  // Handle manual edits to CP rows
  const handleRawRowsUpdated = (newRows: ExcelRawRow[]) => {
    if (currentDataMode === 'rpp' && rppRows) {
      handleRppRowsUpdated(rppDariCp(newRows, rppRows));
      return;
    }
    const urung = newRows.length < rawRows.length ? ambilCadangan() : undefined;
    const baru: Sumber = { mode: 'cp', rawRows: beriKunci(newRows, { baru: true }), identity };
    setRawRows(baru.rawRows);
    setCustomPerangkat(susunUlang(customPerangkat, sumberKini, baru));
    setCurrentDataMode('cp');
    setCustomModulAjar(null);
    showNotification(urung ? 'Satu unit dihapus dari ATP dan RPP.' : `Tabel CP diperbarui (${newRows.length} baris). ATP dan RPP ikut menyesuaikan.`, urung);
  };

  // Handle manual edits to integrated RPP rows
  const handleRppRowsUpdated = (newRppRows: ExcelRppRawRow[]) => {
    const urung = newRppRows.length < (rppRows?.length ?? 0) ? ambilCadangan() : undefined;
    const rppBaru = beriKunci(newRppRows, { baru: true });
    const baru: Sumber = { mode: 'rpp', rawRows: cpDariRpp(rppBaru), rppRows: rppBaru, identity };
    setRppRows(rppBaru);
    setRawRows(baru.rawRows);
    setCustomPerangkat(currentDataMode === 'rpp' ? susunUlang(customPerangkat, sumberKini, baru) : susun(baru));
    setCurrentDataMode('rpp');
    setCustomModulAjar(null);
    showNotification(urung ? 'Satu unit dihapus dari ATP dan RPP.' : `Tabel RPP diperbarui (${rppBaru.length} unit). Suntingan di editor RPP tetap dipakai.`, urung);
  };

  // Handle selecting a sample major
  const handleSelectSample = (sample: MajorSample) => {
    if (!setujuGanti(sample.rows.length, sample.rows.map((r) => r.materi))) return;
    const urung = currentModulAjarList.length > 0 ? ambilCadangan() : undefined;
    const contohCp = beriKunci(sample.rows);
    const updatedIdentity: SchoolIdentity = {
      ...identity,
      jenjang: sample.kategoriMapel === 'kejuruan' ? 'SMK' : getJenjang(identity),
      kategoriMapel: sample.kategoriMapel,
      programKeahlian: sample.programKeahlian,
      konsentrasiKeahlian: sample.konsentrasiKeahlian,
      mataPelajaran: sample.mataPelajaran,
      fase: sample.fase,
      kelas: sample.kelas,
      semester: sample.semester,
    };

    setIdentity(updatedIdentity);
    setRawRows(contohCp);
    setCustomModulAjar(null);
    setSelectedModulIndex(0);

    if (sample.rppRows && sample.rppRows.length > 0) {
      const contohRpp = beriKunci(sample.rppRows);
      setRppRows(contohRpp);
      setCurrentDataMode('rpp');
      setCustomPerangkat(susun({ mode: 'rpp', rawRows: contohCp, rppRows: contohRpp, identity: updatedIdentity }));
      showNotification(`Memuat data ${sample.name} dalam Format RPP Terintegrasi.`, urung);
    } else {
      setRppRows(undefined);
      setCurrentDataMode('cp');
      setCustomPerangkat(null);
      showNotification(`Memuat data ${sample.name} dalam Format ATP (Alur Tujuan Pembelajaran).`, urung);
    }
  };

  // Handle identity update
  const handleSaveIdentity = (updated: SchoolIdentity, diam = false) => {
    setIdentity(updated);
    const TAMPILAN = ['logoSekolah', 'logoSumber', 'logoKode', 'tanpaKop'];
    const isiBerubah = Object.keys({ ...identity, ...updated }).some(
      (k) => !TAMPILAN.includes(k) && identity[k as keyof SchoolIdentity] !== updated[k as keyof SchoolIdentity]
    );
    if (customPerangkat && !isiBerubah) {
      setCustomPerangkat({ ...customPerangkat, identity: updated });
    } else if (customPerangkat) {
      setCustomPerangkat(susunUlang(customPerangkat, sumberKini, { ...sumberKini, identity: updated }));
    }
    if (customModulAjar) {
      setCustomModulAjar({
        ...customModulAjar,
        identity: updated,
      });
    }
    if (!diam) showNotification('Identitas satuan pendidikan dan guru pengampu berhasil disimpan.');
  };

  // Kosongkan seluruh identitas (sekolah, guru, kepala sekolah, kop, logo) dalam satu klik
  const handleClearIdentity = () => {
    handleSaveIdentity({ ...DEFAULT_SCHOOL_IDENTITY });
    showNotification('Identitas dikosongkan. Isi identitas sekolah Anda lewat tombol Identitas.');
  };

  // Satu-satunya unduhan Excel: template kosong bila belum ada data, data Anda bila sudah ada
  const handleDownloadExcel = async () => {
    const jenis = await import('../rpp/utils/excelParser').then((m) => m.unduhExcelTerpadu(identity, currentModulAjarList, currentAtpList)).catch((err: unknown) => {
      showNotification(pesanBerkas(err, 'Excel belum terunduh. Coba lagi beberapa saat lagi.'));
      return null;
    });
    if (!jenis) return;
    showNotification(
      jenis === 'template'
        ? 'Template Excel ATP dan RPP berhasil diunduh. Isi, lalu unggah kembali.'
        : 'Data ATP dan RPP berhasil diunduh dalam format template. Bisa diedit lalu diunggah kembali.'
    );
  };

  // Table & Syntax Editor Handlers
  const handleOpenRppEditor = (initialTab: 'desain' | 'sintaks' | 'eksplorasi' | 'asesmen' | 'lampiran' = 'sintaks') => {
    setRppEditorInitialTab(initialTab);
    setIsRppEditorOpen(true);
  };

  const handleSaveModulFromEditor = (updatedModul: ModulAjarData, index: number) => {
    const newModulList = [...currentModulAjarList];
    newModulList[index] = updatedModul;
    setCustomPerangkat({
      identity,
      atpList: currentAtpList,
      modulAjarList: newModulList,
      createdAt: new Date().toISOString(),
    });
    setCustomModulAjar(null);
    // Sunting manual yang punya kolom Excel (rubrik, HTML lampiran, tautan) ikut ke baris Excel, agar tidak hilang saat
    // identitas diubah atau data dibangkitkan ulang, dan ikut terunduh.
    if (rppRows && rppRows[index]) {
      const l = updatedModul.rppFormat.lampiran;
      setRppRows(
        rppRows.map((row, i) =>
          i === index
            ? {
                ...row,
                rubrikPenilaian: updatedModul.rppFormat.rubrikPenilaian || '',
                lkpdIsi: updatedModul.rppFormat.lkpdIsi || '',
                embedMateri: l.bahanBacaan.embedCode || '',
                embedLkpd: l.lkpd.embedCode || '',
                embedRubrik: l.embedCodeRubrik || '',
              }
            : row
        )
      );
    }
    showNotification(`💾 Perubahan RPP & Lampiran Unit ${index + 1} berhasil disimpan dan diterapkan.`);
  };

  // ---------------------------------------------------------------------------
  // Alur terpadu: ATP → Materi → RPP
  // ---------------------------------------------------------------------------

  // Satu unit = satu materi = satu RPP, lengkap dengan butir ATP turunannya
  const units = useMemo(
    () => buildUnits(currentAtpList, currentModulAjarList),
    [currentAtpList, currentModulAjarList]
  );
  const activeUnit: WorkflowUnit | undefined = units[safeModulIndex] ?? units[0];

  // Form generator prompt untuk unit aktif (isian otomatis dari ATP + pengaturan bersama + editan tersimpan)
  const materiForm = useMemo<PromptFormData | null>(
    () =>
      activeUnit ? composeForm(activeUnit, identity, rppRows?.[activeUnit.index], materi) : null,
    [activeUnit, identity, rppRows, materi]
  );

  // Layar sambutan: hanya saat aplikasi benar-benar kosong (belum ada unit dan identitas belum diisi)
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const showWelcome =
    !welcomeDismissed && units.length === 0 && !identity.schoolName.trim() && !identity.namaGuru.trim();

  // Atur dokumen yang tampil sesuai langkah: Langkah 1 = ATP saja, Langkah 4 = RPP per unit (bisa diganti di halaman cetak)
  useEffect(() => {
    if (step === 'atp') {
      setDocumentMode('atp_only');
    } else if (step === 'cetak') {
      setDocumentMode((prev) => (prev === 'atp_only' ? 'modul_selected' : prev));
    }
  }, [step]);

  const goToStep = (next: WorkflowStep) => {
    setStep(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Pilih unit aktif (berlaku untuk ketiga langkah), opsional sekaligus pindah langkah. */
  const openUnit = (index: number, next?: WorkflowStep) => {
    setSelectedModulIndex(index);
    if (next) goToStep(next);
  };

  /** Ubah isian form materi unit aktif. Field bersama masuk pengaturan bersama, sisanya khusus unit. */
  const updateMateriForm = (patch: Partial<PromptFormData>) => {
    if (!activeUnit || !materiForm) return;
    const { shared, unit } = splitPatch(patch);
    setMateri((prev) => {
      const next: MateriState = { shared: prev.shared, units: prev.units };

      if (Object.keys(shared).length > 0) {
        const mergedShared: Partial<PromptFormData> = { ...prev.shared, ...shared };
        if (shared.quizSettings) {
          mergedShared.quizSettings = { ...materiForm.quizSettings, ...shared.quizSettings };
        }
        next.shared = mergedShared;
      }

      if (Object.keys(unit).length > 0) {
        // Pertama kali diubah: mulai dari isian otomatis ATP supaya tidak ada field yang hilang
        const base =
          prev.units[activeUnit.key]?.form ??
          pickUnitFields(buildPrefill(activeUnit, identity, rppRows?.[activeUnit.index]));
        next.units = {
          ...prev.units,
          [activeUnit.key]: { form: { ...base, ...unit }, updatedAt: Date.now() },
        };
      }
      return next;
    });
  };

  const applyMateriPreset = (presetData: Partial<PromptFormData>) => {
    updateMateriForm(presetData);
    showNotification('Template materi ajar berhasil diterapkan!');
  };

  /** Buang editan manual unit aktif dan isi ulang dari ATP (pengaturan bersama tidak berubah). */
  const resetMateriUnit = () => {
    if (!activeUnit) return;
    const ok = window.confirm(
      `Isi ulang form materi Unit ${activeUnit.nomor} dari ATP?\n\nEditan manual pada unit ini akan dihapus. Pengaturan bersama (logo, tema visual, pengaturan kuis) tetap dipertahankan.`
    );
    if (!ok) return;
    setMateri((prev) => {
      const nextUnits = { ...prev.units };
      delete nextUnits[activeUnit.key];
      return { ...prev, units: nextUnits };
    });
    showNotification(`Form materi Unit ${activeUnit.nomor} diisi ulang dari ATP.`);
  };

  /** Simpan soal latihan unit (teks satu soal per baris) ke RPP dan baris Excel-nya. */
  const saveSoalLatihan = (index: number, soal: string) => {
    const target = currentModulAjarList[index];
    if (!target) return;
    const nextList = [...currentModulAjarList];
    nextList[index] = { ...target, rppFormat: { ...target.rppFormat, soalLatihan: soal || undefined } };
    setCustomPerangkat({
      identity,
      atpList: currentAtpList,
      modulAjarList: nextList,
      createdAt: new Date().toISOString(),
    });
    if (rppRows && rppRows[index]) {
      setRppRows(rppRows.map((row, i) => (i === index ? { ...row, soalLatihan: soal } : row)));
    }
    showNotification(`Soal latihan Unit ${index + 1} disimpan ke RPP dan materi HTML.`);
  };

  /** Simpan apersepsi/pemantik dan materi lampiran unit ke RPP (Kegiatan Awal, Lampiran 1) dan baris Excel-nya. */
  const saveApersepsiMateri = (index: number, apersepsi: string, materi: string) => {
    const target = currentModulAjarList[index];
    if (!target) return;
    const nextList = [...currentModulAjarList];
    nextList[index] = {
      ...target,
      rppFormat: { ...target.rppFormat, apersepsiPemantik: apersepsi || undefined, materiLampiran: materi || undefined },
    };
    setCustomPerangkat({
      identity,
      atpList: currentAtpList,
      modulAjarList: nextList,
      createdAt: new Date().toISOString(),
    });
    if (rppRows && rppRows[index]) {
      setRppRows(rppRows.map((row, i) => (i === index ? { ...row, apersepsiPemantik: apersepsi, materiLampiran: materi } : row)));
    }
    showNotification(`Apersepsi dan materi Unit ${index + 1} disimpan ke RPP dan materi HTML.`);
  };

  /** Simpan gambar / thumbnail video unggahan manual ke Lampiran RPP unit tertentu. */
  const saveLampiranMedia = (index: number, media: LampiranMedia[]) => {
    const target = currentModulAjarList[index];
    if (!target) return;
    const nextList = [...currentModulAjarList];
    nextList[index] = {
      ...target,
      rppFormat: {
        ...target.rppFormat,
        lampiran: { ...target.rppFormat.lampiran, media },
      },
    };
    setCustomPerangkat({
      identity,
      atpList: currentAtpList,
      modulAjarList: nextList,
      createdAt: new Date().toISOString(),
    });
  };

  return {
    // alur
    step,
    goToStep,
    openUnit,
    units,
    activeUnit,

    // materi
    materi,
    materiForm,
    updateMateriForm,
    applyMateriPreset,
    resetMateriUnit,
    saveSoalLatihan,
    saveApersepsiMateri,
    saveLampiranMedia,

    // data utama
    identity,
    rawRows,
    rppRows,
    currentDataMode,
    currentAtpList,
    currentModulAjarList,
    activeModulAjar,
    safeModulIndex,
    setSelectedModulIndex,

    // dokumen
    documentMode,
    setDocumentMode,
    watermarkOpacity,
    setWatermarkOpacity,

    // modal
    isIdentityModalOpen,
    setIsIdentityModalOpen,
    isGuidelineModalOpen,
    setIsGuidelineModalOpen,
    isRppEditorOpen,
    setIsRppEditorOpen,
    isExcelGuideModalOpen,
    setIsExcelGuideModalOpen,
    rppEditorInitialTab,

    // notifikasi & penyimpanan
    notification,
    urungkan,
    showNotification,
    storageStatus,
    savedKb,

    // handler RPP asli
    handleExcelUploaded,
    handleRawRowsUpdated,
    handleRppRowsUpdated,
    handleSelectSample,
    handleSaveIdentity,
    handleClearIdentity,
    handleDownloadExcel,
    showWelcome,
    dismissWelcome: () => setWelcomeDismissed(true),
    handleOpenRppEditor,
    handleSaveModulFromEditor,
    handleResetStoredData,
  };
}

/** Tipe nilai kembalian useWorkspace, dipakai komponen langkah. */
export type Workspace = ReturnType<typeof useWorkspace>;
