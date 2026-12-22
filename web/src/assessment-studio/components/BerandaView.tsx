import React from 'react';
import { ActiveTab, IdentitasSekolahGuru, DataMasterItem, DataSoalItem } from '../types';
import { AppLogo } from './Logos';
import { UserCheck, Database, HelpCircle, Printer, CheckCircle2, AlertTriangle, FileSpreadsheet, RotateCcw, ArrowRight } from 'lucide-react';

interface BerandaViewProps {
  identitas: IdentitasSekolahGuru;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenImpor: () => void;
  onReset: () => void;
}

export const BerandaView: React.FC<BerandaViewProps> = ({
  identitas,
  masterList,
  soalList,
  onNavigate,
  onOpenImpor,
  onReset,
}) => {
  const identitasLengkap = Boolean(
    identitas.namaSekolah?.trim() && identitas.mataPelajaran?.trim() && identitas.penyusun?.trim()
  );
  const selisih = masterList.length !== soalList.length;

  const langkah: {
    no: number;
    tab: ActiveTab;
    judul: string;
    ket: string;
    status: string;
    selesai: boolean;
    tombol: string;
    icon: React.ElementType;
  }[] = [
    {
      no: 1,
      tab: 'identitas',
      judul: 'Identitas',
      ket: 'Mulai dari kosong: isi data sekolah, jenjang, kelas, dan guru untuk kop dokumen cetak.',
      status: identitasLengkap ? 'Sudah terisi' : 'Belum lengkap',
      selesai: identitasLengkap,
      tombol: identitasLengkap ? 'Periksa' : 'Isi Sekarang',
      icon: UserCheck,
    },
    {
      no: 2,
      tab: 'master',
      judul: 'Data Master',
      ket: 'Capaian pembelajaran, materi, dan indikator untuk setiap nomor soal.',
      status: `${masterList.length} baris`,
      selesai: masterList.length > 0,
      tombol: masterList.length > 0 ? 'Buka' : 'Isi Sekarang',
      icon: Database,
    },
    {
      no: 3,
      tab: 'soal',
      judul: 'Data Soal',
      ket: 'Rumusan soal, pilihan jawaban, kunci, dan foto pendukung (opsional).',
      status: `${soalList.length} butir`,
      selesai: soalList.length > 0,
      tombol: soalList.length > 0 ? 'Buka' : 'Isi Sekarang',
      icon: HelpCircle,
    },
    {
      no: 4,
      tab: 'cetak',
      judul: 'Cetak',
      ket: 'Naskah soal, kartu soal, kisi-kisi, dan lampiran siap cetak.',
      status: 'Siap dicetak',
      selesai: identitasLengkap && soalList.length > 0,
      tombol: 'Lihat & Cetak',
      icon: Printer,
    },
  ];

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Ringkasan */}
      <section className="rounded-2xl bg-obsidian text-white p-5 sm:p-6 flex items-start gap-4">
        <AppLogo size={64} className="shrink-0 hidden sm:block" />
        <div className="min-w-0">
          <p className="text-[11px] font-mono font-medium uppercase tracking-wider text-sky">Assessment Studio</p>
          <h1 className="text-xl sm:text-2xl font-black leading-tight mt-1">Kisi-Kisi & Kartu Soal Integratif</h1>
          <p className="text-sm text-slate-300 mt-2">
            Isi data soal sekali, aplikasi menyusun otomatis <strong className="text-white">naskah soal, kartu soal, kisi-kisi, dan lampiran</strong>{' '}
            siap cetak untuk guru SD/MI sampai SMK/MAK (Kurikulum Merdeka).
          </p>
          <p className="text-sm text-slate-300 mt-2">
            <strong className="text-white">Cara termudah:</strong> tekan <em>Impor / Ekspor</em>, unduh template, isi, lalu unggah. Atau ikuti 4 langkah di bawah.{' '}
            <span className="edu-free">Versi Free: tanpa akun; data tersimpan di browser ini.</span>
            <span className="edu-pro">Versi PRO: cadangan cloud lewat tombol Cloud di bilah atas ruang kerja.</span>
          </p>
        </div>
      </section>

      {/* Peringatan jika jumlah tidak sama */}
      {selisih && (
        <section className="flex gap-3 items-start bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <p>
            Jumlah <strong>Data Master ({masterList.length})</strong> berbeda dengan{' '}
            <strong>Data Soal ({soalList.length})</strong>. Samakan agar kartu soal dan kisi-kisi lengkap.
          </p>
        </section>
      )}

      {/* 4 langkah */}
      <section aria-label="Langkah kerja" className="space-y-3">
        <h2 className="text-sm font-extrabold text-slate-800">Ikuti 4 langkah berikut</h2>
        {langkah.map((l) => {
          const Icon = l.icon;
          return (
            <div
              key={l.no}
              className="bg-white border border-line rounded-2xl p-4 flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  l.selesai ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h3 className="font-black text-slate-900 text-base">
                    {l.no}. {l.judul}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      l.selesai ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {l.selesai && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {l.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 leading-snug mt-0.5">{l.ket}</p>
              </div>
              <button
                onClick={() => onNavigate(l.tab)}
                className="shrink-0 max-sm:w-full justify-center bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-3 sm:px-4 py-2.5 rounded-xl flex items-center gap-1.5 min-h-11"
              >
                <span>{l.tombol}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </section>

      {/* Sudah punya Excel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-extrabold text-slate-900 text-sm">Sudah punya file soal?</h2>
          <p className="text-sm text-slate-600">Satu file Excel, Word, atau teks mengisi identitas, CP, ATP, dan soal sekaligus. Template tersedia.</p>
        </div>
        <button
          onClick={onOpenImpor}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 min-h-11"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Impor / Ekspor</span>
        </button>
      </section>

      {/* Reset */}
      <section className="flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-xs text-slate-500">Data tersimpan otomatis di browser ini.</p>
        <button
          onClick={onReset}
          className="text-sm font-bold text-rose-700 hover:text-rose-900 flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-rose-50 min-h-10"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{(window as Window & { EDU_RUANG?: boolean }).EDU_RUANG ? 'Kosongkan semua data' : 'Kembalikan ke data contoh'}</span>
        </button>
      </section>
    </div>
  );
};
