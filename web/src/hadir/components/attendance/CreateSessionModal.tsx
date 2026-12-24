import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Calendar, Clock, BookOpen, Layers, Flame } from 'lucide-react';
import { AttendanceSession, ClassRoom, NewSessionInput } from '../../types';
import { JamPelajaranField } from '../common/JamPelajaranField';
import { formatJamPreset, getJamPresets } from '../../utils/jamPresets';
import { hariIniIso } from '../../../lib/tanggal';
import { HARI, rentang, saranUntuk } from '../../../lib/jadwal';
import { useJadwal } from '../../hooks/useJadwal';
import { useSimpanForm } from '../../hooks/useSimpanForm';
import { NomorKembar } from './NomorKembar';

interface CreateSessionModalProps {
  activeClass: ClassRoom;
  nextSessionNumber: number;
  sessions: AttendanceSession[];
  onClose: () => void;
  onSubmit: (data: NewSessionInput) => unknown;
  awal?: { mapel: string; jam: string } | null;
}

/** Formulir "Buat Sesi Absen Baru"; state formulir lokal, di-reset tiap modal dibuka (dipasang ulang). */
export const CreateSessionModal: React.FC<CreateSessionModalProps> = ({
  activeClass,
  nextSessionNumber,
  sessions,
  onClose,
  onSubmit,
  awal,
}) => {
  const { sibuk, simpan } = useSimpanForm(onClose);
  const [createPertemuan, setCreatePertemuan] = useState<number>(nextSessionNumber);
  const [createTanggal, setCreateTanggal] = useState<string>(hariIniIso());
  const [createMapel, setCreateMapel] = useState<string>(awal?.mapel || activeClass.mapel || '');
  const [createJam, setCreateJam] = useState<string>(
    () => awal?.jam || (getJamPresets()[0] && formatJamPreset(getJamPresets()[0])) || ''
  );
  const { jadwal } = useJadwal();
  const disentuh = useRef(!!awal);
  const saran = useMemo(
    () => saranUntuk(jadwal, { id: activeClass.id, nama: activeClass.nama, mapel: activeClass.mapel }, createTanggal, getJamPresets()),
    [jadwal, activeClass.id, activeClass.nama, activeClass.mapel, createTanggal]
  );
  useEffect(() => {
    if (disentuh.current || !saran) return;
    setCreateMapel(saran.mapel);
    setCreateJam(saran.jam);
  }, [saran]);
  const [createMateri, setCreateMateri] = useState<string>('');
  const [createKegiatan, setCreateKegiatan] = useState<string>('');
  const [createStartMode, setCreateStartMode] = useState<'empty' | 'all_hadir'>('empty');

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    void simpan(() => onSubmit({
      pertemuanKe: createPertemuan,
      tanggal: createTanggal,
      mapel: createMapel,
      materi: createMateri.trim(),
      kegiatan: createKegiatan.trim(),
      jamPelajaran: createJam.trim(),
      setAllHadir: createStartMode === 'all_hadir',
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="sesi-baru-judul">
      <div className="w-full max-w-lg bg-white border border-[#e5e0da] rounded-2xl p-6 shadow-xl relative animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-[#ede9fe] border border-[#e5e0da] text-indigo-950">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 id="sesi-baru-judul" className="text-base font-bold text-slate-900">
                Buat Sesi Absen Baru & Agenda Mengajar
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Otomatis sinkron ke Agenda Mengajar termasuk materi, kegiatan, dan kehadiran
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

        <form onSubmit={handleSubmitCreate} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Pertemuan Ke- *
              </label>
              <input
                type="number"
                min={1}
                required
                value={createPertemuan}
                onChange={(e) => setCreatePertemuan(parseInt(e.target.value) || 1)}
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
                value={createTanggal}
                onChange={(e) => setCreateTanggal(e.target.value)}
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
                value={createMapel}
                onChange={(e) => { disentuh.current = true; setCreateMapel(e.target.value); }}
                className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none"
              />
            </div>

            <JamPelajaranField
              label="Jam Tatap Muka"
              required
              value={createJam}
              onChange={(v) => { disentuh.current = true; setCreateJam(v); }}
            />
          </div>
          <NomorKembar sessions={sessions} pertemuanKe={createPertemuan} mapel={createMapel} />
          {saran && (
            <p className="text-[11px] font-bold text-sky-900 bg-[#e0f2fe] border border-[#e5e0da] rounded-xl px-3 py-1.5" role="status">
              Sesuai jadwal mengajar: {HARI[saran.jadwal.hari]} {rentang(saran.jadwal)}{saran.jadwal.ruang ? `, ${saran.jadwal.ruang}` : ''}
            </p>
          )}

          {/* Materi yang Diajarkan */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-800">
                Materi yang Diajarkan *
              </label>
              <span className="text-[10px] font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                Masuk Agenda Mengajar
              </span>
            </div>
            <input
              type="text"
              required
              value={createMateri}
              onChange={(e) => setCreateMateri(e.target.value)}
              className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold focus:bg-white focus:outline-none placeholder:text-slate-400"
              placeholder="Contoh: Teks prosedur, bagian 2"
            />
          </div>

          {/* Kegiatan Pembelajaran */}
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Kegiatan Pembelajaran *
            </label>
            <textarea
              rows={2}
              required
              value={createKegiatan}
              onChange={(e) => setCreateKegiatan(e.target.value)}
              className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] focus:bg-white focus:outline-none resize-none font-medium placeholder:text-slate-400"
              placeholder="Contoh: Penjelasan singkat, diskusi kelompok, lalu latihan soal"
            />
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[10px] text-slate-500 font-bold">Contoh Cepat:</span>
              <button
                type="button"
                onClick={() =>
                  setCreateKegiatan(
                    'Demonstrasi guru, lalu praktik kelompok'
                  )
                }
                className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-lg border border-slate-300 font-medium"
              >
                Demonstrasi & Praktik
              </button>
              <button
                type="button"
                onClick={() =>
                  setCreateKegiatan(
                    'Diskusi kelompok, presentasi, lalu asesmen formatif'
                  )
                }
                className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-lg border border-slate-300 font-medium"
              >
                Diskusi & Presentasi
              </button>
            </div>
          </div>

          {/* Status Kehadiran Awal */}
          <div className="bg-[#f4f1ee] p-3 rounded-2xl border border-[#e5e0da]">
            <label className="block font-bold text-slate-800 mb-1.5">
              Pengaturan Awal Status Presensi:
            </label>
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                <input
                  type="radio"
                  name="startMode"
                  value="empty"
                  checked={createStartMode === 'empty'}
                  onChange={() => setCreateStartMode('empty')}
                  className="accent-emerald-700"
                />
                <span>
                  Kosong dulu, diisi nanti
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                <input
                  type="radio"
                  name="startMode"
                  value="all_hadir"
                  checked={createStartMode === 'all_hadir'}
                  onChange={() => setCreateStartMode('all_hadir')}
                  className="accent-emerald-700"
                />
                <span>Semua Hadir Langsung (Otomatis 100% Hadir)</span>
              </label>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end gap-2">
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
              <Flame className="w-4 h-4 text-slate-900" />
              <span>{sibuk ? 'Menyimpan...' : 'Buat & Sinkronkan ke Agenda'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
