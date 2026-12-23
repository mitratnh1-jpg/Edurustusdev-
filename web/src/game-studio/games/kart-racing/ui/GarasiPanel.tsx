import { Lock } from 'lucide-react';
import { GARASI, type BagianGarasi, type PilihanGarasi } from '../learning/Garasi';

const kode = (w: number) => `#${w.toString(16).padStart(6, '0')}`;

export function GarasiPanel({ nilai, tingkat, onUbah }: { nilai: PilihanGarasi; tingkat: number; onUbah: (p: PilihanGarasi) => void }) {
  const semua = (Object.keys(GARASI) as BagianGarasi[]).flatMap(b => GARASI[b].isi);
  return (
    <details className="rounded-xl border-2 border-[#e5e0da] bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-bold text-[#080b14]">
        Garasi <span className="font-normal text-zinc-600">({semua.filter(x => x.tingkat <= tingkat).length} dari {semua.length} terbuka)</span>
      </summary>
      <div className="space-y-3 px-3 pb-3">
        <p className="text-[11px] text-zinc-600">Hiasan terbuka dari tingkat pemain, dan tingkat naik dari XP belajar. Hiasan tidak mengubah kecepatan kart. Tingkatmu sekarang: {tingkat}.</p>
        {(Object.keys(GARASI) as BagianGarasi[]).map(b => (
          <div key={b}>
            <p className="text-xs font-bold text-zinc-700 mb-1.5">{GARASI[b].judul}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {GARASI[b].isi.map(x => {
                const terkunci = x.tingkat > tingkat;
                const dipakai = nilai[b] === x.id;
                return (
                  <button key={x.id} type="button" disabled={terkunci} aria-pressed={dipakai} onClick={() => onUbah({ ...nilai, [b]: x.id })} className={`min-w-0 rounded-xl border-2 px-2 py-1.5 text-left text-xs font-bold ${dipakai ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da] bg-white'} ${terkunci ? 'cursor-not-allowed bg-zinc-100 text-zinc-600' : 'text-[#080b14]'}`}>
                    <span className="flex h-4 items-center gap-0.5" aria-hidden="true">
                      {x.warna.length ? x.warna.map(w => <span key={w} className="h-3.5 w-3.5 rounded-full border border-zinc-300" style={{ background: kode(w) }} />) : <span className="h-3.5 w-3.5 rounded-full border border-dashed border-zinc-400" />}
                    </span>
                    <span className="mt-1 block break-words leading-tight">{x.nama}</span>
                    {terkunci && <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold"><Lock className="h-3 w-3" />Tingkat {x.tingkat}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
