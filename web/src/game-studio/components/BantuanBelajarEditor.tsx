import type { Mission, SoalBantu } from '../types';

const KOSONG: SoalBantu = { prompt: '', options: ['', '', ''], correctIndex: 0 };

function KolomSoal({ nama, judul, contoh, nilai, onUbah }: { nama: string; judul: string; contoh: string; nilai?: SoalBantu; onUbah: (n: SoalBantu | undefined) => void }) {
  const soal = nilai || KOSONG;
  const pilihan = [...soal.options, '', '', ''].slice(0, Math.max(3, Math.min(4, soal.options.length)));
  const kirim = (n: SoalBantu) => onUbah(n.prompt || n.options.some(Boolean) ? n : undefined);
  return (
    <fieldset className="space-y-1.5 min-w-0">
      <legend className="text-xs font-semibold text-zinc-700 mb-1">{judul}</legend>
      <input className="gs-input text-sm" maxLength={240} placeholder={contoh} aria-label={judul} value={soal.prompt} onChange={e => kirim({ ...soal, options: pilihan, prompt: e.target.value })} />
      <div className="grid sm:grid-cols-3 gap-1.5">
        {pilihan.map((isi, i) => (
          <div key={i} className="flex items-center gap-1.5 min-w-0">
            <input type="radio" name={nama} checked={soal.correctIndex === i} onChange={() => kirim({ ...soal, options: pilihan, correctIndex: i })} aria-label={`Pilihan ${i + 1} benar`} />
            <input className="gs-input py-1 text-xs min-w-0" maxLength={100} placeholder={`Pilihan ${i + 1}`} aria-label={`${judul}, pilihan ${i + 1}`} value={isi} onChange={e => kirim({ ...soal, options: pilihan.map((o, x) => (x === i ? e.target.value : o)) })} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function BantuanBelajarEditor({ misi, onUbah }: { misi: Mission; onUbah: (patch: Partial<Mission>) => void }) {
  const terisi = [misi.prasyarat, misi.penjelasan, misi.penguatan].filter(Boolean).length;
  return (
    <details className="rounded-xl border border-[#e5e0da] bg-white">
      <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-zinc-800">
        Bantuan belajar saat murid salah <span className="font-normal text-zinc-600">({terisi} dari 3 terisi, opsional)</span>
      </summary>
      <div className="px-3 pb-3 space-y-3">
        <p className="text-xs text-zinc-700">Urutannya: soal prasyarat, penjelasan konsep, soal penguatan, lalu murid kembali ke soal utama. Bagian yang kosong memakai bantuan sederhana. Jangan menulis jawaban soal utama di sini.</p>
        <KolomSoal nama={`pra-${misi.id}`} judul="Soal prasyarat" contoh="Soal lebih mudah tentang konsep dasarnya." nilai={misi.prasyarat} onUbah={prasyarat => onUbah({ prasyarat })} />
        <label className="block text-xs font-semibold text-zinc-700">
          Penjelasan konsep
          <textarea className="gs-input mt-1 text-sm font-normal" rows={2} maxLength={400} placeholder="Jelaskan konsepnya tanpa menyebut jawaban soal utama." value={misi.penjelasan || ''} onChange={e => onUbah({ penjelasan: e.target.value || undefined })} />
        </label>
        <KolomSoal nama={`kuat-${misi.id}`} judul="Soal penguatan" contoh="Soal setara dengan contoh atau angka berbeda." nilai={misi.penguatan} onUbah={penguatan => onUbah({ penguatan })} />
      </div>
    </details>
  );
}
