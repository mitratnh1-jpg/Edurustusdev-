import React, { useLayoutEffect, useState } from 'react';
import {
  MessageCircle,
  ExternalLink,
  Send,
  User,
  X,
  Users,
} from 'lucide-react';
import { Student, AttendanceSession, AttendanceRecord, ClassRoom, TeacherProfile } from '../types';
import { tglPanjang } from '../../lib/tanggal';
import { jalurSesi, judulSesi, ringkas } from '../utils/jalur';
import { nomorWa } from '../utils/nomorWa';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeClass?: ClassRoom | null;
  activeSession?: AttendanceSession | null;
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  targetStudent?: Student;
  teacher: TeacherProfile;
  schoolName: string;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  onClose,
  activeClass,
  activeSession,
  students,
  attendanceRecords,
  targetStudent,
  teacher,
  schoolName,
}) => {
  const [activeTab, setActiveTab] = useState<'group' | 'japri'>(targetStudent ? 'japri' : 'group');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(targetStudent?.id || students[0]?.id || '');

  useLayoutEffect(() => {
    if (!isOpen) return;
    setActiveTab(targetStudent ? 'japri' : 'group');
    setSelectedStudentId(targetStudent?.id || '');
  }, [isOpen, targetStudent?.id]);

  if (!isOpen || !activeClass || !activeSession) return null;

  const harian = ringkas(jalurSesi(activeSession));
  const recordsMap = new Map<string, AttendanceRecord>();
  attendanceRecords
    .filter((r) => r.sessionId === activeSession.id)
    .forEach((r) => recordsMap.set(r.studentId, r));

  // Build group message
  const generateGroupMessage = () => {
    let hadir = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;
    let dispen = 0;
    let belum = 0;
    const absentees: string[] = [];

    students.forEach((s) => {
      const rec = recordsMap.get(s.id);
      const st = rec?.status;
      if (!st) belum++;
      else if (st === 'H') hadir++;
      else if (st === 'S') {
        sakit++;
        absentees.push(`• ${s.nama}: [Sakit]${rec?.keterangan ? ` (${rec.keterangan})` : ''}`);
      } else if (st === 'I') {
        izin++;
        absentees.push(`• ${s.nama}: [Izin]${rec?.keterangan ? ` (${rec.keterangan})` : ''}`);
      } else if (st === 'A') {
        alpa++;
        absentees.push(`• ${s.nama}: [Alpa/Tanpa Keterangan]`);
      } else if (st === 'D') {
        dispen++;
        absentees.push(`• ${s.nama}: [Dispensasi]${rec?.keterangan ? ` (${rec.keterangan})` : ''}`);
      }
    });

    const total = students.length || 1;
    const pct = Math.round((hadir / total) * 100);

    return `*LAPORAN PRESENSI KELAS ${activeClass.nama}*
🏫 *${schoolName}*
📅 Tanggal: ${tglPanjang(activeSession.tanggal, true)}
⏰ ${harian ? judulSesi(activeSession) : `Pertemuan: Ke-${activeSession.pertemuanKe} (${activeSession.mapel})`}
━━━━━━━━━━━━━━━━━━
📊 *Ringkasan Kehadiran:*
• Total Murid: ${students.length}
• Hadir (H): ${hadir} (${pct}%)
• Sakit (S): ${sakit}
• Izin (I): ${izin}
• Alpa (A): ${alpa}
• Dispen (D): ${dispen}${belum > 0 ? `\n• Belum diisi: ${belum}` : ''}

${absentees.length > 0 ? `*Daftar Murid Tidak Hadir:*\n${absentees.join('\n')}` : belum > 0 ? `_Presensi ${belum} murid belum diisi._` : '✅ *Alhamdulillah seluruh murid hadir 100% hari ini.*'}

━━━━━━━━━━━━━━━━━━
_Dibuat dengan Hadir, edu.rutusdev.com_
Salam hangat,
*${teacher.name}* (Pendidik)`;
  };

  // Build personal parent message
  const currentStudent = students.find((s) => s.id === selectedStudentId) || students[0];
  const currentRecord = currentStudent ? recordsMap.get(currentStudent.id) : undefined;
  const currentStatus = currentRecord?.status;
  const belumDiisi = students.filter((s) => !recordsMap.get(s.id)?.status).length;
  const kontak = activeTab === 'japri' ? (currentStudent?.kontakOrtu || '').trim() : '';
  const nomor = nomorWa(kontak);
  const nomorSalah = Boolean(kontak) && kontak !== '-' && !nomor;
  const tahan =
    nomorSalah ||
    (activeTab === 'japri'
      ? !currentStudent || !currentStatus
      : students.length === 0 || belumDiisi === students.length);

  const generateJapriMessage = () => {
    if (!currentStudent) return '';
    if (!currentStatus) return `Presensi ${currentStudent.nama} pada pertemuan ini belum diisi. Isi dulu H, S, I, A, atau D di tab Presensi, lalu kirim pesannya.`;

    let statusText = 'Hadir';
    let detailAdvice = 'mengikuti pembelajaran di kelas dengan baik dan tepat waktu.';
    if (currentStatus === 'S') {
      statusText = 'Sakit';
      detailAdvice = `tercatat Sakit${currentRecord?.keterangan ? ` (${currentRecord.keterangan})` : ''}. Semoga lekas sembuh dan dapat beraktivitas kembali.`;
    } else if (currentStatus === 'I') {
      statusText = 'Izin';
      detailAdvice = `tercatat Izin${currentRecord?.keterangan ? ` (${currentRecord.keterangan})` : ''}.`;
    } else if (currentStatus === 'A') {
      statusText = 'Alpa (Tanpa Keterangan)';
      detailAdvice = 'tercatat BELUM HADIR di sekolah tanpa keterangan resmi. Mohon konfirmasi dari Bapak/Ibu terkait keberadaan ananda hari ini.';
    } else if (currentStatus === 'D') {
      statusText = 'Dispensasi';
      detailAdvice = 'tercatat mengikuti tugas dispensasi mewakili sekolah.';
    }

    return `Assalamu’alaikum Wr. Wb.
Yth. Bapak/Ibu Orang Tua / Wali dari ananda *${currentStudent.nama}*,

Kami dari ${schoolName} ingin menginformasikan rekap kehadiran ananda pada hari ini:

• *Tanggal:* ${tglPanjang(activeSession.tanggal, true)}
• *Kelas:* ${activeClass.nama}
• *${harian ? 'Absen' : 'Mata Pelajaran'}:* ${activeSession.mapel}
• *Status Kehadiran:* *[${statusText}]*
• *Keterangan:* Ananda ${detailAdvice}

Terima kasih atas perhatian dan kerja sama Bapak/Ibu dalam mendampingi putra-putri kita.

Wassalamu’alaikum Wr. Wb.
*${teacher.name}*
${schoolName}`;
  };

  const currentMessage = activeTab === 'group' ? generateGroupMessage() : generateJapriMessage();

  const handleSendWA = () => {
    if (tahan) return;
    const url = nomor
      ? `https://api.whatsapp.com/send?phone=${nomor}&text=${encodeURIComponent(currentMessage)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(currentMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-labelledby="wa-judul">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl border border-[#e5e0da] overflow-hidden">
        {/* Header - Vintage Postmodern Neobrutalist */}
        <div className="p-4 sm:p-5 bg-[#f4f1ee] border-b border-[#e5e0da] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#dcfce7] border border-[#e5e0da] shadow-sm flex items-center justify-center text-slate-900 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="wa-judul" className="text-base sm:text-lg font-bold text-slate-900">
                  Notifikasi WhatsApp Orang Tua
                </h3>
                <span className="text-[10px] bg-[#dcfce7] border border-[#e5e0da] text-slate-900 px-2 py-0.2 rounded-full font-mono font-bold shadow-sm">
                  AUTO-TEXT
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                Format teks otomatis sesuai tata krama kesopanan Indonesia
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Tutup"
            className="p-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="bg-white px-4 pt-2.5 flex items-center justify-between border-b border-[#e5e0da]">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('group')}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-t border-x border-[#e5e0da] ${
                activeTab === 'group'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-[#f4f1ee] text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 inline mr-1 text-emerald-800" />
              Laporan Grup Kelas
            </button>
            <button
              onClick={() => setActiveTab('japri')}
              className={`px-3 py-2 text-xs font-bold rounded-t-xl transition-all cursor-pointer border-t border-x border-[#e5e0da] ${
                activeTab === 'japri'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-[#f4f1ee] text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 inline mr-1 text-indigo-800" />
              Pesan Japri Personal
            </button>
          </div>

        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white">
          {activeTab === 'japri' && (
            <div className="bg-[#f4f1ee] p-3.5 rounded-2xl border border-[#e5e0da] shadow-sm">
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Pilih Murid Penerima Pesan:
              </label>
              <select
                value={currentStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-white text-xs font-bold text-slate-900 focus:outline-none"
              >
                {students.map((s) => {
                  const rec = recordsMap.get(s.id);
                  const st = rec?.status || 'belum diisi';
                  return (
                    <option key={s.id} value={s.id}>
                      {s.noUrut}. {s.nama} [Status: {st}] {s.kontakOrtu ? `(${s.kontakOrtu})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Formatted Text Preview */}
          <div className="relative">
            <textarea
              readOnly
              rows={12}
              value={currentMessage}
              className="w-full p-4 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] text-xs font-mono text-slate-900 leading-relaxed resize-none focus:outline-none shadow-sm"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-[#f4f1ee] border-t border-[#e5e0da] flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-600 font-medium">
            {nomorSalah
              ? `Nomor ${kontak} belum benar. Perbaiki di Data Murid, contoh 081234567890.`
              : activeTab === 'japri' && currentStatus && !nomor
              ? 'Nomor wali belum diisi. WhatsApp akan meminta Anda memilih kontak.'
              : tahan
              ? 'Presensi belum diisi, jadi pesan belum bisa dikirim.'
              : activeTab === 'group' && belumDiisi > 0
                ? `${belumDiisi} murid belum diisi. Jumlahnya ikut tertulis di pesan.`
                : 'WhatsApp terbuka dengan pesan siap kirim.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSendWA}
              disabled={tahan}
              type="button"
              className="px-4 py-2.5 rounded-2xl bg-[#15803d] hover:bg-[#166534] text-sm font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:bg-slate-300 disabled:text-slate-700 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim WA</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
