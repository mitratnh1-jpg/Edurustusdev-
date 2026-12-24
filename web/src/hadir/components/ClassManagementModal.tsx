import React, { useEffect, useState } from 'react';
import {
  X,
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Calendar,
  Layers,
} from 'lucide-react';
import { ClassRoom } from '../types';
import { TINGKAT_GROUPS, isKnownTingkat, isSekolahDasar } from '../utils/fase';
import type { IsiKelas } from '../services/classService';
import { useSimpanForm } from '../hooks/useSimpanForm';
import { kkmSah } from '../utils/kkm';

const rapi = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase();

interface ClassManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  classes: ClassRoom[];
  activeClass?: ClassRoom | null;
  onSelectClass: (cls: ClassRoom) => void;
  onAddClass: (newClass: Omit<ClassRoom, 'id'>) => unknown;
  onEditClass: (updatedClass: ClassRoom) => unknown;
  onDeleteClass: (classId: string) => unknown;
  onHitungIsi: (classId: string) => Promise<IsiKelas>;
  startAdd?: boolean;
}

export const ClassManagementModal: React.FC<ClassManagementModalProps> = ({
  isOpen,
  onClose,
  classes,
  activeClass,
  onSelectClass,
  onAddClass,
  onEditClass,
  onDeleteClass,
  onHitungIsi,
  startAdd,
}) => {
  const [viewState, setViewState] = useState<'list' | 'add' | 'edit'>('list');
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isiKelas, setIsiKelas] = useState<IsiKelas | null>(null);
  const [isiGagal, setIsiGagal] = useState(false);
  const [ketikNama, setKetikNama] = useState('');
  const [gandaDisetujui, setGandaDisetujui] = useState(false);

  // Form States
  const [formNama, setFormNama] = useState('');
  const [formTingkat, setFormTingkat] = useState('10');
  const [formJurusan, setFormJurusan] = useState('');
  const [formMapel, setFormMapel] = useState('');
  const [formTahunAjaran, setFormTahunAjaran] = useState('');
  const [formSemester, setFormSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [formKkm, setFormKkm] = useState('');
  const [formFormatifCount, setFormFormatifCount] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { sibuk, simpan } = useSimpanForm(() => {
    if (deleteConfirmId) {
      setDeleteConfirmId(null);
      return;
    }
    setViewState('list');
    if (viewState === 'add') onClose();
  });

  const resetForm = () => {
    setDeleteConfirmId(null);
    setFormNama('');
    setFormTingkat('10');
    setFormJurusan('');
    setFormMapel('');
    setFormTahunAjaran('');
    setFormSemester('Ganjil');
    setFormKkm('');
    setFormFormatifCount('');
    setErrorMsg(null);
    setGandaDisetujui(false);
  };

  const mulaiHapus = (clsId: string) => {
    setDeleteConfirmId(clsId);
    setKetikNama('');
    setIsiKelas(null);
    setIsiGagal(false);
    onHitungIsi(clsId).then(setIsiKelas, () => setIsiGagal(true));
  };

  const kelasKembar = classes.find(
    (c) =>
      c.id !== (viewState === 'edit' ? editingClass?.id : '') &&
      rapi(formNama) !== '' &&
      rapi(c.nama) === rapi(formNama) &&
      rapi(c.mapel) === rapi(formMapel) &&
      rapi(c.tahunAjaran || '') === rapi(formTahunAjaran) &&
      c.semester === formSemester
  );

  const handleOpenAdd = () => {
    resetForm();
    setViewState('add');
  };

  const handleOpenEdit = (cls: ClassRoom) => {
    setDeleteConfirmId(null);
    setEditingClass(cls);
    setGandaDisetujui(false);
    setFormNama(cls.nama);
    setFormTingkat(cls.tingkat || '10');
    setFormJurusan(cls.jurusan || '');
    setFormMapel(cls.mapel);
    setFormTahunAjaran(cls.tahunAjaran);
    setFormSemester(cls.semester);
    setFormKkm(String(cls.kkm || 75));
    setFormFormatifCount(String(cls.formatifCount || 5));
    setErrorMsg(null);
    setViewState('edit');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) {
      setErrorMsg('Nama rombel/kelas wajib diisi.');
      return;
    }
    if (!formMapel.trim()) {
      setErrorMsg('Mata pelajaran wajib diisi.');
      return;
    }

    const kolom = Number(formFormatifCount || 5);
    if (formKkm.trim() && !kkmSah(formKkm)) {
      setErrorMsg('KKM diisi angka bulat 1 sampai 100.');
      return;
    }
    if (!Number.isInteger(kolom) || kolom < 1 || kolom > 15) {
      setErrorMsg('Jumlah kolom formatif diisi 1 sampai 15.');
      return;
    }
    setErrorMsg(null);

    if (kelasKembar && !gandaDisetujui) {
      setErrorMsg(`Kelas ${kelasKembar.nama} untuk mapel, tahun ajaran, dan semester yang sama sudah ada. Tekan simpan sekali lagi bila memang ingin dua kelas yang sama.`);
      setGandaDisetujui(true);
      return;
    }

    if (viewState === 'add') {
      void simpan(() => onAddClass({
        nama: formNama.trim(),
        tingkat: formTingkat.trim(),
        jurusan: isSekolahDasar(formTingkat) ? 'Umum' : formJurusan.trim(),
        mapel: formMapel.trim(),
        tahunAjaran: formTahunAjaran.trim(),
        semester: formSemester,
        kkm: Number(formKkm) || 75,
        formatifCount: kolom,
      }));
    } else if (viewState === 'edit' && editingClass) {
      void simpan(() => onEditClass({
        ...editingClass,
        nama: formNama.trim(),
        tingkat: formTingkat.trim(),
        jurusan: isSekolahDasar(formTingkat) ? 'Umum' : formJurusan.trim(),
        mapel: formMapel.trim(),
        tahunAjaran: formTahunAjaran.trim(),
        semester: formSemester,
        kkm: Number(formKkm) || 75,
        formatifCount: kolom,
      }));
    }
  };

  const handleDelete = (clsId: string) => {
    void simpan(() => onDeleteClass(clsId));
  };

  useEffect(() => { if (isOpen && startAdd) handleOpenAdd(); }, [isOpen, startAdd]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-labelledby="kelas-judul">
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#e5e0da] shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header Modal */}
        <div className="p-4 sm:p-5 bg-white border-b border-[#e5e0da] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#e0f2fe] border border-[#e5e0da] shadow-sm flex items-center justify-center text-sky-950 font-bold shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 id="kelas-judul" className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                {viewState === 'list' && 'Kelola Kelas & Rombel Belajar'}
                {viewState === 'add' && 'Tambah Rombel / Kelas Baru'}
                {viewState === 'edit' && `Edit Rombel ${editingClass?.nama}`}
              </h2>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                {viewState === 'list' && `Tersedia ${classes.length} rombel pembelajaran aktif.`}
                {viewState === 'add' && 'Tambahkan rombel baru beserta mapel dan KKM.'}
                {viewState === 'edit' && 'Perbarui detail nama, mapel, atau standar KKM kelas ini.'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-red-600 hover:bg-red-700 border border-[#e5e0da] shadow-sm text-white transition-all cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-[#fee2e2] border border-[#e5e0da] shadow-sm flex items-center gap-2 text-xs font-bold text-rose-950">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {viewState === 'list' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">
                  Daftar Rombel ({classes.length})
                </span>
                <button
                  onClick={handleOpenAdd}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Rombel Baru</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {classes.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-2xl border border-[#e5e0da] shadow-sm">
                    <GraduationCap className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <p className="font-bold text-slate-800 text-sm">Belum Ada Rombel Terdaftar</p>
                    <p className="text-xs text-slate-500 font-medium mt-1 mb-4">
                      Buat rombel kelas pertama Anda untuk memulai presensi dan buku penilaian.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenAdd}
                      className="px-4 py-2 rounded-xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Buat Rombel Pertama</span>
                    </button>
                  </div>
                ) : (
                  classes.map((cls) => {
                    const isActive = cls.id === activeClass?.id;
                    const isConfirmingDelete = deleteConfirmId === cls.id;

                    return (
                      <div
                        key={cls.id}
                        className={`p-3.5 rounded-2xl border border-[#e5e0da] transition-all flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 ${
                          isActive
                            ? 'bg-[#dcfce7] shadow-sm'
                            : 'bg-white hover:bg-[#f4f1ee] shadow-sm'
                        }`}
                      >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border border-[#e5e0da] flex items-center justify-center font-bold text-xs shrink-0 ${
                            isActive ? 'bg-white text-slate-900' : 'bg-[#e0f2fe] text-sky-950'
                          }`}
                        >
                          {cls.tingkat || '10'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">{cls.nama}</span>
                            {isActive && (
                              <span className="text-[10px] font-mono font-bold bg-emerald-800 text-white px-2 py-0.2 rounded-full">
                                AKTIF
                              </span>
                            )}
                            <span className="text-[10px] font-mono bg-white border border-[#e5e0da] px-1.5 py-0.2 rounded font-bold text-slate-700">
                              KKM: {cls.kkm}
                            </span>
                            <span className="text-[10px] font-mono bg-[#fef9c3] border border-[#e5e0da] px-1.5 py-0.2 rounded font-bold text-amber-950">
                              {cls.formatifCount || 5} TP
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">
                            📚 {cls.mapel} • TA {cls.tahunAjaran} ({cls.semester})
                          </p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {!isActive && (
                          <button
                            onClick={() => {
                              onSelectClass(cls);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-[#e5e0da] text-xs font-bold text-slate-900 cursor-pointer shadow-sm"
                          >
                            Pilih Kelas
                          </button>
                        )}

                        <button
                          onClick={() => handleOpenEdit(cls)}
                          className="p-1.5 rounded-xl bg-[#e0f2fe] hover:bg-[#bae6fd] border border-[#e5e0da] text-sky-950 cursor-pointer shadow-sm"
                          title="Edit Kelas"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {!isConfirmingDelete && (
                          <button
                            onClick={() => {
                              if (classes.length <= 1) {
                                alert('Minimal harus ada 1 kelas terdaftar.');
                                return;
                              }
                              mulaiHapus(cls.id);
                            }}
                            className="p-1.5 rounded-xl bg-[#fee2e2] hover:bg-[#fca5a5] border border-[#e5e0da] text-rose-950 cursor-pointer shadow-sm"
                            title="Hapus Kelas"
                            aria-label={`Hapus kelas ${cls.nama}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {isConfirmingDelete && (
                        <div className="basis-full w-full rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-950 space-y-2">
                          {isiKelas ? (
                            <p className="font-bold break-words">
                              Menghapus kelas {cls.nama} juga menghapus {isiKelas.murid} murid, {isiKelas.pertemuan} pertemuan, {isiKelas.presensi} presensi, {isiKelas.nilai} baris nilai, {isiKelas.kas} transaksi kas dan tabungan, {isiKelas.jurnal} jurnal, dan {isiKelas.jadwal} jadwal. Data tidak bisa dikembalikan. Unduh arsip dari menu bila masih diperlukan.
                            </p>
                          ) : isiGagal ? (
                            <p role="alert" className="font-bold">Isi kelas belum bisa dihitung. Periksa sambungan, lalu coba lagi.</p>
                          ) : (
                            <p role="status">Menghitung isi kelas.</p>
                          )}
                          {isiKelas && (
                            <label className="block font-bold">
                              Ketik {cls.nama} untuk menghapus
                              <input
                                value={ketikNama}
                                onChange={(e) => setKetikNama(e.target.value)}
                                autoComplete="off"
                                className="mt-1 w-full px-3 py-2 rounded-xl bg-white border border-rose-300 text-[16px] sm:text-xs font-bold text-slate-900"
                              />
                            </label>
                          )}
                          <div className="flex flex-wrap justify-end gap-2">
                            <button type="button" onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 rounded-xl bg-white border border-[#e5e0da] font-bold text-slate-900 cursor-pointer">Batal</button>
                            {isiGagal ? (
                              <button type="button" onClick={() => mulaiHapus(cls.id)} className="px-3 py-1.5 rounded-xl bg-[#0369a1] text-white font-bold cursor-pointer">Coba lagi</button>
                            ) : (
                              <button
                                type="button"
                                disabled={sibuk || !isiKelas || rapi(ketikNama) !== rapi(cls.nama)}
                                onClick={() => handleDelete(cls.id)}
                                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer disabled:bg-slate-300 disabled:text-slate-700 disabled:cursor-not-allowed"
                              >
                                {sibuk ? 'Menghapus...' : 'Hapus kelas'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }))}
              </div>
            </div>
          )}

          {(viewState === 'add' || viewState === 'edit') && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Nama Rombel / Kelas <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="Contoh: X DKV 1, XI RPL 2, atau 4A"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Tingkat Kelas
                  </label>
                  <select
                    value={formTingkat}
                    onChange={(e) => setFormTingkat(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {!isKnownTingkat(formTingkat) && (
                      <option value={formTingkat}>{formTingkat} (nilai lama)</option>
                    )}
                    {TINGKAT_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Mata Pelajaran <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formMapel}
                    onChange={(e) => setFormMapel(e.target.value)}
                    placeholder="Contoh: Matematika"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    value={formTahunAjaran}
                    onChange={(e) => setFormTahunAjaran(e.target.value)}
                    placeholder="Contoh: 2026/2027"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Semester
                  </label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value as 'Ganjil' | 'Genap')}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    KKM / Kriteria Ketercapaian
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    max="100"
                    value={formKkm}
                    onChange={(e) => setFormKkm(e.target.value)}
                    placeholder="75"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Jumlah Kolom Formatif (TP)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={formFormatifCount}
                    onChange={(e) => setFormFormatifCount(e.target.value)}
                    placeholder="5"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#e5e0da] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setViewState('list')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-[#e5e0da] text-xs font-bold text-slate-800 cursor-pointer"
                >
                  Kembali ke Daftar
                </button>

                <button
                  type="submit"
                  disabled={sibuk}
                  className="disabled:opacity-60 px-5 py-2 rounded-xl bg-[#0369a1] hover:bg-[#075985] border border-[#e5e0da] shadow-sm text-xs font-bold text-white cursor-pointer"
                >
                  {sibuk ? 'Menyimpan...' : viewState === 'add' ? 'Simpan Rombel Baru' : 'Perbarui Kelas'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Modal */}
        <div className="p-3 bg-white border-t border-[#e5e0da] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer shadow-sm"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
