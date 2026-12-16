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
  { id: 'rpp', nomor: '02', judul: 'RPP', deskripsi: 'Lengkapi RPP, soal latihan, dan lampiran (gambar, video, atau tautan)' },
  { id: 'materi', nomor: '03', judul: 'Materi', deskripsi: 'Opsional: salin HTML materi siap pakai' },
  { id: 'cetak', nomor: '04', judul: 'Cetak', deskripsi: 'Preview dokumen lalu cetak dalam F4 Landscape' },
];

/** Pill empat langkah (01 ATP · 02 RPP · 03 Materi · 04 Cetak). Ditaruh di bilah bawah bersama tombol Kembali/Lanjut. */
export const StepPills: React.FC<StepperProps> = ({ ws, onBeforeNavigate }) => {
  const total = ws.units.length;
  const badgeFor = (id: WorkflowStep): string | null => {
    if (id === 'atp') return total > 0 ? `${total} unit` : null;
    if (id === 'materi') return 'opsional';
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
    <header className="eh-top no-print">
      <div className="eh-nav">
        <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
          <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
          <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
        </a>
        <span className="eh-app" title={APP_NAME}><b>Lesson Planner</b><small>Perangkat ajar terpadu</small></span>
        <a className="eh-tier eh-free" href="/akun/?next=%2Ftools%2Flesson-planner%2F" title="Versi Free mandiri. Lihat paket PRO terintegrasi" aria-label="Versi Free. Lihat paket PRO">FREE</a>
        <span className="eh-sp" aria-hidden="true" />
        <div className="eh-acts">
          <span
            className={`eh-pill ${simpanOk ? '' : 'eh-bad'}`}
            title={
              simpanOk
                ? `Semua perubahan disimpan otomatis di browser ini (${ws.savedKb} KB).`
                : 'Penyimpanan otomatis bermasalah (mungkin penuh). Ekspor Excel untuk mengamankan data, atau kurangi jumlah gambar lampiran.'
            }
            role="status"
            aria-label={simpanOk ? `Tersimpan ${ws.savedKb} KB` : 'Simpan bermasalah'}
          >
            <Save aria-hidden="true" />
            <span className="eh-txt">{simpanOk ? `Tersimpan ${ws.savedKb} KB` : 'Simpan bermasalah'}</span>
          </span>
          <button
            type="button"
            className="eh-btn"
            title="Atur sekolah, guru, kepala sekolah, mapel, kelas, dan fase"
            aria-label="Identitas"
            onClick={() => {
              onBeforeNavigate?.();
              ws.setIsIdentityModalOpen(true);
            }}
          >
            <School aria-hidden="true" className="text-[#0369A1]" />
            <span className="eh-txt">Identitas</span>
          </button>
          <a className="eh-btn eh-free eh-hide-sm" href="/apps/">Semua aplikasi</a>
        </div>
      </div>
    </header>
  );
};
