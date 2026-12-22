import { useEffect, useState } from 'react';
import { db } from './lib';
import { HARI, hariDari, jadwalHari, muatJadwal, rentang, status, type Jadwal } from '../lib/jadwal';

export const MULAI_KEY = 'edu.jadwal.mulai';
export function tandaiMulai(v: string) { try { sessionStorage.setItem(MULAI_KEY, v); } catch { return; } }

export function JadwalBeranda({ bukaHadir }: { bukaHadir: () => void }) {
  const [list, setList] = useState<Jadwal[] | null>(null);
  const [mati, setMati] = useState(false);
  useEffect(() => {
    let live = true;
    muatJadwal(db()).then(r => { if (live) setList(r); }, () => { if (live) setMati(true); });
    return () => { live = false; };
  }, []);
  if (mati) return null;
  const now = new Date(), h = hariDari(now), today = list ? jadwalHari(list, h) : [];
  const buka = (v: string) => { tandaiMulai(v); bukaHadir(); };
  return (
    <section aria-labelledby="jadwal-judul" className="rt-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="jadwal-judul" className="text-lg font-semibold">Jadwal hari ini, {HARI[h]}</h2>
        {list && list.length > 0 && <button type="button" className="text-sm font-semibold text-sky-800 underline" onClick={() => buka('tab')}>Jadwal mingguan</button>}
      </div>
      {list === null ? (
        <div className="mt-3 space-y-2" aria-hidden="true"><div className="h-14 rounded-lg bg-neutral-100 animate-pulse" /><div className="h-14 rounded-lg bg-neutral-100 animate-pulse" /></div>
      ) : list.length === 0 ? (
        <>
          <p className="mt-1 text-sm text-neutral-700">Isi jadwal mengajar sekali di Hadir, manual atau tempel dari spreadsheet. Presensi dan jurnal lalu terisi otomatis.</p>
          <button type="button" className="rt-btn mt-3 w-full sm:w-auto" onClick={() => buka('tab')}>Atur jadwal mengajar</button>
        </>
      ) : today.length === 0 ? (
        <p className="mt-1 text-sm text-neutral-700">Tidak ada jadwal mengajar hari ini.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {today.map(j => {
            const st = status(j, now);
            return (
              <li key={j.id} className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 ${st === 'berlangsung' ? 'border-sky-300 bg-sky-50' : st === 'selesai' ? 'border-[#e5e0da] bg-[#f4f1ee]' : 'border-[#e5e0da] bg-white'}`}>
                <span className="font-mono text-sm font-semibold shrink-0">{rentang(j)}</span>
                <span className="min-w-0 flex-1 basis-40"><b className="block break-words">{j.kelas}</b><span className="block text-xs text-neutral-600 break-words">{j.mapel || '-'}{j.ruang ? ` · ${j.ruang}` : ''}</span></span>
                {st === 'selesai' ? <span className="text-xs text-neutral-600">Selesai</span> : j.classId ? <button type="button" className="rt-btn rt-btn-primary rt-btn-sm" onClick={() => buka(j.id)}>Mulai presensi</button> : <span className="text-xs text-neutral-600">Kelas belum ada di Hadir</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
