import React, { useState } from 'react';
import { LANGKAH_MURID_KELAS } from './gambarKonsep';

const KUNCI = 'edu.alur.murid';
const baca = (): boolean => { try { return localStorage.getItem(KUNCI) !== '0'; } catch { return true; } };

export const AlurMuridKelas: React.FC = () => {
  const [buka, setBuka] = useState(baca);
  return (
    <details className="edc-alur" open={buka} onToggle={(e) => { const b = e.currentTarget.open; setBuka(b); try { localStorage.setItem(KUNCI, b ? '1' : '0'); } catch { return; } }}>
      <summary>Cara murid mengikuti (5 langkah)</summary>
      <ol className="edc-alur-l">
        {LANGKAH_MURID_KELAS.map((l, i) => (
          <li key={l.judul}><span className="edc-alur-g">{l.gambar}</span><b>{i + 1}. {l.judul}</b><span>{l.isi}</span></li>
        ))}
      </ol>
      <p className="edc-help">Satu sesi berlangsung paling lama 90 menit. Setelah sesi berakhir, kodenya tidak bisa dipakai lagi.</p>
    </details>
  );
};
