import type { ReactNode } from 'react';
import { jam, nilaiRatus, type HasilMurid } from '../kirimNilai';

export const rapikanIsian = (v: string, n: number) => v.replace(/\s+/g, ' ').trim().slice(0, n);

export function HalamanMurid({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fcfbfa] text-[#080b14] flex flex-col">
      <header className="border-b border-[#e5e0da] bg-[#fcfbfa]">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
          <img src="/logo-mark.svg" width={28} height={28} alt="" className="w-7 h-7" />
          <span className="leading-none">
            <span className="block text-[11px] font-medium text-zinc-600">Rutusdev Edu</span>
            <span className="block text-sm font-extrabold">Game Studio</span>
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 space-y-5">{children}</main>
      <footer className="border-t border-[#e5e0da] py-4 px-4 text-center text-xs text-zinc-600">
        Rutusdev Edu Game Studio · Nama dan nilai hanya dikirim lewat jalur yang kamu pilih, tidak disimpan di server Rutusdev Edu. <a href="/privacy/" className="font-semibold text-[#0369a1] underline">Kebijakan privasi</a>
      </footer>
    </div>
  );
}

export function TautanRusak() {
  return (
    <main className="min-h-screen bg-[#fcfbfa] flex items-center justify-center p-4">
      <div className="gs-card max-w-md w-full p-6 text-center space-y-3">
        <h1 className="text-xl font-extrabold text-[#080b14]">Game tidak bisa dibuka</h1>
        <p className="text-sm text-zinc-700">Tautan rusak atau terpotong. Minta guru mengirim ulang tautannya.</p>
      </div>
    </main>
  );
}

interface IsianIdentitasProps {
  nama: string;
  kelas: string;
  onNama: (v: string) => void;
  onKelas: (v: string) => void;
}

export function IsianIdentitas({ nama, kelas, onNama, onKelas }: IsianIdentitasProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="block text-xs font-semibold text-zinc-700 min-w-0">
        Nama
        <input className="gs-input mt-1" maxLength={60} autoComplete="name" value={nama} onChange={e => onNama(e.target.value)} placeholder="Nama lengkap" />
      </label>
      <label className="block text-xs font-semibold text-zinc-700 min-w-0">
        Kelas
        <input className="gs-input mt-1" maxLength={30} value={kelas} onChange={e => onKelas(e.target.value)} placeholder="Contoh: VII-B" />
      </label>
    </div>
  );
}

export function AngkaHasil({ hasil }: { hasil: HasilMurid }) {
  return (
    <div className="grid grid-cols-3 gap-2 tabular-nums">
      <div className="gs-sand p-3 min-w-0">
        <span className="block text-xs text-zinc-600">Nilai</span>
        <span className="block text-xl font-extrabold text-[#0369a1]">{nilaiRatus(hasil)}</span>
        <span className="block text-[11px] text-zinc-600">skor {hasil.skor}/{hasil.skorMaks}</span>
      </div>
      <div className="gs-sand p-3 min-w-0">
        <span className="block text-xs text-zinc-600">Benar</span>
        <span className="block text-xl font-extrabold">{hasil.benar}/{hasil.soal}</span>
      </div>
      <div className="gs-sand p-3 min-w-0">
        <span className="block text-xs text-zinc-600">Waktu</span>
        <span className="block text-xl font-extrabold">{jam(hasil.detik)}</span>
      </div>
    </div>
  );
}
