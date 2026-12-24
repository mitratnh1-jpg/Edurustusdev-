import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { tglAngka, tglPendek } from '../../lib/tanggal';
import type { ModulNilai } from '../../lib/sambungHadir';
import { PilihKelasHadir } from '../../lib/PilihKelasHadir';
import { namaMisi, type IdMisi } from '../misiNusantara';
import { PilihMisi } from './PilihMisi';
import { closeLinkApi, createLinkApi, linkDaftarApi, linkReportApi, listLinksApi, rotateLinkApi, type LinkReport, type LinkRow } from '../api';
import { isCampaignGame } from '../campaign';
import { resolveGenre } from '../contentAdapter';
import { genreGreenway } from '../greenway3d';
import { lembarLaporan, susunLaporan, type BarisLaporan } from '../laporan';
import type { GameRecord } from '../types';

const LaporanBelajarPanel = lazy(() => import('./LaporanBelajarPanel').then(m => ({ default: m.LaporanBelajarPanel })));
const KeHadir = lazy(() => import('../../lib/KeHadir').then(m => ({ default: m.KeHadir })));

interface LinkPanelProps {
  game: GameRecord;
  boleh3d: boolean;
  onClose: () => void;
}

const HARI = [1, 3, 7, 14, 30];
const jamWib = (iso: string) => new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const durasi = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const barisLaporan = (l: LinkReport): BarisLaporan[] => l.sessions.map(s => ({ nama: s.player_name, kelas: s.class_name, selesai: s.status === 'completed', skor: s.score, dijawab: s.missions_done, soal: s.missions_total, detik: s.duration_sec, jawaban: s.jawaban || {} }));
const STATUS: Record<LinkRow['status'], string> = { active: 'Aktif', closed: 'Ditutup', expired: 'Habis masa berlaku' };

async function salinTeks(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    return false;
  }
}

