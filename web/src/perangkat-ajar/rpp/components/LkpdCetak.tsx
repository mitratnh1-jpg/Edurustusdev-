import React from 'react';
import type { Lkpd } from '../../materi/utils/lkpd';

/** Garis titik-titik tempat murid menulis jawaban. */
const GarisJawab: React.FC<{ n: number }> = ({ n }) => (
  <div aria-hidden="true">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="h-5 border-b border-dotted border-neutral-700" />
    ))}
  </div>
);

const Judul: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="font-bold text-xs text-neutral-900">{children}</p>
);

const DaftarBernomor: React.FC<{ butir: string[] }> = ({ butir }) => (
  <ol className="list-decimal pl-5 space-y-0.5 leading-relaxed">
    {butir.map((b, i) => (
      <li key={i}>{b}</li>
    ))}
  </ol>
);

const IDENTITAS = ['Nama kelompok', 'Kelas', 'Anggota', 'Hari / tanggal'];

/**
 * Isi LKPD siap cetak untuk Lampiran 2 RPP: identitas kosong, tujuan, petunjuk, alat dan bahan,
 * langkah kerja, tabel pengamatan (sel kosong diisi murid), tugas dengan garis jawaban, dan refleksi.
 * Pedoman jawaban guru (setelah "=>") sengaja tidak dicetak di lembar murid.
 */
export const LkpdCetak: React.FC<{ lkpd: Lkpd }> = ({ lkpd }) => (
  <div className="space-y-3 text-xs">
    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
      {IDENTITAS.map((label) => (
        <div key={label} className="flex items-end gap-1">
          <span className="shrink-0">{label}</span>
          <span>:</span>
          <span className="flex-1 border-b border-dotted border-neutral-700 h-4" />
        </div>
      ))}
    </div>

    {lkpd.judul && <p className="text-center font-bold text-sm uppercase">{lkpd.judul}</p>}

    {lkpd.tujuan.length > 0 && (
      <div className="space-y-1">
        <Judul>Tujuan</Judul>
        <DaftarBernomor butir={lkpd.tujuan} />
      </div>
    )}

    {lkpd.petunjuk.length > 0 && (
      <div className="space-y-1">
        <Judul>Petunjuk</Judul>
        <DaftarBernomor butir={lkpd.petunjuk} />
      </div>
    )}

    {lkpd.alatBahan.length > 0 && (
      <div className="space-y-1">
        <Judul>Alat dan Bahan</Judul>
        <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
          {lkpd.alatBahan.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      </div>
    )}

    {lkpd.langkah.length > 0 && (
      <div className="space-y-1">
        <Judul>Langkah Kerja</Judul>
        <DaftarBernomor butir={lkpd.langkah} />
      </div>
    )}

    {lkpd.tabel && (
      <div className="space-y-1 page-break-inside-avoid">
        <Judul>{lkpd.tabel.judul || 'Tabel Pengamatan'}</Judul>
        <div className="border border-black overflow-hidden rpp-table-wrap">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-neutral-100 border-b border-black font-bold">
                {lkpd.tabel.kolom.map((k, i) => (
                  <th key={i} className="p-1.5 border-r border-black last:border-r-0 text-left">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lkpd.tabel.baris.map((baris, r) => (
                <tr key={r} className="border-b border-neutral-400 last:border-b-0">
                  {baris.map((sel, c) => (
                    <td key={c} className="p-1.5 border-r border-neutral-400 last:border-r-0 h-7 align-top">
                      {sel}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}

    {lkpd.tugas.length > 0 && (
      <div className="space-y-1">
        <Judul>Tugas</Judul>
        <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
          {lkpd.tugas.map((t, i) => (
            <li key={i} className="page-break-inside-avoid">
              {t.q}
              <GarisJawab n={3} />
            </li>
          ))}
        </ol>
      </div>
    )}

    {lkpd.refleksi.length > 0 && (
      <div className="space-y-1">
        <Judul>Refleksi</Judul>
        <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
          {lkpd.refleksi.map((r, i) => (
            <li key={i} className="page-break-inside-avoid">
              {r}
              <GarisJawab n={2} />
            </li>
          ))}
        </ol>
      </div>
    )}
  </div>
);
