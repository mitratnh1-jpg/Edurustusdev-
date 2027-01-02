import React, { useState, useRef } from 'react';
import { GulirPanah } from '../../workflow/GulirPanah';
import {
  X,
  Save,
  Check,
  Code2,
  ImagePlus,
  Table,
  Layers,
  Info,
  UploadCloud,
  FileSpreadsheet,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  FilePlus2,
  ExternalLink,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { ModulAjarData, SchoolIdentity } from '../types';
import { StandarProsesEditor } from './StandarProsesEditor';
import { standarProses, tigaPengalaman } from '../utils/standarProses';
import { defaultLangkahKegiatanAwal, parseLangkahList } from '../utils/kegiatanAwal';
import {
  DEEP_LEARNING_SYNTAX_OPTIONS,
  SyntaxOption,
} from '../utils/deepLearningSyntax';
import {
} from '../utils/excelParser';
import { FotoLampiranField } from '../../workflow/FotoLampiranField';
import { HtmlLampiranEditor } from './HtmlLampiranEditor';
import { RubrikEditor } from './RubrikEditor';
import { CONTOH_LKPD, parseLkpd, ringkasLkpd } from '../../materi/utils/lkpd';
import { parseRubrik } from '../../materi/utils/rubrikRefleksi';

interface RppTableEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  modulList: ModulAjarData[];
  selectedModulIndex: number;
  onSaveModul: (updatedModul: ModulAjarData, index: number) => void;
  identity: SchoolIdentity;
  initialTab?: 'desain' | 'sintaks' | 'eksplorasi' | 'asesmen' | 'lampiran';
}