export function LinkPanel({ game, boleh3d, onClose }: LinkPanelProps) {
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [batas, setBatas] = useState({ links: 0, link_sessions: 0 });
  const [memuat, setMemuat] = useState(true);
  const [hari, setHari] = useState(7);
  const [maks, setMaks] = useState(0);
  const [kode, setKode] = useState('');
  const [versi3d, setVersi3d] = useState(Boolean(game.config.nusantara));
  const [kelas, setKelas] = useState<string[]>([]);
  const [misi, setMisi] = useState<IdMisi[]>([]);
  const [baru, setBaru] = useState<{ url: string; title: string } | null>(null);
  const [laporan, setLaporan] = useState<LinkReport | null>(null);
  const baris = useMemo(() => (laporan ? barisLaporan(laporan) : []), [laporan]);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    try {
      const r = await listLinksApi();
      setLinks(r.links.filter(l => l.game_id === game.id));
      setBatas(r.limits);
      setMaks(m => m || Math.min(40, r.limits.link_sessions));
      setGalat('');
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Gagal memuat tautan.');
    } finally {
      setMemuat(false);
    }
  }, [game.id]);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const bisa3d = boleh3d && !isCampaignGame(game) && genreGreenway(resolveGenre(game.config, game.genre)) && game.config.missions.length > 0;
  const urlDari = (token: string) => `${window.location.origin}/tools/game-studio/#tugas=${token}${bisa3d && versi3d ? '&versi=3d' : ''}`;

  async function jalankan(fn: () => Promise<void>) {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    setPesan('');
    try {
      await fn();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Permintaan gagal.');
    } finally {
      setSibuk(false);
    }
  }

  const ambilDaftar = async () => (kelas.length ? (await import('../../lib/sambungHadir')).daftarDariHadir(kelas) : []);
  const pilihMisi = bisa3d && versi3d;
  const susunNilai = useCallback((nh: ModulNilai, k: Parameters<ModulNilai['kirimanGame']>[2]) => (laporan ? nh.kirimanGame(laporan.link.id, laporan.sessions, k) : []), [laporan]);

  const buat = () => jalankan(async () => {
    const daftar = await ambilDaftar();
    const r = await createLinkApi({ gameId: game.id, days: hari, max_sessions: maks, access_code: kode.trim(), daftar, misi: pilihMisi ? misi : [] });
    setBaru({ url: urlDari(r.token), title: r.title });
    setKode('');
    await muat();
  });

  const gantiToken = (l: LinkRow) => jalankan(async () => {
    if (!window.confirm('Buat ulang token? Tautan lama langsung tidak bisa dipakai. Murid yang sedang bermain tetap bisa menyelesaikan sesinya.')) return;
    const r = await rotateLinkApi(l.id);
    setBaru({ url: urlDari(r.token), title: l.title });
    await muat();
  });

  const tutup = (l: LinkRow) => jalankan(async () => {
    if (!window.confirm('Tutup tautan ini? Murid baru tidak bisa masuk dan sesi yang berjalan tidak bisa mengirim jawaban lagi.')) return;
    await closeLinkApi(l.id);
    if (laporan?.link.id === l.id) setLaporan(null);
    await muat();
  });

  const perbaruiDaftar = (l: LinkRow) => jalankan(async () => {
    const r = await linkDaftarApi(l.id, await ambilDaftar());
    setPesan(`Daftar nama diperbarui: ${r.kelas.join(', ')} (${r.murid} murid). Tautannya tetap sama.`);
  });

  const lihat = (l: LinkRow) => jalankan(async () => {
    setLaporan(await linkReportApi(l.id));
    await muat();
  });

  async function unduhExcel() {
    if (!laporan) return;
    const [XLSX, nh] = await Promise.all([import('xlsx'), import('../../akun/nilaiHadir')]);
    const k = nh.muatKonversi(laporan.link.id);
    const baris = laporan.sessions.map(s => ({
      Nama: s.player_name,
      Kelas: s.class_name,
      Status: s.status === 'completed' ? 'Selesai' : s.status === 'running' ? 'Berjalan' : 'Kedaluwarsa',
      XP: s.score,
      'XP Maksimal': s.max_score,
      'Nilai (0-100)': s.status === 'completed' && s.max_score > 0 ? nh.xpKeNilai(s.score, s.max_score, k) : '',
      Benar: s.correct_count,
      Salah: s.wrong_count,
      'Soal Dijawab': s.missions_done,
      'Jumlah Soal': s.missions_total,
      Durasi: durasi(s.duration_sec),
      Mulai: `${tglAngka(s.started_at)} ${jamWib(s.started_at)}`,
      Selesai: s.finished_at ? `${tglAngka(s.finished_at)} ${jamWib(s.finished_at)}` : '',
    }));
    const ws = XLSX.utils.json_to_sheet(baris.length ? baris : [{ Info: 'Belum ada murid yang masuk.' }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nilai Game');
    for (const l of lembarLaporan(susunLaporan(laporan.soal || [], barisLaporan(laporan)))) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(l.baris), l.nama);
    XLSX.writeFile(wb, `nilai-${laporan.link.title.replace(/[^\w-]+/g, '-').slice(0, 40)}.xlsx`);
  }

  const aktif = links.filter(l => l.status === 'active').length;

  return (
    <div className="gs-scroll-panel fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="gs-link-title">
      <div className="gs-scroll-panel w-full max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Tautan tugas PRO</p>
            <h2 id="gs-link-title" className="text-lg font-extrabold text-[#080b14] leading-tight mt-0.5 break-words">{game.title}</h2>
            <p className="text-xs text-zinc-600 mt-1">Murid bermain kapan saja lewat tautan bertoken. Jawaban dinilai server dan nilai masuk ke laporan ini.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="w-9 h-9 rounded-xl bg-red-600 text-white hover:bg-red-700 inline-flex items-center justify-center shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {galat && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">{galat}</p>}
        {pesan && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">{pesan}</p>}

        {baru && (
          <section className="rounded-xl border border-sky-200 bg-sky-50 p-4 space-y-2" aria-labelledby="gs-link-baru">
            <h3 id="gs-link-baru" className="text-sm font-bold text-sky-950">Tautan siap dibagikan</h3>
            <p className="text-xs text-sky-950">Token hanya tampil sekali. Salin sekarang; bila hilang, buat ulang token.</p>
            <input readOnly className="gs-input font-mono text-[11px]" value={baru.url} aria-label="Tautan tugas" onFocus={e => e.currentTarget.select()} />
            <div className="flex flex-col sm:flex-row gap-2">
              <button type="button" className="gs-btn-primary flex-1 py-2 text-sm" onClick={async () => setPesan((await salinTeks(baru.url)) ? 'Tautan tugas tersalin.' : 'Gagal menyalin. Salin manual dari kotak di atas.')}>Salin tautan</button>
              <a className="gs-btn-secondary flex-1 py-2 text-sm text-center" href={`https://wa.me/?text=${encodeURIComponent(`${baru.title}\n${baru.url}`)}`} target="_blank" rel="noopener noreferrer">Bagikan lewat WhatsApp</a>
            </div>
          </section>
        )}

        <section className="gs-card p-4 space-y-3" aria-labelledby="gs-link-buat">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="gs-link-buat" className="text-sm font-bold">Buat tautan baru</h3>
            <span className="text-[11px] text-zinc-600 tabular-nums">{aktif} aktif untuk game ini · maks. {batas.links} tautan aktif di akun</span>
          </div>
          <PilihKelasHadir kunci={`game.${game.id}`} dipilih={kelas} onUbah={setKelas} />
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              Masa berlaku
              <select className="gs-input mt-1" value={hari} onChange={e => setHari(Number(e.target.value))}>
                {HARI.map(h => <option key={h} value={h}>{h} hari</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              Batas murid
              <input className="gs-input mt-1" type="number" inputMode="numeric" min={1} max={batas.link_sessions || 1} value={maks || ''} onChange={e => setMaks(Math.max(1, Math.min(batas.link_sessions || 1, Math.round(Number(e.target.value) || 1))))} />
            </label>
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              Kode akses kelas (opsional)
              <input className="gs-input mt-1 uppercase" maxLength={12} value={kode} onChange={e => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Contoh: 7A2026" />
            </label>
          </div>
          {bisa3d && (
            <label className="flex items-start gap-2 rounded-xl border border-[#e5e0da] bg-white p-3 text-xs min-w-0 cursor-pointer">
              <input type="checkbox" className="mt-0.5 shrink-0" checked={versi3d} onChange={e => setVersi3d(e.target.checked)} />
              <span className="min-w-0">
                <span className="block font-semibold text-zinc-800">Buka di Ekspedisi Nusantara 3D</span>
                <span className="block text-zinc-600 mt-0.5">Murid tetap bisa memilih versi 2D ringan bila HP-nya tidak kuat. Berlaku juga saat membuat ulang token.</span>
              </span>
            </label>
          )}
          {pilihMisi && <PilihMisi dipilih={misi} onUbah={setMisi} />}
          {kode && kode.length < 4 && <p className="text-[11px] font-semibold text-red-700">Kode akses minimal 4 huruf atau angka.</p>}
          <button type="button" disabled={sibuk || memuat || batas.links <= 0 || (kode.length > 0 && kode.length < 4)} onClick={buat} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
            Buat tautan tugas
          </button>
          <p className="text-[11px] text-zinc-600">Tautan bisa diteruskan ke orang lain. Kode akses kelas menambah lapisan, tetapi juga bisa dibagikan. Tutup tautan bila tugas selesai.</p>
        </section>

        <section className="space-y-2" aria-labelledby="gs-link-daftar">
          <h3 id="gs-link-daftar" className="text-sm font-bold">Tautan game ini</h3>
          {memuat ? (
            <div className="gs-skeleton h-16 w-full" />
          ) : links.length === 0 ? (
            <p className="text-xs text-zinc-600">Belum ada tautan untuk game ini.</p>
          ) : (
            <ul className="space-y-2">
              {links.map(l => (
                <li key={l.id} className="gs-card p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold">#tugas={l.token_hint}</span>
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${l.status === 'active' ? 'bg-emerald-50 text-emerald-900' : 'bg-zinc-100 text-zinc-700'}`}>{STATUS[l.status]}</span>
                  </div>
                  <p className="text-xs text-zinc-700 tabular-nums">
                    {l.sessions_count}/{l.max_sessions} murid masuk · {l.results_count} selesai · berlaku sampai {tglPendek(l.expires_at)}{l.has_code ? ' · pakai kode akses' : ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={sibuk} onClick={() => lihat(l)} className="gs-btn-secondary px-3 py-1.5 text-xs">Lihat hasil</button>
                    {l.status === 'active' && (
                      <>
                        {kelas.length > 0 && <button type="button" disabled={sibuk} onClick={() => perbaruiDaftar(l)} className="gs-btn-secondary px-3 py-1.5 text-xs">Pakai kelas yang dicentang</button>}
                        <button type="button" disabled={sibuk} onClick={() => gantiToken(l)} className="gs-btn-danger px-3 py-1.5 text-xs">Buat ulang token</button>
                        <button type="button" disabled={sibuk} onClick={() => tutup(l)} className="gs-btn-danger px-3 py-1.5 text-xs">Tutup tautan</button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {laporan && (
          <section className="gs-card p-4 space-y-3" aria-labelledby="gs-link-lapor">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="gs-link-lapor" className="text-sm font-bold">Hasil murid ({laporan.sessions.length})</h3>
              <button type="button" onClick={unduhExcel} disabled={!laporan.sessions.length} className="gs-btn-secondary px-3 py-1.5 text-xs disabled:opacity-50">Unduh Excel</button>
            </div>
            {(laporan.link.kelas?.length || laporan.link.misi?.length) ? <p className="text-xs text-zinc-700 break-words">{laporan.link.kelas?.length ? `Kelas: ${laporan.link.kelas.join(', ')}. ` : ''}{laporan.link.misi?.length ? `Misi: ${namaMisi(laporan.link.misi)}.` : ''}</p> : null}
            <p className={`text-xs ${laporan.monitor.spike ? 'font-semibold text-red-800' : 'text-zinc-600'}`}>
              {laporan.monitor.spike ? 'Lonjakan: ' : ''}{laporan.monitor.starts_10m} murid masuk dalam 10 menit terakhir, {laporan.monitor.starts_1h} dalam 1 jam.
              {laporan.monitor.spike ? ' Bila tidak wajar, buat ulang token atau tutup tautan.' : ''}
            </p>
            {laporan.sessions.length === 0 ? (
              <p className="text-xs text-zinc-600">Belum ada murid yang masuk.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[#e5e0da] text-left text-zinc-600">
                      <th className="py-1.5 pr-2">Nama</th>
                      <th className="py-1.5 pr-2">Kelas</th>
                      <th className="py-1.5 pr-2">Skor</th>
                      <th className="py-1.5 pr-2">Benar</th>
                      <th className="py-1.5 pr-2">Durasi</th>
                      <th className="py-1.5">Selesai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laporan.sessions.map((s, i) => (
                      <tr key={i} className="border-b border-[#e5e0da]/70 last:border-0">
                        <td className="py-1.5 pr-2 font-semibold break-words">{s.player_name}</td>
                        <td className="py-1.5 pr-2">{s.class_name || '-'}</td>
                        <td className="py-1.5 pr-2">{s.score}/{s.max_score}</td>
                        <td className="py-1.5 pr-2">{s.correct_count}/{s.missions_total}</td>
                        <td className="py-1.5 pr-2">{s.status === 'completed' ? durasi(s.duration_sec) : '-'}</td>
                        <td className="py-1.5">{s.finished_at ? `${tglAngka(s.finished_at)} ${jamWib(s.finished_at)}` : s.status === 'running' ? 'Berjalan' : 'Kedaluwarsa'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {laporan.sessions.length > 0 && laporan.soal && (
              <details className="rounded-xl border border-[#e5e0da] bg-[#fffdf7]">
                <summary className="cursor-pointer px-3 py-3 text-sm font-bold text-[#080b14]">Laporan belajar per soal</summary>
                <div className="px-3 pb-3">
                  <Suspense fallback={<div className="gs-skeleton h-24 w-full" />}>
                    <LaporanBelajarPanel soal={laporan.soal} baris={baris} />
                  </Suspense>
                </div>
              </details>
            )}
            <Suspense fallback={<div className="gs-skeleton h-24 w-full" />}>
              <KeHadir key={laporan.link.id} jenis="game" refId={laporan.link.id} title={laporan.link.title} susun={susunNilai} />
            </Suspense>
          </section>
        )}
      </div>
    </div>
  );
}
