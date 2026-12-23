import { useMemo } from 'react';
import { DAFTAR_LINTASAN, type PilihanLintasan } from '../track/tema';

function petaKecil(p: PilihanLintasan): { jalur: string; kotak: string; tebal: number } {
  const c = p.def.control;
  const n = c.length;
  const titik: string[] = [];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [c[(i - 1 + n) % n], c[i], c[(i + 1) % n], c[(i + 2) % n]];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const q = [0, 1].map(j => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t));
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      y0 = Math.min(y0, q[1]);
      y1 = Math.max(y1, q[1]);
      titik.push(`${Math.round(q[0])},${Math.round(q[1])}`);
    }
  }
  const tepi = 320;
  return { jalur: titik.join(' '), kotak: `${Math.round(x0 - tepi)} ${Math.round(y0 - tepi)} ${Math.round(x1 - x0 + tepi * 2)} ${Math.round(y1 - y0 + tepi * 2)}`, tebal: 190 };
}

export function PilihLintasan({ nilai, onPilih }: { nilai: string; onPilih: (id: string) => void }) {
  const peta = useMemo(() => DAFTAR_LINTASAN.map(petaKecil), []);
  const aktif = DAFTAR_LINTASAN.find(l => l.def.id === nilai) || DAFTAR_LINTASAN[0];
  return (
    <div>
      <p className="text-xs font-bold text-zinc-700 mb-1.5">Lintasan</p>
      <div className="grid grid-cols-3 gap-2">
        {DAFTAR_LINTASAN.map((l, i) => (
          <button key={l.def.id} type="button" onClick={() => onPilih(l.def.id)} aria-pressed={l.def.id === aktif.def.id} className={`flex min-w-0 flex-col rounded-xl border-2 p-1.5 text-xs font-bold text-[#080b14] ${l.def.id === aktif.def.id ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da] bg-white'}`}>
            <svg viewBox={peta[i].kotak} className="h-16 w-full rounded-lg" style={{ background: l.warna[0] }} aria-hidden="true">
              <polygon points={peta[i].jalur} fill="none" stroke={l.warna[1]} strokeWidth={peta[i].tebal} strokeLinejoin="round" />
            </svg>
            <span className="mt-1 w-full break-words text-center leading-tight">{l.def.name}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-600">{aktif.ringkas}</p>
    </div>
  );
}
