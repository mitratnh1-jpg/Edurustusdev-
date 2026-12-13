import React from 'react';
import { School, Save } from 'lucide-react';
import type { Workspace } from './useWorkspace';
import type { WorkflowStep } from './types';
import { APP_NAME } from './brand';

interface StepperProps {
  ws: Workspace;
  /** Dipanggil sebelum pindah langkah/membuka identitas (mis. menutup halaman donasi). */
  onBeforeNavigate?: () => void;
}

interface StepDef {
  id: WorkflowStep;
  nomor: string;
  judul: string;
  deskripsi: string;
}

const STEPS: StepDef[] = [
  { id: 'atp', nomor: '01', judul: 'ATP', deskripsi: 'Isi identitas, unggah Excel, dan periksa Alur Tujuan Pembelajaran' },
  { id: 'rpp', nomor: '02', judul: 'RPP', deskripsi: 'Lengkapi RPP dan lampiran (gambar atau thumbnail video)' },
  { id: 'materi', nomor: '03', judul: 'Materi', deskripsi: 'Opsional: buat media pembelajaran berupa blog dan hubungkan tautannya' },
  { id: 'cetak', nomor: '04', judul: 'Cetak', deskripsi: 'Preview dokumen lalu cetak dalam F4 Landscape' },
];

/** Pill empat langkah (01 ATP · 02 RPP · 03 Materi · 04 Cetak). Ditaruh di bilah bawah bersama tombol Kembali/Lanjut. */
export const StepPills: React.FC<StepperProps> = ({ ws, onBeforeNavigate }) => {
  const total = ws.units.length;
  const badgeFor = (id: WorkflowStep): string | null => {
    if (id === 'atp') return total > 0 ? `${total} unit` : null;
    if (id === 'materi') return total > 0 ? `opsional · ${ws.linkedCount}/${total}` : 'opsional';
    return null;
  };
  return (
    <nav aria-label="Alur kerja" className="min-w-0 max-w-full flex justify-center">
      <div className="rt-seg">
        {STEPS.map((s, i) => {
          const active = ws.step === s.id;
          const badge = badgeFor(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className="rt-step"
              aria-current={active ? 'step' : undefined}
              aria-label={`Langkah ${i + 1}: ${s.judul}`}
              title={`Langkah ${i + 1}: ${s.deskripsi}`}
              onClick={() => {
                onBeforeNavigate?.();
                ws.goToStep(s.id);
              }}
            >
              <span className="rt-step-no">{s.nomor}</span>
              {/* Di layar sempit hanya langkah aktif yang menampilkan nama */}
              <span className={`rt-step-text ${active ? 'inline' : 'hidden sm:inline'}`}>{s.judul}</span>
              {badge && <span className="rt-step-meta hidden xl:inline">{badge}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

/** Bilah atas: logo, status simpan, dan satu-satunya tombol Identitas. Pill langkah ada di bilah bawah (StepNav). */
export const Stepper: React.FC<StepperProps> = ({ ws, onBeforeNavigate }) => {
  const simpanOk = ws.storageStatus === 'ok';

  return (
    <div className="sticky top-0 z-50 px-3 sm:px-4 pt-3 no-print">
      <div className="rt-nav max-w-7xl mx-auto px-2.5 sm:px-3 py-2 flex items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 shrink-0" title={APP_NAME}>
          <img src="/tools/lesson-planner/logo-mark.svg" alt="" width={32} height={32} className="w-8 h-8 shrink-0" />
          <div className="hidden md:block leading-none">
            <span className="block text-[15px] font-semibold tracking-tight text-neutral-900">Perangkat Ajar</span>
            <span className="block rt-label !text-[10px] mt-1">Terpadu</span>
          </div>
        </div>

        <span className="flex-1" aria-hidden="true" />

        <span
          className={`rt-pill shrink-0 ${simpanOk ? '' : '!border-red-300 !bg-red-50 !text-red-800'}`}
          title={
            simpanOk
              ? `Semua perubahan disimpan otomatis di browser ini (${ws.savedKb} KB).`
              : 'Penyimpanan otomatis bermasalah (mungkin penuh). Ekspor Excel untuk mengamankan data, atau kurangi jumlah gambar lampiran.'
          }
          role="status"
          aria-label={simpanOk ? `Tersimpan ${ws.savedKb} KB` : 'Simpan bermasalah'}
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">{simpanOk ? `Tersimpan ${ws.savedKb} KB` : 'Simpan bermasalah'}</span>
        </span>

        <button
          type="button"
          className="rt-btn rt-btn-sm shrink-0"
          title="Atur sekolah, guru, kepala sekolah, mapel, kelas, dan fase"
          aria-label="Identitas"
          onClick={() => {
            onBeforeNavigate?.();
            ws.setIsIdentityModalOpen(true);
          }}
        >
          <School className="w-4 h-4 text-[#0369A1]" />
          <span className="hidden sm:inline">Identitas</span>
        </button>
      </div>
    </div>
  );
};
