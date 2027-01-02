import React, { useRef, useState } from 'react';
import { pesanBerkas } from '../../../lib/berkas';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ExcelRawRow, ExcelRppRawRow, ParsedExcelResult } from '../types';
import { parseExcelFile } from '../utils/excelParser';
import { MAJOR_SAMPLES, MajorSample } from '../utils/sampleData';

interface ExcelUploadZoneProps {
  rawRows: ExcelRawRow[];
  rppRows?: ExcelRppRawRow[];
  currentMode: 'cp' | 'rpp';
  onExcelUploaded: (result: ParsedExcelResult) => boolean;
  onRawRowsUpdated: (newRows: ExcelRawRow[]) => void;
  onRppRowsUpdated: (newRppRows: ExcelRppRawRow[]) => void;
  onSelectSample: (sample: MajorSample) => void;
  /** Nilai bawaan baris baru dan berkas tanpa keterangan: diambil dari Identitas. */
  defaults: { fase: string; kelas: string; semester: string };
  /** Satu-satunya unduhan: template kosong bila belum ada data, data Anda bila sudah ada. */
  onDownloadExcel: () => void;
  onOpenExcelGuideModal?: () => void;
  /** false = kartu unduh template disembunyikan (sudah ada di langkah 2 pada Langkah 1); area unggah memakai lebar penuh. */
  tampilkanUnduh?: boolean;
}

const tanyaHapus = (materi: string | undefined, index: number): boolean =>
  window.confirm(`Hapus Unit ${index + 1}${materi ? `: ${materi}` : ''}? ATP dan RPP unit ini ikut terhapus.`);

