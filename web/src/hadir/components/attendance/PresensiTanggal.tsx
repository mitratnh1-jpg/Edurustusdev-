import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, FileSpreadsheet, Printer, Trash2 } from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  ClassRoom,
  Jalur,
  NewSessionInput,
  PrintConfig,
  Student,
  TeacherProfile,
} from '../../types';
import { hariIniIso, tglPanjang } from '../../../lib/tanggal';
import { infoJalur } from '../../utils/jalur';
import { useUnduhExcel } from '../../hooks/useUnduhExcel';
import { DANGER, SEC } from '../common/btn';
import { PrintableDocument } from '../PrintableDocument';
import { AttendanceSummaryCards } from './AttendanceSummaryCards';
import { computeAttendanceMetrics } from './attendanceMetrics';
import { buildAttendanceSheets, buildWhatsAppReport } from './attendanceReports';
import { PekanAbsen } from './PekanAbsen';
import { StudentAttendanceTable, type SortMode } from './StudentAttendanceTable';

interface Props {
  jalur: Jalur;
  activeClass: ClassRoom;
  students: Student[];
  sessions: AttendanceSession[];
  session: AttendanceSession | null;
  attendanceRecords: AttendanceRecord[];
  tanggal: string;
  onTanggal: (t: string) => void;
  onMulai: (data: NewSessionInput) => Promise<boolean>;
  onUbahSesi: (s: AttendanceSession) => Promise<boolean>;
  onHapusSesi: (id: string) => Promise<boolean>;
  onUpdateRecord: (studentId: string, status: AttendanceStatus, keterangan?: string) => void;
  onOpenWhatsAppModal: (s?: Student) => void;
  schoolName: string;
  teacher: TeacherProfile;
  printConfig: PrintConfig;
}

const ISIAN = 'mt-1 w-full px-3 py-2 rounded-xl border border-[#e5e0da] bg-white text-[16px] sm:text-sm font-medium text-slate-900';

