import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { masukLayarPenuh } from '../layarPenuh';
import { FullscreenGuard } from './FullscreenGuard';
import { rapikanDataMurid, bacaTautanMurid, jam, kirimKeSpreadsheet, tautanEmail, tautanWa, tautanWaPilih, teksHasil, type HasilMurid } from '../kirimNilai';
import type { EngineSnapshot } from '../types';

const QuizRacingGame = lazy(() => import('./QuizRacingGame').then(m => ({ default: m.QuizRacingGame })));

interface StudentLinkViewProps {
  hash?: string;
  raw?: unknown;
  offline?: boolean;
}

const clip = (v: string, n: number) => v.replace(/\s+/g, ' ').trim().slice(0, n);

export function StudentLinkView({ hash = '', raw, offline = false }: StudentLinkViewProps) {
  const data = useMemo(() => (raw !== undefined ? rapikanDataMurid(raw) : bacaTautanMurid(hash)), [hash, raw]);
  const [nama, setNama] = useState('');
  const [kelas, setKelas] = useState(() => data?.game.className || '');
  const [tahap, setTahap] = useState<'isi' | 'main' | 'hasil'>('isi');
  const [hasil, setHasil] = useState<HasilMurid | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const [muted, setMuted] = useState(false);
  const [pesan, setPesan] = useState('');
  const [kirimGs, setKirimGs] = useState<'idle' | 'proses' | 'ok' | 'gagal'>('idle');
  const [punyaHasil, setPunyaHasil] = useState(false);

  useEffect(() => {
    if (tahap === 'main' && (window.history.state as { gs?: string } | null)?.gs !== 'play') window.history.pushState({ gs: 'play' }, '');
  }, [tahap]);

  useEffect(() => {
    const onPop = () => setTahap(t => (t === 'main' ? (punyaHasil ? 'hasil' : 'isi') : t));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [punyaHasil]);

  if (!data) {
    return (
      <main className="min-h-screen bg-[#fcfbfa] flex items-center justify-center p-4">
        <div className="gs-card max-w-md w-full p-6 text-center space-y-3">
          <h1 className="text-xl font-extrabold text-[#080b14]">Game tidak bisa dibuka</h1>
          <p className="text-sm text-zinc-700">Berkas atau tautan rusak. Minta guru mengirim ulang berkas game.</p>
        </div>
      </main>
    );
  }

  const { game, kirim } = data;
  const soal = game.config.missions.length;
  const namaOk = clip(nama, 60).length >= 2;
  const teks = hasil ? teksHasil(game.title, hasil) : '';

  function selesai(snap: EngineSnapshot, maxScore: number) {
    const ke = percobaan + 1;
    setPercobaan(ke);
    setHasil({
      nama: clip(nama, 60),
      kelas: clip(kelas, 30),
      skor: Math.max(0, Math.round(snap.score)),
      skorMaks: Math.max(0, Math.round(maxScore)),
      benar: snap.correctCount,
      salah: snap.wrongCount,
      soal,
      detik: snap.elapsedSec,
      percobaan: ke,
    });
    setKirimGs('idle');
    setPesan('');
    setPunyaHasil(true);
  }

  async function keSpreadsheet() {
    if (!hasil || kirimGs === 'proses') return;
    setKirimGs('proses');
    try {
      setKirimGs((await kirimKeSpreadsheet(kirim.skrip, game.title, hasil)) ? 'ok' : 'gagal');
    } catch {
      setKirimGs('gagal');
    }
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
      setPesan('Ringkasan tersalin. Tempel di chat untuk guru.');
    } catch {
      setPesan('Gagal menyalin. Tekan lama teks ringkasan untuk menyalin.');
    }
  }

  if (tahap === 'main') {
    return (
      <FullscreenGuard>{held => (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#fcfbfa] p-6"><div className="gs-skeleton h-40 w-full max-w-md" /></div>}>
        <QuizRacingGame
          holdPause={held}
          game={game}
          playerName={clip(nama, 60)}
          mode="solo"
          muted={muted}
          difficulty={game.config.difficulty}
          onToggleMute={() => setMuted(m => !m)}
          onComplete={selesai}
          onExit={() => {
            if ((window.history.state as { gs?: string } | null)?.gs === 'play') window.history.back();
            else setTahap(hasil ? 'hasil' : 'isi');
          }}
          exitLabel="Lihat hasil & kirim nilai"
        />
      </Suspense>
      )}</FullscreenGuard>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfbfa] text-[#080b14] flex flex-col">
      <header className="border-b border-[#e5e0da] bg-[#fcfbfa]">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
          {!offline && <img src="/logo-mark.svg" width={28} height={28} alt="" className="w-7 h-7" />}
          <span className="leading-none">
            <span className="block text-[11px] font-medium text-zinc-600">Rutusdev Edu</span>
            <span className="block text-sm font-extrabold">Game Studio</span>
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 space-y-5">
        <section className="gs-card p-5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Quiz Racing{game.subject ? ` · ${game.subject}` : ''}</p>
          <h1 className="text-2xl font-extrabold leading-tight break-words">{game.title}</h1>
          {game.instructions && <p className="text-sm text-zinc-700 break-words">{game.instructions}</p>}
          <p className="text-xs text-zinc-600">{soal} soal{kirim.namaGuru ? ` · dari ${kirim.namaGuru}` : ''}</p>
        </section>

        {tahap === 'isi' && (
          <section className="gs-card p-5 space-y-4" aria-labelledby="gs-murid-isi">
            <h2 id="gs-murid-isi" className="text-base font-bold">Isi identitas</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-zinc-700 min-w-0">
                Nama
                <input className="gs-input mt-1" maxLength={60} autoComplete="name" value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama lengkap" />
              </label>
              <label className="block text-xs font-semibold text-zinc-700 min-w-0">
                Kelas
                <input className="gs-input mt-1" maxLength={30} value={kelas} onChange={e => setKelas(e.target.value)} placeholder="Contoh: VII-B" />
              </label>
            </div>
            <button type="button" disabled={!namaOk} onClick={() => { masukLayarPenuh(); setTahap('main'); }} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
              Mulai bermain
            </button>
            {!namaOk && <p className="text-xs text-zinc-600">Isi nama minimal 2 huruf agar nilai bisa dikenali guru.</p>}
          </section>
        )}

        {tahap === 'hasil' && hasil && (
          <section className="gs-card p-5 space-y-4" aria-labelledby="gs-murid-hasil">
            <h2 id="gs-murid-hasil" className="text-base font-bold">Hasil kamu</h2>
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{hasil.skor}</span>
                <span className="block text-[11px] text-zinc-600">dari {hasil.skorMaks}</span>
              </div>
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Benar</span>
                <span className="block text-xl font-extrabold">{hasil.benar}/{hasil.soal}</span>
              </div>
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold">{jam(hasil.detik)}</span>
              </div>
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-xl border border-[#e5e0da] bg-white p-3 text-xs text-zinc-800">{teks}</pre>

            <div className="space-y-2">
              <h3 className="text-sm font-bold">Kirim nilai ke guru</h3>
              {kirim.skrip && (
                <button type="button" onClick={keSpreadsheet} disabled={kirimGs === 'proses' || kirimGs === 'ok'} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-60">
                  {kirimGs === 'proses' ? 'Mengirim...' : kirimGs === 'ok' ? 'Terkirim ke Spreadsheet guru' : 'Kirim ke Spreadsheet guru'}
                </button>
              )}
              {kirimGs === 'gagal' && <p role="alert" className="text-xs font-semibold text-red-700">Gagal mengirim ke Spreadsheet. Periksa sinyal lalu coba lagi, atau pakai WhatsApp/email.</p>}
              {kirim.wa && (
                <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanWa(kirim.wa, teks)} target="_blank" rel="noopener noreferrer">
                  Kirim lewat WhatsApp{kirim.namaGuru ? ` ke ${kirim.namaGuru}` : ' guru'}
                </a>
              )}
              {kirim.grup && (
                <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanWaPilih(teks)} target="_blank" rel="noopener noreferrer" onClick={() => setPesan('WhatsApp dibuka. Pilih grup kelas, lalu tekan kirim.')}>
                  Kirim ke grup WhatsApp kelas
                </a>
              )}
              {kirim.email && (
                <a className="gs-btn-secondary block w-full py-2.5 text-sm text-center" href={tautanEmail(kirim.email, game.title, hasil, teks)}>
                  Kirim lewat email
                </a>
              )}
              <button type="button" onClick={salin} className="gs-btn-secondary w-full py-2.5 text-sm">Salin ringkasan</button>
              {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
            </div>

            <button type="button" onClick={() => { masukLayarPenuh(); setTahap('main'); }} className="gs-btn-secondary w-full py-2.5 text-sm">Main lagi</button>
            <p className="text-[11px] text-zinc-600">Nilai dihitung di perangkat ini. Ringkasan mencatat percobaan ke berapa.</p>
          </section>
        )}
      </main>
      <footer className="border-t border-[#e5e0da] py-4 px-4 text-center text-xs text-zinc-600">
        Rutusdev Edu Game Studio · Nama dan nilai hanya dikirim ke guru lewat jalur yang kamu pilih. <a href={offline ? 'https://edu.rutusdev.com/privacy/' : '/privacy/'} className="font-semibold text-[#0369a1] underline" target={offline ? '_blank' : undefined} rel="noopener noreferrer">Kebijakan privasi</a>
      </footer>
    </div>
  );
}
