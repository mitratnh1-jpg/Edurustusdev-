import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { daftarDariHadir } from '../../lib/sambungHadir';
import { PilihKelasHadir } from '../../lib/PilihKelasHadir';
import { tglPendek } from '../../lib/tanggal';
import { resolveGenre } from '../contentAdapter';
import { genreGreenway, soalGreenway } from '../greenway3d';
import { namaMisi, type IdMisi } from '../misiNusantara';
import { buatRuangApi, daftarRuangApi, ruangHidup, type AksesRuang, type RuangRow } from '../ruangNusantara';
import type { GameRecord, TeacherQuota } from '../types';
import { PapanRuang } from './PapanRuang';
import { PilihMisi } from './PilihMisi';

const LaporanRuang = lazy(() => import('./LaporanRuang').then(m => ({ default: m.LaporanRuang })));

interface RuangNusantaraProps {
  games: GameRecord[];
  quota: TeacherQuota;
  onBerubah: () => void;
  onBuatGame: () => void;
}

const DURASI = [20, 30, 45, 60, 90];

export function RuangNusantara({ games, quota, onBerubah, onBuatGame }: RuangNusantaraProps) {
  const pilihan = useMemo(() => games.filter(g => genreGreenway(resolveGenre(g.config, g.genre)) && soalGreenway(g.config.missions).length > 0).sort((a, b) => Number(Boolean(b.config.nusantara)) - Number(Boolean(a.config.nusantara))), [games]);
  const [rooms, setRooms] = useState<RuangRow[] | null>(null);
  const [gameId, setGameId] = useState('');
  const [kelas, setKelas] = useState<string[]>([]);
  const [misi, setMisi] = useState<IdMisi[]>([]);
  const [durasi, setDurasi] = useState(45);
  const [akses, setAkses] = useState<(AksesRuang & { id: string }) | null>(null);
  const [buka, setBuka] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');

  const muat = useCallback(async () => {
    try {
      setRooms(await daftarRuangApi());
    } catch (e) {
      setRooms(r => r || []);
      setGalat(e instanceof Error ? e.message : 'Daftar ruang gagal dimuat.');
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const terpilih = pilihan.find(g => g.id === gameId) || pilihan[0];
  const aktif = rooms?.find(r => r.nusantara && ruangHidup(r));
  const lama = (rooms || []).filter(r => r !== aktif);
  const cq = quota.classQuota;

  async function buat() {
    if (!terpilih || sibuk) return;
    setSibuk(true);
    setGalat('');
    setPesan('');
    try {
      const r = await buatRuangApi({ gameId: terpilih.id, duration_min: durasi, daftar: await daftarDariHadir(kelas), misi });
      setAkses(r);
      setBuka('');
      await muat();
      onBerubah();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Ruang gagal dibuat.');
    } finally {
      setSibuk(false);
    }
  }

  const selesai = useCallback((id: string, kata: string) => {
    setPesan(kata);
    setAkses(null);
    setBuka(id);
    setRooms(rs => (rs || []).map(r => (r.id === id ? { ...r, status: 'closed' as const } : r)));
    onBerubah();
  }, [onBerubah]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#080b14]">Main Bersama Ekspedisi Nusantara</h2>
        <p className="text-sm text-zinc-700 mt-0.5">Satu kelas bermain bersamaan di HP masing-masing dengan peringkat langsung, maksimal {quota.limits.max_players} murid. Game lain dimainkan sendiri lewat tautan tugas.</p>
      </div>
      {pesan && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">{pesan}</p>}
      {galat && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">{galat}</p>}

      {!rooms ? (
        <div className="gs-skeleton h-48 w-full" />
      ) : aktif ? (
        <PapanRuang key={aktif.id} id={aktif.id} judul={aktif.title} aksesAwal={akses?.id === aktif.id ? akses : null} onAkhir={kata => selesai(aktif.id, kata)} />
      ) : !quota.ruangNusantara ? (
        <p className="gs-sand p-4 text-sm text-zinc-800">Main Bersama sedang dimatikan sementara oleh admin. Tautan tugas dan game mandiri tetap bisa dipakai.</p>
      ) : !terpilih ? (
        <section className="gs-card p-5 space-y-3">
          <h3 className="text-base font-extrabold">Siapkan soal dulu</h3>
          <p className="text-sm text-zinc-700">Main Bersama memakai soal Anda sendiri supaya nilainya bisa diperiksa server. Buat soal Ekspedisi Nusantara, simpan, lalu kembali ke sini.</p>
          <button type="button" onClick={onBuatGame} className="gs-btn-primary px-4 py-2.5 text-sm">Buat soal Ekspedisi Nusantara</button>
        </section>
      ) : (
        <section className="gs-card p-4 sm:p-5 space-y-3" aria-labelledby="gs-ruang-buat">
          <h3 id="gs-ruang-buat" className="text-base font-extrabold">Buka ruang baru</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-xs font-semibold text-zinc-700 min-w-0 sm:col-span-2">
              Soal yang dipakai
              <select className="gs-input mt-1" value={terpilih.id} onChange={e => setGameId(e.target.value)}>
                {pilihan.map(g => <option key={g.id} value={g.id}>{g.title} ({Math.min(40, soalGreenway(g.config.missions).length)} soal)</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              Lama ruang dibuka
              <select className="gs-input mt-1" value={durasi} onChange={e => setDurasi(Number(e.target.value))}>
                {DURASI.filter(d => d <= quota.limits.room_minutes).map(d => <option key={d} value={d}>{d} menit</option>)}
              </select>
            </label>
          </div>
          <PilihKelasHadir kunci="ruang.nusantara" dipilih={kelas} onUbah={setKelas} />
          <PilihMisi dipilih={misi} onUbah={setMisi} bersama />
          {cq && <p className="text-xs font-semibold text-[#0369a1] break-words">Sisa jatah: {cq.monthlyLeft} dari {cq.limit} sesi bulan ini{cq.creditsLeft > 0 ? `, ditambah ${cq.creditsLeft} sesi tambahan` : ''}. Terpakai saat Anda menekan Mulai, dan kembali bila muridnya kurang dari 2.</p>}
          <button type="button" disabled={sibuk || cq?.remaining === 0} onClick={buat} className="gs-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50"><Users className="w-4 h-4" /><span>{sibuk ? 'Membuka ruang…' : 'Buka ruang dan tampilkan kode'}</span></button>
        </section>
      )}

      {lama.length > 0 && (
        <section className="space-y-2" aria-labelledby="gs-ruang-lama">
          <h3 id="gs-ruang-lama" className="text-base font-extrabold">Hasil ruang sebelumnya</h3>
          <ul className="space-y-2">
            {lama.map(r => (
              <li key={r.id} className="gs-card p-3 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold break-words">{r.title}</p>
                    <p className="text-xs text-zinc-700 break-words">{tglPendek(r.created_at)}{r.nusantara ? ` · ${namaMisi(r.misi)}` : ' · Ruang Kelas lama'}</p>
                  </div>
                  <button type="button" aria-expanded={buka === r.id} onClick={() => setBuka(b => (b === r.id ? '' : r.id))} className="gs-btn-secondary px-3 py-2 text-xs">{buka === r.id ? 'Tutup hasil' : 'Lihat hasil'}</button>
                </div>
                {buka === r.id && <Suspense fallback={<div className="gs-skeleton h-24 w-full" />}><LaporanRuang roomId={r.id} /></Suspense>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
