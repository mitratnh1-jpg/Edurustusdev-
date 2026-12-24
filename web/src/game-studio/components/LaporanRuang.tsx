import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { ModulNilai } from '../../lib/sambungHadir';
import { lembarLaporan, susunLaporan, type BarisLaporan } from '../laporan';
import { laporanRuangApi, type LaporanRuangIsi } from '../ruangNusantara';
import { LaporanBelajarPanel } from './LaporanBelajarPanel';

const KeHadir = lazy(() => import('../../lib/KeHadir').then(m => ({ default: m.KeHadir })));

export function LaporanRuang({ roomId }: { roomId: string }) {
  const [laporan, setLaporan] = useState<LaporanRuangIsi | null>(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let hidup = true;
    laporanRuangApi(roomId).then(l => hidup && setLaporan(l)).catch(e => hidup && setGalat(e instanceof Error ? e.message : 'Laporan gagal dimuat.'));
    return () => {
      hidup = false;
    };
  }, [roomId]);

  const baris = useMemo<BarisLaporan[]>(() => (laporan?.peserta || []).map(p => ({ nama: p.nickname, kelas: p.class_name || '', selesai: p.status === 'finished', skor: Number(p.score), dijawab: Number(p.missions_done), soal: Number(p.missions_total), detik: Number(p.duration_sec), jawaban: p.jawaban || {} })), [laporan]);
  const susunNilai = useCallback((nh: ModulNilai, k: Parameters<ModulNilai['kirimanGame']>[2]) => (laporan ? nh.kirimanGame(roomId, laporan.peserta.filter(p => Number(p.missions_done) > 0).map(p => ({
    player_name: p.nickname,
    class_name: p.class_name || '',
    status: 'completed',
    score: Number(p.score),
    max_score: Number(p.max_score || 0),
    started_at: laporan.room.created_at,
    finished_at: laporan.room.ended_at || laporan.room.created_at,
  })), k) : []), [laporan, roomId]);

  if (galat) return <p role="alert" className="text-xs font-semibold text-red-700">{galat}</p>;
  if (!laporan) return <div className="gs-skeleton h-24 w-full" />;
  if (!baris.length) return <p className="text-xs text-zinc-700">Tidak ada murid yang bermain di ruang ini.</p>;

  async function unduh() {
    if (!laporan) return;
    const [XLSX, nh] = await Promise.all([import('xlsx'), import('../../akun/nilaiHadir')]);
    const k = nh.muatKonversi(roomId);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(laporan.peserta.map((p, i) => ({
      Peringkat: i + 1,
      Nama: p.nickname,
      Kelas: p.class_name || '',
      XP: Number(p.score),
      'XP Maksimal': Number(p.max_score || 0),
      'Nilai (0-100)': Number(p.missions_done) > 0 && Number(p.max_score) > 0 ? nh.xpKeNilai(Number(p.score), Number(p.max_score), k) : '',
      'Soal Dijawab': Number(p.missions_done),
      'Jumlah Soal': Number(p.missions_total),
      'Misi Selesai': p.misi ? p.misi.length : '',
    }))), 'Nilai');
    for (const l of lembarLaporan(susunLaporan(laporan.soal, baris))) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(l.baris), l.nama);
    XLSX.writeFile(wb, `ruang-${laporan.room.title.replace(/[^\w-]+/g, '-').slice(0, 40)}.xlsx`);
  }

  return (
    <div className="space-y-3 min-w-0">
      <ol className="space-y-1.5">
        {laporan.peserta.map((p, i) => (
          <li key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-2 rounded-lg border border-[#e5e0da] bg-white px-2.5 py-2 text-xs">
            <span className="font-extrabold tabular-nums text-center">{i + 1}</span>
            <span className="min-w-0 break-words"><b>{p.nickname}</b>{p.class_name ? ` · ${p.class_name}` : ''}<span className="block text-zinc-700 tabular-nums">Soal {p.missions_done}/{p.missions_total}{p.misi && laporan.room.misi ? ` · Misi ${p.misi.length}/${laporan.room.misi.length}` : ''}</span></span>
            <span className="font-extrabold tabular-nums whitespace-nowrap">{p.max_score ? <>{p.score} XP<span className="block text-right font-semibold text-[#0369a1]">{Math.round((100 * Number(p.score)) / Number(p.max_score))}/100</span></> : p.score}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={unduh} className="gs-btn-secondary w-full sm:w-auto px-3 py-2 text-xs">Unduh Excel</button>
      <details className="rounded-xl border border-[#e5e0da] bg-[#fffdf7]">
        <summary className="cursor-pointer px-3 py-3 text-sm font-bold text-[#080b14]">Laporan belajar per soal</summary>
        <div className="px-3 pb-3"><LaporanBelajarPanel soal={laporan.soal} baris={baris} /></div>
      </details>
      {laporan.peserta.some(p => Number(p.max_score) > 0) && <Suspense fallback={<div className="gs-skeleton h-24 w-full" />}><KeHadir jenis="ruang" refId={roomId} title={laporan.room.title} susun={susunNilai} /></Suspense>}
    </div>
  );
}
