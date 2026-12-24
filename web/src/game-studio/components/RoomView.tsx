import { lazy, Suspense, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, Play, Plus, Square, UserX, Users } from 'lucide-react';
import { tglPendek } from '../../lib/tanggal';
import { muatExcel } from '../../lib/excel';
import { pesanBerkas } from '../../lib/berkas';
import { GENRE_CATALOG } from '../templates';
import { resolveGenre } from '../contentAdapter';
import type { AppMode, ClassQuota, GameRecord, RoomRecord } from '../types';

const LaporanRuang = lazy(() => import('./LaporanRuang').then(m => ({ default: m.LaporanRuang })));
const DasborTurnamen = lazy(() => import('./DasborTurnamen').then(m => ({ default: m.DasborTurnamen })));

interface RoomViewProps {
  mode: AppMode;
  games: GameRecord[];
  rooms: RoomRecord[];
  activePlayersCount?: number;
  teacherAuthed: boolean;
  onCreateRoom: (game: GameRecord, durationMin: number, maxPlayers: number) => void;
  onSetStatus: (room: RoomRecord, status: RoomRecord['status']) => void;
  onKick: (room: RoomRecord, participantId: string) => void;
  onOpenJoinDemo: (code: string) => void;
  classQuota?: ClassQuota | null;
}

const STATUS_LABEL: Record<RoomRecord['status'], string> = {
  waiting: 'Menunggu murid',
  running: 'Sedang berlangsung',
  finished: 'Selesai',
  closed: 'Ditutup',
};

