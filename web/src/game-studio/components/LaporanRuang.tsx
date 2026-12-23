import { useState } from 'react';
import { roomReportApi, type RoomReport } from '../api';
import { lembarLaporan, susunLaporan } from '../laporan';
import { LaporanBelajarPanel } from './LaporanBelajarPanel';

export function LaporanRuang({ roomId }: { roomId: string }) {
  const [laporan, setLaporan] = useState<RoomReport | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');

  async function muat() {
    setSibuk(true);
    setGalat('');
    try {
      setLaporan(await roomReportApi(roomId));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Gagal memuat laporan.');
    } finally {
      setSibuk(false);
    }
  }

  async function unduh() {
    if (!laporan) return;
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const lembar = lembarLaporan(susunLaporan(laporan.soal, laporan.baris));
    for (const l of lembar.length ? lembar : [{ nama: 'Laporan', baris: [{ Info: 'Belum ada jawaban.' }] }]) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(l.baris), l.nama);
    XLSX.writeFile(wb, `laporan-${laporan.room.title.replace(/[^\w-]+/g, '-').slice(0, 40)}.xlsx`);
  }

  return (
    <section className="gs-card p-5 space-y-3" aria-labelledby="gs-lapor-ruang">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="gs-lapor-ruang" className="text-base font-bold">Laporan belajar</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={muat} disabled={sibuk} className="gs-btn-secondary px-3 py-1.5 text-xs min-h-[44px] disabled:opacity-60">{sibuk ? 'Memuat...' : laporan ? 'Muat ulang laporan' : 'Buka laporan'}</button>
          {laporan && <button type="button" onClick={unduh} className="gs-btn-secondary px-3 py-1.5 text-xs min-h-[44px]">Unduh laporan Excel</button>}
        </div>
      </div>
      {galat && <p role="alert" className="text-xs font-semibold text-red-700">{galat}</p>}
      {laporan ? <LaporanBelajarPanel soal={laporan.soal} baris={laporan.baris} /> : <p className="text-xs text-zinc-700">Lihat soal yang sering keliru, topik yang memerlukan bantuan, dan murid yang mungkin perlu didampingi.</p>}
    </section>
  );
}
