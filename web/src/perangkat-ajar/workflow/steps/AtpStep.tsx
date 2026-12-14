import { ringkasJudul } from '../../materi/utils/soalLatihan';
import React from 'react';
import { BookOpen, Download, FileText, RotateCcw } from 'lucide-react';
import { ExcelUploadZone } from '../../rpp/components/ExcelUploadZone';
import { IdentityCard } from '../IdentityCard';
import { StepNav } from '../StepNav';
import { StepHero, heroBtn } from './StepHero';
import type { Workspace } from '../useWorkspace';

/** Judul kecil bernomor untuk tiga bagian di Langkah 1. */
const SubLangkah: React.FC<{ no: number; id: string; judul: string; ket: string }> = ({ no, id, judul, ket }) => (
  <div className="flex items-start gap-3 no-print">
    <span className="w-7 h-7 shrink-0 rounded-full bg-[#080B14] text-white text-xs font-bold flex items-center justify-center" aria-hidden="true">
      {no}
    </span>
    <div>
      <h3 id={id} className="font-semibold text-base text-neutral-900 leading-tight">{judul}</h3>
      <p className="text-xs text-neutral-600">{ket}</p>
    </div>
  </div>
);

/** Langkah 1: identitas dan data ATP+RPP dari satu template Excel. Hasilnya menjadi dasar Langkah 2-4. */
export const AtpStep: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const unitCount = ws.units.length;

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-5 space-y-5">
        <StepHero
          langkah="Langkah 1 dari 4 · ATP"
          judul="Isi identitas, lalu unggah Excel ATP dan RPP"
          aksi={
            <button type="button" onClick={() => ws.setIsGuidelineModalOpen(true)} className={heroBtn}>
              <BookOpen className="w-4 h-4 text-[#38BDF8]" />
              Panduan regulasi
            </button>
          }
        >
          Tiga langkah singkat: isi identitas, unduh template Excel (prompt AI bersifat opsional), lalu unggah file Excel yang sudah
          terisi. Satu template untuk ATP dan RPP, SD/MI sampai SMA/MA/SMK. Isinya otomatis menjadi dasar RPP (Langkah 2),
          Materi (Langkah 3, opsional), dan dokumen cetak (Langkah 4).
        </StepHero>

        {/* 1 · Identitas */}
        <section aria-labelledby="atp-1" className="space-y-2">
          <SubLangkah no={1} id="atp-1" judul="Isi identitas" ket="Sekolah, guru, mapel, kelas, dan fase. Ikut terisi otomatis ke prompt AI." />
          <IdentityCard ws={ws} />
        </section>

        {/* 2 · Template dan prompt AI */}
        <section aria-labelledby="atp-2" className="space-y-2 no-print">
          <SubLangkah no={2} id="atp-2" judul="Unduh template Excel, isian prompt AI (opsional)" ket="Isi template manual di Excel, atau cukup beri konteks kegiatan belajar dan biarkan AI menyusun slide presentasi lewat satu prompt yang sudah memuat identitas Anda." />
          <div className="rt-card-sand p-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs text-neutral-700 leading-relaxed">
                {unitCount > 0
                  ? 'Unduh data Anda dalam format template, edit di Excel, lalu unggah kembali.'
                  : 'Isi minimal 4 kolom (Elemen, CP, Lingkup Materi, JP). Kolom lain, termasuk LKPD dan Rubrik Penilaian, boleh kosong atau diisi AI.'}
              </p>
              <button type="button" onClick={ws.handleDownloadExcel} className="rt-btn rt-btn-primary w-full sm:w-auto">
                <Download className="w-4 h-4" />
                {unitCount > 0 ? 'Unduh Excel (data Anda)' : 'Unduh Template Excel'}
              </button>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-neutral-700 leading-relaxed">
                Opsional: ceritakan kegiatan pembelajaran Anda, salin prompt, tempel ke Claude ai bersama template. Slide presentasi, materi, soal, dan RPP disusun otomatis, lalu unduh hasilnya (.xlsx).
              </p>
              <button type="button" onClick={() => ws.setIsExcelGuideModalOpen(true)} className="rt-btn w-full sm:w-auto">
                <FileText className="w-4 h-4 text-[#0369A1]" />
                Isian prompt AI (opsional)
              </button>
            </div>
          </div>
        </section>

        {/* 3 · Unggah */}
        <SubLangkah no={3} id="atp-3" judul="Unggah file Excel" ket="Satu baris menjadi satu unit: ATP, RPP, LKPD, dan rubrik langsung tersusun." />

        {/* Sumber data */}
        <section aria-labelledby="sumber-atp" className="rt-card no-print">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e0da]">
            <h3 id="sumber-atp" className="font-semibold text-base text-neutral-900">
              Data ATP dan RPP
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rt-pill">{unitCount} unit</span>
              <button
                type="button"
                onClick={ws.handleResetStoredData}
                className="rt-btn rt-btn-sm rt-btn-danger"
                title="Hapus semua data tersimpan di browser ini dan kembali kosong"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset semua data
              </button>
            </div>
          </div>
          <div className="px-3 sm:px-4 py-4">
            <ExcelUploadZone
              rawRows={ws.rawRows}
              rppRows={ws.rppRows}
              currentMode={ws.currentDataMode}
              onExcelUploaded={ws.handleExcelUploaded}
              onRawRowsUpdated={ws.handleRawRowsUpdated}
              onRppRowsUpdated={ws.handleRppRowsUpdated}
              onSelectSample={ws.handleSelectSample}
              defaults={{ fase: ws.identity.fase, kelas: ws.identity.kelas, semester: ws.identity.semester }}
              onDownloadExcel={ws.handleDownloadExcel}
              onOpenExcelGuideModal={() => ws.setIsExcelGuideModalOpen(true)}
              tampilkanUnduh={false}
            />
          </div>
        </section>

        {/* Daftar unit hasil ATP. Pratinjau dokumen hanya ada di Langkah 4 (Cetak). */}
        {unitCount > 0 && (
          <section aria-labelledby="daftar-unit" className="rt-card-sand px-4 py-3 no-print">
            <h3 id="daftar-unit" className="font-semibold text-sm text-neutral-900">
              Alur Tujuan Pembelajaran: {unitCount} unit
            </h3>
            <p className="text-xs text-neutral-600 mt-0.5">Pratinjau dokumen tersedia di Langkah 4 · Cetak.</p>
            <ol className="mt-2 divide-y divide-[#e5e0da] text-xs">
              {ws.units.map((u) => (
                <li key={u.key + u.index} className="py-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono font-bold text-neutral-900">{u.nomor}.</span>
                  <span className="font-medium text-neutral-900 flex-1 min-w-[10rem]">{ringkasJudul(u.judul)}</span>
                  <span className="text-neutral-600">
                    {u.atpItems.length} TP{u.jp ? ` · ${u.jp}` : ''}
                    {u.elemen ? ` · ${u.elemen}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>

      <StepNav
        hint={
          unitCount > 0
            ? `ATP siap: ${unitCount} unit materi. Lanjut untuk melengkapi RPP tiap unit.`
            : 'Unggah Excel (atau isi lewat editor tabel) untuk memulai. Belum punya file? Unduh template-nya di atas.'
        }
        nextLabel="Lanjut ke RPP"
        onNext={() => ws.goToStep('rpp')}
        nextDisabled={unitCount === 0}
      />
    </div>
  );
};
