import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { tglPendek } from '../../lib/tanggal';
import { roomReportApi } from '../api';
import { resolveGenre } from '../contentAdapter';
import { POIN_PERINGKAT, susunTurnamen, type PosisiTurnamen } from '../laporan';
import type { AppMode, GameRecord, RoomRecord } from '../types';

const MAKS_RONDE = 6;

export function DasborTurnamen({ mode, games, rooms }: { mode: AppMode; games: GameRecord[]; rooms: RoomRecord[] }) {
  const ruangKart = useMemo(() => {
    const kart = new Set(games.filter(g => resolveGenre(g.config, g.genre) === 'kart-racing').map(g => g.id));
    return rooms.filter(r => kart.has(r.gameId)).slice(0, 12);
  }, [games, rooms]);
  const [pilih, setPilih] = useState<string[]>([]);
  const [klasemen, setKlasemen] = useState<{ ronde: string[]; baris: PosisiTurnamen[] } | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');

  if (!ruangKart.length) return null;
  const dipilih = ruangKart.filter(r => pilih.includes(r.id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  async function hitung() {
    setSibuk(true);
    setGalat('');
    try {
      const hasil = [];
      for (const r of dipilih) {
        hasil.push(mode === 'local'
          ? r.participants.filter(p => p.status !== 'kicked').map(p => ({ nama: p.nickname, skor: p.score, selesai: p.status === 'finished' }))
          : (await roomReportApi(r.id)).baris);
      }
      setKlasemen({ ronde: dipilih.map(r => r.title), baris: susunTurnamen(hasil) });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Gagal memuat hasil ruang.');
    } finally {
      setSibuk(false);
    }
  }

  async function unduh() {
    if (!klasemen) return;
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const baris = klasemen.baris.map((b, i) => ({ Peringkat: i + 1, Nama: b.nama, Poin: b.poin, Menang: b.menang, 'Total Skor': b.skor, ...Object.fromEntries(b.ronde.map((r, n) => [`Ronde ${n + 1}`, r ?? '-'])) }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(baris.length ? baris : [{ Info: 'Belum ada murid yang selesai.' }]), 'Klasemen');
    XLSX.writeFile(wb, 'klasemen-turnamen-kart.xlsx');
  }

  return (
    <details className="gs-card p-0">
      <summary className="cursor-pointer px-5 py-4 text-base font-bold text-[#080b14]">Turnamen Kart Racing</summary>
      <div className="px-5 pb-5 space-y-4">
        <p className="text-xs text-zinc-700">Pilih sampai {MAKS_RONDE} ruang Kart Racing sebagai ronde. Poin per ronde: {POIN_PERINGKAT.join(', ')} untuk peringkat 1 sampai {POIN_PERINGKAT.length}. Murid dicocokkan dari nama panggilan, jadi minta murid memakai nama yang sama di setiap ronde. Hanya murid yang selesai yang dihitung.</p>
        <fieldset className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
          <legend className="text-xs font-semibold text-zinc-700 mb-1">Ronde</legend>
          {ruangKart.map(r => (
            <label key={r.id} className="flex items-center gap-2.5 min-h-[44px] text-sm text-zinc-900 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 shrink-0"
                checked={pilih.includes(r.id)}
                disabled={!pilih.includes(r.id) && pilih.length >= MAKS_RONDE}
                onChange={e => setPilih(p => (e.target.checked ? [...p, r.id] : p.filter(x => x !== r.id)))}
              />
              <span className="min-w-0 break-words">{r.title} <span className="text-xs text-zinc-600">{r.code} · {tglPendek(r.createdAt)}</span></span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={hitung} disabled={!dipilih.length || sibuk} className="gs-btn-primary px-4 py-2 text-sm min-h-[44px] disabled:opacity-60">{sibuk ? 'Menghitung...' : 'Tampilkan klasemen'}</button>
          {klasemen && <button type="button" onClick={unduh} className="gs-btn-secondary px-4 py-2 text-sm min-h-[44px]">Unduh klasemen Excel</button>}
        </div>
        {galat && <p role="alert" className="text-xs font-semibold text-red-700">{galat}</p>}
        {klasemen && (klasemen.baris.length === 0 ? (
          <p className="text-xs text-zinc-700">Belum ada murid yang selesai di ronde ini.</p>
        ) : (
          <>
            <ol className="grid sm:grid-cols-3 gap-2">
              {klasemen.baris.slice(0, 3).map((b, i) => (
                <li key={b.nama} className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[#451a03] min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-bold"><Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />Peringkat {i + 1}</span>
                  <span className="block text-base font-extrabold break-words">{b.nama}</span>
                  <span className="block text-xs tabular-nums">{b.poin} poin, menang {b.menang} ronde</span>
                </li>
              ))}
            </ol>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums text-[#080b14]">
                <thead>
                  <tr className="border-b border-[#e5e0da] text-left text-zinc-700">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Murid</th>
                    <th className="py-2 pr-3">Poin</th>
                    {klasemen.ronde.map((r, i) => <th key={i} className="py-2 pr-3" title={r}>Ronde {i + 1}</th>)}
                    <th className="py-2 text-right">Skor</th>
                  </tr>
                </thead>
                <tbody>
                  {klasemen.baris.map((b, i) => (
                    <tr key={b.nama} className="border-b border-[#e5e0da]/70 last:border-0">
                      <td className="py-2 pr-3">{i + 1}</td>
                      <td className="py-2 pr-3 font-semibold break-words">{b.nama}</td>
                      <td className="py-2 pr-3 font-bold">{b.poin}</td>
                      {b.ronde.map((r, n) => <td key={n} className="py-2 pr-3">{r ?? '-'}</td>)}
                      <td className="py-2 text-right">{b.skor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
      </div>
    </details>
  );
}
