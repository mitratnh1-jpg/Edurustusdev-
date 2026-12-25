import React, { useState } from 'react';
import { NAMA_KONSEP, type KonsepSlide } from '../materi/utils/konsepSlide';
import { GambarBiasa, GambarKelas, LANGKAH_BIASA, LANGKAH_KELAS } from './gambarKonsep';

const KUNCI = 'edu.alur.konsep';
const PILIHAN: { kode: KonsepSlide; ket: string; Gambar: React.FC }[] = [
  { kode: 'kelas', ket: 'Belajar bersama di kelas. Guru memindahkan slide, murid menjawab dari perangkatnya, dan hasilnya langsung terlihat.', Gambar: GambarKelas },
  { kode: 'biasa', ket: 'Belajar mandiri lewat tautan. Murid membaca dan mengerjakan sendiri kapan saja, lalu nilainya masuk ke rekap.', Gambar: GambarBiasa },
];
const BEDA: [string, string, string][] = [
  ['Waktu', 'Saat pelajaran, bersama-sama', 'Kapan saja, sendiri-sendiri'],
  ['Pindah slide', 'Guru', 'Murid'],
  ['Cara masuk', 'Kode atau QR', 'Tautan atau QR'],
  ['Isi dari AI', 'Teks singkat, banyak pertanyaan', 'Penjelasan lengkap, contoh, latihan'],
  ['Hasil', 'Langsung di panel guru', 'Di rekap setelah murid mengirim'],
  ['Jatah paket', 'Satu sesi tiap kelas dimulai', 'Satu kiriman tiap murid selesai'],
];
const LANGKAH = { kelas: LANGKAH_KELAS, biasa: LANGKAH_BIASA };

const bacaBuka = (): boolean => { try { return localStorage.getItem(KUNCI) !== '0'; } catch { return true; } };

export const LangkahKonsep: React.FC<{ konsep?: KonsepSlide; ringkas?: boolean }> = ({ konsep, ringkas }) => {
  const [buka, setBuka] = useState(() => !ringkas && bacaBuka());
  const tampil: KonsepSlide[] = ringkas && konsep ? [konsep] : ['kelas', 'biasa'];
  return (
    <details className="rounded-xl border border-stone-300 bg-white px-3 py-2" open={buka} onToggle={(e) => { const b = e.currentTarget.open; setBuka(b); if (!ringkas) try { localStorage.setItem(KUNCI, b ? '1' : '0'); } catch { return; } }}>
      <summary className="cursor-pointer min-h-[32px] flex items-center text-sm font-bold text-neutral-900">Langkah pembuatan dan perbedaannya</summary>
      {buka && <div className="space-y-3 pt-2">
        {tampil.map((k) => (
          <section key={k} aria-label={`Langkah ${NAMA_KONSEP[k]}`} className="space-y-1.5">
            <h4 className="text-xs font-bold text-neutral-900">{NAMA_KONSEP[k]} (5 langkah)</h4>
            <ol className="list-none m-0 p-0 grid gap-2 grid-cols-[repeat(auto-fit,minmax(112px,1fr))]">
              {LANGKAH[k].map((l, i) => (
                <li key={l.judul} className="min-w-0 rounded-lg bg-[#f4f1ec] p-2 space-y-1">
                  <span className="block max-w-[140px]">{l.gambar}</span>
                  <b className="block text-xs text-neutral-900">{i + 1}. {l.judul}</b>
                  <span className="block text-xs text-neutral-700 leading-snug [overflow-wrap:anywhere]">{l.isi}</span>
                </li>
              ))}
            </ol>
          </section>
        ))}
        <table className="w-full table-fixed border-collapse text-xs text-left">
          <caption className="text-left text-xs font-bold text-neutral-900 pb-1.5">Perbedaan</caption>
          <thead><tr className="align-top"><td className="w-[27%] p-1.5" />{PILIHAN.map((p) => <th key={p.kode} scope="col" className={`p-1.5 font-bold ${konsep === p.kode ? 'bg-[#e0f2fe]' : ''}`}>{NAMA_KONSEP[p.kode]}</th>)}</tr></thead>
          <tbody>{BEDA.map(([n, a, b]) => (
            <tr key={n} className="border-t border-stone-200 align-top">
              <th scope="row" className="p-1.5 font-semibold text-neutral-900">{n}</th>
              <td className={`p-1.5 text-neutral-700 ${konsep === 'kelas' ? 'bg-[#e0f2fe]' : ''}`}>{a}</td>
              <td className={`p-1.5 text-neutral-700 ${konsep === 'biasa' ? 'bg-[#e0f2fe]' : ''}`}>{b}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>}
    </details>
  );
};

export const PilihKonsepSlide: React.FC<{ konsep?: KonsepSlide; onPilih: (k: KonsepSlide) => void; ringkas?: boolean }> = ({ konsep, onPilih, ringkas }) => {
  return (
    <div className="space-y-2">
      {ringkas && <p className="text-xs font-semibold">Konsep slide</p>}
      <div role="radiogroup" aria-label="Konsep slide" className="grid gap-2 sm:grid-cols-2">
        {PILIHAN.map(({ kode, ket, Gambar }) => (
          <button key={kode} type="button" role="radio" aria-checked={konsep === kode} onClick={() => onPilih(kode)} className={`text-left rounded-xl border-2 p-2.5 ${ringkas ? 'flex items-start gap-3' : 'space-y-2'} ${konsep === kode ? 'border-[#0369a1] bg-[#e0f2fe]' : 'border-stone-300 bg-white'}`}>
            <span className={ringkas ? 'block w-24 shrink-0' : 'block'}><Gambar /></span>
            <span className="block min-w-0">
              <span className="block text-sm font-bold text-neutral-900">{NAMA_KONSEP[kode]}</span>
              <span className="block text-xs text-neutral-700 leading-relaxed">{ket}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="text-xs text-neutral-700" role="status">{konsep ? `AI akan menyusun materi untuk ${NAMA_KONSEP[konsep]}. Pilihan ini bisa diubah lagi di panel Buat slide dengan AI.` : 'Belum dipilih: AI membuat campuran yang bisa dipakai untuk keduanya.'}</p>
      {ringkas && <LangkahKonsep konsep={konsep} ringkas />}
    </div>
  );
};
