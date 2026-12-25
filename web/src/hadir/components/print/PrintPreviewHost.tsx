import React, { useMemo, useState } from 'react';
import { ClassRoom, Jalur, PrintConfig, TeacherProfile } from '../../types';
import { PrintableDocument, PrintableDocumentType } from '../PrintableDocument';
import { usePrintDocumentData } from '../../hooks/usePrintData';
import { daftarPeriode, sesiBawaan, sesiPeriode } from '../../utils/periodeRekap';
import { tglPendek } from '../../../lib/tanggal';
import { infoJalur, jalurKelas, ringkas } from '../../utils/jalur';

const PILIH = 'w-full sm:w-auto max-w-full min-w-0 px-3 py-2 rounded-xl border border-[#e5e0da] bg-white text-[16px] sm:text-xs font-bold text-slate-900';

interface PrintPreviewHostProps {
  type: PrintableDocumentType;
  cls: ClassRoom;
  teacher: TeacherProfile;
  printConfig: PrintConfig;
  onClose: () => void;
}

/**
 * Memuat data lengkap SATU kelas (lazy) lalu menampilkan dokumen cetak.
 * Komponen ini hanya dipasang ketika pratinjau dibuka, sehingga membuka tab
 * Profil tidak lagi memicu fetch seluruh data kelas.
 */
export const PrintPreviewHost: React.FC<PrintPreviewHostProps> = ({
  type,
  cls,
  teacher,
  printConfig,
  onClose,
}) => {
  const presensi = type === 'attendance' || type === 'recap';
  const daftarJalur = jalurKelas(cls);
  const [jalur, setJalur] = useState<Jalur>(daftarJalur[0]);
  const data = usePrintDocumentData(cls, true, jalur, presensi);
  const [sesiId, setSesiId] = useState('');
  const [periodeVal, setPeriodeVal] = useState('semester');
  const daftar = useMemo(() => daftarPeriode(cls), [cls]);
  const periode = daftar.find((p) => p.val === periodeVal) ?? daftar[0];
  const urut = useMemo(
    () => [...data.sessions].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.pertemuanKe - a.pertemuanKe),
    [data.sessions]
  );
  const sesi = urut.find((s) => s.id === sesiId) ?? sesiBawaan(data.sessions);
  const sesiRekap = useMemo(() => sesiPeriode(data.sessions, periode), [data.sessions, periode]);

  const pilihJalur = presensi && daftarJalur.length > 1 && (
    <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800">
      Jalur absen
      <select className={PILIH} value={jalur} onChange={(e) => { setJalur(e.target.value as Jalur); setSesiId(''); }}>
        {daftarJalur.map((j) => <option key={j} value={j}>{infoJalur(j).nama}</option>)}
      </select>
    </label>
  );
  const isiAlat = data.isLoading ? (
    <p role="status" className="text-xs font-bold text-slate-700">Memuat data kelas. Tunggu sebentar sebelum mencetak.</p>
  ) : type === 'attendance' ? (
    <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800">
      {ringkas(jalur) ? 'Tanggal yang dicetak' : 'Pertemuan yang dicetak'}
      <select className={PILIH} value={sesi?.id ?? ''} onChange={(e) => setSesiId(e.target.value)}>
        {!sesi && <option value="">Belum ada absen</option>}
        {urut.map((s) => (
          <option key={s.id} value={s.id}>
            {ringkas(jalur) ? '' : `Ke-${s.pertemuanKe}, `}{tglPendek(s.tanggal)}
            {s.materi ? `, ${s.materi.slice(0, 40)}` : ''}
          </option>
        ))}
      </select>
    </label>
  ) : type === 'recap' ? (
    <label className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800">
      Periode rekap
      <select className={PILIH} value={periode.val} onChange={(e) => setPeriodeVal(e.target.value)}>
        {daftar.map((p) => <option key={p.val} value={p.val}>{p.label}</option>)}
      </select>
      <span className="font-medium text-slate-600">{sesiRekap.length} {infoJalur(jalur).satuan}</span>
    </label>
  ) : undefined;
  const alat = pilihJalur ? <>{pilihJalur}{isiAlat}</> : isiAlat;

  return (
    <PrintableDocument
      type={type}
      isOpen
      onClose={onClose}
      activeClass={cls}
      teacher={teacher}
      schoolName={printConfig.schoolName}
      printConfig={printConfig}
      students={data.students}
      sessions={type === 'recap' ? sesiRekap : data.sessions}
      session={sesi}
      periodeLabel={periode.label}
      alat={alat}
      attendanceRecords={data.attendanceRecords}
      grades={data.grades}
      journals={data.journals}
      financeTransactions={data.finances}
    />
  );
};