export const ExcelUploadZone: React.FC<ExcelUploadZoneProps> = ({
  rawRows,
  rppRows,
  currentMode,
  onExcelUploaded,
  onRawRowsUpdated,
  onRppRowsUpdated,
  onSelectSample,
  defaults,
  onDownloadExcel,
  onOpenExcelGuideModal,
  tampilkanUnduh = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFileName, setLastFileName] = useState<string | null>(null);
  const [showManualEditor, setShowManualEditor] = useState(false);
  const [editorTab, setEditorTab] = useState<'atp' | 'cp' | 'rpp'>(currentMode);
  const [expandedRppRow, setExpandedRppRow] = useState<number | null>(0);

  const activeRppList = rppRows && rppRows.length > 0 ? rppRows : [];
  const unitCount = currentMode === 'rpp' ? activeRppList.length : rawRows.length;
  const hasData = unitCount > 0;

  const handleFileChange = async (file: File) => {
    if (!file) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await parseExcelFile(file, defaults);
      if (!onExcelUploaded(result)) return;
      setLastFileName(file.name);
      setEditorTab(result.fileType === 'rpp' ? 'rpp' : 'cp');
    } catch (err: any) {
      setErrorMessage(pesanBerkas(err, 'Berkas Excel tidak dapat dibaca. Simpan ulang sebagai .xlsx, lalu coba lagi.'));
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // CP Row Editor Handlers
  const handleAddCpRow = () => {
    const newRow: ExcelRawRow = {
      no: rawRows.length + 1,
      elemen: 'Elemen Pembelajaran Baru',
      capaianPembelajaran: 'Pada akhir fase, murid mampu memahami, menganalisis, dan mempraktikkan...',
      materi: 'Topik Bahasan Baru',
      jp: 12,
      fase: defaults.fase,
      kelas: defaults.kelas,
      semester: defaults.semester,
      lintasDisiplin: '',
    };
    onRawRowsUpdated([...rawRows, newRow]);
  };

  const handleUpdateCpRow = (index: number, field: keyof ExcelRawRow, val: any) => {
    const updated = [...rawRows];
    updated[index] = { ...updated[index], [field]: val };
    onRawRowsUpdated(updated);
  };

  const handleDeleteCpRow = (index: number) => {
    if (rawRows.length <= 1) {
      alert('Minimal harus terdapat 1 data Elemen/Capaian Pembelajaran.');
      return;
    }
    if (!tanyaHapus(rawRows[index]?.materi, index)) return;
    const updated = rawRows.filter((_, i) => i !== index);
    onRawRowsUpdated(updated);
  };

  // RPP Row Editor Handlers
  const handleAddRppRow = () => {
    const newNo = activeRppList.length + 1;
    const newRppRow: ExcelRppRawRow = {
      no: newNo,
      elemen: `Elemen Pembelajaran Unit ${newNo}`,
      capaianPembelajaran: 'Pada akhir fase, murid mampu memahami dan menerapkan kompetensi dasar dengan baik.',
      tujuanPembelajaran: `1. Menganalisis konsep dasar materi unit ${newNo}.\n2. Mempraktikkan langkah kerja sesuai prosedur yang benar.`,
      alurPembelajaran: 'Tahap 1: Pengamatan & orientasi masalah, Tahap 2: Diskusi kelompok, Tahap 3: Praktik, Tahap 4: Refleksi 3-2-1.',
      materi: `Materi Pokok Unit ${newNo}`,
      jp: 12,
      fase: defaults.fase,
      kelas: defaults.kelas,
      semester: defaults.semester,
      lintasDisiplin: 'Mata pelajaran terkait',
      kesiapanPesertaDidik: 'Minat: kegiatan kreatif dan teknologi. 40% Visual, 40% Auditory, 20% Kinestetik. Lingkungan: sekitar sekolah.',
      karakteristikMateri: 'Materi konseptual dan aplikatif yang menuntut nalar kritis.',
      profilLulusan: 'Bernalar Kritis, Kreativitas, Kolaborasi, Kemandirian',
      metodePembelajaran: 'Problem-Based Learning (PBL)',
      kemitraan: 'Mitra: Narasumber atau komunitas sekitar sekolah. Peran Ortu: Pendampingan belajar di rumah.',
      lingkunganDigital: 'Ruang kelas, Google Classroom, dan platform kolaborasi digital',
      sintaksPendahuluan: '1. Guru membuka pelajaran dengan salam, doa, dan menyapa murid.\n2. Guru memeriksa kehadiran dan kesiapan belajar murid.\n3. Guru menayangkan fenomena nyata sebagai pemantik nalar kritis (apersepsi).\n4. Guru menyampaikan tujuan pembelajaran dan aktivitas yang akan dilakukan.',
      sintaksInti1: 'Meaningful Learning: Diskusi kelompok analisis data kasus kontekstual dan identifikasi masalah.',
      sintaksInti2: 'Joyful Learning: Praktik kelompok, simulasi, dan presentasi hasil temuan.',
      sintaksPenutup: 'Refleksi 3-2-1: 3 hal dikuasai, 2 pertanyaan tersisa, 1 rencana perbaikan. Penguatan oleh guru.',
      asesmenAwal: 'Asesmen Diagnostik: Kuis tanya jawab lisan 5 butir soal kesiapan belajar.',
      asesmenProses: 'Asesmen Formatif: Observasi proses diskusi kelompok dan ketepatan langkah kerja.',
      asesmenAkhir: 'Asesmen Sumatif: Penilaian produk/proyek kelompok dan tes akhir unit.',
      pengayaanRemedial: 'Pengayaan: Studi kasus lanjutan. Remedial: Pendampingan bertahap pada indikator yang belum tuntas.',
      jenisKegiatan: 'Diskusi kelompok: menganalisis kasus\nPraktik: mencoba langkah kerja\nPresentasi: memaparkan hasil temuan',
      soalLatihan: 'Sebutkan satu contoh penerapan materi ini! => Jawaban bervariasi sesuai konteks.',
    };
    onRppRowsUpdated([...activeRppList, newRppRow]);
    setExpandedRppRow(activeRppList.length);
  };

  const handleUpdateRppRow = (index: number, field: keyof ExcelRppRawRow, val: any) => {
    const updated = [...activeRppList];
    updated[index] = { ...updated[index], [field]: val };
    onRppRowsUpdated(updated);
  };

  const handleDeleteRppRow = (index: number) => {
    if (activeRppList.length <= 1) {
      alert('Minimal harus terdapat 1 data Unit RPP.');
      return;
    }
    if (!tanyaHapus(activeRppList[index]?.materi, index)) return;
    const updated = activeRppList.filter((_, i) => i !== index);
    onRppRowsUpdated(updated);
  };

  const contohSamples = MAJOR_SAMPLES.filter((s) => !s.id.startsWith('blank'));
  const totalJp =
    currentMode === 'rpp'
      ? activeRppList.reduce((a, b) => a + (typeof b.jp === 'number' ? b.jp : parseInt(String(b.jp || 0), 10) || 0), 0)
      : rawRows.reduce((a, b) => a + (typeof b.jp === 'number' ? b.jp : parseInt(String(b.jp || 0), 10) || 0), 0);

  return (
    <section className="no-print space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Unggah */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`${tampilkanUnduh ? 'md:col-span-3' : 'md:col-span-5'} border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-neutral-400 bg-[#fcfbfa] hover:bg-amber-50/60 hover:border-black'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) handleFileChange(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <div className="w-11 h-11 rounded-xl bg-amber-400 border-2 border-black flex items-center justify-center mx-auto mb-2">
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <UploadCloud className="w-6 h-6 text-black" />
            )}
          </div>
          <h3 className="font-semibold text-sm text-neutral-900">Klik atau seret file Excel (.xlsx / .xls) ke sini</h3>
          <p className="text-[11px] text-neutral-600 mt-1 max-w-md mx-auto">
            Gunakan template Excel dari aplikasi ini. Satu baris menjadi satu unit materi, lengkap dengan ATP dan RPP-nya.
          </p>
        </div>

        {tampilkanUnduh && (
          <>
        {/* Satu template, satu tombol unduh */}
        <div className="md:col-span-2 rt-card-sand p-4 flex flex-col justify-between gap-3">
          <div>
            <span className="rt-label">Satu template untuk ATP dan RPP</span>
            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
              {hasData
                ? 'Unduh data Anda dalam format template, edit di Excel, lalu unggah kembali.'
                : 'Isi minimal 4 kolom (Elemen, CP, Lingkup Materi, JP). Kolom lain boleh kosong dan disusun otomatis. Berlaku untuk SD/MI sampai SMA/MA/SMK.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onDownloadExcel} className="rt-btn rt-btn-primary">
              <Download className="w-4 h-4" />
              {hasData ? 'Unduh Excel (data Anda)' : 'Unduh Template Excel'}
            </button>
            {onOpenExcelGuideModal && (
              <button type="button" onClick={onOpenExcelGuideModal} className="rt-btn rt-btn-sm" title="Alur pengisian dan prompt untuk Claude ai">
                Panduan & prompt Claude ai
              </button>
            )}
          </div>
          <p className="text-[11px] text-neutral-700 leading-snug bg-white/70 border border-[#e5e0da] rounded-lg px-2.5 py-2">
            <strong>Cara mengisi:</strong> template bisa diisi manual di Excel, atau dimasukkan ke{' '}
            <strong>Claude ai</strong> (claude.ai) bersama prompt dari tombol “Panduan & prompt Claude ai”. Setelah
            terisi, unggah kembali file .xlsx di sini.
          </p>
        </div>
          </>
        )}
      </div>

      {lastFileName && !errorMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-700 rounded-xl text-xs text-emerald-950 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="truncate">
              <strong>{lastFileName}</strong> dimuat. ATP dan RPP langsung terisi dari kolom yang Anda isi.
            </span>
          </span>
          <span className="text-[10px] font-mono font-bold bg-white border border-emerald-800 px-2 py-0.5 rounded shrink-0">
            {unitCount} unit
          </span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="p-3 bg-rose-100 border border-rose-900 rounded-xl text-xs text-rose-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Ringkasan, contoh data (opsional), dan editor tabel */}
      <div className="pt-3 border-t border-[#e5e0da] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-800 text-emerald-900 text-xs font-bold">
            {unitCount} unit materi
          </span>
          <span className="text-xs text-neutral-600">
            Total alokasi: <strong className="text-black">{totalJp} JP</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowManualEditor(!showManualEditor)}
          className="rt-btn rt-btn-sm"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#0369A1]" />
          {showManualEditor ? 'Sembunyikan editor tabel' : 'Isi atau ubah lewat editor tabel'}
          {showManualEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <details className="rounded-lg bg-[#f8f6f3] border border-[#e5e0da] px-3 py-2 text-xs text-neutral-700">
        <summary className="cursor-pointer font-medium text-neutral-900">Coba dengan contoh data (opsional)</summary>
        <p className="mt-2 text-neutral-600">
          Memuat contoh akan mengganti data ATP dan RPP yang sedang ada. Identitas Anda tidak dihapus.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {contohSamples.map((s) => (
            <button key={s.id} type="button" onClick={() => onSelectSample(s)} className="rt-btn rt-btn-sm" title={s.mataPelajaran}>
              {s.name}
            </button>
          ))}
        </div>
      </details>

      {/* Manual Data Table Editor with CP and RPP Tabs */}
      {showManualEditor && (
        <div className="mt-4 border-2 border-black rounded-xl overflow-hidden bg-white shadow-[3px_3px_0px_#000]">
          {/* Sub Tabs in Editor: CP Table vs Full RPP Table */}
          <div className="p-3 bg-neutral-100 border-b-2 border-black flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setEditorTab('cp')}
                className={`px-3 py-1 text-xs font-black rounded-md border border-black transition-all ${
                  editorTab === 'cp'
                    ? 'bg-amber-300 shadow-[1px_1px_0px_#000]'
                    : 'bg-white hover:bg-neutral-200 text-neutral-700'
                }`}
              >
                1. Editor Kolom CP Dasar ({rawRows.length} Baris)
              </button>
              <button
                onClick={() => setEditorTab('rpp')}
                className={`px-3 py-1 text-xs font-black rounded-md border border-black transition-all ${
                  editorTab === 'rpp'
                    ? 'bg-emerald-300 shadow-[1px_1px_0px_#000]'
                    : 'bg-white hover:bg-neutral-200 text-neutral-700'
                }`}
              >
                2. Editor Kolom RPP Terintegrasi ({activeRppList.length} Unit)
              </button>
            </div>

            <div>
              {editorTab === 'cp' ? (
                <button
                  onClick={handleAddCpRow}
                  className="neo-btn px-2.5 py-1 bg-amber-300 hover:bg-amber-400 text-black text-[11px] font-black rounded-md flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Tambah Baris CP</span>
                </button>
              ) : (
                <button
                  onClick={handleAddRppRow}
                  className="neo-btn px-2.5 py-1 bg-emerald-400 hover:bg-emerald-500 text-black text-[11px] font-black rounded-md flex items-center gap-1 shadow-[1px_1px_0px_#000]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Tambah Unit RPP Lengkap</span>
                </button>
              )}
            </div>
          </div>

          {/* TAB 1: CP ROWS TABLE */}
          {editorTab === 'cp' && (
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-amber-100 border-b border-black text-neutral-900 font-extrabold text-[11px]">
                    <th className="p-2 border-r border-black w-10 text-center">No</th>
                    <th className="p-2 border-r border-black w-44">Elemen</th>
                    <th className="p-2 border-r border-black">Capaian Pembelajaran (CP)</th>
                    <th className="p-2 border-r border-black w-44">Materi / Topik Unit</th>
                    <th className="p-2 border-r border-black w-16 text-center">JP</th>
                    <th className="p-2 w-12 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {rawRows.map((row, i) => (
                    <tr key={i} className="hover:bg-amber-50/50">
                      <td className="p-2 border-r border-neutral-300 text-center font-bold">{i + 1}</td>
                      <td className="p-2 border-r border-neutral-300">
                        <input
                          type="text"
                          value={row.elemen}
                          onChange={(e) => handleUpdateCpRow(i, 'elemen', e.target.value)}
                          placeholder="Contoh: Praktikum Akuntansi"
                          className="w-full px-2 py-1 border border-neutral-300 rounded text-xs focus:ring-1 focus:ring-black"
                        />
                      </td>
                      <td className="p-2 border-r border-neutral-300">
                        <textarea
                          rows={2}
                          value={row.capaianPembelajaran}
                          onChange={(e) => handleUpdateCpRow(i, 'capaianPembelajaran', e.target.value)}
                          placeholder="Uraian Capaian Pembelajaran..."
                          className="w-full px-2 py-1 border border-neutral-300 rounded text-xs focus:ring-1 focus:ring-black"
                        />
                      </td>
                      <td className="p-2 border-r border-neutral-300">
                        <input
                          type="text"
                          value={row.materi}
                          onChange={(e) => handleUpdateCpRow(i, 'materi', e.target.value)}
                          placeholder="Materi pokok unit ini"
                          className="w-full px-2 py-1 border border-neutral-300 rounded text-xs focus:ring-1 focus:ring-black"
                        />
                      </td>
                      <td className="p-2 border-r border-neutral-300 text-center">
                        <input
                          type="number"
                          value={row.jp}
                          onChange={(e) => handleUpdateCpRow(i, 'jp', parseInt(e.target.value, 10) || 0)}
                          className="w-14 px-1 py-1 border border-neutral-300 rounded text-xs text-center"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => handleDeleteCpRow(i)}
                          className="p-1 text-rose-600 hover:text-rose-800 rounded hover:bg-rose-50"
                          title="Hapus baris ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: FULL RPP INTEGRATED ROWS TABLE (EXPANDABLE) */}
          {editorTab === 'rpp' && (
            <div className="divide-y divide-neutral-300 max-h-96 overflow-y-auto">
              {activeRppList.map((rpp, i) => {
                const isExpanded = expandedRppRow === i;
                return (
                  <div key={i} className="p-3 bg-white hover:bg-emerald-50/30 transition-colors">
                    {/* Collapsible Header Row */}
                    <div className="flex items-center justify-between gap-3 cursor-pointer" onClick={() => setExpandedRppRow(isExpanded ? null : i)}>
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-200 border border-black flex items-center justify-center font-bold text-xs">
                          {i + 1}
                        </span>
                        <div>
                          <h4 className="text-xs font-black text-neutral-900">
                            Unit {i + 1}: {rpp.materi || 'Materi Belum Ditentukan'}
                          </h4>
                          <p className="text-[10px] text-neutral-500 line-clamp-1">
                            Elemen: {rpp.elemen} · {rpp.jp || 12} JP · Metode: {rpp.metodePembelajaran || 'PBL'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-emerald-100 border border-emerald-700 text-emerald-900 px-2 py-0.5 rounded font-bold">
                          {rpp.jp || 12} JP
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRppRow(i);
                          }}
                          className="p-1 text-rose-600 hover:text-rose-800 rounded hover:bg-rose-50"
                          title="Hapus unit RPP ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-neutral-600" /> : <ChevronDown className="w-4 h-4 text-neutral-600" />}
                      </div>
                    </div>

                    {/* Detailed Fields when expanded */}
                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-neutral-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {/* 1. Elemen & Materi */}
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Elemen Capaian:</label>
                          <input
                            type="text"
                            value={rpp.elemen}
                            onChange={(e) => handleUpdateRppRow(i, 'elemen', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Lingkup Materi Pokok:</label>
                          <input
                            type="text"
                            value={rpp.materi}
                            onChange={(e) => handleUpdateRppRow(i, 'materi', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>

                        {/* 2. CP & TP */}
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Capaian Pembelajaran (CP):</label>
                          <textarea
                            rows={2}
                            value={rpp.capaianPembelajaran}
                            onChange={(e) => handleUpdateRppRow(i, 'capaianPembelajaran', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Alur & Tujuan Pembelajaran (ATP / TP):</label>
                          <textarea
                            rows={2}
                            value={rpp.tujuanPembelajaran}
                            onChange={(e) => handleUpdateRppRow(i, 'tujuanPembelajaran', e.target.value)}
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>

                        {/* 3. Metode & Kesiapan */}
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Metode / Model Pembelajaran:</label>
                          <input
                            type="text"
                            value={rpp.metodePembelajaran || ''}
                            onChange={(e) => handleUpdateRppRow(i, 'metodePembelajaran', e.target.value)}
                            placeholder="Problem-Based Learning (PBL) / PjBL"
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-neutral-700 block mb-0.5">Profil Lulusan / P5:</label>
                          <input
                            type="text"
                            value={rpp.profilLulusan || ''}
                            onChange={(e) => handleUpdateRppRow(i, 'profilLulusan', e.target.value)}
                            placeholder="Bernalar Kritis, Kreativitas, Kolaborasi"
                            className="w-full px-2 py-1 border border-neutral-300 rounded text-xs"
                          />
                        </div>

                        {/* 4. Sintaks Pembelajaran */}
                        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-2 p-2.5 bg-amber-50/60 rounded-xl border border-amber-300">
                          <div>
                            <label className="text-[10px] font-black text-amber-950 block mb-0.5">
                              Kegiatan Awal (satu langkah per baris):
                            </label>
                            <textarea
                              rows={4}
                              value={rpp.sintaksPendahuluan || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'sintaksPendahuluan', e.target.value)}
                              placeholder={'1. Guru membuka pelajaran dengan salam, doa, dan menyapa murid.\n2. Guru memeriksa kehadiran murid.\n3. Apersepsi dengan pertanyaan pemantik...'}
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-amber-950 block mb-0.5">
                              Sintaks Inti 1 (Memahami):
                            </label>
                            <textarea
                              rows={2}
                              value={rpp.sintaksInti1 || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'sintaksInti1', e.target.value)}
                              placeholder="Eksplorasi data, unjuk kerja, praktik kolaboratif..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-amber-950 block mb-0.5">
                              Sintaks Inti 2 (Mengaplikasi):
                            </label>
                            <textarea
                              rows={2}
                              value={rpp.sintaksInti2 || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'sintaksInti2', e.target.value)}
                              placeholder="Murid memakai pengetahuan dalam situasi nyata..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-amber-950 block mb-0.5">
                              Sintaks Inti 3 (Merefleksi):
                            </label>
                            <textarea
                              rows={2}
                              value={rpp.sintaksInti3 || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'sintaksInti3', e.target.value)}
                              placeholder="Kosong = disusun otomatis: proses, hasil, rencana belajar mandiri"
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-amber-950 block mb-0.5">
                              Sintaks Penutup (Refleksi 3-2-1):
                            </label>
                            <textarea
                              rows={2}
                              value={rpp.sintaksPenutup || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'sintaksPenutup', e.target.value)}
                              placeholder="Refleksi 3-2-1, Kaizen, kesimpulan..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                        </div>

                        {/* 5. Asesmen */}
                        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-2 p-2.5 bg-blue-50/60 rounded-xl border border-blue-300">
                          <div>
                            <label className="text-[10px] font-black text-blue-950 block mb-0.5">
                              Asesmen Awal (Diagnostik):
                            </label>
                            <input
                              type="text"
                              value={rpp.asesmenAwal || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'asesmenAwal', e.target.value)}
                              placeholder="Kuis tanya jawab kesiapan..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-blue-950 block mb-0.5">
                              Asesmen Proses (Formatif):
                            </label>
                            <input
                              type="text"
                              value={rpp.asesmenProses || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'asesmenProses', e.target.value)}
                              placeholder="Observasi diskusi & unjuk kerja..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-black text-blue-950 block mb-0.5">
                              Asesmen Akhir (Sumatif):
                            </label>
                            <input
                              type="text"
                              value={rpp.asesmenAkhir || ''}
                              onChange={(e) => handleUpdateRppRow(i, 'asesmenAkhir', e.target.value)}
                              placeholder="Job sheet LKPD & uji kompetensi..."
                              className="w-full px-2 py-1 border border-neutral-300 rounded text-[11px]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
