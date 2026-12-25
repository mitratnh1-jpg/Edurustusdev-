import { AttendanceRecord, AttendanceSession, ClassRoom, Student } from '../../types';
import { AttendanceMetrics } from './attendanceMetrics';
import type { SheetExcel, Sel } from '../../utils/unduhExcel';
import { tglPanjang } from '../../../lib/tanggal';
import { jalurSesi, judulSesi, ringkas } from '../../utils/jalur';

interface WhatsAppReportInput {
  schoolName: string;
  activeClass?: ClassRoom | null;
  activeSession?: AttendanceSession | null;
  classStudents: Student[];
  recordsMap: Map<string, AttendanceRecord>;
  metrics: AttendanceMetrics;
}

/** Teks laporan presensi untuk disalin ke WhatsApp. */
export function buildWhatsAppReport({
schoolName,
activeClass,
activeSession,
classStudents,
recordsMap,
metrics,
}: WhatsAppReportInput): string {
  const absentList: string[] = [];
  classStudents.forEach((s) => {
    const rec = recordsMap.get(s.id);
    if (rec && rec.status && rec.status !== 'H') {
      const ket = rec.keterangan ? ` (${rec.keterangan})` : '';
      absentList.push(`• No. ${s.noUrut} ${s.nama}: [${rec.status}]${ket}`);
    }
  });

  const text = `*LAPORAN PRESENSI HARIAN MURID*
 *${schoolName}*
 Kelas: ${activeClass ? (ringkas(jalurSesi(activeSession)) ? activeClass.nama : `${activeClass.nama} | ${activeClass.mapel}`) : '-'}
 Tanggal: ${activeSession ? tglPanjang(activeSession.tanggal, true) : '-'} (${activeSession ? judulSesi(activeSession) : '-'})${ringkas(jalurSesi(activeSession)) && !activeSession?.materi ? '' : `\n Materi: ${activeSession?.materi || '-'}`}
━━━━━━━━━━━━━━━━━━
📊 *Statistik Kehadiran:*
• Total Murid: ${classStudents.length}
• Hadir (H): ${metrics.hadir} (${metrics.percentage}%)
• Sakit (S): ${metrics.sakit}
• Izin (I): ${metrics.izin}
• Alpa (A): ${metrics.alpa}
• Dispen (D): ${metrics.dispen}
${metrics.belumDiisi > 0 ? `• Belum Diisi: ${metrics.belumDiisi}\n` : ''}
${
absentList.length > 0
  ? `*Murid Yang Tidak Hadir:*\n${absentList.join('\n')}${metrics.belumDiisi > 0 ? `\n\n_Presensi ${metrics.belumDiisi} murid belum diisi._` : ''}`
  : metrics.belumDiisi > 0
  ? `_Catatan: Masih ada ${metrics.belumDiisi} murid belum diisi presensinya._`
  : '✅ *Semua Murid Hadir Lengkap (100%)*'
}

━━━━━━━━━━━━━━━━━━
_Dibuat dengan Hadir, edu.rutusdev.com_`;
  return text;
}

const NAMA_STATUS: Record<string, string> = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa', D: 'Dispen' };

interface AttendanceSheetInput {
  schoolName: string;
  activeClass: ClassRoom;
  session: AttendanceSession;
  students: Student[];
  recordsMap: Map<string, AttendanceRecord>;
  metrics: AttendanceMetrics;
}

/** Lembar Excel presensi satu pertemuan: identitas, daftar murid, dan rekap jumlah. */
export function buildAttendanceSheets({ schoolName, activeClass, session, students, recordsMap, metrics }: AttendanceSheetInput): SheetExcel[] {
  const daftar = [...students].sort((a, b) => a.noUrut - b.noUrut);
  const baris: Sel[][] = [
    ['DAFTAR HADIR MURID'],
    [schoolName],
    [],
    ['Kelas', activeClass.nama],
    ['Tahun ajaran', `${activeClass.tahunAjaran} (${activeClass.semester})`],
    ...(ringkas(jalurSesi(session))
      ? ([['Jenis', judulSesi(session)], ['Tanggal', tglPanjang(session.tanggal, true)], ...(session.materi ? [['Kegiatan', session.materi]] : [])] as Sel[][])
      : ([
          ['Mata pelajaran', session.mapel || activeClass.mapel || '-'],
          ['Pertemuan ke-', session.pertemuanKe],
          ['Tanggal', tglPanjang(session.tanggal, true)],
          ['Jam pelajaran', session.jamPelajaran || '-'],
          ['Materi', session.materi || '-'],
        ] as Sel[][])),
    [],
    ['No', 'NISN', 'Nama Murid', 'L/P', 'Status', 'Keterangan Status', 'Catatan'],
  ];
  daftar.forEach((s, i) => {
    const rec = recordsMap.get(s.id);
    baris.push([s.noUrut || i + 1, s.nisn || '', s.nama, s.gender, rec?.status || '-', rec?.status ? NAMA_STATUS[rec.status] : 'Belum diisi', rec?.keterangan || '']);
  });
  baris.push(
    [],
    ['REKAP KEHADIRAN'],
    ['Hadir (H)', metrics.hadir],
    ['Sakit (S)', metrics.sakit],
    ['Izin (I)', metrics.izin],
    ['Alpa (A)', metrics.alpa],
    ['Dispen (D)', metrics.dispen],
    ['Belum diisi', metrics.belumDiisi],
    ['Jumlah murid', metrics.total],
    ['Persentase hadir', `${metrics.percentage}%`]
  );
  return [{ nama: 'Presensi', baris, lebar: [16, 16, 34, 6, 8, 18, 34] }];
}