export const RppTableEditorModal: React.FC<RppTableEditorModalProps> = ({
  isOpen,
  onClose,
  modulList,
  selectedModulIndex,
  onSaveModul,
  identity,
  initialTab = 'sintaks',
}) => {
  const [activeUnitIdx, setActiveUnitIdx] = useState<number>(selectedModulIndex);
  const [activeTab, setActiveTab] = useState<'desain' | 'sintaks' | 'eksplorasi' | 'asesmen' | 'lampiran'>(initialTab);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const tableFileInputRef = useRef<HTMLInputElement>(null);

  // Deep clone current module for safe in-memory editing
  const currentModul = modulList[activeUnitIdx] || modulList[0];
  // Saat aplikasi masih kosong (belum ada unit), currentModul undefined: JSON.stringify(undefined) bukan JSON valid
  const [editedModul, setEditedModul] = useState<ModulAjarData>(() =>
    currentModul ? JSON.parse(JSON.stringify(currentModul)) : (undefined as unknown as ModulAjarData)
  );

  // Sync when activeUnitIdx changes
  React.useEffect(() => {
    if (modulList[activeUnitIdx]) {
      setEditedModul(JSON.parse(JSON.stringify(modulList[activeUnitIdx])));
    }
  }, [activeUnitIdx, modulList]);

  // Sync initialTab when modal opens
  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
      setActiveUnitIdx(selectedModulIndex);
    }
  }, [isOpen, initialTab, selectedModulIndex]);

  if (!isOpen || !editedModul) return null;

  const rpp = editedModul.rppFormat;
  const pMendalam = rpp.perencanaanMendalam;
  const ident = pMendalam.identifikasi;
  const desain = pMendalam.desainPembelajaran;
  const kerangka = desain.kerangkaPembelajaran;
  const langkah = rpp.pengalamanBelajar;
  const asesmen = rpp.asesmen;
  const lampiran = rpp.lampiran;

  // Apply selected Deep Learning syntax preset
  const handleApplySyntaxPreset = (preset: SyntaxOption) => {
    const isPjbl = preset.model === 'PjBL';
    const updated = JSON.parse(JSON.stringify(editedModul)) as ModulAjarData;

    // 1. Update framework and pedagogical practice
    if (isPjbl) {
      updated.rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.praktikPedagogik.pjbl =
        `PjBL Deep Learning (${preset.namaOpsi}): ${preset.ringkasan}. Prinsip berkesadaran, bermakna, dan menggembirakan. Catatan Pedagogis: ${preset.catatanPenerapan.pedagogis}`;
    } else {
      updated.rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.praktikPedagogik.pbl =
        `PBL Deep Learning (${preset.namaOpsi}): ${preset.ringkasan}. Prinsip berkesadaran, bermakna, dan menggembirakan. Catatan Pedagogis: ${preset.catatanPenerapan.pedagogis}`;
    }

    // 2. Update partnership & digital environment
    updated.rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.terkaitPbl =
      preset.catatanPenerapan.kemitraan;
    updated.rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.lingkunganBelajar.penerapanNyataBudaya.budayaBelajar =
      preset.catatanPenerapan.pedagogis;

    // 3. Map syntax steps into kegiatanInti (Memahami, Mengaplikasi, Merefleksi)
    const langkahMemahami = preset.langkah.filter((l) => l.alurMendalam === 'memahami');
    const langkahMengaplikasi = preset.langkah.filter((l) => l.alurMendalam === 'mengaplikasi');
    const langkahMerefleksi = preset.langkah.filter((l) => l.alurMendalam === 'merefleksi');

    const teksLangkah = (d: typeof preset.langkah, nama: string) => d.map((l) => `[${nama} - Langkah ${l.no}: ${l.namaLangkah}]\n${l.deskripsi}`).join('\n\n');

    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru =
      teksLangkah(langkahMemahami, 'Memahami');

    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.rangkumanTemuan =
      preset.langkah.map(
        (l) => `${l.namaLangkah} (${l.alurMendalam}): Murid menguasai konsep dan aplikasi terpadu sesuai standar kerja.`
      );

    updated.rppFormat.pengalamanBelajar.kegiatanInti.merefleksiBerkesadaranBermakna.instruksiAplikasi =
      teksLangkah(langkahMengaplikasi, 'Mengaplikasi');
    updated.rppFormat.pengalamanBelajar.kegiatanInti.merefleksi = teksLangkah(langkahMerefleksi, 'Merefleksi') || undefined;

    updated.rppFormat.pengalamanBelajar.kegiatanInti.merefleksiBerkesadaranBermakna.penguatanKonsep =
      `Guru memberikan umpan balik formatif terstruktur, penguatan konsep esensial industri, serta apresiasi atas ketuntasan belajar murid. ${preset.catatanPenerapan.asesmen}`;

    setEditedModul(updated);
  };

  // Kegiatan Awal: baris kosong dipertahankan selama mengetik agar tombol Enter tetap berfungsi;
  // baris kosong dibuang otomatis saat cetak / ekspor.
  const langkahAwalAktif: string[] = Array.isArray(langkah.kegiatanAwal?.langkah)
    ? langkah.kegiatanAwal.langkah
    : defaultLangkahKegiatanAwal(editedModul.judulMateri);

  const setLangkahAwal = (daftar: string[]) => {
    const updated = JSON.parse(JSON.stringify(editedModul)) as ModulAjarData;
    updated.rppFormat.pengalamanBelajar.kegiatanAwal = { langkah: daftar };
    setEditedModul(updated);
  };

  // Quick field updates helper
  const updateField = (path: string, value: any) => {
    const updated = JSON.parse(JSON.stringify(editedModul));
    const parts = path.split('.');
    let curr = updated;
    for (let i = 0; i < parts.length - 1; i++) {
      curr = curr[parts[i]];
    }
    curr[parts[parts.length - 1]] = value;
    setEditedModul(updated);
  };

  // Tabel Eksplorasi data getter with safe fallback
  const rawTabel = langkah.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi;
  const currentTable = rawTabel || {
    judul: `Tabel Hasil Eksplorasi Data & Parameter: ${editedModul.judulMateri}`,
    kolom: ['Parameter / Kondisi Pengamatan', 'Hasil Analisis & Rekomendasi Solusi'] as [string, string],
    data: [
      ['Kondisi Pengamatan 1', 'Hasil Temuan & Tindakan 1'],
      ['Kondisi Pengamatan 2', 'Hasil Temuan & Tindakan 2'],
      ['Kondisi Pengamatan 3', 'Hasil Temuan & Tindakan 3'],
    ] as [string, string][],
  };

  const handleUpdateTableMeta = (judul?: string, col1?: string, col2?: string) => {
    const updated = JSON.parse(JSON.stringify(editedModul));
    const tbl = updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi || {
      judul: currentTable.judul,
      kolom: [currentTable.kolom[0], currentTable.kolom[1]],
      data: currentTable.data.map((r: [string, string]) => [r[0], r[1]]),
    };
    if (judul !== undefined) tbl.judul = judul;
    if (col1 !== undefined) tbl.kolom[0] = col1;
    if (col2 !== undefined) tbl.kolom[1] = col2;
    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi = tbl;
    setEditedModul(updated);
  };

  const handleUpdateTableRow = (rowIdx: number, colIdx: 0 | 1, value: string) => {
    const updated = JSON.parse(JSON.stringify(editedModul));
    const tbl = updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi || {
      judul: currentTable.judul,
      kolom: [currentTable.kolom[0], currentTable.kolom[1]],
      data: currentTable.data.map((r: [string, string]) => [r[0], r[1]]),
    };
    if (!tbl.data[rowIdx]) tbl.data[rowIdx] = ['', ''];
    tbl.data[rowIdx][colIdx] = value;
    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi = tbl;
    setEditedModul(updated);
  };

  const handleAddTableRow = () => {
    const updated = JSON.parse(JSON.stringify(editedModul));
    const tbl = updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi || {
      judul: currentTable.judul,
      kolom: [currentTable.kolom[0], currentTable.kolom[1]],
      data: currentTable.data.map((r: [string, string]) => [r[0], r[1]]),
    };
    tbl.data.push(['', '']);
    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi = tbl;
    setEditedModul(updated);
  };

  const handleRemoveTableRow = (rowIdx: number) => {
    const updated = JSON.parse(JSON.stringify(editedModul));
    const tbl = updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi || {
      judul: currentTable.judul,
      kolom: [currentTable.kolom[0], currentTable.kolom[1]],
      data: currentTable.data.map((r: [string, string]) => [r[0], r[1]]),
    };
    tbl.data.splice(rowIdx, 1);
    if (tbl.data.length === 0) {
      tbl.data.push(['', '']);
    }
    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi = tbl;
    setEditedModul(updated);
  };

  const handleApplyTablePreset = (presetKey: 'akl' | 'tsm' | 'rpl' | 'umum') => {
    const PRESETS = {
      akl: {
        judul: `Tabel Hasil Eksplorasi Analisis Transaksi Kas & Keuangan: ${editedModul.judulMateri}`,
        kolom: ['Dokumen Transaksi / Bukti Kas', 'Analisis Akun (Debit/Kredit) & Verifikasi'] as [string, string],
        data: [
          ['BKK-001 (Bukti Kas Keluar Pengisian Kas Kecil)', 'Beban Operasional (Debit) Rp 350.000, Kas Kecil (Kredit) Rp 350.000'],
          ['BKM-004 (Bukti Kas Masuk Piutang Pelanggan)', 'Kas Bank (Debit) Rp 4.500.000, Piutang Dagang (Kredit) Rp 4.500.000'],
          ['Faktur No. F-12 (Penjualan Barang Dagang)', 'Piutang Usaha (Debit) Rp 8.200.000, Pendapatan Penjualan (Kredit) Rp 8.200.000'],
          ['Memo Penyesuaian Rekonsiliasi Bank', 'Beban Administrasi Bank (Debit) Rp 25.000, Kas Bank (Kredit) Rp 25.000'],
        ] as [string, string][],
      },
      tsm: {
        judul: `Tabel Hasil Eksplorasi Pengukuran & Diagnosis Komponen: ${editedModul.judulMateri}`,
        kolom: ['Parameter Pengukuran / Komponen', 'Hasil Multitester Standar & Rekomendasi Tindakan'] as [string, string],
        data: [
          ['Tegangan Baterai / Aki (Kondisi Diam)', '12,6 Volt (Normal Standar Pabrik, Siap Dioperasikan)'],
          ['Tegangan Pengisian (Putaran Mesin 5.000 RPM)', '14,2 - 14,8 Volt (Regulator/Kiprok Bekerja Normal)'],
          ['Tahanan Spul Pengisian (Stator Coil)', '0,4 - 1,2 Ohm (Koil Normal, Tidak Ada Hubung Singkat)'],
          ['Uji Kebocoran Arus (Kunci Kontak OFF)', '0,01 mA (Standar Max 1 mA, Bebas Dari Arus Liar)'],
        ] as [string, string][],
      },
      rpl: {
        judul: `Tabel Hasil Eksplorasi Pengujian Endpoint & State Aplikasi: ${editedModul.judulMateri}`,
        kolom: ['Skenario Pengujian / Request Endpoint', 'Response Code, Validasi Payload & Output UI'] as [string, string],
        data: [
          ['POST /api/auth/login (Kredensial Sesuai)', 'HTTP 200 OK, JWT Token Diterima & Disimpan di LocalStorage'],
          ['POST /api/auth/login (Password Salah)', 'HTTP 401 Unauthorized, Notifikasi Error Muncul di UI'],
          ['GET /api/modul-ajar (Query Fase F)', 'HTTP 200 OK, Array Data Sesuai Fase & Semester Terpilih'],
          ['PUT /api/lampiran/embed (Sanitized HTML)', 'HTTP 200 OK, Konten Iframe Tampil Aman Tanpa Celah XSS'],
        ] as [string, string][],
      },
      umum: {
        judul: `Tabel Hasil Eksplorasi Analisis Konsep & Studi Kasus: ${editedModul.judulMateri}`,
        kolom: ['Kutipan Masalah / Objek Analisis', 'Fungsi Bahasa / Rumusan Solusi Pemecahan'] as [string, string],
        data: [
          ['Data Masalah 1: Kalimat pengandaian faktual', 'Menggunakan conditional clause type 1 dengan present tense logis'],
          ['Data Masalah 2: Kalimat pengandaian hipotetis', 'Menggunakan conditional clause type 2 dengan past tense terstruktur'],
          ['Data Masalah 3: Verba material dalam teks prosedur', 'Menunjukkan urutan tindakan nyata yang harus dipatuhi secara disiplin'],
        ] as [string, string][],
      },
    };
    const p = PRESETS[presetKey];
    const updated = JSON.parse(JSON.stringify(editedModul));
    updated.rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi = {
      judul: p.judul,
      kolom: p.kolom,
      data: p.data,
    };
    setEditedModul(updated);
    setUploadSuccess(`Preset tabel eksplorasi "${presetKey.toUpperCase()}" berhasil diterapkan!`);
    setTimeout(() => setUploadSuccess(null), 3000);
  };

  const berubah = !!currentModul && JSON.stringify(editedModul) !== JSON.stringify(currentModul);

  const handleSave = () => {
    onSaveModul(editedModul, activeUnitIdx);
    onClose();
  };

  const pindahUnit = (idx: number) => {
    if (idx === activeUnitIdx) return;
    if (berubah) onSaveModul(editedModul, activeUnitIdx);
    setActiveUnitIdx(idx);
  };

  const tutup = () => {
    if (berubah && window.confirm(`Simpan perubahan RPP Unit ${activeUnitIdx + 1} sebelum menutup?\n\nPilih OK untuk menyimpan, atau Batal untuk membuang perubahan.`)) {
      onSaveModul(editedModul, activeUnitIdx);
    } else if (berubah) {
      setEditedModul(JSON.parse(JSON.stringify(currentModul)));
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs no-print overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="editor-rpp-judul">
      <div className="bg-[#FFFDF7] neo-box-lg max-w-6xl w-full h-[94dvh] flex flex-col relative animate-in fade-in zoom-in-95 duration-150 border-[3px] border-black shadow-[8px_8px_0px_#000]">
        
        {/* Top Header */}
        <div className="p-4 border-b-2 border-black bg-amber-200/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000]">
              <Table className="w-5 h-5 text-black" />
            </div>
            <div>
              <h3 id="editor-rpp-judul" className="font-display font-black text-lg sm:text-xl text-neutral-900 leading-tight">
                Editor Input Tabel RPP & Lampiran (Foto)
              </h3>
              <p className="text-xs text-neutral-700">
                Ubah manual seluruh kolom RPP, sesuaikan sintaks PjBL/PBL Deep Learning, dan unggah foto untuk lampiran Materi, LKPD, serta Rubrik.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              className="neo-btn px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs rounded-xl border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000]"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
            <button
              onClick={tutup}
              className="tombol-keluar"
              aria-label="Tutup"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Header: Unit Selector & Main Tabs */}
        <div className="bg-neutral-100/90 border-b border-black/30 p-2 sm:px-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {/* Unit Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase text-neutral-600">Pilih Unit RPP:</span>
            <GulirPanah label="unit RPP" kelasLuar="max-w-md" className="flex gap-1 py-0.5">
              {modulList.map((m, idx) => (
                <button
                  key={m.id}
                  onClick={() => pindahUnit(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition-all border ${
                    activeUnitIdx === idx
                      ? 'bg-amber-400 text-black border-black shadow-[2px_2px_0px_#000]'
                      : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                  }`}
                >
                  Unit {m.nomorModul}: {m.judulMateri.slice(0, 18)}...
                </button>
              ))}
            </GulirPanah>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={() => setActiveTab('desain')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                activeTab === 'desain'
                  ? 'bg-blue-300 text-black border-2 border-black font-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              1. Desain RPP
            </button>
            <button
              onClick={() => setActiveTab('sintaks')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                activeTab === 'sintaks'
                  ? 'bg-amber-400 text-black border-2 border-black font-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              2. Sintaks PjBL / PBL
            </button>
            <button
              onClick={() => setActiveTab('eksplorasi')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 ${
                activeTab === 'eksplorasi'
                  ? 'bg-yellow-300 text-black border-2 border-black font-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              <Table className="w-3.5 h-3.5 text-black" />
              <span>3. Tabel Eksplorasi (Manual / Excel)</span>
            </button>
            <button
              onClick={() => setActiveTab('asesmen')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                activeTab === 'asesmen'
                  ? 'bg-purple-300 text-black border-2 border-black font-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              4. Tabel Asesmen & Nilai
            </button>
            <button
              onClick={() => setActiveTab('lampiran')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                activeTab === 'lampiran'
                  ? 'bg-emerald-300 text-black border-2 border-black font-black shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              5. Lampiran & Foto
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Top Feedback Messages */}
          {uploadSuccess && (
            <div className="p-3 bg-emerald-100 border-2 border-emerald-800 rounded-xl flex items-center gap-2 text-xs font-bold text-emerald-950 shadow-[2px_2px_0px_#065f46] animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}
          {uploadError && (
            <div className="p-3 bg-rose-100 border-2 border-rose-800 rounded-xl flex items-center gap-2 text-xs font-bold text-rose-950 shadow-[2px_2px_0px_#9f1239] animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
          
          {/* TAB 1: DESAIN PEMBELAJARAN & KOLOM RPP */}
          {activeTab === 'desain' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="bg-blue-50 border-2 border-blue-400 rounded-xl p-3.5 flex items-start gap-2.5">
                <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-950">
                  <strong className="block font-bold">Editor Kolom Desain RPP:</strong>
                  Semua kolom tabel perencanaan mendalam terhubung langsung dengan dokumen siap cetak. Perubahan di sini akan langsung memperbarui tata letak landscape F4.
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-800">Judul Materi / Topik Unit</label>
                  <input
                    type="text"
                    value={editedModul.judulMateri}
                    onChange={(e) => updateField('judulMateri', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-black rounded-lg text-xs bg-white font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-800">Alokasi Waktu Materi</label>
                  <input
                    type="text"
                    value={editedModul.alokasiWaktuMateri || '18 JP'}
                    onChange={(e) => updateField('alokasiWaktuMateri', e.target.value)}
                    className="w-full px-3 py-2 border-2 border-black rounded-lg text-xs bg-white font-mono"
                  />
                </div>
              </div>

              {/* Tabel Desain Pembelajaran */}
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-neutral-100 p-2.5 border-b border-black font-black text-xs uppercase flex items-center justify-between">
                  <span>Tabel Kolom Komponen Perencanaan Mendalam</span>
                  <span className="text-[10px] font-mono text-neutral-500">Edit Langsung Kolom</span>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-neutral-800 block mb-1">
                      1. Capaian Pembelajaran (CP)
                    </label>
                    <textarea
                      rows={2}
                      value={desain.capaianPembelajaran}
                      onChange={(e) =>
                        updateField('rppFormat.perencanaanMendalam.desainPembelajaran.capaianPembelajaran', e.target.value)
                      }
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-800 block mb-1">
                      2. Tujuan Pembelajaran (Setiap baris satu TP)
                    </label>
                    <textarea
                      rows={3}
                      value={desain.tujuanPembelajaran.join('\n')}
                      onChange={(e) =>
                        updateField(
                          'rppFormat.perencanaanMendalam.desainPembelajaran.tujuanPembelajaran',
                          e.target.value.split('\n').filter((t) => t.trim().length > 0)
                        )
                      }
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        3. Praktik Pedagogik: Problem Based Learning (PBL)
                      </label>
                      <textarea
                        rows={3}
                        value={kerangka.praktikPedagogik.pbl}
                        onChange={(e) =>
                          updateField('rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.praktikPedagogik.pbl', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        4. Praktik Pedagogik: Project Based Learning (PjBL)
                      </label>
                      <textarea
                        rows={3}
                        value={kerangka.praktikPedagogik.pjbl}
                        onChange={(e) =>
                          updateField('rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.praktikPedagogik.pjbl', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        5. Kemitraan Pembelajaran: DUDI / Industri Rekanan
                      </label>
                      <input
                        type="text"
                        value={kerangka.kemitraanPembelajaran.mitraIndustri.nama}
                        onChange={(e) =>
                          updateField('rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.nama', e.target.value)
                        }
                        className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white mb-2 font-bold"
                        placeholder="Nama Mitra Industri"
                      />
                      <textarea
                        rows={2}
                        value={kerangka.kemitraanPembelajaran.mitraIndustri.terkaitPbl}
                        onChange={(e) =>
                          updateField('rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.kemitraanPembelajaran.mitraIndustri.terkaitPbl', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                        placeholder="Peran & keterkaitan dengan pembelajaran"
                      />
                    </div>

                    <div>
                      <label htmlFor="mitra-rekan" className="text-xs font-bold text-neutral-800 block mb-1">
                        Kemitraan Pembelajaran: Rekan Guru
                      </label>
                      <textarea
                        id="mitra-rekan"
                        rows={4}
                        value={kerangka.kemitraanPembelajaran.rekanGuru || ''}
                        placeholder={standarProses(editedModul, editedModul.identity).rekanGuru}
                        onChange={(e) =>
                          updateField('rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.kemitraanPembelajaran.rekanGuru', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* 6. Lingkungan Belajar: daftar satu butir per baris, sama dengan kolom Excel / keluaran AI */}
                  <div className="border border-black rounded-lg p-3 bg-neutral-50/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-neutral-800">6. Lingkungan Belajar</label>
                      <span className="text-[10px] font-mono text-neutral-500">Satu butir per baris</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {([
                        ['ruangFisik', 'Ruang Fisik'],
                        ['ruangVirtual', 'Ruang Virtual'],
                        ['budayaBelajar', 'Budaya Belajar'],
                      ] as const).map(([kunci, label]) => (
                        <div key={kunci}>
                          <label className="text-[11px] font-bold text-neutral-700 block mb-1">{label}</label>
                          <textarea
                            rows={4}
                            value={kerangka.lingkunganBelajar[kunci].join('\n')}
                            onChange={(e) =>
                              updateField(
                                `rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.lingkunganBelajar.${kunci}`,
                                e.target.value.split('\n')
                              )
                            }
                            className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                            placeholder={`Butir ${label.toLowerCase()}, satu per baris`}
                          />
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] font-bold text-neutral-700">Penerapan nyata budaya belajar berupa:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {([
                        ['ruangFisik', 'Ruang Fisik'],
                        ['ruangVirtual', 'Ruang Virtual'],
                        ['budayaBelajar', 'Budaya Belajar'],
                      ] as const).map(([kunci, label]) => (
                        <div key={kunci}>
                          <label className="text-[11px] font-bold text-neutral-700 block mb-1">{label}</label>
                          <textarea
                            rows={3}
                            value={kerangka.lingkunganBelajar.penerapanNyataBudaya[kunci]}
                            onChange={(e) =>
                              updateField(
                                `rppFormat.perencanaanMendalam.desainPembelajaran.kerangkaPembelajaran.lingkunganBelajar.penerapanNyataBudaya.${kunci}`,
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                            placeholder={`Penerapan nyata di ${label.toLowerCase()}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <StandarProsesEditor modul={editedModul} identity={editedModul.identity} hanya={['salingMemuliakan', 'suasanaBelajar', 'peranGuru', 'pemanfaatanNondigital', 'kaitanPkl']} onUbah={updateField} />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SINTAKS DEEP LEARNING (PjBL & PBL) */}
          {activeTab === 'sintaks' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              
              {/* Opsi Sintaks PjBL dan PBL Preset Cards */}
              <div className="border-2 border-black rounded-xl p-4 bg-amber-50/70 shadow-[3px_3px_0px_#000]">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-5 h-5 text-amber-700" />
                    <h4 className="font-display font-black text-sm uppercase text-neutral-900">
                      ⚡ Pilih Opsi Sintaks Pembelajaran Deep Learning (1-Klik Terapkan)
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded">
                    Alur: Memahami → Mengaplikasi → Merefleksi
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mb-3">
                  Klik salah satu opsi di bawah untuk secara otomatis menerapkan sintaks PjBL atau PBL ke seluruh kolom tahapan belajar, instruksi guru, serta aktivitas murid:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {DEEP_LEARNING_SYNTAX_OPTIONS.map((opt) => (
                    <div
                      key={opt.id}
                      className="p-3 bg-white border-2 border-black rounded-xl hover:bg-amber-100/50 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded border border-black uppercase ${
                              opt.model === 'PjBL' ? 'bg-indigo-100 text-indigo-900' : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {opt.model}
                          </span>
                          <span className="text-[10px] font-mono text-neutral-500">
                            {opt.langkah.length} Langkah
                          </span>
                        </div>
                        <h5 className="font-bold text-xs text-neutral-900 mb-1">{opt.namaOpsi}</h5>
                        <p className="text-[11px] text-neutral-600 leading-snug mb-2">{opt.ringkasan}</p>
                      </div>

                      <button
                        onClick={() => handleApplySyntaxPreset(opt)}
                        className="mt-2 w-full py-1.5 px-2 bg-amber-300 hover:bg-amber-400 border border-black rounded-lg text-xs font-black flex items-center justify-center gap-1 shadow-[1px_1px_0px_#000]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Terapkan Opsi Ini ke RPP</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Editor Manual Tabel Langkah Pembelajaran */}
              <div className="space-y-4">
                {/* 0. Kegiatan Awal: daftar langkah bernomor */}
                <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[2px_2px_0px_#000]">
                  <div className="bg-emerald-100 p-2.5 border-b border-black font-black text-xs flex items-center justify-between">
                    <span className="uppercase text-emerald-950">A. Kegiatan Awal (Berkesadaran & Bermakna)</span>
                    <span className="text-[10px] font-mono">{langkahAwalAktif.filter((l) => l.trim().length > 0).length} langkah</span>
                  </div>
                  <div className="p-3 space-y-2">
                    <label className="text-xs font-bold text-neutral-800 block">
                      Langkah Kegiatan Awal (satu langkah per baris, nomor ditambahkan otomatis)
                    </label>
                    <textarea
                      rows={6}
                      value={langkahAwalAktif.join('\n')}
                      onChange={(e) => setLangkahAwal(e.target.value.split('\n'))}
                      placeholder={'Guru membuka pelajaran dengan salam, doa, dan menyapa murid.\nGuru memeriksa kehadiran murid.\nGuru melakukan apersepsi dengan pertanyaan pemantik...'}
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLangkahAwal(parseLangkahList(langkahAwalAktif.join('\n')))}
                        className="neo-btn px-2.5 py-1 bg-emerald-300 hover:bg-emerald-200 text-black text-[11px] font-bold rounded border border-black shadow-[1px_1px_0px_#000]"
                        title="Hapus nomor/bullet ganda dan baris kosong; pecah teks '1. ... 2. ...' menjadi baris terpisah"
                      >
                        Rapikan Nomor & Baris
                      </button>
                      <button
                        type="button"
                        onClick={() => setLangkahAwal(defaultLangkahKegiatanAwal(editedModul.judulMateri))}
                        className="neo-btn px-2.5 py-1 bg-white hover:bg-neutral-100 text-black text-[11px] font-bold rounded border border-black shadow-[1px_1px_0px_#000]"
                      >
                        Isi Langkah Bawaan
                      </button>
                    </div>
                    <p className="text-[10px] text-neutral-600 leading-snug">
                      Bisa juga diisi lewat kolom "Kegiatan Awal" pada Excel RPP Terintegrasi; hasil unggahan masuk ke kotak ini dan tetap dapat diedit manual.
                    </p>
                  </div>
                </div>

                {/* 1. Kegiatan Inti: Memahami & Mengaplikasi */}
                <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[2px_2px_0px_#000]">
                  <div className="bg-blue-100 p-2.5 border-b border-black font-black text-xs flex items-center justify-between">
                    <span className="uppercase text-blue-950">B. Kegiatan Inti: Tahap Memahami</span>
                    <span className="text-[10px] font-mono">Bermakna & Menggembirakan</span>
                  </div>
                  <div className="p-3 space-y-3">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Instruksi Guru (Sintaks Pembelajaran Mendalam)
                      </label>
                      <textarea
                        rows={5}
                        value={langkah.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru}
                        onChange={(e) =>
                          updateField('rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Rangkuman Hasil Temuan & Aktivitas Murid
                      </label>
                      <textarea
                        rows={3}
                        value={langkah.kegiatanInti.memahamiBermaknaMenggembirakan.rangkumanTemuan.join('\n')}
                        onChange={(e) =>
                          updateField(
                            'rppFormat.pengalamanBelajar.kegiatanInti.memahamiBermaknaMenggembirakan.rangkumanTemuan',
                            e.target.value.split('\n').filter((t) => t.trim().length > 0)
                          )
                        }
                        className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white font-mono"
                      />
                    </div>

                    {/* Quick Access to Tabel Eksplorasi */}
                    <div className="p-2.5 bg-yellow-50 border border-yellow-400 rounded-lg flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Table className="w-4 h-4 text-yellow-800" />
                        <span className="text-xs font-bold text-yellow-950">
                          Tabel Hasil Eksplorasi Pengamatan Murid ({currentTable.data.length} baris)
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveTab('eksplorasi')}
                        className="neo-btn px-2.5 py-1 bg-yellow-300 hover:bg-yellow-200 text-black text-[11px] font-bold rounded border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
                      >
                        <span>Edit Tabel / Upload Excel</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Kegiatan Inti: Merefleksi */}
                <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[2px_2px_0px_#000]">
                  <div className="bg-purple-100 p-2.5 border-b border-black font-black text-xs flex items-center justify-between">
                    <span className="uppercase text-purple-950">C. Kegiatan Inti: Tahap Mengaplikasi</span>
                    <span className="text-[10px] font-mono">Bermakna & Menggembirakan</span>
                  </div>
                  <div className="p-3 space-y-3">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Kegiatan murid memakai pengetahuan dalam situasi nyata
                      </label>
                      <textarea
                        rows={3}
                        value={langkah.kegiatanInti.merefleksiBerkesadaranBermakna.instruksiAplikasi}
                        onChange={(e) =>
                          updateField('rppFormat.pengalamanBelajar.kegiatanInti.merefleksiBerkesadaranBermakna.instruksiAplikasi', e.target.value)
                        }
                        className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Penguatan Konsep Guru
                      </label>
                      <textarea
                        rows={2}
                        value={langkah.kegiatanInti.merefleksiBerkesadaranBermakna.penguatanKonsep}
                        onChange={(e) =>
                          updateField('rppFormat.pengalamanBelajar.kegiatanInti.merefleksiBerkesadaranBermakna.penguatanKonsep', e.target.value)
                        }
                        className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[2px_2px_0px_#000]">
                  <div className="bg-sky-100 p-2.5 border-b border-black font-black text-xs flex items-center justify-between">
                    <span className="uppercase text-sky-950">D. Kegiatan Inti: Tahap Merefleksi</span>
                    <span className="text-[10px] font-mono">Berkesadaran & Bermakna</span>
                  </div>
                  <div className="p-3">
                    <label htmlFor="inti-merefleksi" className="text-xs font-bold text-neutral-800 block mb-1">
                      Murid menilai proses dan hasil belajarnya, lalu menyusun rencana belajar mandiri
                    </label>
                    <textarea
                      id="inti-merefleksi"
                      rows={4}
                      value={langkah.kegiatanInti.merefleksi || ''}
                      placeholder={tigaPengalaman(langkah.kegiatanInti).merefleksi}
                      onChange={(e) => updateField('rppFormat.pengalamanBelajar.kegiatanInti.merefleksi', e.target.value)}
                      className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white"
                    />
                  </div>
                </div>

                {/* 3. Kegiatan Penutup: Refleksi 3-2-1 */}
                <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[2px_2px_0px_#000]">
                  <div className="bg-rose-100 p-2.5 border-b border-black font-black text-xs flex items-center justify-between">
                    <span className="uppercase text-rose-950">E. Kegiatan Penutup: Refleksi 3-2-1 & Tindak Lanjut</span>
                    <span className="text-[10px] font-mono">15 Menit</span>
                  </div>
                  <div className="p-3 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-neutral-800 block mb-0.5">
                          3 Hal Penting Dipelajari
                        </label>
                        <input
                          type="text"
                          value={langkah.kegiatanPenutup.refleksiIndividu321.tigaHalPenting}
                          onChange={(e) =>
                            updateField('rppFormat.pengalamanBelajar.kegiatanPenutup.refleksiIndividu321.tigaHalPenting', e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-black rounded text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-neutral-800 block mb-0.5">
                          2 Pertanyaan Masih Muncul
                        </label>
                        <input
                          type="text"
                          value={langkah.kegiatanPenutup.refleksiIndividu321.duaPertanyaan}
                          onChange={(e) =>
                            updateField('rppFormat.pengalamanBelajar.kegiatanPenutup.refleksiIndividu321.duaPertanyaan', e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-black rounded text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-neutral-800 block mb-0.5">
                          1 Hal Menarik Berkesan
                        </label>
                        <input
                          type="text"
                          value={langkah.kegiatanPenutup.refleksiIndividu321.satuHalMenarik}
                          onChange={(e) =>
                            updateField('rppFormat.pengalamanBelajar.kegiatanPenutup.refleksiIndividu321.satuHalMenarik', e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-black rounded text-xs bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-neutral-800 block mb-1">
                          Kesimpulan & Penguatan Akhir
                        </label>
                        <textarea
                          rows={2}
                          value={langkah.kegiatanPenutup.kesimpulanDanPenguatan}
                          onChange={(e) =>
                            updateField('rppFormat.pengalamanBelajar.kegiatanPenutup.kesimpulanDanPenguatan', e.target.value)
                          }
                          className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-neutral-800 block mb-1">
                          Rencana Tindak Lanjut
                        </label>
                        <textarea
                          rows={2}
                          value={langkah.kegiatanPenutup.tindakLanjut}
                          onChange={(e) =>
                            updateField('rppFormat.pengalamanBelajar.kegiatanPenutup.tindakLanjut', e.target.value)
                          }
                          className="w-full px-3 py-1.5 border border-black rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TABEL HASIL EKSPLORASI (MANUAL & UPLOAD EXCEL) */}
          {activeTab === 'eksplorasi' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Info Box */}
              <div className="bg-yellow-50 border-2 border-yellow-500 rounded-xl p-3.5 flex items-start gap-2.5">
                <Table className="w-5 h-5 text-yellow-800 shrink-0 mt-0.5" />
                <div className="text-xs text-yellow-950">
                  <strong className="block font-bold">Tabel Hasil Eksplorasi Data & Parameter Pengamatan:</strong>
                  Tabel ini muncul di RPP Deep Learning resmi sekolah pada tahap <strong>Memahami (Bermakna - Menggembirakan)</strong>.
                  Anda dapat mengubah data tabel ini secara <strong>manual</strong> (menambah baris, mengubah nilai, atau menyesuaikan header kolom), atau mengubahnya secara cepat melalui <strong>Upload File Excel (.xlsx / .csv)</strong>.
                </div>
              </div>

              {/* Action Toolbar: Excel Upload, Download Template, and Quick Presets */}
              <div className="border-2 border-black rounded-xl p-4 bg-white shadow-[3px_3px_0px_#000] space-y-4">
                <div className="border-b border-black/10 pb-3">
                  <h4 className="font-display font-black text-sm uppercase text-neutral-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span>Isi tabel lewat Excel</span>
                  </h4>
                  <p className="text-[11px] text-neutral-600">
                    Tabel eksplorasi ada di kolom &quot;Tabel Hasil Eksplorasi&quot; pada template Excel tunggal (Langkah 1).
                    Isi di sana lalu unggah, atau sunting tabelnya langsung di bawah ini.
                  </p>
                </div>

                {/* Quick Presets by Major */}
                <div>
                  <span className="text-[11px] font-black uppercase text-neutral-700 block mb-2">
                    ⚡ Atau Terapkan Preset Contoh Riil Sesuai Konsentrasi Keahlian:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() => handleApplyTablePreset('akl')}
                      className="neo-btn p-2 bg-amber-50 hover:bg-amber-100 border border-black rounded-lg text-left transition-all"
                    >
                      <span className="text-[10px] font-black uppercase text-amber-900 block">AKL (Akuntansi)</span>
                      <span className="text-[11px] text-neutral-700 font-medium">Transaksi Kas & Debit-Kredit</span>
                    </button>
                    <button
                      onClick={() => handleApplyTablePreset('tsm')}
                      className="neo-btn p-2 bg-orange-50 hover:bg-orange-100 border border-black rounded-lg text-left transition-all"
                    >
                      <span className="text-[10px] font-black uppercase text-orange-900 block">TSM (Otomotif)</span>
                      <span className="text-[11px] text-neutral-700 font-medium">Pengukuran Aki, Spul & Multitester</span>
                    </button>
                    <button
                      onClick={() => handleApplyTablePreset('rpl')}
                      className="neo-btn p-2 bg-indigo-50 hover:bg-indigo-100 border border-black rounded-lg text-left transition-all"
                    >
                      <span className="text-[10px] font-black uppercase text-indigo-900 block">RPL / PPLG</span>
                      <span className="text-[11px] text-neutral-700 font-medium">Pengujian API & State UI</span>
                    </button>
                    <button
                      onClick={() => handleApplyTablePreset('umum')}
                      className="neo-btn p-2 bg-teal-50 hover:bg-teal-100 border border-black rounded-lg text-left transition-all"
                    >
                      <span className="text-[10px] font-black uppercase text-teal-900 block">Mapel Umum</span>
                      <span className="text-[11px] text-neutral-700 font-medium">Analisis Teks & Kasus Logis</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Form Ubah Manual Tabel Eksplorasi */}
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-neutral-100 p-2.5 border-b border-black font-black text-xs uppercase flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Table className="w-4 h-4 text-neutral-800" />
                    <span>Ubah Manual Tabel Eksplorasi (Judul, Header & Baris)</span>
                  </div>
                  <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-neutral-300">
                    {currentTable.data.length} Baris Data
                  </span>
                </div>

                <div className="p-4 space-y-4">
                  {/* Judul Tabel */}
                  <div>
                    <label className="text-xs font-bold text-neutral-800 block mb-1">
                      Judul Header Tabel Hasil Eksplorasi:
                    </label>
                    <input
                      type="text"
                      value={currentTable.judul}
                      onChange={(e) => handleUpdateTableMeta(e.target.value)}
                      placeholder="Contoh: Tabel Hasil Eksplorasi Data & Parameter..."
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-bold"
                    />
                  </div>

                  {/* Header Kolom 1 & Kolom 2 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Label Header Kolom 1:
                      </label>
                      <input
                        type="text"
                        value={currentTable.kolom[0]}
                        onChange={(e) => handleUpdateTableMeta(undefined, e.target.value)}
                        placeholder="Contoh: Parameter / Kondisi Pengamatan"
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Label Header Kolom 2:
                      </label>
                      <input
                        type="text"
                        value={currentTable.kolom[1]}
                        onChange={(e) => handleUpdateTableMeta(undefined, undefined, e.target.value)}
                        placeholder="Contoh: Hasil Analisis & Rekomendasi Solusi"
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Dynamic Rows Editor */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-black uppercase text-neutral-800 flex items-center justify-between">
                      <span>Daftar Baris Data Pengamatan:</span>
                      <button
                        onClick={handleAddTableRow}
                        className="neo-btn px-2.5 py-1 bg-amber-300 hover:bg-amber-200 text-black text-[11px] font-bold rounded-md border border-black flex items-center gap-1 shadow-[1px_1px_0px_#000]"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Baris Baru</span>
                      </button>
                    </label>

                    <div className="border border-black rounded-lg overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-neutral-100 border-b border-black text-left font-bold">
                            <th className="p-2 border-r border-black w-10 text-center">No</th>
                            <th className="p-2 border-r border-black w-1/2">{currentTable.kolom[0]}</th>
                            <th className="p-2 border-r border-black w-1/2">{currentTable.kolom[1]}</th>
                            <th className="p-2 w-12 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 bg-white">
                          {currentTable.data.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td className="p-2 border-r border-neutral-300 text-center font-mono font-bold text-neutral-500">
                                {rIdx + 1}
                              </td>
                              <td className="p-1.5 border-r border-neutral-300">
                                <textarea
                                  rows={2}
                                  value={row[0]}
                                  onChange={(e) => handleUpdateTableRow(rIdx, 0, e.target.value)}
                                  placeholder="Isi kolom 1..."
                                  className="w-full p-1.5 border border-neutral-300 rounded text-xs leading-snug font-mono focus:border-black"
                                />
                              </td>
                              <td className="p-1.5 border-r border-neutral-300">
                                <textarea
                                  rows={2}
                                  value={row[1]}
                                  onChange={(e) => handleUpdateTableRow(rIdx, 1, e.target.value)}
                                  placeholder="Isi kolom 2..."
                                  className="w-full p-1.5 border border-neutral-300 rounded text-xs leading-snug font-mono focus:border-black"
                                />
                              </td>
                              <td className="p-2 text-center align-middle">
                                <button
                                  onClick={() => handleRemoveTableRow(rIdx)}
                                  className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-all"
                                  title="Hapus baris ini"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Live Visual Preview of Table */}
                  <div className="pt-3 border-t border-neutral-200">
                    <span className="text-[11px] font-bold text-neutral-600 block mb-1.5">
                      👁️ Pratinjau Tampilan Tabel di Dokumen RPP Resmi:
                    </span>
                    <div className="border border-black max-w-xl mx-auto bg-white shadow-sm overflow-x-auto">
                      <div className="bg-amber-100 font-bold p-1.5 border-b border-black text-[11px] text-center">
                        {currentTable.judul}
                      </div>
                      <table className="w-full text-center text-[11px]">
                        <thead>
                          <tr className="bg-neutral-100 border-b border-black font-bold">
                            <th className="p-1 border-r border-black w-1/2">{currentTable.kolom[0]}</th>
                            <th className="p-1 w-1/2">{currentTable.kolom[1]}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                          {currentTable.data.map(([c1, c2], i) => (
                            <tr key={i}>
                              <td className="p-1 border-r border-neutral-300 font-mono text-[10px]">{c1 || '-'}</td>
                              <td className="p-1 font-mono text-[10px]">{c2 || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ASESMEN & EVALUASI */}
          {activeTab === 'asesmen' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-purple-100 p-2.5 border-b border-black font-black text-xs uppercase">
                  Tabel Ringkasan Asesmen
                </div>
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Asesmen Awal (Diagnostik)
                      </label>
                      <textarea
                        rows={3}
                        value={asesmen.ringkasan.asesmenAwal}
                        onChange={(e) =>
                          updateField('rppFormat.asesmen.ringkasan.asesmenAwal', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Asesmen Proses (Formatif)
                      </label>
                      <textarea
                        rows={3}
                        value={asesmen.ringkasan.asesmenProses}
                        onChange={(e) =>
                          updateField('rppFormat.asesmen.ringkasan.asesmenProses', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Asesmen Akhir (Sumatif)
                      </label>
                      <textarea
                        rows={3}
                        value={asesmen.ringkasan.asesmenAkhir}
                        onChange={(e) =>
                          updateField('rppFormat.asesmen.ringkasan.asesmenAkhir', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                  </div>

                  <StandarProsesEditor modul={editedModul} identity={editedModul.identity} hanya={['keselarasanAsesmen']} onUbah={updateField} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-black/20">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Program Pengayaan
                      </label>
                      <textarea
                        rows={2}
                        value={rpp.pengayaanDanRemedial.pengayaan}
                        onChange={(e) =>
                          updateField('rppFormat.pengayaanDanRemedial.pengayaan', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">
                        Program Remedial
                      </label>
                      <textarea
                        rows={2}
                        value={rpp.pengayaanDanRemedial.remedial}
                        onChange={(e) =>
                          updateField('rppFormat.pengayaanDanRemedial.remedial', e.target.value)
                        }
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/20 text-xs text-neutral-800 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>Rubrik penilaian</strong>: {parseRubrik(rpp.rubrikPenilaian).length > 0 ? `${parseRubrik(rpp.rubrikPenilaian).length} rubrik terbaca.` : 'belum ada (tidak ada rubrik bawaan).'}{' '}
                      Disunting di tab Lampiran, bagian Lampiran 3.
                    </span>
                    <button type="button" onClick={() => setActiveTab('lampiran')} className="px-3 py-1.5 bg-white border-2 border-black rounded-lg text-xs font-black">
                      Buka Lampiran 3
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LAMPIRAN & INPUT KODE EMBED INTERAKTIF */}
          {activeTab === 'lampiran' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="bg-emerald-50 border-2 border-emerald-400 rounded-xl p-3.5 flex items-start gap-2.5">
                <Code2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950">
                  <strong className="block font-bold">Isi Lampiran Tercetak Langsung:</strong>
                  HTML yang Anda tulis atau isi lewat kolom Excel &quot;Kode Embed&quot;, rubrik, tautan, dan foto semuanya masuk ke lampiran pada dokumen cetak. Gambar bisa disisipkan dari tautan Google Drive di kotak HTML, atau diunggah dari perangkat (dikompres dan disimpan di peramban ini).</div>
              </div>

              {/* Lampiran 1: Materi Pembelajaran (Diatas LKPD) */}
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-neutral-100 p-2.5 border-b border-black font-black text-xs uppercase flex items-center justify-between">
                  <span>Lampiran 1: Materi Pembelajaran</span>
                  <span className="text-[10px] font-mono text-blue-800 font-bold bg-blue-100 px-2 py-0.5 rounded">
                    Tautan, HTML & Foto
                  </span>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-neutral-800 block mb-1">Judul Materi Pembelajaran</label>
                    <input
                      type="text"
                      value={lampiran.bahanBacaan.judul}
                      onChange={(e) => updateField('rppFormat.lampiran.bahanBacaan.judul', e.target.value)}
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-bold"
                    />
                  </div>

                  {/* Kolom Tautan Materi (Bisa Jadi Hiperlink di PDF Siap Cetak) */}
                  <div className="p-3 bg-blue-50/80 border border-blue-300 rounded-xl space-y-1">
                    <label className="text-xs font-black text-blue-950 flex items-center gap-1.5">
                      <span>🔗 Kolom Tautan Materi Pembelajaran (Hiperlink Aktif):</span>
                    </label>
                    <input
                      type="url"
                      placeholder="Contoh: https://guru.kemdikbud.go.id/ atau https://drive.google.com/..."
                      value={lampiran.bahanBacaan.tautan || ''}
                      onChange={(e) => updateField('rppFormat.lampiran.bahanBacaan.tautan', e.target.value)}
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono"
                    />
                    <p className="text-[10px] text-neutral-600">
                      Tautan ini dapat langsung diklik (hyperlink aktif) pada dokumen web pratinjau maupun hasil cetak dokumen PDF.
                    </p>
                  </div>

                  {/* HTML Lampiran 1: langsung tercetak di bawah tautan materi */}
                  <HtmlLampiranEditor
                    id="html-lampiran-1"
                    label="HTML Lampiran 1 (Materi): teks, tabel, dan gambar dari tautan Google Drive"
                    value={lampiran.bahanBacaan.embedCode || ''}
                    onChange={(v) => updateField('rppFormat.lampiran.bahanBacaan.embedCode', v)}
                    aksen="bg-blue-50/70 border-blue-400"
                  />

                  {/* Foto Materi (unggah dari perangkat) */}
                  <div className="p-3 bg-amber-50/80 border-2 border-dashed border-amber-400 rounded-xl space-y-1.5">
                    <span className="text-xs font-black text-neutral-900 flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-blue-800" />
                      <span>Foto Materi Pembelajaran</span>
                    </span>
                    <FotoLampiranField
                      target="materi"
                      media={lampiran.media}
                      onChange={(next) => updateField('rppFormat.lampiran.media', next)}
                    />
                  </div>
                </div>
              </div>

              {/* Lampiran 2: LKPD (judul header, isi LKPD, tautan, dan foto) */}
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-neutral-100 p-2.5 border-b border-black font-black text-xs uppercase flex items-center justify-between">
                  <span>Lampiran 2: LKPD (Lembar Kerja Murid)</span>
                  <span className="text-[10px] font-mono text-emerald-800 font-bold bg-emerald-100 px-2 py-0.5 rounded">
                    Judul, Isi LKPD, Tautan, HTML & Foto
                  </span>
                </div>
                <div className="p-4 space-y-4">
                  {/* Judul Header LKPD (Satu-satunya teks LKPD yang dipertahankan sesuai instruksi) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">Judul Header LKPD</label>
                      <input
                        type="text"
                        value={lampiran.lkpd.judul}
                        onChange={(e) => updateField('rppFormat.lampiran.lkpd.judul', e.target.value)}
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-800 block mb-1">Nomor / Kode Lampiran</label>
                      <input
                        type="text"
                        value={lampiran.lkpd.nomor || 'Lampiran 2'}
                        onChange={(e) => updateField('rppFormat.lampiran.lkpd.nomor', e.target.value)}
                        className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Isi LKPD: dicetak di Lampiran 2. Terisi otomatis dari kolom Excel "LKPD ...". */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-800 block">Isi LKPD (dicetak di Lampiran 2)</label>
                    <textarea
                      rows={10}
                      value={rpp.lkpdIsi || ''}
                      onChange={(e) => updateField('rppFormat.lkpdIsi', e.target.value)}
                      placeholder={CONTOH_LKPD}
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono leading-relaxed"
                    />
                    <p className="text-[10px] text-neutral-600">
                      Judul bagian: Judul, Tujuan, Petunjuk, Alat dan Bahan, Langkah Kerja, Tabel Pengamatan, Tugas, Refleksi. Butir bernomor, satu per baris.
                      Pedoman jawaban setelah <code>=&gt;</code> tidak ikut dicetak. {ringkasLkpd(parseLkpd(rpp.lkpdIsi)) || 'Belum ada isi terbaca.'}
                    </p>
                  </div>

                  {/* Kolom Tautan LKPD (Hiperlink di PDF Siap Cetak) */}
                  <div className="p-3 bg-emerald-50/80 border border-emerald-300 rounded-xl space-y-1">
                    <label className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                      <span>🔗 Kolom Tautan LKPD (Dapat Dibuka Melalui Hiperlink di PDF Siap Cetak):</span>
                    </label>
                    <input
                      type="url"
                      placeholder="Contoh: https://docs.google.com/document/d/... atau https://liveworksheets.com/..."
                      value={lampiran.lkpd.tautan || ''}
                      onChange={(e) => updateField('rppFormat.lampiran.lkpd.tautan', e.target.value)}
                      className="w-full px-3 py-2 border border-black rounded-lg text-xs bg-white font-mono"
                    />
                    <p className="text-[10px] text-neutral-600">
                      Tautan LKPD yang aktif dan dapat dibuka langsung melalui klik link di PDF siap cetak.
                    </p>
                  </div>

                  {/* HTML Lampiran 2: langsung tercetak di bawah tautan LKPD */}
                  <HtmlLampiranEditor
                    id="html-lampiran-2"
                    label="HTML Lampiran 2 (LKPD): teks, tabel, dan gambar dari tautan Google Drive"
                    value={lampiran.lkpd.embedCode || ''}
                    onChange={(v) => updateField('rppFormat.lampiran.lkpd.embedCode', v)}
                    aksen="bg-emerald-50/70 border-emerald-400"
                  />

                  {/* Foto LKPD (unggah dari perangkat) */}
                  <div className="p-3 bg-amber-50/80 border-2 border-dashed border-amber-400 rounded-xl space-y-1.5">
                    <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-amber-800" />
                      <span>Foto LKPD</span>
                    </span>
                    <FotoLampiranField
                      target="lkpd"
                      media={lampiran.media}
                      onChange={(next) => updateField('rppFormat.lampiran.media', next)}
                    />
                  </div>
                </div>
              </div>

              {/* Lampiran 3: Rubrik Observasi & Foto */}
              <div className="border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
                <div className="bg-neutral-100 p-2.5 border-b border-black font-black text-xs uppercase flex items-center justify-between">
                  <span>Lampiran 3: Rubrik Penilaian</span>
                  <span className="text-[10px] font-mono text-purple-800 font-bold bg-purple-100 px-2 py-0.5 rounded">
                    Rubrik, HTML & Foto
                  </span>
                </div>
                <div className="p-4 space-y-4">
                  {/* Rubrik penilaian: dari Excel (AI) atau manual; aspeknya menjadi kolom rekap Lampiran 4 */}
                  <RubrikEditor value={rpp.rubrikPenilaian || ''} onChange={(t) => updateField('rppFormat.rubrikPenilaian', t)} />

                  {/* HTML Lampiran 3: tercetak di bawah tabel rubrik */}
                  <HtmlLampiranEditor
                    id="html-lampiran-3"
                    label="HTML Lampiran 3 (Rubrik): tambahan teks atau gambar di bawah tabel rubrik"
                    value={lampiran.embedCodeRubrik || ''}
                    onChange={(v) => updateField('rppFormat.lampiran.embedCodeRubrik', v)}
                    aksen="bg-purple-50/70 border-purple-400"
                  />

                  {/* Foto Rubrik (unggah dari perangkat) */}
                  <div className="p-3 bg-purple-50/80 border-2 border-dashed border-purple-400 rounded-xl space-y-1.5">
                    <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                      <ImagePlus className="w-4 h-4 text-purple-800" />
                      <span>Foto Rubrik & Kuis</span>
                    </span>
                    <FotoLampiranField
                      target="rubrik"
                      media={lampiran.media}
                      onChange={(next) => updateField('rppFormat.lampiran.media', next)}
                    />
                  </div>
                </div>
              </div>

              {/* Lampiran 4: tabel rekap dicetak kosong */}
              <div className="border border-dashed border-black rounded-xl bg-white p-3 text-xs text-neutral-700">
                <span className="font-black text-neutral-900">Lampiran 4 (rekap nilai murid)</span> dicetak sebagai tabel
                kosong untuk diisi tangan. Kolomnya mengikuti aspek rubrik di Lampiran 3, jadi tidak perlu diisi di sini. Unggah gambar atau thumbnail video di
                Langkah 2 halaman RPP, bagian Media Lampiran.
              </div>
            </div>
          )}
        </div>

        {/* Bottom Bar Actions */}
        <div className="p-3 border-t-2 border-black bg-neutral-100 flex items-center justify-between shrink-0">
          <div className="text-xs text-neutral-600 font-medium">
            💡 Seluruh perubahan tersimpan langsung dan tercetak selaras pada format kertas F4 Landscape.
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={tutup}
              className="px-4 py-2 bg-white hover:bg-neutral-200 border-2 border-black rounded-xl text-xs font-bold"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              className="neo-btn px-5 py-2 bg-emerald-400 hover:bg-emerald-300 text-black font-black text-xs rounded-xl border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000]"
            >
              <Save className="w-4 h-4" />
              <span>Simpan & Terapkan ke Dokumen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
