import { JournalEntry } from '../../types';
import { tglAngka } from '../../../lib/tanggal';
import { lebarKolom, type Sel, type SheetExcel } from '../../utils/unduhExcel';

/** Lembar Excel agenda mengajar (sesuai filter yang tampil). */
export function buildJournalSheets(journals: JournalEntry[]): SheetExcel[] {
  const baris: Sel[][] = [
    ['NO', 'TANGGAL', 'KELAS', 'MAPEL', 'PERTEMUAN', 'JAM', 'MATERI & KEGIATAN TP', 'CATATAN ABSENSI'],
    ...journals.map((j, idx): Sel[] => [idx + 1, tglAngka(j.tanggal), j.className, j.mapel, j.pertemuanKe, j.jamPelajaran, j.materiKegiatan, j.absensiCatatan || '']),
  ];
  return [{ nama: 'Agenda Mengajar', baris, lebar: lebarKolom(baris) }];
}
