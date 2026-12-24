import type { KelasDaftar } from './daftarMurid';

interface PilihNamaProps {
  daftar: KelasDaftar[];
  kelas: string;
  nama: string;
  onUbah: (kelas: string, nama: string) => void;
}

const kecil = (s: string) => s.trim().toLowerCase();

export function PilihNama({ daftar, kelas, nama, onUbah }: PilihNamaProps) {
  const i = daftar.length === 1 ? 0 : daftar.findIndex(d => kecil(d.k) === kecil(kelas));
  const murid = i < 0 ? [] : daftar[i].n;
  const j = murid.findIndex(x => kecil(x[0]) === kecil(nama));
  return (
    <>
      <label className="block text-xs font-semibold text-zinc-700 min-w-0">
        Kelas
        <select className="gs-input mt-1" value={i} disabled={daftar.length === 1} onChange={e => onUbah(daftar[Number(e.target.value)]?.k || '', '')}>
          <option value={-1}>Pilih kelas</option>
          {daftar.map((d, x) => <option key={d.k} value={x}>{d.k}</option>)}
        </select>
      </label>
      <label className="block text-xs font-semibold text-zinc-700 min-w-0">
        Nama
        <select className="gs-input mt-1" value={j} disabled={i < 0} onChange={e => onUbah(daftar[i].k, murid[Number(e.target.value)]?.[0] || '')}>
          <option value={-1}>{i < 0 ? 'Pilih kelas dulu' : 'Pilih namamu'}</option>
          {murid.map((x, y) => <option key={`${y}-${x[0]}`} value={y}>{x[1] ? `${x[1]}. ` : ''}{x[0]}</option>)}
        </select>
      </label>
    </>
  );
}

export function namaTerdaftar(daftar: KelasDaftar[], kelas: string, nama: string): { kelas: string; nama: string } | null {
  const d = daftar.length === 1 ? daftar[0] : daftar.find(x => kecil(x.k) === kecil(kelas));
  const m = d?.n.find(x => kecil(x[0]) === kecil(nama));
  return d && m ? { kelas: d.k, nama: m[0] } : null;
}
