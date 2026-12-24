import { MISI_NUSANTARA, type IdMisi } from '../misiNusantara';

interface PilihMisiProps {
  dipilih: IdMisi[];
  onUbah: (m: IdMisi[]) => void;
  bersama?: boolean;
}

export function PilihMisi({ dipilih, onUbah, bersama }: PilihMisiProps) {
  const semua = dipilih.length === 0;
  return (
    <fieldset className="rounded-xl border border-[#e5e0da] bg-white p-3 min-w-0">
      <legend className="px-1 text-xs font-bold text-[#080b14]">Misi yang dimainkan</legend>
      <label className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${semua ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da]'}`}>
        <input type="checkbox" className="mt-0.5 shrink-0" checked={semua} onChange={e => onUbah(e.target.checked ? [] : ['balap'])} />
        <span className="min-w-0"><span className="block font-semibold text-zinc-900">Cerita lengkap</span><span className="block text-zinc-700">{bersama ? 'Delapan bab berurutan. Panjang, jadi untuk satu jam pelajaran lebih pas satu atau dua misi.' : 'Delapan bab berurutan, bisa dilanjutkan lain waktu.'}</span></span>
      </label>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {MISI_NUSANTARA.map(m => {
          const ya = dipilih.includes(m.id);
          return (
            <label key={m.id} className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer min-w-0 ${ya ? 'border-[#0369a1] bg-sky-50' : 'border-[#e5e0da]'}`}>
              <input type="checkbox" className="mt-0.5 shrink-0" checked={ya} onChange={e => onUbah(e.target.checked ? MISI_NUSANTARA.map(x => x.id).filter(x => x === m.id || dipilih.includes(x)) : dipilih.filter(x => x !== m.id))} />
              <span className="min-w-0"><span className="block font-semibold text-zinc-900">{m.nama}</span><span className="block text-zinc-700">{m.isi}</span></span>
            </label>
          );
        })}
      </div>
      {!semua && <p className="mt-2 text-xs text-zinc-700">Murid hanya memainkan misi yang dicentang. Soal yang belum muncul di misi ditanyakan di akhir, jadi nilainya tetap lengkap.</p>}
    </fieldset>
  );
}