export function RoomView({
  mode,
  games,
  rooms,
  activePlayersCount,
  teacherAuthed,
  onCreateRoom,
  onSetStatus,
  onKick,
  onOpenJoinDemo,
  classQuota,
}: RoomViewProps) {
  const [selectedGameId, setSelectedGameId] = useState(games[0]?.id || '');
  const [durationMin, setDurationMin] = useState(60);
  const [maxPlayers, setMaxPlayers] = useState(40);
  const [activeCode, setActiveCode] = useState(rooms[0]?.code || '');
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState('');
  const [galatExcel, setGalatExcel] = useState('');

  const activeRoom = rooms.find(r => r.code === activeCode) || rooms[0] || null;
  const canShareFullCode = Boolean(activeRoom && /^[A-HJ-NP-Z2-9]{8}$/.test(activeRoom.code));

  useEffect(() => {
    if (!activeRoom || !canShareFullCode) {
      setQrUrl('');
      return;
    }
    const shareLink = `${window.location.origin}/tools/game-studio/?kode=${activeRoom.code}`;
    QRCode.toDataURL(shareLink, { width: 180, margin: 1, color: { dark: '#080b14', light: '#ffffff' } })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [activeRoom?.code, canShareFullCode]);

  useEffect(() => {
    if (!activeCode && rooms[0]) setActiveCode(rooms[0].code);
  }, [rooms, activeCode]);

  function copyText(text: string, tag: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(tag);
      setTimeout(() => setCopied(''), 1800);
    }).catch(() => undefined);
  }

  async function exportRoomExcel(room: RoomRecord) {
    setGalatExcel('');
    const rows = room.participants
      .filter(p => p.status !== 'kicked')
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({
        Peringkat: i + 1,
        'Nama Panggilan': p.nickname,
        Status: p.status === 'finished' ? 'Selesai' : 'Aktif',
        Skor: p.score,
        'Misi Selesai': p.missionsDone,
        'Total Misi': p.missionsTotal,
        Benar: p.correctCount,
        Salah: p.wrongCount,
        Bintang: p.starsCollected,
      }));
    const XLSX = await muatExcel().catch((e: unknown) => { setGalatExcel(pesanBerkas(e, 'Excel belum terunduh. Coba lagi.')); return null; });
    if (!XLSX) return;
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Info: 'Belum ada murid bergabung.' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Ruang');
    XLSX.writeFile(wb, `game-studio-${room.code.replace(/[^A-Z0-9]/gi, '') || 'ruang'}.xlsx`);
  }

  const visibleParticipants = activeRoom
    ? [...activeRoom.participants].filter(p => p.status !== 'kicked').sort((a, b) => b.score - a.score)
    : [];
  const activeSeatDisplay = typeof activePlayersCount === 'number'
    ? activePlayersCount
    : visibleParticipants.filter(p => p.status === 'active').length;

  return (
    <div className="space-y-6">
      {mode === 'api' && !teacherAuthed && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>Masuk ke akun Rutusdev Edu terlebih dahulu untuk membuat dan mengelola ruang kelas di server.</span>
          <a href="/akun/" className="gs-btn-primary px-3.5 py-1.5 text-xs">Masuk Akun</a>
        </div>
      )}

      <div className="gs-card p-5 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#080b14]">Buka Ruang Class Multiplayer</h2>
          <p className="text-sm text-zinc-600 mt-0.5">
            Sinkronisasi berbasis ruang bersama, progres misi, dan papan skor tanpa gerakan avatar real-time. Murid cukup memasukkan kode ruang dan nama panggilan.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="rm-game">Pilih Permainan</label>
            <select
              id="rm-game"
              className="gs-input"
              value={selectedGameId}
              onChange={e => setSelectedGameId(e.target.value)}
            >
              {games.map(g => {
                const gMeta = GENRE_CATALOG.find(x => x.id === resolveGenre(g.config, g.genre)) || GENRE_CATALOG[0];
                return (
                  <option key={g.id} value={g.id}>{g.title} ({gMeta.shortName} · {g.subject})</option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="rm-dur">Durasi (menit)</label>
            <input
              id="rm-dur"
              type="number"
              min={10}
              max={90}
              className="gs-input tabular-nums"
              value={durationMin}
              onChange={e => setDurationMin(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="rm-cap">Kapasitas Murid</label>
            <select
              id="rm-cap"
              className="gs-input tabular-nums"
              value={maxPlayers}
              disabled={mode === 'api'}
              onChange={e => setMaxPlayers(Number(e.target.value))}
            >
              {mode === 'local' && <option value={20}>20 murid</option>}
              {mode === 'local' && <option value={30}>30 murid</option>}
              <option value={40}>40 murid (maksimum)</option>
            </select>
          </div>
        </div>

        {mode === 'api' && classQuota && (
          <p className="text-xs font-semibold text-[#0369a1] break-words">
            Sisa jatah ruang kelas: {classQuota.monthlyLeft} dari {classQuota.limit} sesi bulan ini{classQuota.creditsLeft > 0 ? `, ditambah ${classQuota.creditsLeft} sesi tambahan` : ''}. Satu sesi terpakai saat Anda menekan Mulai.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-zinc-600">
            {mode === 'api'
              ? 'Mode API Produksi: kapasitas ruang dan kuota ditentukan otomatis oleh entitlement akun di server.'
              : 'Mode Pratinjau Lokal: ruang hanya tersinkron antar tab di peramban ini (BroadcastChannel).'}
          </span>
          <button
            type="button"
            disabled={!games.length || (mode === 'api' && !teacherAuthed)}
            onClick={() => {
              const g = games.find(x => x.id === selectedGameId) || games[0];
              if (g) onCreateRoom(g, durationMin, maxPlayers);
            }}
            className="gs-btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Ruang Kelas</span>
          </button>
        </div>
      </div>

      {!activeRoom ? (
        <div className="gs-card p-8 text-center text-sm text-zinc-600">
          Belum ada ruang kelas aktif. Pilih permainan di atas untuk membuat kode ruang pertama.
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="min-w-0 gs-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#0369a1]">
                  {STATUS_LABEL[activeRoom.status]}
                </span>
                <h3 className="text-base font-bold truncate mt-0.5">{activeRoom.title}</h3>
                <p className="text-xs text-zinc-600 mt-0.5">
                  {tglPendek(activeRoom.createdAt)} · {activeRoom.durationMin} menit
                </p>
              </div>
              {rooms.length > 1 && (
                <select
                  aria-label="Pilih ruang"
                  className="gs-input !w-auto !py-1 text-xs"
                  value={activeRoom.code}
                  onChange={e => setActiveCode(e.target.value)}
                >
                  {rooms.map(r => (
                    <option key={r.id} value={r.code}>{r.code}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="gs-sand p-4 text-center space-y-2">
              <span className="block text-xs text-zinc-600">Kode Ruang</span>
              <span className="block font-mono text-2xl font-extrabold tracking-widest text-[#080b14]">
                {activeRoom.code}
              </span>
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt={`QR Kode Ruang ${activeRoom.code}`}
                  className="w-36 h-36 mx-auto rounded-lg border border-[#e5e0da] bg-white p-1"
                />
              )}
              {canShareFullCode ? (
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyText(activeRoom.code, 'code')}
                    className="gs-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied === 'code' ? 'Disalin' : 'Salin kode'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`${window.location.origin}/tools/game-studio/?kode=${activeRoom.code}`, 'link')}
                    className="gs-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied === 'link' ? 'Disalin' : 'Salin tautan'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-zinc-600">
                  {activeRoom.status === 'waiting' || activeRoom.status === 'running'
                    ? 'Kode lengkap hanya ada di perangkat tempat ruang ini dibuat. Dari perangkat ini Anda tetap dapat memulai atau menutup ruang. Untuk mendapat kode baru, tutup ruang ini lalu buat ruang baru.'
                    : 'Ruang ini sudah selesai, jadi kodenya tidak dipakai lagi.'}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              {activeRoom.status === 'waiting' && (
                <button
                  type="button"
                  onClick={() => onSetStatus(activeRoom, 'running')}
                  className="gs-btn-primary py-2 text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4" />
                  <span>Mulai Sesi</span>
                </button>
              )}
              {canShareFullCode && (
                <button
                  type="button"
                  onClick={() => onOpenJoinDemo(activeRoom.code)}
                  className="gs-btn-secondary py-2 text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Users className="w-4 h-4" />
                  <span>Coba Masuk sebagai Murid</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => exportRoomExcel(activeRoom)}
                className="gs-btn-secondary py-2 text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Rekap Excel</span>
              </button>
              {(activeRoom.status === 'waiting' || activeRoom.status === 'running') && (
                <button
                  type="button"
                  onClick={() => onSetStatus(activeRoom, 'closed')}
                  className="gs-btn-danger py-2 text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <Square className="w-4 h-4" />
                  <span>Tutup Ruang</span>
                </button>
              )}
            </div>
            {galatExcel && <p role="alert" className="mt-2 text-sm text-rose-800">{galatExcel}</p>}
          </div>

          <div className="lg:col-span-2 min-w-0 gs-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">Papan Skor & Progres Murid</h3>
                <p className="text-xs text-zinc-600 tabular-nums">
                  {activeSeatDisplay} aktif / {activeRoom.maxPlayers} kapasitas · {visibleParticipants.length} total bergabung
                </p>
              </div>
              <span className="text-xs text-zinc-600">
                Pembaruan dikirim per misi selesai
              </span>
            </div>

            {visibleParticipants.length === 0 ? (
              <div className="gs-sand p-8 text-center text-sm text-zinc-600">
                Belum ada murid di ruang ini. Bagikan kode atau klik &ldquo;Coba Masuk sebagai Murid&rdquo; untuk menguji alur ruang kelas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#e5e0da] text-left text-xs text-zinc-600">
                      <th className="hidden sm:table-cell py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Murid</th>
                      <th className="py-2 pr-3">Progres</th>
                      <th className="py-2 pr-3 text-right">Skor</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {visibleParticipants.map((p, idx) => {
                      const pct = p.missionsTotal > 0 ? Math.round((p.missionsDone / p.missionsTotal) * 100) : 0;
                      return (
                        <tr key={p.id} className="border-b border-[#e5e0da]/70 last:border-0">
                          <td className="hidden sm:table-cell py-2.5 pr-3 font-mono text-xs">{idx + 1}</td>
                          <td className="py-2.5 pr-3 font-semibold">{p.nickname}</td>
                          <td className="py-2.5 pr-3 min-w-20 sm:min-w-[140px]">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-[#e5e0da] overflow-hidden">
                                <div className="h-full bg-[#0369a1]" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-xs text-zinc-600">{p.missionsDone}/{p.missionsTotal}</span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 text-right font-bold">{p.score}</td>
                          <td className="py-2.5 pr-3 text-xs">
                            {p.status === 'finished' ? 'Selesai' : 'Aktif'}
                          </td>
                          <td className="py-2.5 text-right">
                            {(activeRoom.status === 'waiting' || activeRoom.status === 'running') && (
                              <button
                                type="button"
                                onClick={() => onKick(activeRoom, p.id)}
                                className="gs-btn-danger px-2 py-1 text-xs inline-flex items-center gap-1"
                                aria-label={`Keluarkan ${p.nickname}`}
                                title="Keluarkan murid"
                              >
                                <UserX className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Keluarkan</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeRoom && mode === 'api' && teacherAuthed && (
        <Suspense fallback={<div className="gs-skeleton h-24 w-full" />}>
          <LaporanRuang key={activeRoom.id} roomId={activeRoom.id} />
        </Suspense>
      )}
      {rooms.length > 0 && (mode === 'local' || teacherAuthed) && (
        <Suspense fallback={<div className="gs-skeleton h-16 w-full" />}>
          <DasborTurnamen mode={mode} games={games} rooms={rooms} />
        </Suspense>
      )}
    </div>
  );
}
