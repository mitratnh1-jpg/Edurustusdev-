import React, { useState } from 'react';
import { X, Edit2, Calendar, Clock, BookOpen, Layers, Save, RotateCcw, Trash2, CheckCircle2 } from 'lucide-react';
import { AttendanceSession } from '../../types';
import { JamPelajaranField } from '../common/JamPelajaranField';
import { tglPanjang } from '../../../lib/tanggal';
import { useSimpanForm } from '../../hooks/useSimpanForm';
import { NomorKembar } from './NomorKembar';

interface EditSessionModalProps {
  session: AttendanceSession;
  sessions: AttendanceSession[];
  onClose: () => void;
  onSubmit: (updated: AttendanceSession) => unknown;
  onDeleteSession?: (sessionId: string) => unknown;
}

/** Edit manual sesi absen yang sudah diinput; state formulir diisi dari sesi saat modal dipasang. */
export const EditSessionModal: React.FC<EditSessionModalProps> = ({
  session: activeSession,
  sessions,
  onClose,
  onSubmit,
  onDeleteSession,
}) => {
  const { sibuk, simpan } = useSimpanForm(onClose);
  const [editPertemuan, setEditPertemuan] = useState<number>(activeSession.pertemuanKe);
  const [editTanggal, setEditTanggal] = useState<string>(activeSession.tanggal);
  const [editMapel, setEditMapel] = useState<string>(activeSession.mapel);
  const [editJam, setEditJam] = useState<string>(activeSession.jamPelajaran || '');
  const [editMateri, setEditMateri] = useState<string>(activeSession.materi || '');
  const [editKegiatan, setEditKegiatan] = useState<string>(activeSession.kegiatan || '');
  const [editCatatan, setEditCatatan] = useState<string>(activeSession.catatan || '');

  const handleSubmitEditSession = (e: React.FormEvent) => {
    e.preventDefault();
    void simpan(() => onSubmit({
      ...activeSession,
      pertemuanKe: editPertemuan,
      tanggal: editTanggal,
      mapel: editMapel,
      jamPelajaran: editJam,
      materi: editMateri.trim(),
      kegiatan: editKegiatan.trim(),
      catatan:
        editMateri.trim() && editKegiatan.trim()
          ? `${editMateri.trim()} — ${editKegiatan.trim()}`
          : editMateri.trim() || editCatatan,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="sesi-ubah-judul">
      <div className="w-full max-w-lg bg-white border border-[#e5e0da] rounded-2xl p-6 shadow-xl relative animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-[#e0f2fe] border border-[#e5e0da] text-sky-950">
              <Edit2 className="w-4 h-4" />
            </div>
            <div>
              <h3 id="sesi-ubah-judul" className="text-base font-bold text-slate-900">
                Edit Manual Sesi Absen & Agenda Mengajar
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Edit data pertemuan yang sudah diinput & perbarui otomatis ke Agenda Mengajar
              </p>
            </div>
          </div>
          <button
            onClick={() => onClose()}
            type="button"
            aria-label="Tutup"
            className="p-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmitEditSession} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Pertemuan Ke- *
              </label>
              <input
                type="number"
                min={1}
                required
                value={editPertemuan}
                onChange={(e) => setEditPertemuan(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono font-bold focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Tanggal Pertemuan *
              </label>
              <input
                type="date"
                required
                value={editTanggal}
                onChange={(e) => setEditTanggal(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono font-bold focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Mata Pelajaran
              </label>
              <input
                type="text"
                required
                value={editMapel}
                onChange={(e) => setEditMapel(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
              />
            </div>

            <JamPelajaranField
              label="Jam Tatap Muka"
              value={editJam}
              onChange={setEditJam}
            />
          </div>

          <NomorKembar sessions={sessions} pertemuanKe={editPertemuan} mapel={editMapel} kecuali={activeSession.id} />

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Materi yang Diajarkan *
            </label>
            <input
              type="text"
              required
              value={editMateri}
              onChange={(e) => setEditMateri(e.target.value)}
              className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
              placeholder="Uraikan materi pembelajaran..."
            />
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Kegiatan Pembelajaran
            </label>
            <textarea
              rows={2}
              value={editKegiatan}
              onChange={(e) => setEditKegiatan(e.target.value)}
              className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] focus:bg-white focus:outline-none resize-none font-medium"
              placeholder="Contoh: Penjelasan singkat, diskusi kelompok, lalu latihan soal"
            />
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            {onDeleteSession && (
              <button
                type="button"
                disabled={sibuk}
                onClick={() => {
                  if (
                    window.confirm(
                      `Hapus sesi pertemuan Ke-${activeSession.pertemuanKe} (${tglPanjang(activeSession.tanggal)}) beserta presensinya? Agenda otomatisnya ikut dihapus, agenda yang Anda tulis sendiri tetap.`
                    )
                  ) {
                    void simpan(() => onDeleteSession(activeSession.id));
                  }
                }}
                className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-60 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Sesi</span>
              </button>
            )}

            <div className="flex gap-2 ml-auto">
              <button
                type="button"
                onClick={() => onClose()}
                className="px-4 py-2 rounded-xl bg-[#f1f5f9] border border-[#e5e0da] font-bold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sibuk}
                className="px-5 py-2 rounded-xl bg-[#e0f2fe] hover:bg-[#bae6fd] border border-[#e5e0da] shadow-sm font-bold text-slate-950 cursor-pointer disabled:opacity-60 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-slate-900" />
                <span>{sibuk ? 'Menyimpan...' : 'Simpan & Sinkronkan'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
