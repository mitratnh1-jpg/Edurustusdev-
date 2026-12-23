import { useMemo } from 'react';
import { BATAS_DAMPINGI, susunLaporan, type BarisLaporan, type SoalLaporan } from '../laporan';

const menit = (s: number) => (s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '-');

export function LaporanBelajarPanel({ soal, baris }: { soal: SoalLaporan[]; baris: BarisLaporan[] }) {
  const l = useMemo(() => susunLaporan(soal, baris), [soal, baris]);
  if (!l.soal.length) return <p className="text-xs text-zinc-700">Laporan belajar tampil setelah ada murid yang menjawab soal.</p>;
  const angka: [string, string][] = [
    ['Tepat pada jawaban pertama', `${l.persenTepat}%`],
    ['Bantuan belajar dibuka', `${l.bantuan} kali`],
    ['Selesai', `${l.selesai} dari ${l.murid} murid`],
    ['Rata-rata waktu', `${menit(l.rataDetik)} menit`],
  ];
  return (
    <div className="space-y-4 text-[#080b14]">
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {angka.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[#e5e0da] bg-white px-3 py-2 min-w-0">
            <dt className="text-xs text-zinc-700 break-words">{k}</dt>
            <dd className="text-base font-extrabold tabular-nums break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {l.topik.length > 0 && (
        <div>
          <h4 className="text-sm font-bold">Topik yang sering memerlukan bantuan</h4>
          <ul className="mt-1 space-y-1 text-xs">
            {l.topik.map(t => <li key={t.nama} className="break-words"><span className="font-semibold">{t.nama}</span>: bantuan {t.bantuan} kali, tepat pertama {t.persen}%</li>)}
          </ul>
        </div>
      )}
      <div>
        <h4 className="text-sm font-bold">Soal, dari yang paling sering keliru</h4>
        <ol className="mt-1 divide-y divide-[#e5e0da] text-xs">
          {l.soal.map(s => (
            <li key={s.id} className="py-2 space-y-1">
              <p className="font-semibold break-words">{s.soal}</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 rounded-full bg-[#e5e0da] overflow-hidden" aria-hidden="true">
                  <div className="h-full bg-[#0369a1]" style={{ width: `${s.persen}%` }} />
                </div>
                <span className="tabular-nums font-semibold shrink-0">{s.persen}% tepat</span>
              </div>
              <p className="text-zinc-700 break-words">
                {s.tepat} dari {s.dijawab} murid tepat pada jawaban pertama{s.bantuan > 0 ? `, bantuan belajar ${s.bantuan} kali` : ''}.
                {s.pengecoh ? ` Jawaban keliru terbanyak: ${s.pengecoh.teks} (${s.pengecoh.jumlah} murid).` : ''}
              </p>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h4 className="text-sm font-bold">Murid yang mungkin perlu didampingi</h4>
        {l.dampingi.length === 0 ? (
          <p className="mt-1 text-xs text-zinc-700">Belum ada murid di bawah {BATAS_DAMPINGI}% tepat pada jawaban pertama.</p>
        ) : (
          <ul className="mt-1 space-y-1 text-xs">
            {l.dampingi.map((d, i) => <li key={`${d.nama}-${i}`} className="break-words"><span className="font-semibold">{d.nama}{d.kelas ? ` (${d.kelas})` : ''}</span>: {d.alasan}</li>)}
          </ul>
        )}
        <p className="mt-1 text-xs text-zinc-700">Daftar ini hanya petunjuk awal dari jawaban pertama di bawah {BATAS_DAMPINGI}%, bukan penilaian akhir.</p>
      </div>
    </div>
  );
}
