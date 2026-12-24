import React, { useState, useMemo } from 'react';
import {
  Wallet,
  PiggyBank,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  Receipt,
  CheckCircle2,
  X,
  CreditCard,
  Flame,
  Printer,
} from 'lucide-react';
import { FinanceTransaction, Student, ClassRoom, TeacherProfile, PrintConfig } from '../types';
import { PrintableDocument } from './PrintableDocument';
import { PRI, SEC } from './common/btn';
import { tglPendek, hariIniIso } from '../../lib/tanggal';
import { useSimpanForm } from '../hooks/useSimpanForm';

const NOMINAL_MAKS = 1_000_000_000;

interface FinanceViewProps {
  activeClass?: ClassRoom | null;
  students: Student[];
  finances: FinanceTransaction[];
  teacher: TeacherProfile;
  schoolName?: string;
  printConfig?: PrintConfig;
  onAddTransaction: (tx: Omit<FinanceTransaction, 'id'>) => unknown;
  onDeleteTransaction: (id: string) => unknown;
  onSaveToCloud?: () => void;
  onOpenClassManagement?: () => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  activeClass,
  students,
  finances,
  teacher,
  schoolName = '',
  printConfig,
  onAddTransaction,
  onDeleteTransaction,
  onOpenClassManagement,
}) => {
  const [activeTab, setActiveTab] = useState<'kas' | 'tabungan'>('kas');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Modal form states
  const [txType, setTxType] = useState<'Pemasukan' | 'Pengeluaran'>('Pemasukan');
  const [txCategory, setTxCategory] = useState<'Kas Kelas' | 'Tabungan Siswa'>('Kas Kelas');
  const [txKeterangan, setTxKeterangan] = useState('');
  const [txNominal, setTxNominal] = useState('');
  const [txStudentId, setTxStudentId] = useState('');
  const [txTanggal, setTxTanggal] = useState(hariIniIso);
  const { sibuk, simpan } = useSimpanForm(() => {
    setIsModalOpen(false);
    setTxKeterangan('');
    setTxNominal('');
    setTxStudentId('');
  });

  // Calculations
  const metrics = useMemo(() => {
    let kasMasuk = 0;
    let kasKeluar = 0;
    let tabunganTotal = 0;

    finances.forEach((tx) => {
      if (tx.kategori === 'Kas Kelas') {
        if (tx.tipe === 'Pemasukan') kasMasuk += tx.nominal;
        else kasKeluar += tx.nominal;
      } else {
        if (tx.tipe === 'Pemasukan') tabunganTotal += tx.nominal;
        else tabunganTotal -= tx.nominal;
      }
    });

    const saldoKas = kasMasuk - kasKeluar;
    const totalMutasi = finances.length;

    return { saldoKas, kasMasuk, kasKeluar, tabunganTotal, totalMutasi };
  }, [finances]);

  // Class-specific students
  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass?.id]);

  // Tabungan per student
  const studentSavings = useMemo(() => {
    const map = new Map<string, number>();
    classStudents.forEach((s) => map.set(s.id, 0));

    finances
      .filter((t) => t.kategori === 'Tabungan Siswa' && t.studentId)
      .forEach((t) => {
        const cur = map.get(t.studentId!) || 0;
        if (t.tipe === 'Pemasukan') map.set(t.studentId!, cur + t.nominal);
        else map.set(t.studentId!, cur - t.nominal);
      });

    return classStudents.map((s) => ({
      student: s,
      saldo: map.get(s.id) || 0,
    }));
  }, [classStudents, finances]);

  // Filtered transactions for table
  const filteredTransactions = useMemo(() => {
    if (activeTab === 'kas') {
      return finances.filter((t) => t.kategori === 'Kas Kelas');
    }
    return finances.filter((t) => t.kategori === 'Tabungan Siswa');
  }, [finances, activeTab]);

  const bukaForm = () => {
    setTxTanggal(hariIniIso());
    if (activeTab === 'tabungan') setTxCategory('Tabungan Siswa');
    else setTxCategory('Kas Kelas');
    setIsModalOpen(true);
  };

  const nominalAngka = Number(txNominal);
  const saldoMurid = studentSavings.find((s) => s.student.id === txStudentId)?.saldo ?? 0;
  const tarikTabungan = txCategory === 'Tabungan Siswa' && txType === 'Pengeluaran' && Boolean(txStudentId);
  const lebihSaldo = tarikTabungan && nominalAngka > saldoMurid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = nominalAngka;
    if (!activeClass || !Number.isInteger(nom) || nom < 1 || nom > NOMINAL_MAKS || !txKeterangan.trim()) return;
    if (!txTanggal || txTanggal > hariIniIso()) return;
    if (txCategory === 'Tabungan Siswa' && !txStudentId) return;
    if (lebihSaldo) return;

    let studentName = undefined;
    if (txCategory === 'Tabungan Siswa' && txStudentId) {
      const std = students.find((s) => s.id === txStudentId);
      studentName = std?.nama;
    }

    void simpan(() => onAddTransaction({
      tanggal: txTanggal,
      classId: activeClass.id,
      tipe: txType,
      kategori: txCategory,
      keterangan: txKeterangan.trim(),
      nominal: nom,
      pencatat: teacher.name,
      studentId: txCategory === 'Tabungan Siswa' ? txStudentId : undefined,
      studentName,
    }));
  };

  const handleDelete = (tx: FinanceTransaction) => {
    const nama = tx.studentName ? `, ${tx.studentName}` : '';
    if (window.confirm(`Hapus ${tx.tipe.toLowerCase()} Rp ${tx.nominal.toLocaleString('id-ID')} (${tx.keterangan}${nama}, ${tglPendek(tx.tanggal)})? Saldo dihitung ulang dan catatan ini tidak bisa dikembalikan.`)) {
      onDeleteTransaction(tx.id);
    }
  };

  if (!activeClass) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto my-6">
        <div className="w-14 h-14 rounded-2xl bg-[#0369a1] border border-[#e5e0da] shadow-sm mx-auto flex items-center justify-center mb-3 text-white">
          <Wallet className="w-7 h-7 text-slate-950" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Belum Ada Rombel / Kelas Aktif</h3>
        <p className="text-xs font-bold text-slate-600 mb-4">
          Silakan buat rombel kelas terlebih dahulu untuk mengelola kas kelas dan tabungan murid.
        </p>
        {onOpenClassManagement && (
          <button
            onClick={onOpenClassManagement}
            className="px-4 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm font-bold text-xs text-white cursor-pointer inline-flex items-center gap-2"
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
        <div className="relative mb-3 w-fit max-w-full flex-wrap bg-[#ffe4e6] border border-[#e5e0da] md:border-t-0 md:border-r-0 px-3 py-1 rounded-2xl md:absolute md:mb-0 md:top-0 md:right-0 md:rounded-none md:rounded-bl-2xl text-[10px] font-mono font-bold text-rose-950 flex items-center gap-1 shadow-xs">
          <Flame className="w-3 h-3 text-orange-600 fill-orange-500" />
          <span>PEMBUKUAN KELAS</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 sm:pt-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-1.5 flex-wrap">
              <span className="bg-[#fef9c3] text-amber-950 px-2.5 py-0.5 rounded-full border border-[#e5e0da] font-mono text-[11px] shadow-sm">
                {activeClass.nama}
              </span>
              <span>•</span>
              <span className="font-bold text-slate-700">Transparansi Keuangan</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Kas dan tabungan
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
              Pencatatan pembukuan uang kas kelas serta tabungan mandiri murid
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={bukaForm} className={PRI}><Plus className="w-4 h-4" aria-hidden="true" />Catat transaksi</button>
            <button type="button" onClick={() => setShowPrintModal(true)} className={SEC}><Printer className="w-4 h-4" aria-hidden="true" />Cetak</button>
          </div>
        </div>

        {/* 3 Metric Cards Grid in Pastel Neobrutalism */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mt-6 pt-5 border-t border-slate-100">
          {/* Card 1: Saldo Kas - Pastel Sky */}
          <div className="bg-[#e0f2fe] rounded-2xl p-4 border border-[#e5e0da] shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-sky-950 uppercase tracking-wider">
                SALDO KAS KELAS
              </span>
              <div className="p-2 rounded-xl bg-white border border-[#e5e0da] text-sky-950 shadow-sm">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-mono tracking-tight">
                Rp {metrics.saldoKas.toLocaleString('id-ID')}
              </h2>
              <div className="flex items-center gap-3 mt-2 text-[11px] font-bold text-slate-700">
                <span className="text-emerald-800 flex items-center gap-0.5">
                  <ArrowDownLeft className="w-3.5 h-3.5" /> Masuk: Rp {metrics.kasMasuk.toLocaleString('id-ID')}
                </span>
                <span className="text-rose-800 flex items-center gap-0.5">
                  <ArrowUpRight className="w-3.5 h-3.5" /> Keluar: Rp {metrics.kasKeluar.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Tabungan Murid - Pastel Mint */}
          <div className="bg-[#dcfce7] rounded-2xl p-4 border border-[#e5e0da] shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-slate-900 uppercase tracking-wider">
                TOTAL TABUNGAN MURID
              </span>
              <div className="p-2 rounded-xl bg-white border border-[#e5e0da] text-slate-900 shadow-sm">
                <PiggyBank className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono tracking-tight">
                Rp {metrics.tabunganTotal.toLocaleString('id-ID')}
              </h2>
              <p className="text-[11px] text-emerald-900 font-bold mt-2">
                Terdistribusi dalam {students.length} murid terdaftar
              </p>
            </div>
          </div>

          {/* Card 3: Total Mutasi - Pastel Apricot */}
          <div className="bg-[#ffedd5] rounded-2xl p-4 border border-[#e5e0da] shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-orange-950 uppercase tracking-wider">
                TOTAL MUTASI TRANSAKSI
              </span>
              <div className="p-2 rounded-xl bg-white border border-[#e5e0da] text-orange-950 shadow-sm">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-mono tracking-tight">
                {metrics.totalMutasi} Transaksi
              </h2>
              <p className="text-[11px] text-orange-900 font-bold mt-2">
                Tercatat resmi dalam pembukuan kelas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs and Table */}
      <div className="bg-white border border-[#e5e0da] rounded-2xl shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('kas')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer border border-[#e5e0da] ${
                activeTab === 'kas'
                  ? 'bg-[#e0f2fe] text-slate-950 shadow-sm'
                  : 'bg-white hover:bg-[#f4f1ee] text-slate-700'
              }`}
            >
              Buku Mutasi Kas Kelas
            </button>
            <button
              onClick={() => setActiveTab('tabungan')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer border border-[#e5e0da] ${
                activeTab === 'tabungan'
                  ? 'bg-[#dcfce7] text-slate-950 shadow-sm'
                  : 'bg-white hover:bg-[#f4f1ee] text-slate-700'
              }`}
            >
              Rekap Saldo Tabungan Murid
            </button>
          </div>

          <span className="text-xs font-bold text-slate-500">
            {activeTab === 'kas' ? `${filteredTransactions.length} transaksi kas` : `${students.length} buku tabungan murid`}
          </span>
        </div>

        {/* Content based on Active Tab */}
        {activeTab === 'kas' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f1ee] text-slate-900 font-bold text-[11px] tracking-wider uppercase border-b border-[#e5e0da]">
                  <th className="py-3 px-3 w-10 text-center">NO</th>
                  <th className="py-3 px-3 w-28">TANGGAL</th>
                  <th className="py-3 px-3 w-24 text-center">TIPE</th>
                  <th className="py-3 px-4 min-w-[240px]">KETERANGAN PENGGUNAAN</th>
                  <th className="py-3 px-4 w-36 text-right">NOMINAL</th>
                  <th className="py-3 px-3 w-32">PENCATAT</th>
                  <th className="py-3 px-2 w-16 text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {filteredTransactions.map((tx, idx) => (
                  <tr key={tx.id} className="hover:bg-[#f4f1ee]/60 transition-colors">
                    <td className="py-3 px-3 text-center text-slate-600 font-mono font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">
                      {tglPendek(tx.tanggal)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold shadow-sm ${
                          tx.tipe === 'Pemasukan'
                            ? 'bg-[#dcfce7] text-slate-900 border-[#e5e0da]'
                            : 'bg-[#fee2e2] text-rose-950 border-[#e5e0da]'
                        }`}
                      >
                        {tx.tipe}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {tx.keterangan}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-bold ${
                        tx.tipe === 'Pemasukan' ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      {tx.tipe === 'Pemasukan' ? '+' : '-'} Rp {tx.nominal.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-3 text-slate-600 font-medium">
                      {tx.pencatat}
                    </td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => handleDelete(tx)}
                        aria-label={`Hapus transaksi ${tx.keterangan}`}
                        className="p-1.5 rounded-xl bg-[#fee2e2] hover:bg-[#fca5a5] text-rose-950 border border-[#e5e0da] shadow-sm transition-all cursor-pointer"
                        title="Hapus Transaksi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f1ee] text-slate-900 font-bold text-[11px] tracking-wider uppercase border-b border-[#e5e0da]">
                  <th className="py-3 px-3 w-10 text-center">NO</th>
                  <th className="py-3 px-3 w-28">NISN</th>
                  <th className="py-3 px-4 min-w-[200px]">NAMA MURID</th>
                  <th className="py-3 px-3 w-16 text-center">L/P</th>
                  <th className="py-3 px-4 w-44 text-right">TOTAL SALDO TABUNGAN</th>
                  <th className="py-3 px-4 w-32 text-center">STATUS BUKU</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-slate-100">
                {studentSavings.map((s, idx) => (
                  <tr key={s.student.id} className="hover:bg-[#f4f1ee]/60 transition-colors">
                    <td className="py-3 px-3 text-center text-slate-600 font-mono font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 font-mono font-medium text-slate-500">
                      {s.student.nisn}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {s.student.nama}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-block w-6 h-6 rounded-xl bg-[#f4f1ee] text-slate-900 font-bold text-xs leading-6 text-center border border-[#e5e0da] shadow-sm">
                        {s.student.gender}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                      Rp {s.saldo.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-[#dcfce7] border border-[#e5e0da] text-slate-900 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm">
                        Aktif
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Catat Transaksi Baru */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="kas-judul">
          <div className="w-full max-w-md bg-white border border-[#e5e0da] rounded-2xl p-6 shadow-xl relative animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 id="kas-judul" className="text-base font-bold text-slate-900">
                Catat Transaksi Keuangan Baru
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Kategori Pembukuan
                  </label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value as 'Kas Kelas' | 'Tabungan Siswa')}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                  >
                    <option value="Kas Kelas">Kas Kelas</option>
                    <option value="Tabungan Siswa">Tabungan Murid</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Jenis Mutasi
                  </label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as 'Pemasukan' | 'Pengeluaran')}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                  >
                    <option value="Pemasukan">Pemasukan (+)</option>
                    <option value="Pengeluaran">Pengeluaran (-)</option>
                  </select>
                </div>
              </div>

              {txCategory === 'Tabungan Siswa' && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Pilih Murid Pemilik Tabungan
                  </label>
                  <select
                    value={txStudentId}
                    onChange={(e) => setTxStudentId(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                  >
                    <option value="">-- Pilih Murid --</option>
                    {classStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.noUrut}. {s.nama}{s.nisn ? ` (${s.nisn})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label htmlFor="kas-nominal" className="block font-bold text-slate-800 mb-1">
                    Nominal (Rupiah) *
                  </label>
                  <input
                    id="kas-nominal"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={NOMINAL_MAKS}
                    step="1"
                    required
                    aria-invalid={lebihSaldo}
                    aria-describedby={tarikTabungan ? 'kas-saldo' : undefined}
                    placeholder="Contoh: 25000"
                    value={txNominal}
                    onChange={(e) => setTxNominal(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono font-bold focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="kas-tanggal" className="block font-bold text-slate-800 mb-1">
                    Tanggal *
                  </label>
                  <input
                    id="kas-tanggal"
                    type="date"
                    required
                    max={hariIniIso()}
                    value={txTanggal}
                    onChange={(e) => setTxTanggal(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              {tarikTabungan && (
                <p
                  id="kas-saldo"
                  role={lebihSaldo ? 'alert' : 'status'}
                  className={`rounded-xl px-3 py-1.5 font-bold ${lebihSaldo ? 'bg-rose-50 text-rose-900' : 'bg-[#f4f1ee] text-slate-700'}`}
                >
                  Saldo tabungan Rp {saldoMurid.toLocaleString('id-ID')}.{lebihSaldo ? ' Penarikan tidak boleh melebihi saldo.' : ''}
                </p>
              )}

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Keterangan / Keperluan Transaksi *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Iuran kas mingguan / Pembelian spidol"
                  value={txKeterangan}
                  onChange={(e) => setTxKeterangan(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#f1f5f9] border border-[#e5e0da] font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={sibuk}
                  className="px-5 py-2 rounded-xl bg-[#e0f2fe] hover:bg-[#bae6fd] border border-[#e5e0da] shadow-sm font-bold text-slate-950 cursor-pointer disabled:opacity-60"
                >
                  {sibuk ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Formal Printable Document */}
      <PrintableDocument
        type="finance"
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        activeClass={activeClass}
        teacher={teacher}
        schoolName={schoolName}
        printConfig={printConfig}
        students={students}
        financeTransactions={finances}
      />
    </div>
  );
};
