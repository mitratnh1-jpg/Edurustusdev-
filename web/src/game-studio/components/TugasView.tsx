import { useEffect, useState } from 'react';
import { linkInfoApi, linkStartApi, type LinkResult } from '../api';
import { genreGreenway } from '../greenway3d';
import { masukLayarPenuh } from '../layarPenuh';
import { namaTerdaftar, PilihNama } from '../../lib/PilihNama';
import { namaMisi, type IdMisi } from '../misiNusantara';
import type { GameConfig } from '../types';

export interface TugasMulai {
  sessionToken: string;
  title: string;
  nama: string;
  kelas: string;
  config: GameConfig;
  versi3d: boolean;
  misi: IdMisi[];
  progress: { score: number; correct_count: number; wrong_count: number; stars_collected: number; answered_ids: string[] };
}

interface TugasViewProps {
  token: string;
  hasil: (LinkResult & { nama: string }) | null;
  tawarkan3d: boolean;
  namaAwal: string;
  kelasAwal: string;
  onStart: (s: TugasMulai) => void;
}

const durasi = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function kunciPerangkat(token: string): string {
  const k = `rutusdev.game-studio.tugas.${token.slice(0, 12)}`;
  try {
    const ada = localStorage.getItem(k);
    if (ada && /^[A-Za-z0-9-]{16,64}$/.test(ada)) return ada;
    const baru = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(k, baru);
    return baru;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-sementara`;
  }
}

export function TugasView({ token, hasil, tawarkan3d, namaAwal, kelasAwal, onStart }: TugasViewProps) {
  const [info, setInfo] = useState<Awaited<ReturnType<typeof linkInfoApi>> | null>(null);
  const [galat, setGalat] = useState('');
  const [nama, setNama] = useState(namaAwal);
  const [kelas, setKelas] = useState(kelasAwal);
  const [ringan, setRingan] = useState(false);
  const [kode, setKode] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [selesai, setSelesai] = useState<(LinkResult & { nama: string }) | null>(hasil);

  useEffect(() => {
    setSelesai(hasil);
  }, [hasil]);

  useEffect(() => {
    let hidup = true;
    linkInfoApi(token)
      .then(r => { if (hidup) setInfo(r); })
      .catch(err => { if (hidup) setGalat(err instanceof Error ? err.message : 'Tautan tidak bisa dibuka.'); });
    return () => { hidup = false; };
  }, [token]);

  const bisa3d = tawarkan3d && Boolean(info) && genreGreenway(info?.genre || '');
  const versi3d = bisa3d && !ringan;
  const daftar = info?.daftar || [];
  const terkunci = Boolean(info?.berdaftar) && !daftar.length;
  const terdaftar = daftar.length ? namaTerdaftar(daftar, kelas, nama) : null;

  async function bukaDaftar() {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      setInfo(await linkInfoApi(token, kode.trim()));
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Kode belum bisa diperiksa.');
    } finally {
      setSibuk(false);
    }
  }

  async function mulai() {
    if (sibuk) return;
    if (!versi3d) masukLayarPenuh();
    setSibuk(true);
    setGalat('');
    try {
      const r = await linkStartApi({ token, nama: terdaftar?.nama || nama.trim(), kelas: terdaftar?.kelas || kelas.trim(), code: kode.trim(), clientKey: kunciPerangkat(token) });
      if (r.completed === true) {
        setSelesai({ ...r.result, nama: r.player_name });
        return;
      }
      if (r.completed !== false && !('sessionToken' in r)) return;
      onStart({ sessionToken: r.sessionToken, title: r.title, nama: r.player_name, kelas: r.class_name ?? kelas.trim(), config: r.config, versi3d, misi: r.misi || [], progress: r.progress });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Gagal memulai.');
    } finally {
      setSibuk(false);
    }
  }

  const namaOk = info?.berdaftar ? Boolean(terdaftar) : nama.trim().length >= 2;
  const kodeOk = !info?.requires_code || kode.trim().length >= 4;

  return (
    <div className="min-h-screen bg-[#fcfbfa] text-[#080b14] flex flex-col">
      <header className="border-b border-[#e5e0da] bg-[#fcfbfa]">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
          <img src="/logo-mark.svg" width={28} height={28} alt="" className="w-7 h-7" />
          <span className="leading-none">
            <span className="block text-[11px] font-medium text-zinc-600">Rutusdev Edu</span>
            <span className="block text-sm font-extrabold">Game Studio · Tugas</span>
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 space-y-5">
        {!info && !galat && (
          <div className="space-y-3">
            <div className="gs-skeleton h-24 w-full" />
            <div className="gs-skeleton h-40 w-full" />
          </div>
        )}
        {galat && !info && (
          <section className="gs-card p-6 text-center space-y-2">
            <h1 className="text-xl font-extrabold">Tugas tidak bisa dibuka</h1>
            <p className="text-sm text-zinc-700">{galat}</p>
          </section>
        )}
        {info && (
          <section className="gs-card p-5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Tugas dari guru · {info.tasks} soal</p>
            <h1 className="text-2xl font-extrabold leading-tight break-words">{info.title}</h1>
            <p className="text-xs text-zinc-600">Jawaban diperiksa server dan nilai langsung masuk ke guru.</p>
          </section>
        )}

        {info && selesai && (
          <section className="gs-card p-5 space-y-4" aria-labelledby="gs-tugas-hasil">
            <h2 id="gs-tugas-hasil" className="text-base font-bold">Nilai tersimpan, {selesai.nama}</h2>
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{selesai.score}</span>
                <span className="block text-[11px] text-zinc-600">dari {selesai.max_score}</span>
              </div>
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Benar</span>
                <span className="block text-xl font-extrabold">{selesai.correct_count}/{selesai.missions_total}</span>
              </div>
              <div className="gs-sand p-3 min-w-0">
                <span className="block text-xs text-zinc-600">Durasi</span>
                <span className="block text-xl font-extrabold">{durasi(selesai.duration_sec)}</span>
              </div>
            </div>
            <p className="text-xs text-zinc-600">Nilai ini dihitung server. Tugas hanya bisa dikerjakan sekali dari perangkat ini.</p>
          </section>
        )}

        {info && !selesai && (
          <section className="gs-card p-5 space-y-4" aria-labelledby="gs-tugas-isi">
            <h2 id="gs-tugas-isi" className="text-base font-bold">Isi identitas</h2>
            {info.full && <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Kuota murid tautan ini sudah penuh. Murid yang sudah mulai di perangkat ini tetap bisa melanjutkan.</p>}
            <div className="grid sm:grid-cols-2 gap-3">
              {info.requires_code && (
                <label className="block text-xs font-semibold text-zinc-700 min-w-0 sm:col-span-2">
                  Kode akses dari guru
                  <input className="gs-input mt-1 uppercase" maxLength={12} autoComplete="off" value={kode} onChange={e => { setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setGalat(''); }} />
                </label>
              )}
              {daftar.length > 0 ? (
                <PilihNama daftar={daftar} kelas={kelas} nama={nama} onUbah={(k, n) => { setKelas(k); setNama(n); setGalat(''); }} />
              ) : !info.berdaftar && (
                <>
                  <label className="block text-xs font-semibold text-zinc-700 min-w-0">
                    Nama
                    <input className="gs-input mt-1" maxLength={60} autoComplete="name" value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama lengkap" />
                  </label>
                  <label className="block text-xs font-semibold text-zinc-700 min-w-0">
                    Kelas
                    <input className="gs-input mt-1" maxLength={30} value={kelas} onChange={e => setKelas(e.target.value)} placeholder="Contoh: VII-B" />
                  </label>
                </>
              )}
            </div>
            {info.misi && info.misi.length > 0 && versi3d && <p className="text-xs text-zinc-700">Misi: <strong>{namaMisi(info.misi)}</strong>.</p>}
            {bisa3d && !terkunci && (
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-zinc-700">Versi game</legend>
                <div className="grid sm:grid-cols-2 gap-2">
                  {[
                    { nilai: false, judul: 'Ekspedisi Nusantara 3D', isi: 'Unduhan sekitar 22 MB. Paling lancar di HP atau tablet baru.' },
                    { nilai: true, judul: 'Versi 2D ringan', isi: 'Untuk HP lama atau internet lambat. Soalnya sama.' },
                  ].map(v => (
                    <label key={v.judul} className={`flex items-start gap-2 rounded-xl border p-3 min-w-0 cursor-pointer ${ringan === v.nilai ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da] bg-white'}`}>
                      <input type="radio" name="gs-versi" className="mt-0.5 shrink-0" checked={ringan === v.nilai} onChange={() => setRingan(v.nilai)} />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold break-words">{v.judul}</span>
                        <span className="block text-xs text-zinc-600 break-words">{v.isi}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {galat && <p role="alert" className="text-xs font-semibold text-red-700">{galat}</p>}
            {terkunci ? (
              <button type="button" disabled={!kodeOk || sibuk} onClick={bukaDaftar} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
                {sibuk ? 'Memeriksa...' : 'Buka daftar nama'}
              </button>
            ) : (
              <button type="button" disabled={!namaOk || !kodeOk || sibuk} onClick={mulai} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
                {sibuk ? 'Menyiapkan...' : 'Mulai mengerjakan'}
              </button>
            )}
            <p className="text-[11px] text-zinc-600">Bila halaman tertutup, buka lagi tautan yang sama di perangkat ini untuk melanjutkan.</p>
          </section>
        )}
      </main>
      <footer className="border-t border-[#e5e0da] py-4 px-4 text-center text-xs text-zinc-600">
        Rutusdev Edu Game Studio · Nama, kelas, dan nilai hanya dapat dilihat guru pemilik tugas. <a href="/privacy/" className="font-semibold text-[#0369a1] underline">Kebijakan privasi</a>
      </footer>
    </div>
  );
}
