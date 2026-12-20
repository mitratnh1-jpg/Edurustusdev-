import { useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Trash2 } from 'lucide-react';
import { tglPendek } from '../../lib/tanggal';
import { GENRE_CATALOG } from '../templates';
import type { GameResult } from '../types';

interface ResultsViewProps {
  results: GameResult[];
  onClear: () => void;
}

export function ResultsView({ results, onClear }: ResultsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const avgScore = results.length
    ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length)
    : 0;
  const avgAccuracy = results.length
    ? Math.round(
        results.reduce(
          (s, r) => s + (r.missionsTotal > 0 ? (r.correctCount / r.missionsTotal) * 100 : 0),
          0,
        ) / results.length,
      )
    : 0;

  function exportExcel() {
    const rows = results.map(r => {
      const gMeta = r.genre ? GENRE_CATALOG.find(x => x.id === r.genre)?.name || '' : '';
      return {
        Tanggal: tglPendek(r.completedAt),
        Permainan: r.gameTitle,
        Genre: gMeta || 'Adventure Quest',
        Mode: r.mode === 'class' ? `Kelas (${r.roomCode || '-'})` : 'Single Player',
        'Nama Pemain': r.playerName,
        Skor: r.score,
        'Skor Maksimal': r.maxScore,
        Benar: r.correctCount,
        Salah: r.wrongCount,
        Bintang: r.starsCollected,
        'Durasi (detik)': r.durationSec,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Info: 'Belum ada hasil permainan.' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Game');
    XLSX.writeFile(wb, `laporan-game-studio-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#080b14]">Laporan & Riwayat Permainan</h2>
          <p className="text-sm text-zinc-600">
            Rekap skor Single Player dan sesi Class Multiplayer yang selesai dimainkan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!results.length}
            onClick={exportExcel}
            className="gs-btn-secondary px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Excel</span>
          </button>
          {results.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="gs-btn-danger px-3.5 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Riwayat</span>
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setConfirmClear(false);
                }}
                className="gs-btn-danger px-3 py-2 text-sm"
              >
                Ya, hapus semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="gs-btn-secondary px-3 py-2 text-sm"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 tabular-nums">
        <div className="gs-card p-5">
          <span className="text-xs font-medium text-zinc-600">Sesi Selesai</span>
          <span className="block text-2xl font-extrabold mt-1">{results.length}</span>
        </div>
        <div className="gs-card p-5">
          <span className="text-xs font-medium text-zinc-600">Rata-rata Skor</span>
          <span className="block text-2xl font-extrabold text-[#0369a1] mt-1">{avgScore}</span>
        </div>
        <div className="gs-card p-5">
          <span className="text-xs font-medium text-zinc-600">Rata-rata Akurasi</span>
          <span className="block text-2xl font-extrabold mt-1">{avgAccuracy}%</span>
        </div>
      </div>

      <div className="gs-card p-5">
        {results.length === 0 ? (
          <p className="text-sm text-zinc-600 text-center py-8">
            Belum ada hasil permainan tersimpan. Mainkan salah satu game untuk melihat laporan di sini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#e5e0da] text-left text-xs text-zinc-600">
                  <th className="py-2 pr-3">Tanggal</th>
                  <th className="py-2 pr-3">Permainan</th>
                  <th className="py-2 pr-3">Pemain</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3 text-right">Skor</th>
                  <th className="py-2 pr-3 text-right">Benar</th>
                  <th className="py-2 text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {results.map(r => (
                  <tr key={r.id} className="border-b border-[#e5e0da]/70 last:border-0">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-600">{tglPendek(r.completedAt)}</td>
                    <td className="py-2.5 pr-3 font-semibold">
                      <span className="block">{r.gameTitle}</span>
                      {r.genre && (
                        <span className="text-xs font-normal text-zinc-500">
                          {GENRE_CATALOG.find(x => x.id === r.genre)?.shortName || 'Adventure'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">{r.playerName}</td>
                    <td className="py-2.5 pr-3 text-xs text-zinc-600">
                      {r.mode === 'class' ? `Kelas · ${r.roomCode || '-'}` : 'Single Player'}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold">
                      {r.score}
                      <span className="text-xs font-normal text-zinc-500">/{r.maxScore}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      {r.correctCount}/{r.missionsTotal}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs text-zinc-600">
                      {Math.floor(r.durationSec / 60)}:{String(r.durationSec % 60).padStart(2, '0')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
