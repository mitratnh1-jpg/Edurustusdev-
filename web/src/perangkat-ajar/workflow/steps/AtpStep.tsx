import { ringkasJudul } from '../../materi/utils/soalLatihan';
import React from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import { ExcelUploadZone } from '../../rpp/components/ExcelUploadZone';
import { IdentityCard } from '../IdentityCard';
import { StepNav } from '../StepNav';
import { StepHero, heroBtn } from './StepHero';
import type { Workspace } from '../useWorkspace';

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
          Satu template Excel untuk ATP dan RPP, untuk SD/MI sampai SMA/MA/SMK. Isinya otomatis menjadi dasar RPP
          (Langkah 2), Materi (Langkah 3, opsional), dan dokumen cetak (Langkah 4).
        </StepHero>

        <IdentityCard ws={ws} />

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
