import { useEffect, useState } from 'react';
import { kelasTersimpan, simpanKelas } from './daftarMurid';
import { masukHadir } from './sambungHadir';

interface PilihKelasHadirProps {
  kunci: string;
  dipilih: string[];
  onUbah: (ids: string[]) => void;
}

export function PilihKelasHadir({ kunci, dipilih, onUbah }: PilihKelasHadirProps) {
  const [kelas, setKelas] = useState<{ id: string; nama: string }[] | null>(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let hidup = true;
    masukHadir()
      .then(({ nh, lib }) => nh.kelasHadir(lib.db()))
      .then(k => {
        if (!hidup) return;
        setKelas(k);
        const ada = kelasTersimpan(kunci).filter(id => k.some(x => x.id === id));
        if (ada.length) onUbah(ada);
      })
      .catch(e => hidup && setGalat(e instanceof Error ? e.message : 'Kelas Hadir belum bisa dibuka.'));
    return () => {
      hidup = false;
    };
  }, [kunci]);

  const ganti = (id: string, ya: boolean) => {
    const baru = ya ? [...dipilih.filter(x => x !== id), id].slice(0, 12) : dipilih.filter(x => x !== id);
    simpanKelas(kunci, baru);
    onUbah(baru);
  };

  return (
    <fieldset className="rounded-xl border border-[#e5e0da] bg-white p-3 min-w-0">
      <legend className="px-1 text-xs font-bold text-[#080b14]">Kelas dari Hadir</legend>
      <p className="text-xs text-zinc-700">Centang kelas yang mengerjakan. Murid tinggal memilih kelas dan namanya, jadi nilainya cocok dengan Hadir. Daftar nama bisa dibaca siapa pun yang memegang tautan atau kodenya.</p>
      {galat ? (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{galat}</p>
      ) : !kelas ? (
        <div className="mt-2 h-8 rounded-lg bg-stone-200 animate-pulse" aria-label="Memuat kelas Hadir" />
      ) : !kelas.length ? (
        <p className="mt-2 text-xs text-zinc-700">Belum ada kelas di Hadir. Buat kelas dan isi daftar murid di Hadir dulu. Tanpa kelas, murid mengetik namanya sendiri.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2 max-h-40 overflow-y-auto">
          {kelas.map(k => (
            <label key={k.id} className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer min-w-0 ${dipilih.includes(k.id) ? 'border-[#0369a1] bg-sky-50 text-sky-950' : 'border-[#e5e0da] text-zinc-800'}`}>
              <input type="checkbox" className="shrink-0" checked={dipilih.includes(k.id)} onChange={e => ganti(k.id, e.target.checked)} />
              <span className="break-words min-w-0">{k.nama}</span>
            </label>
          ))}
        </div>
      )}
      {kelas && kelas.length > 0 && !dipilih.length && <p className="mt-2 text-xs text-amber-900">Belum ada kelas dicentang: murid mengetik namanya sendiri dan nilainya harus dicocokkan manual.</p>}
    </fieldset>
  );
}
