import { GalatBerkas, pesanBerkas } from '../../lib/berkas';
import { siapkanExcel } from '../../lib/excel';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Download,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { IdentitasSekolahGuru, DataMasterItem, DataSoalItem, DataImpor, ModeImpor, TipePilihanGanda } from '../types';
import { defaultIdentitas } from '../data/defaultData';
import { parseExcelFile, parseJsonFile, downloadTemplateExcel, exportToExcel, exportToJson } from '../utils/excelHelper';
import { PETUNJUK_ISIAN } from '../utils/soalFormat';
import { parseTeksTerpadu, buatTeksTerpadu, buatTemplateTerpadu } from '../utils/formatTerpadu';
import { bacaTeksWord, unduhWordDariTeks } from '../utils/wordSoal';
import { buatPromptSoalAI, FormatKeluaranAI, URL_CLAUDE_AI } from '../utils/promptSoalAI';
import { tipeDiizinkan } from '../utils/bentukTes';
import { aiNotice } from '../../lib/aiNotice';

interface IntegratedUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  identitas: IdentitasSekolahGuru;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
  onDataLoaded: (data: DataImpor, mode: ModeImpor) => void;
}

type Tab = 'impor' | 'unduh' | 'ai';
type FormatBerkas = 'excel' | 'word' | 'teks';

const salinTeks = async (teks: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = teks;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
};