export const PresensiTanggal: React.FC<Props> = ({
  jalur, activeClass, students, sessions, session, attendanceRecords, tanggal, onTanggal, onMulai, onUbahSesi,
  onHapusSesi, onUpdateRecord, onOpenWhatsAppModal, schoolName, teacher, printConfig,
}) => {
  const info = infoJalur(jalur);
  const unduh = useUnduhExcel();
  const [cari, setCari] = useState('');
  const [urut, setUrut] = useState<SortMode>('no');
  const [cetak, setCetak] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [kegiatan, setKegiatan] = useState('');
  useEffect(() => setKegiatan(session?.materi || ''), [session?.id, session?.materi, tanggal]);

  const terisi = useMemo(() => new Set(sessions.map((s) => s.tanggal.slice(0, 10))), [sessions]);
  const peta = useMemo(
    () => new Map(session ? attendanceRecords.filter((r) => r.sessionId === session.id).map((r) => [r.studentId, r]) : []),
    [attendanceRecords, session]
  );
  const metrik = useMemo(() => computeAttendanceMetrics(students, peta), [students, peta]);
  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const list = q ? students.filter((s) => s.nama.toLowerCase().includes(q) || s.nisn.includes(q)) : [...students];
    if (urut === 'no') return list.sort((a, b) => a.noUrut - b.noUrut);
    return list.sort((a, b) => (urut === 'az' ? 1 : -1) * a.nama.localeCompare(b.nama));
  }, [students, cari, urut]);

  const jalankan = async (aksi: () => Promise<boolean>) => {
    if (sibuk) return;
    setSibuk(true);
    try { await aksi(); } finally { setSibuk(false); }
  };
  const simpanKegiatan = () => {
    const isi = kegiatan.trim();
    if (session && isi !== (session.materi || '')) void onUbahSesi({ ...session, materi: isi, kegiatan: '', catatan: isi });
  };
  const hapus = () => {
    if (session && window.confirm(`Hapus ${info.judul.toLowerCase()} ${tglPanjang(tanggal, true)}? Catatan sakit, izin, alpa, dan dispensasi hari itu ikut terhapus.`))
      void jalankan(() => onHapusSesi(session.id));
  };
  const kirimWa = () => {
    const teks = buildWhatsAppReport({ schoolName, activeClass, activeSession: session, classStudents: students, recordsMap: peta, metrics: metrik });
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(teks)}`, '_blank', 'noopener,noreferrer');
  };
  const excel = () => {
    if (session) unduh(`${info.judul.replace(' ', '_')}_${activeClass.nama}_${tanggal}`, buildAttendanceSheets({ schoolName, activeClass, session, students, recordsMap: peta, metrics: metrik }));
  };
  const isianKegiatan = (
    <label className="block text-left text-xs font-bold text-slate-800">
      Kegiatan BK (boleh dikosongkan)
      <input type="text" maxLength={300} value={kegiatan} onChange={(e) => setKegiatan(e.target.value)} onBlur={simpanKegiatan} placeholder="Contoh: Konseling kelompok" className={ISIAN} />
      <span className="block mt-1 font-medium text-slate-600">Tulis nama kegiatannya saja, jangan masalah pribadi murid.</span>
    </label>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#e5e0da] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-600 mb-1">{activeClass.nama} · {activeClass.tahunAjaran} ({activeClass.semester})</p>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{info.judul}</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{tglPanjang(tanggal, true)} · {students.length} murid</p>
          </div>
          {session && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={excel} className={SEC}><FileSpreadsheet className="w-4 h-4" aria-hidden="true" />Excel</button>
              <button type="button" onClick={() => setCetak(true)} className={SEC}><Printer className="w-4 h-4" aria-hidden="true" />Cetak</button>
            </div>
          )}
        </div>
        <PekanAbsen tanggal={tanggal} hariIni={hariIniIso()} terisi={terisi} onPilih={onTanggal} />
      </div>

      {!session ? (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#e5e0da] shadow-sm text-center max-w-xl mx-auto">
          <h2 className="text-base font-bold text-slate-900">{tglPanjang(tanggal, true)} belum diabsen</h2>
          {students.length ? (
            <>
              <p className="text-sm text-slate-600 mt-1 mb-4">{students.length} murid langsung ditandai hadir. Setelah itu, ketuk S, I, A, atau D hanya untuk yang tidak masuk.</p>
              {jalur === 'bk' && <div className="mb-4">{isianKegiatan}</div>}
              <button
                type="button"
                disabled={sibuk}
                onClick={() => void jalankan(() => onMulai({ jalur, tanggal, materi: jalur === 'bk' ? kegiatan.trim() : '' }))}
                className="px-5 py-3 min-h-[44px] rounded-2xl bg-[#0369a1] hover:bg-[#075985] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CalendarCheck className="w-4 h-4" aria-hidden="true" />{sibuk ? 'Membuka…' : 'Mulai absen'}
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-600 mt-1">Belum ada murid di sini. Tambahkan murid di menu Murid{jalur === 'bk' ? ', atau pilih murid yang Anda ampu lewat Atur peran' : ''}.</p>
          )}
        </div>
      ) : (
        <>
          {jalur === 'bk' && <div className="bg-white rounded-2xl p-4 border border-[#e5e0da] shadow-sm">{isianKegiatan}</div>}
          <AttendanceSummaryCards activeSession={session} classStudents={students} metrics={metrik} copyFeedback={false} onCopyReport={kirimWa} />
          <StudentAttendanceTable
            filteredStudents={tampil}
            recordsMap={peta}
            searchQuery={cari}
            onSearchChange={setCari}
            sortMode={urut}
            onSortChange={setUrut}
            onUpdateRecord={onUpdateRecord}
            onOpenWhatsAppModal={onOpenWhatsAppModal}
          />
          <div className="flex justify-end">
            <button type="button" onClick={hapus} disabled={sibuk} className={DANGER}><Trash2 className="w-4 h-4" aria-hidden="true" />Hapus absen tanggal ini</button>
          </div>
          <PrintableDocument
            type="attendance"
            isOpen={cetak}
            onClose={() => setCetak(false)}
            activeClass={activeClass}
            teacher={teacher}
            schoolName={schoolName}
            printConfig={printConfig}
            session={session}
            sessions={sessions}
            students={students}
            attendanceRecords={attendanceRecords}
          />
        </>
      )}
    </div>
  );
};
