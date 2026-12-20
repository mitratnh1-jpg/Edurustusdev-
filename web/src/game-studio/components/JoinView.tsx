import { useEffect, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { AVATAR_OPTIONS } from '../templates';
import { readStoredDifficulty, saveStoredDifficulty } from '../difficulty';
import { DifficultySelector } from './DifficultySelector';
import { joinLocalRoom, loadStore, subscribeStore } from '../storage';
import { fetchRoomPublicApi, joinRoomApi, readStudentSession, saveStudentSession } from '../api';
import { masukLayarPenuh } from '../layarPenuh';
import type { AppMode, AvatarId, DifficultyLevel, GameConfig, Participant, RoomRecord } from '../types';

export interface JoinedSessionPayload {
  room: RoomRecord;
  participant: Participant;
  studentToken?: string;
  difficulty?: DifficultyLevel;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
}

interface JoinViewProps {
  mode: AppMode;
  initialCode?: string;
  onJoined: (payload: JoinedSessionPayload) => void;
  onBack: () => void;
}

export function JoinView({ mode, initialCode = '', onJoined, onBack }: JoinViewProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<AvatarId>('penjelajah');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(() => readStoredDifficulty());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState<JoinedSessionPayload | null>(null);

  useEffect(() => {
    const saved = readStudentSession(initialCode || undefined);
    if (saved && mode === 'api') {
      setCode(saved.code);
      setNickname(saved.nickname);
      setAvatar(saved.avatar);
    }
  }, [initialCode, mode]);

  useEffect(() => {
    if (!waiting) return;
    if (mode === 'api') {
      const id = window.setInterval(async () => {
        try {
          const info = await fetchRoomPublicApi(waiting.room.code);
          if (info.status === 'closed' || info.status === 'finished') {
            setWaiting(null);
            setError('Ruang sudah ditutup oleh guru.');
            return;
          }
          if (info.status === 'running') {
            onJoined({ ...waiting, room: { ...waiting.room, status: 'running' } });
          }
        } catch {
          return;
        }
      }, 5000);
      return () => window.clearInterval(id);
    }
    const sync = () => {
      const store = loadStore();
      const latest = store.rooms.find(r => r.code === waiting.room.code);
      if (!latest || latest.status === 'closed' || latest.status === 'finished') {
        setWaiting(null);
        setError('Ruang sudah ditutup oleh guru.');
        return;
      }
      if (latest.status === 'running') {
        onJoined({ ...waiting, room: latest });
      }
    };
    sync();
    return subscribeStore(sync);
  }, [waiting, mode, onJoined]);

  async function handleJoin(e: React.FormEvent) {
    masukLayarPenuh();
    e.preventDefault();
    setError('');
    if (mode === 'api') {
      const cleanCode = code.trim().toUpperCase();
      setBusy(true);
      try {
        const saved = readStudentSession(cleanCode);
        const res = await joinRoomApi(cleanCode, nickname, avatar, saved?.token);
        saveStudentSession({
          code: res.room.code,
          token: res.token,
          participantId: res.participantId,
          nickname: saved?.token && res.resumed ? saved.nickname : nickname.trim(),
          avatar: saved?.token && res.resumed ? saved.avatar : avatar,
        });
        const room: RoomRecord = {
          id: res.room.code,
          code: res.room.code,
          gameId: res.room.code,
          title: res.room.title,
          status: res.room.status,
          maxPlayers: 20,
          durationMin: res.room.duration_min,
          createdAt: new Date().toISOString(),
          startedAt: null,
          endedAt: null,
          expiresAt: res.room.expires_at,
          configSnapshot: res.config as GameConfig,
          participants: [],
        };
        const participant: Participant = {
          id: res.participantId,
          nickname: saved?.token && res.resumed ? saved.nickname : nickname.trim(),
          avatar: saved?.token && res.resumed ? saved.avatar : avatar,
          status: 'active',
          score: res.progress.score,
          missionsDone: res.progress.answered_ids.length,
          missionsTotal: res.config.missions.length,
          correctCount: res.progress.correct_count,
          wrongCount: res.progress.wrong_count,
          starsCollected: res.progress.stars_collected,
          joinedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        };
        const payload: JoinedSessionPayload = {
          room,
          participant,
          studentToken: res.token,
          difficulty,
          initialProgress: {
            score: res.progress.score,
            correctCount: res.progress.correct_count,
            wrongCount: res.progress.wrong_count,
            answeredIds: res.progress.answered_ids,
          },
        };
        if (room.status === 'running' || res.resumed) onJoined(payload);
        else setWaiting(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal bergabung ke ruang kelas.');
      } finally {
        setBusy(false);
      }
      return;
    }

    const res = joinLocalRoom(code, nickname, avatar);
    if ('error' in res) {
      setError(res.error);
      return;
    }
    const payload: JoinedSessionPayload = { room: res.room, participant: res.participant, difficulty };
    if (res.room.status === 'running') onJoined(payload);
    else setWaiting(payload);
  }

  return (
    <div className="max-w-lg mx-auto space-y-5 py-4">
      <button type="button" onClick={onBack} className="gs-btn-secondary px-3 py-1.5 text-sm inline-flex items-center gap-1.5">
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Game Studio</span>
      </button>

      <div className="gs-card p-6 space-y-5">
        <div>
          <h2 className="text-xl font-extrabold text-[#080b14]">Gabung Ruang Kelas</h2>
          <p className="text-sm text-zinc-600 mt-1">
            Masukkan kode ruang dari guru dan nama panggilanmu. Tidak perlu membuat akun, email, atau nomor telepon.
          </p>
        </div>

        {mode === 'local' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            Mode Pratinjau Lokal: kode ruang hanya terhubung antar tab di peramban yang sama, belum lintas perangkat HP/laptop.
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
            {error}
          </div>
        )}

        {waiting ? (
          <div className="gs-sand p-5 text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Terhubung ke ruang</p>
            <h3 className="text-lg font-bold">{waiting.room.title}</h3>
            <p className="text-sm text-zinc-700">
              Hai, <b>{waiting.participant.nickname}</b>! Menunggu guru memulai sesi kelas...
            </p>
            <button
              type="button"
              onClick={() => { masukLayarPenuh(); onJoined(waiting); }}
              className="gs-btn-primary px-4 py-2 text-sm inline-flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" />
              <span>Masuk ke Permainan Sekarang</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="jn-code">Kode Ruang (8 karakter)</label>
              <input
                id="jn-code"
                className="gs-input font-mono text-lg tracking-widest uppercase text-center"
                maxLength={8}
                placeholder="ABCDEFGH"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1" htmlFor="jn-nick">Nama Panggilan</label>
              <input
                id="jn-nick"
                className="gs-input"
                maxLength={32}
                placeholder="Contoh: Bima"
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                required
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-700 mb-1.5">Pilih Karakter</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AVATAR_OPTIONS.map(av => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatar(av.id)}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium flex items-center gap-2 ${
                      avatar === av.id
                        ? 'border-[#0369a1] bg-sky-50 text-[#080b14]'
                        : 'border-[#e5e0da] bg-white text-zinc-700 hover:bg-[#f4f1ec]'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: av.coat }} />
                    <span className="truncate">{av.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="gs-sand p-3">
              <DifficultySelector
                value={difficulty}
                onChange={level => {
                  setDifficulty(level);
                  saveStoredDifficulty(level);
                }}
                compact
              />
            </div>

            <button type="submit" disabled={busy} className="gs-btn-primary w-full py-2.5 text-sm">
              {busy ? 'Menghubungkan...' : 'Masuk ke Ruang'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