const unduhTeks = (nama: string, isi: string) => {
  const url = URL.createObjectURL(new Blob([isi], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  URL.revokeObjectURL(url);
};

const Langkah: React.FC<{ n: number; judul: string; children: React.ReactNode }> = ({ n, judul, children }) => (
  <section className="flex gap-3">
    <span className="w-7 h-7 shrink-0 rounded-full bg-obsidian text-sky font-black text-sm flex items-center justify-center mt-0.5">{n}</span>
    <div className="min-w-0 flex-1 space-y-2">
      <h4 className="font-black text-sm text-slate-900">{judul}</h4>
      {children}
    </div>
  </section>
);

const FORMAT_BERKAS: { id: FormatBerkas; nama: string; ket: string; Ikon: React.ElementType; warna: string }[] = [
  { id: 'excel', nama: 'Excel (.xlsx)', ket: 'Tiga sheet: Identitas, Data Master, Data Soal', Ikon: FileSpreadsheet, warna: 'text-emerald-600' },
  { id: 'word', nama: 'Word (.docx)', ket: 'Satu dokumen teks biasa, mudah diedit', Ikon: FileText, warna: 'text-blue-600' },
  { id: 'teks', nama: 'Teks (.md)', ket: 'Untuk ditempel ke AI atau diedit di mana saja', Ikon: Download, warna: 'text-slate-600' },
];

export const IntegratedUploadModal: React.FC<IntegratedUploadModalProps> = ({
  isOpen,
  onClose,
  identitas,
  masterList,
  soalList,
  onDataLoaded,
}) => {
  const [tab, setTab] = useState<Tab>('impor');
  const [mode, setMode] = useState<ModeImpor>('ganti');
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string; details?: string } | null>(null);
  const [teksTempel, setTeksTempel] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // ---- Buat dengan AI ----
  const [formatAI, setFormatAI] = useState<FormatKeluaranAI>('word');
  const [mapelEdit, setMapelEdit] = useState<string | null>(null);
  const [kelasEdit, setKelasEdit] = useState<string | null>(null);
  const [topik, setTopik] = useState('');
  const [nPG, setNPG] = useState(10);
  const [nMcma, setNMcma] = useState(2);
  const [nKat, setNKat] = useState(2);
  const [promptDisalin, setPromptDisalin] = useState(false);

  useEffect(() => { if (isOpen) siapkanExcel(); }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Halaman di belakang tidak ikut bergulir saat jendela terbuka
  useEffect(() => {
    if (!isOpen) return;
    const awal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = awal;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // ---------------------------------------------------------------- IMPOR
  const terapkan = (data: DataImpor, sumber: string, peringatan: string[] = []) => {
    const nIdentitas = data.identitas ? Object.keys(data.identitas).length : 0;
    const nMaster = data.masterList?.length || 0;
    const nSoal = data.soalList?.length || 0;

    if (nIdentitas + nMaster + nSoal === 0) {
      throw new GalatBerkas(
        'Tidak ada data yang terbaca. Pakai template dari tab Unduh agar judul kolom dan isiannya sesuai, lalu isi dan unggah lagi.'
      );
    }
    if (mode === 'ganti' && nSoal > 0 && soalList.length > 0) {
      if (!window.confirm(`Ganti SEMUA ${soalList.length} soal yang ada dengan ${nSoal} soal dari ${sumber}?`)) {
        setStatus({ type: 'error', text: 'Impor dibatalkan', details: 'Data Anda tidak diubah.' });
        return;
      }
    }

    onDataLoaded(data, mode);

    const bagian = [
      `Identitas ${nIdentitas} isian`,
      `Data Master ${nMaster} baris (CP, ATP)`,
      `Data Soal ${nSoal} butir ${nSoal > 0 ? (mode === 'tambah' ? '(ditambahkan)' : '(menggantikan yang lama)') : ''}`.trim(),
    ];
    const catatan: string[] = [];
    if (nSoal > 0 && nMaster === 0) catatan.push('File ini belum memuat CP / ATP, jadi Data Master tidak diubah.');
    if (peringatan.length) catatan.push(`${peringatan.length} catatan perlu dicek: ${peringatan.slice(0, 3).join(' ')}`);
    setStatus({
      type: 'success',
      text: `Berhasil membaca ${sumber}`,
      details: `${bagian.join(' · ')}.${catatan.length ? ' ' + catatan.join(' ') : ' Semua terbaca dengan benar.'}`,
    });
  };

  const prosesFile = async (file: File) => {
    setIsProcessing(true);
    setStatus(null);
    try {
      const nama = file.name.toLowerCase();
      if (nama.endsWith('.xlsx') || nama.endsWith('.xls') || nama.endsWith('.csv')) {
        const h = await parseExcelFile(file);
        terapkan(h, file.name, h.peringatan);
      } else if (nama.endsWith('.json')) {
        terapkan(await parseJsonFile(file), file.name);
      } else if (nama.endsWith('.docx') || nama.endsWith('.md') || nama.endsWith('.markdown') || nama.endsWith('.txt')) {
        const teks = nama.endsWith('.docx') ? await bacaTeksWord(file) : await file.text();
        const h = parseTeksTerpadu(teks);
        terapkan({ identitas: h.identitas, masterList: h.masterList, soalList: h.soalList }, file.name, h.peringatan);
      } else if (nama.endsWith('.doc')) {
        throw new GalatBerkas('File .doc (Word lama) belum bisa dibaca. Buka di Word, lalu Simpan Sebagai .docx.');
      } else {
        throw new GalatBerkas('Format file belum didukung. Pakai .xlsx, .docx, .md, atau .txt.');
      }
    } catch (err: any) {
      setStatus({ type: 'error', text: 'Gagal membaca file', details: pesanBerkas(err, 'Berkas rusak, terpotong, atau bukan berkas Assessment Studio. Simpan ulang dari aplikasi asalnya, lalu coba lagi.') });
    } finally {
      setIsProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const prosesTempel = () => {
    setStatus(null);
    if (!teksTempel.trim()) {
      setStatus({ type: 'error', text: 'Teks masih kosong', details: 'Tempel teks hasil AI atau isi file teks Anda dulu.' });
      return;
    }
    try {
      const h = parseTeksTerpadu(teksTempel);
      terapkan({ identitas: h.identitas, masterList: h.masterList, soalList: h.soalList }, 'teks yang ditempel', h.peringatan);
      setTeksTempel('');
    } catch (err: any) {
      setStatus({ type: 'error', text: 'Teks belum bisa dibaca', details: pesanBerkas(err, 'Periksa lagi teks yang ditempel. Pastikan seluruh jawaban AI ikut tersalin.') });
    }
  };

  // ---------------------------------------------------------------- UNDUH
  const gagalUnduh = (err: unknown) => setStatus({ type: 'error', text: 'Excel belum terunduh', details: pesanBerkas(err, 'Coba lagi beberapa saat lagi.') });

  const unduhTemplate = (f: FormatBerkas) => {
    if (f === 'excel') downloadTemplateExcel({ ...defaultIdentitas }).catch(gagalUnduh);
    else if (f === 'word') void unduhWordDariTeks(buatTemplateTerpadu(), 'TEMPLATE_KISI_KARTU_SOAL.docx', 'Template Kisi-Kisi dan Soal');
    else unduhTeks('TEMPLATE_KISI_KARTU_SOAL.md', buatTemplateTerpadu());
  };

  const unduhDataSaya = (f: FormatBerkas) => {
    if (f === 'excel') exportToExcel(identitas, masterList, soalList).catch(gagalUnduh);
    else if (f === 'word') void unduhWordDariTeks(buatTeksTerpadu(identitas, masterList, soalList), 'KISI_KARTU_SOAL_SAYA.docx', 'Kisi-Kisi dan Soal');
    else unduhTeks('KISI_KARTU_SOAL_SAYA.md', buatTeksTerpadu(identitas, masterList, soalList));
  };

  // ---------------------------------------------------------------- AI
  // Jenis soal mengikuti Bentuk Tes di Identitas. Bila belum dipilih, ketiganya ditawarkan.
  const izin = tipeDiizinkan(identitas.bentukTes);
  const tampil: TipePilihanGanda[] = izin.length ? izin : ['PG_SEDERHANA', 'PGK_MCMA', 'PGK_KATEGORI'];
  const mapelAkhir = mapelEdit ?? identitas.mataPelajaran ?? '';
  const kelasAkhir = kelasEdit ?? identitas.kelas ?? '';
  const butuhTemplate = formatAI !== 'markdown';
  const jumlahPG = tampil.includes('PG_SEDERHANA') ? nPG : 0;
  const jumlahMcma = tampil.includes('PGK_MCMA') ? nMcma : 0;
  const jumlahKategori = tampil.includes('PGK_KATEGORI') ? nKat : 0;
  const promptAI = buatPromptSoalAI({
    mapel: mapelAkhir,
    jenjang: identitas.jenjangSekolah,
    kelas: kelasAkhir,
    fase: identitas.fase,
    kurikulum: identitas.kurikulum,
    topik,
    jumlahPG,
    jumlahMcma,
    jumlahKategori,
    format: formatAI,
    denganTemplate: butuhTemplate,
  });
  const angka = (v: string) => Math.max(0, Math.min(50, parseInt(v, 10) || 0));

  const tabCls = (id: Tab) =>
    `pb-2.5 px-2 border-b-2 transition-colors ${
      tab === id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
    }`;
  const tombolPutih =
    'flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl min-h-11';
  const inputAngka = 'mt-1 w-full p-2.5 border border-slate-300 rounded-lg text-sm font-bold';

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overscroll-contain bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Impor dan ekspor data"
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-obsidian text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-white/15 flex items-center justify-center border border-white/20">
              <Upload className="w-5 h-5 text-sky" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base tracking-tight">Impor & Ekspor Data</h3>
              <p className="text-xs text-slate-400">Satu file mengisi Identitas, Data Master (CP, ATP), dan Data Soal sekaligus</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="tombol-keluar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab */}
        <div className="px-3 sm:px-6 pt-3 border-b border-slate-200 grid grid-cols-3 gap-1 bg-slate-50 text-sm font-bold text-center">
          <button onClick={() => setTab('impor')} className={tabCls('impor')}>Impor</button>
          <button onClick={() => setTab('unduh')} className={tabCls('unduh')}>Unduh</button>
          <button onClick={() => setTab('ai')} className={tabCls('ai')}>Buat dengan AI</button>
        </div>

        {/* Isi */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {status && tab === 'impor' && (
            <div
              className={`p-4 rounded-xl text-xs flex items-start gap-3 border ${
                status.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold text-sm">{status.text}</p>
                {status.details && <p className="mt-1 text-slate-700 leading-relaxed">{status.details}</p>}
              </div>
            </div>
          )}

          {/* ================= IMPOR ================= */}
          {tab === 'impor' && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <p className="text-xs font-bold text-slate-700">Soal dari file dimasukkan dengan cara:</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('ganti')}
                    aria-pressed={mode === 'ganti'}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border-2 min-h-10 ${mode === 'ganti' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-600'}`}
                  >
                    Ganti semua soal
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('tambah')}
                    aria-pressed={mode === 'tambah'}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border-2 min-h-10 ${mode === 'tambah' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-600'}`}
                  >
                    Tambahkan ke soal yang ada
                  </button>
                </div>
              </div>

              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void prosesFile(f);
                }}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                  dragOver ? 'border-blue-600 bg-blue-100/70' : 'border-blue-300 hover:border-blue-500 bg-blue-50/50 hover:bg-blue-50'
                }`}
              >
                <Upload className="w-8 h-8 text-blue-600" />
                <span className="font-bold text-slate-900 text-base">Pilih file atau tarik ke sini</span>
                <span className="text-xs text-slate-600">Excel (.xlsx), Word (.docx), atau teks (.md / .txt)</span>
                <span className="text-[11px] text-blue-700 font-medium bg-blue-100/80 px-3 py-1 rounded-full">
                  Format apa pun langsung mengisi Identitas, CP, ATP, dan soal
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.docx,.md,.markdown,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void prosesFile(f);
                  }}
                />
              </label>

              {isProcessing && (
                <div className="flex items-center justify-center gap-2 py-2 text-xs text-blue-700 font-medium">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Membaca file...</span>
                </div>
              )}

              <details className="border border-slate-200 rounded-xl">
                <summary className="px-3 py-2.5 text-sm font-bold text-slate-800 cursor-pointer min-h-11 flex items-center">
                  Atau tempel teks (hasil AI)
                </summary>
                <div className="p-3 pt-0 space-y-2">
                  <textarea
                    value={teksTempel}
                    onChange={(e) => setTeksTempel(e.target.value)}
                    rows={6}
                    placeholder={'# IDENTITAS\nMata Pelajaran: ...\n\n# DATA SOAL\n## Soal 1\nTipe: PG\nKunci: B\nSoal: ...\nA. ...\nCP: ...\nATP: ...'}
                    className="w-full p-2.5 border border-slate-300 rounded-lg font-mono text-xs bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={prosesTempel}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl min-h-11"
                  >
                    Baca Teks
                  </button>
                </div>
              </details>

              <details className="border border-slate-200 rounded-xl">
                <summary className="px-3 py-2.5 text-sm font-bold text-slate-800 cursor-pointer min-h-11 flex items-center">
                  Petunjuk isi file Word dan teks
                </summary>
                <dl className="p-3 pt-1 space-y-1.5 text-xs">
                  {PETUNJUK_ISIAN.map((p) => (
                    <div key={p.isian} className="grid grid-cols-[7.5rem_1fr] gap-2">
                      <dt className="font-black text-slate-900">{p.isian}</dt>
                      <dd className="text-slate-700">{p.aturan}</dd>
                    </div>
                  ))}
                  <p className="pt-1 text-slate-500">Excel memakai tiga sheet bernama IDENTITAS, DATA MASTER, dan DATA SOAL. Paling mudah: unduh template di tab Unduh.</p>
                </dl>
              </details>

              {/* Data aktif */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-2">Data aktif saat ini</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="block text-[11px] text-slate-500">Identitas</span>
                    <span className="font-bold text-xs text-slate-800 truncate block mt-0.5">{identitas.namaSekolah || '-'}</span>
                    <span className="text-[10px] text-blue-600 block truncate">{identitas.mataPelajaran}</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="block text-[11px] text-slate-500">Data Master</span>
                    <span className="font-black text-sm text-slate-800 block mt-0.5">{masterList.length} baris</span>
                    <span className="text-[10px] text-emerald-600 block">CP dan ATP</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-slate-200">
                    <span className="block text-[11px] text-slate-500">Data Soal</span>
                    <span className="font-black text-sm text-slate-800 block mt-0.5">{soalList.length} butir</span>
                    <span className="text-[10px] text-amber-600 block">Kunci dan pilihan</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= UNDUH ================= */}
          {tab === 'unduh' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-700">
                Pilih format. <strong>Template</strong> berisi isian kosong dan 3 contoh soal. <strong>Data saya</strong> adalah isi aplikasi saat ini, bisa diedit lalu diimpor lagi.
              </p>
              {FORMAT_BERKAS.map(({ id, nama, ket, Ikon, warna }) => (
                <div key={id} className="border border-slate-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <Ikon className={`w-6 h-6 shrink-0 ${warna}`} />
                    <div className="min-w-0">
                      <p className="font-black text-sm text-slate-900">{nama}</p>
                      <p className="text-xs text-slate-600">{ket}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => unduhTemplate(id)} className={tombolPutih}>
                      <Download className="w-4 h-4" />
                      <span>Template</span>
                    </button>
                    <button type="button" onClick={() => unduhDataSaya(id)} className={tombolPutih}>
                      <Download className="w-4 h-4" />
                      <span>Data saya</span>
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => exportToJson(identitas, masterList, soalList)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 min-h-10"
              >
                <FileJson className="w-4 h-4" />
                <span>Cadangan lengkap (JSON) untuk dipulihkan di aplikasi ini</span>
              </button>
            </div>
          )}

          {/* ================= BUAT DENGAN AI ================= */}
          {tab === 'ai' && (
            <div className="space-y-5">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-slate-800 space-y-1">
                <p className="font-black flex items-center gap-1.5">
                  Belum punya soal? Minta AI membuatkan.
                </p>
                <p>
                  Hasilnya sudah termasuk Identitas, CP, ATP, dan soal, jadi cukup diimpor satu kali. Kami sarankan <strong>Claude AI</strong> (claude.ai) karena bisa membuat file Word dan Excel langsung.
                </p>
              </div>

              <Langkah n={1} judul="Pilih bentuk hasil dari AI">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['word', 'Word', 'Mudah dibaca dan diedit'],
                      ['excel', 'Excel', 'Berbentuk tabel'],
                      ['markdown', 'Teks', 'Tanpa file, tinggal salin'],
                    ] as [FormatKeluaranAI, string, string][]
                  ).map(([id, nama, ket]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFormatAI(id)}
                      aria-pressed={formatAI === id}
                      className={`p-2.5 rounded-xl border-2 text-left min-h-16 ${
                        formatAI === id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="block font-black text-sm text-slate-900">{nama}</span>
                      <span className="block text-[11px] leading-tight text-slate-600 mt-0.5">{ket}</span>
                    </button>
                  ))}
                </div>
              </Langkah>

              <Langkah n={2} judul="Isi kebutuhan soal">
                <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Mata pelajaran
                    <input
                      type="text"
                      value={mapelAkhir}
                      onChange={(e) => setMapelEdit(e.target.value)}
                      placeholder="mis. Bahasa Inggris"
                      className="mt-1 w-full p-2.5 border border-slate-300 rounded-lg text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    Kelas
                    <input
                      type="text"
                      value={kelasAkhir}
                      onChange={(e) => setKelasEdit(e.target.value)}
                      placeholder="XI"
                      className="mt-1 w-full p-2.5 border border-slate-300 rounded-lg text-sm font-normal"
                    />
                  </label>
                </div>
                <label className="block text-xs font-bold text-slate-700">
                  Materi / topik soal
                  <textarea
                    value={topik}
                    onChange={(e) => setTopik(e.target.value)}
                    rows={2}
                    placeholder="mis. Analytical Exposition: struktur teks dan ciri kebahasaan"
                    className="mt-1 w-full p-2.5 border border-slate-300 rounded-lg text-sm font-normal"
                  />
                </label>
                <div className={`grid gap-2 ${tampil.length === 1 ? 'grid-cols-1' : tampil.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                  {tampil.includes('PG_SEDERHANA') && (
                    <label className="text-xs font-bold text-slate-700">
                      Pilihan Ganda
                      <input type="number" min={0} max={50} inputMode="numeric" value={nPG} onChange={(e) => setNPG(angka(e.target.value))} className={inputAngka} />
                    </label>
                  )}
                  {tampil.includes('PGK_MCMA') && (
                    <label className="text-xs font-bold text-slate-700">
                      PG Kompleks
                      <input type="number" min={0} max={50} inputMode="numeric" value={nMcma} onChange={(e) => setNMcma(angka(e.target.value))} className={inputAngka} />
                    </label>
                  )}
                  {tampil.includes('PGK_KATEGORI') && (
                    <label className="text-xs font-bold text-slate-700">
                      Benar/Salah
                      <input type="number" min={0} max={50} inputMode="numeric" value={nKat} onChange={(e) => setNKat(angka(e.target.value))} className={inputAngka} />
                    </label>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Total {jumlahPG + jumlahMcma + jumlahKategori} soal.{' '}
                  {izin.length ? 'Jenis soal mengikuti Bentuk Tes di Identitas.' : 'Bentuk Tes di Identitas belum dipilih, jadi semua jenis ditawarkan.'}
                </p>
              </Langkah>

              <Langkah n={3} judul="Salin prompt, lalu buka Claude AI">
                {butuhTemplate && (
                  <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-slate-800 space-y-2">
                    <p>
                      <strong>Unduh template ini dulu</strong>, lalu lampirkan ke Claude (tombol <strong>+</strong> atau ikon klip di kolom chat) sebelum menekan kirim. Template menunjukkan format yang benar kepada AI.
                    </p>
                    <button
                      type="button"
                      onClick={() => unduhTemplate(formatAI === 'word' ? 'word' : 'excel')}
                      className={tombolPutih + ' w-full'}
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh template {formatAI === 'word' ? 'Word (.docx)' : 'Excel (.xlsx)'}</span>
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if ((await aiNotice()) && await salinTeks(promptAI)) {
                        setPromptDisalin(true);
                        window.setTimeout(() => setPromptDisalin(false), 2500);
                      }
                    }}
                    className="px-3 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl flex items-center justify-center gap-1.5 min-h-12"
                  >
                    {promptDisalin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{promptDisalin ? 'Prompt tersalin' : 'Salin Prompt'}</span>
                  </button>
                  <a
                    href={URL_CLAUDE_AI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-3 bg-obsidian hover:bg-obsidian-panel text-white font-black text-sm rounded-xl flex items-center justify-center gap-1.5 min-h-12"
                  >
                    <ExternalLink className="w-4 h-4 text-sky" />
                    <span>Buka Claude AI</span>
                  </a>
                </div>
                <p className="text-xs text-slate-600">
                  Di Claude: {butuhTemplate ? 'lampirkan template, ' : ''}tempel prompt di kolom chat (tekan lama, lalu Tempel), lalu kirim.
                </p>
                <details className="border border-slate-200 rounded-lg">
                  <summary className="px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer min-h-10 flex items-center">Lihat isi prompt</summary>
                  <textarea
                    readOnly
                    value={promptAI}
                    rows={10}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 border-t border-slate-200 bg-slate-50 font-mono text-xs"
                  />
                </details>
              </Langkah>

              <Langkah n={4} judul="Ambil hasilnya, masukkan lewat tab Impor">
                <ol className="text-sm text-slate-700 space-y-1 list-decimal list-inside">
                  {formatAI === 'markdown' ? (
                    <li>Setelah Claude selesai, tekan tombol salin pada blok hasil.</li>
                  ) : (
                    <li>Setelah Claude selesai, tekan file hasilnya lalu pilih Unduh (Download).</li>
                  )}
                  <li>
                    Buka tab <strong>Impor</strong>
                    {formatAI === 'markdown' ? ', pilih "Atau tempel teks", lalu tempel hasilnya.' : ' dan pilih file tadi.'}
                  </li>
                  <li>Identitas, CP, ATP, dan soal terisi sekaligus. Baca ulang soal dan kuncinya, AI bisa salah dan gurulah yang memastikan.</li>
                </ol>
                <button type="button" onClick={() => setTab('impor')} className={tombolPutih}>
                  Ke tab Impor
                </button>
              </Langkah>

              <div className="p-3 rounded-xl bg-slate-100 text-xs text-slate-700 space-y-1">
                <p className="font-black text-slate-900">Kalau Claude tidak mengeluarkan file</p>
                <p>Aktifkan fitur pembuatan file di pengaturan Claude, atau balik ke Langkah 1 dan pilih <strong>Teks</strong>. Hasilnya berupa tulisan yang bisa disalin dan ditempel di tab Impor.</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Perubahan langsung dipakai di semua halaman</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
