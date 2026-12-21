import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface Aset {
  nama: string;
  penulis: string;
  sumber: string;
  lisensi: string;
  url_lisensi: string;
  tanggal_unduh: string;
  modifikasi: string;
}

interface Manifes {
  paket_asal: { nama: string };
  aset: Aset[];
}

export function KreditView({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<Manifes | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    fetch('/assets/lisensi-aset.json')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('gagal'))))
      .then(setData)
      .catch(() => setGagal(true));
  }, []);

  return (
    <div className="min-h-screen bg-[#fcfbfa] p-4 flex justify-center">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-black text-[#080b14]">Kredit</h1>
            <p className="text-sm text-zinc-600 mt-1">Aset pihak ketiga yang dipakai Game Studio.</p>
          </div>
          <button type="button" onClick={onClose} className="gs-btn-danger p-2 shrink-0" aria-label="Tutup">
            <X className="w-4 h-4" />
          </button>
        </div>
        <section className="gs-card p-4 space-y-2">
          <h2 className="text-base font-extrabold text-[#080b14]">Kenney.nl</h2>
          <p className="text-sm text-zinc-700 break-words">
            Model kart pada Kart Racing berasal dari <a className="underline text-[#0369a1]" href="https://kenney.nl/assets/car-kit" target="_blank" rel="noopener noreferrer">Car Kit</a> karya Kenney (kenney.nl), lisensi CC0 1.0. Model dirender menjadi sprite 16 arah. Terima kasih, Kenney.
          </p>
        </section>
        {gagal && <p className="text-sm text-zinc-600">Daftar rinci aset belum bisa dimuat. Coba lagi nanti.</p>}
        {data && (
          <section className="space-y-2" aria-label="Daftar aset">
            {data.aset.map(a => (
              <div key={a.nama} className="rounded-xl border border-[#e5e0da] bg-white p-3 text-sm min-w-0">
                <p className="font-bold text-[#080b14] break-words">{a.nama}</p>
                <p className="text-xs text-zinc-600 break-words">Penulis: {a.penulis} · Lisensi: <a className="underline" href={a.url_lisensi} target="_blank" rel="noopener noreferrer">{a.lisensi}</a></p>
                <p className="text-xs text-zinc-600 break-words">Sumber: <a className="underline" href={a.sumber} target="_blank" rel="noopener noreferrer">{a.sumber}</a></p>
                <p className="text-xs text-zinc-600 break-words">{a.modifikasi}</p>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
