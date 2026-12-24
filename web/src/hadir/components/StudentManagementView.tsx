import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Plus,
  FileSpreadsheet,
  Search,
  Edit2,
  Trash2,
  MessageCircle,
  X,
  CheckCircle2,
  Flame,
  ClipboardPaste,
} from 'lucide-react';
import { PRI, SEC } from './common/btn';
import { Student, ClassRoom } from '../types';
import { StudentImportModal } from './StudentImportModal';
import type { BarisImpor } from '../utils/imporMurid';
import { useUnduhExcel } from '../hooks/useUnduhExcel';
import { useSimpanForm } from '../hooks/useSimpanForm';
import { lebarKolom, type Sel } from '../utils/unduhExcel';

interface StudentManagementViewProps {
  activeClass?: ClassRoom | null;
  students: Student[];
  onAddStudent: (student: Omit<Student, 'id' | 'noUrut'>) => unknown;
  onEditStudent: (student: Student) => unknown;
  onDeleteStudent: (id: string) => void;
  onSaveToCloud?: () => void;
  onOpenClassManagement?: () => void;
  schoolName: string;
  onAddStudentsBatch?: (
    newStudents: BarisImpor[],
    mode: 'append' | 'replace'
  ) => unknown;
}

export const StudentManagementView: React.FC<StudentManagementViewProps> = ({
  activeClass,
  students,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenClassManagement,
  schoolName,
  onAddStudentsBatch,
}) => {
  const unduh = useUnduhExcel();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'no' | 'az' | 'za'>('no');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { sibuk, simpan } = useSimpanForm(() => setIsModalOpen(false));
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form states
  const [formNisn, setFormNisn] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formGender, setFormGender] = useState<'L' | 'P'>('L');
  const [formKontak, setFormKontak] = useState('');
  const [formCatatan, setFormCatatan] = useState('');

  // Class-specific students (strictly filtered by activeClass.id)
  const classStudents = useMemo(() => {
    if (!activeClass) return [];
    return students.filter((s) => s.classId === activeClass.id);
  }, [students, activeClass?.id]);

  // Gender counters
  const genderStats = useMemo(() => {
    let l = 0;
    let p = 0;
    classStudents.forEach((s) => {
      if (s.gender === 'L') l++;
      else p++;
    });
    return { l, p, total: classStudents.length };
  }, [classStudents]);

  // Filtered & sorted students
  const filteredStudents = useMemo(() => {
    let list = [...classStudents];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((s) => s.nama.toLowerCase().includes(q) || s.nisn.includes(q));
    }
    if (sortMode === 'az') {
      list.sort((a, b) => a.nama.localeCompare(b.nama));
    } else if (sortMode === 'za') {
      list.sort((a, b) => b.nama.localeCompare(a.nama));
    } else {
      list.sort((a, b) => a.noUrut - b.noUrut);
    }
    return list;
  }, [classStudents, searchQuery, sortMode]);

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormNisn('');
    setFormNama('');
    setFormGender('L');
    setFormKontak('');
    setFormCatatan('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: Student) => {
    setEditingStudent(s);
    setFormNisn(s.nisn);
    setFormNama(s.nama);
    setFormGender(s.gender);
    setFormKontak(s.kontakOrtu);
    setFormCatatan(s.catatan || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !formNama.trim()) return;

    const isi = {
      nisn: formNisn.trim(),
      nama: formNama.trim(),
      gender: formGender,
      kontakOrtu: formKontak.trim(),
      catatan: formCatatan.trim(),
    };
    void simpan(() =>
      editingStudent ? onEditStudent({ ...editingStudent, ...isi }) : onAddStudent({ ...isi, classId: activeClass.id })
    );
  };

  const handleExportExcel = () => {
    const baris: Sel[][] = [
      ['NO', 'NISN', 'NAMA LENGKAP', 'L/P', 'KONTAK ORTU', 'CATATAN'],
      ...filteredStudents.map((s, idx): Sel[] => [idx + 1, s.nisn || '', s.nama, s.gender, s.kontakOrtu || '', s.catatan || '']),
    ];
    unduh(`Data_Murid_${activeClass?.nama || 'Kelas'}`, [{ nama: 'Data Murid', baris, lebar: lebarKolom(baris) }]);
  };

  if (!activeClass) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto my-6">
        <div className="w-14 h-14 rounded-2xl bg-[#0369a1] border border-[#e5e0da] shadow-sm mx-auto flex items-center justify-center mb-3 text-white">
          <Users className="w-7 h-7 text-slate-950" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">Belum Ada Rombel / Kelas Aktif</h3>
        <p className="text-xs font-bold text-slate-600 mb-4">
          Silakan buat atau pilih rombel kelas terlebih dahulu untuk mengelola data murid.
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
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-600 mb-1">{activeClass.nama} · {schoolName}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Murid</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{genderStats.total} murid ({genderStats.l} laki-laki, {genderStats.p} perempuan). Daftar ini dipakai di semua modul.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleOpenAdd} className={PRI}><UserPlus className="w-4 h-4" aria-hidden="true" />Tambah murid</button>
            <button type="button" onClick={() => setIsImportModalOpen(true)} className={SEC} title="Impor dari Excel atau tempel tabel"><ClipboardPaste className="w-4 h-4" aria-hidden="true" />Impor</button>
            <button type="button" onClick={handleExportExcel} className={SEC}><FileSpreadsheet className="w-4 h-4" aria-hidden="true" />Excel</button>
          </div>
        </div>
      </div>

      {/* Main Table: Data Murid */}
      <div className="bg-white border border-[#e5e0da] rounded-2xl shadow-sm overflow-hidden">
        {/* Table Top Controls */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama murid atau NISN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-2xl bg-[#f4f1ee] border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:bg-white "
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-600 hidden sm:inline">
              Menampilkan {filteredStudents.length} dari {students.length} murid
            </span>
            <div className="flex items-center bg-white p-1 rounded-2xl border border-[#e5e0da] shadow-sm shrink-0 gap-1">
              <button
                onClick={() => setSortMode('no')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'no' ? 'bg-[#dcfce7] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                No Urut
              </button>
              <button
                onClick={() => setSortMode('az')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'az' ? 'bg-[#e0f2fe] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A-Z
              </button>
              <button
                onClick={() => setSortMode('za')}
                className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  sortMode === 'za' ? 'bg-[#ede9fe] text-slate-900 border border-[#e5e0da]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Z-A
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f4f1ee] text-slate-900 font-bold text-[11px] tracking-wider uppercase border-b border-[#e5e0da]">
                <th className="py-3 px-3 w-12 text-center">NO</th>
                <th className="py-3 px-4 w-32">NISN</th>
                <th className="py-3 px-4 min-w-[200px]">NAMA LENGKAP</th>
                <th className="py-3 px-3 w-16 text-center">L/P</th>
                <th className="py-3 px-4 min-w-[150px]">KONTAK WALI MURID</th>
                <th className="py-3 px-4 min-w-[220px]">CATATAN KHUSUS</th>
                <th className="py-3 px-4 w-28 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-600 font-bold bg-[#f4f1ee]/30">
                    <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-700 font-bold">
                      {searchQuery ? 'Tidak ada murid yang sesuai pencarian' : 'Belum Ada Murid Terdaftar di Kelas Ini'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      {searchQuery
                        ? 'Coba kata kunci pencarian lain'
                        : 'Klik "+ Tambah Murid" atau "Impor Excel / CSV" untuk mendaftarkan murid.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-[#f4f1ee]/60 transition-colors">
                    <td className="py-3 px-3 text-center text-slate-600 font-mono font-bold">
                      {student.noUrut || idx + 1}
                    </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-600">
                    {student.nisn || <span className="text-[11px] font-sans text-amber-900">Belum diisi</span>}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {student.nama}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-block w-6 h-6 rounded-xl bg-[#f4f1ee] text-slate-900 font-bold text-xs leading-6 text-center border border-[#e5e0da] shadow-sm">
                      {student.gender}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-mono font-medium">
                    {student.kontakOrtu || '-'}
                  </td>
                  <td className="py-3 px-4 text-slate-600 italic">
                    {student.catatan || 'Tidak ada catatan'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(student)}
                        className="p-1.5 rounded-xl bg-[#e0f2fe] hover:bg-[#bae6fd] text-sky-950 border border-[#e5e0da] shadow-sm transition-all cursor-pointer"
                        title="Edit Data Murid"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `Hapus murid "${student.nama}" (Nomor Absen ${student.noUrut || idx + 1})? Nomor absen setelahnya akan otomatis diganti berurutan (misalnya nomor 17 menjadi 16).`
                            )
                          ) {
                            onDeleteStudent(student.id);
                          }
                        }}
                        className="p-1.5 rounded-xl bg-[#fee2e2] hover:bg-[#fca5a5] text-rose-950 border border-[#e5e0da] shadow-sm transition-all cursor-pointer"
                        title="Hapus Murid (Nomor Absen Otomatis Diganti)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="murid-judul">
          <div className="w-full max-w-md bg-white border border-[#e5e0da] rounded-2xl p-6 shadow-xl relative animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 id="murid-judul" className="text-base font-bold text-slate-900">
                {editingStudent ? 'Edit Data Murid' : 'Tambah Murid Baru'}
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
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  NISN (boleh menyusul)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern={editingStudent && formNisn === editingStudent.nisn ? undefined : '[0-9]{8,12}'}
                  title="8 sampai 12 angka"
                  placeholder="10 angka dari data sekolah"
                  value={formNisn}
                  onChange={(e) => setFormNisn(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono font-bold focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Nama Lengkap Murid *
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    No. WhatsApp Wali
                  </label>
                  <input
                    type="text"
                    value={formKontak}
                    onChange={(e) => setFormKontak(e.target.value)}
                    className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono font-bold focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Catatan Murid
                </label>
                <textarea
                  rows={2}
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] focus:bg-white focus:outline-none resize-none font-medium"
                  placeholder="Catatan prestasi, kondisi khusus, dll."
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
                  {sibuk ? 'Menyimpan...' : editingStudent ? 'Simpan Perubahan' : 'Tambahkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Import Modal (Excel & Copas Langsung) */}
      <StudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        activeClass={activeClass}
        existing={classStudents}
        onImportStudents={(newStudents, mode) => onAddStudentsBatch?.(newStudents, mode)}
      />
    </div>
  );
};
