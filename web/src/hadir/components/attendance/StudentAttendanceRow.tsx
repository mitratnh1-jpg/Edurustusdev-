import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AttendanceStatus, Student } from '../../types';

const KETERANGAN_DEBOUNCE_MS = 500;

const OPSI: [AttendanceStatus, string, string][] = [
  ['H', 'Hadir', 'bg-[#0369a1] text-white'],
  ['S', 'Sakit', 'bg-[#fde047] text-amber-950'],
  ['I', 'Izin', 'bg-[#fdba74] text-orange-950'],
  ['A', 'Alfa', 'bg-[#f87171] text-white'],
  ['D', 'Dispensasi', 'bg-[#c084fc] text-white'],
];

interface StudentAttendanceRowProps {
  student: Student;
  displayNo: number;
  status: AttendanceStatus | '';
  keterangan: string;
  onUpdateRecord: (studentId: string, status: AttendanceStatus, keterangan?: string) => void;
  onOpenWhatsAppModal: (student?: Student) => void;
  onDeleteStudent?: (studentId: string) => void;
}

export const StudentAttendanceRow = React.memo(function StudentAttendanceRow({
  student,
  displayNo,
  status: currentStatus,
  keterangan,
  onUpdateRecord,
  onOpenWhatsAppModal,
  onDeleteStudent,
}: StudentAttendanceRowProps) {
  const [currentKet, setCurrentKet] = useState(keterangan);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef({ status: currentStatus, ket: keterangan, onUpdateRecord, id: student.id });
  live.current.status = currentStatus;
  live.current.onUpdateRecord = onUpdateRecord;
  live.current.id = student.id;

  // Sinkronkan dari data hanya bila tidak ada ketikan yang menunggu disimpan.
  useEffect(() => {
    if (timerRef.current === null) {
      setCurrentKet(keterangan);
      live.current.ket = keterangan;
    }
  }, [keterangan]);

  const commit = () => {
    const { status, ket, id, onUpdateRecord: update } = live.current;
    if (status) update(id, status, ket);
  };

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const pickStatus = (next: AttendanceStatus) => {
    clearTimer();
    live.current.onUpdateRecord(live.current.id, next, live.current.ket);
  };

  const handleKetChange = (value: string) => {
    if (!live.current.status) return; // keterangan hanya berlaku setelah status dipilih
    setCurrentKet(value);
    live.current.ket = value;
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commit();
    }, KETERANGAN_DEBOUNCE_MS);
  };

  const flushKet = () => {
    if (timerRef.current !== null) {
      clearTimer();
      commit();
    }
  };

  // Simpan ketikan yang tertunda bila baris dilepas (mis. pindah tab).
  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        clearTimer();
        commit();
      }
    },
    []
  );

  const tombol = (
    <div className="inline-flex items-center gap-1 p-1 bg-[#f4f1ee] rounded-xl border border-[#e5e0da]" role="group" aria-label={`Presensi ${student.nama}`}>
      {OPSI.map(([k, t, on]) => (
        <button key={k} type="button" onClick={() => pickStatus(k)} title={t} aria-label={t} aria-pressed={currentStatus === k} className={`w-9 h-9 sm:w-8 sm:h-8 rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer shrink-0 ${currentStatus === k ? on : 'text-slate-600 hover:bg-white hover:text-slate-900'}`}>{k}</button>
      ))}
    </div>
  );
  const ket = (
    <input type="text" aria-label={`Keterangan ${student.nama}`} placeholder="Keterangan" value={currentKet} onChange={(e) => handleKetChange(e.target.value)} onBlur={flushKet} className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#e5e0da] bg-[#f4f1ee] text-slate-900 font-bold focus:bg-white focus:outline-none placeholder:text-slate-400" />
  );
  const wa = (
    <button type="button" onClick={() => onOpenWhatsAppModal(student)} className="px-2.5 py-1.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0" title="Kirim WA ke wali murid">
      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" /><span>WA</span>
    </button>
  );

  return (
        <tr key={student.id} className="hover:bg-[#f4f1ee]/60 transition-colors group">
          <td className="py-3 px-2 sm:px-3 text-center text-slate-600 font-mono font-bold whitespace-nowrap align-top sm:align-middle">
            {displayNo}
          </td>
          <td className="py-3 px-2 sm:px-4 sm:min-w-[180px]">
            <div className="font-bold text-slate-900 group-hover:text-emerald-800 transition-colors flex items-center gap-1.5 flex-wrap">
              <span className="break-words">{student.nama}</span>
              {currentStatus === '' && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                  Kosong
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 font-mono font-medium">
              NISN: {student.nisn}
            </div>
            <div className="sm:hidden mt-2 space-y-2">
              <div className="flex items-center gap-1.5 flex-wrap">{tombol}{wa}</div>
              {currentStatus !== '' && currentStatus !== 'H' && ket}
            </div>
          </td>
          <td className="hidden sm:table-cell py-3 px-2 text-center whitespace-nowrap">
            <span className="inline-block w-6 h-6 rounded-xl bg-[#f4f1ee] text-slate-900 font-bold text-xs leading-6 text-center border border-[#e5e0da] shadow-sm">
              {student.gender}
            </span>
          </td>
          <td className="hidden sm:table-cell py-3 px-3 text-center whitespace-nowrap min-w-[230px]">
            {tombol}
          </td>
          <td className="hidden sm:table-cell py-3 px-3 min-w-[180px] max-w-[250px]">{ket}</td>
          <td className="hidden sm:table-cell py-3 px-3 text-center whitespace-nowrap">{wa}</td>
        </tr>
  );
});
