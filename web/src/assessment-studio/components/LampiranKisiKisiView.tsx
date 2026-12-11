import React, { useState } from 'react';
import { teksKelasSemester } from '../utils/jenjang';
import { getTempatTanggal } from '../utils/tempatTanggal';
import { formatNomorTtd } from '../utils/nomorPegawai';
import { IdentitasSekolahGuru, DataSoalItem } from '../types';
import { KurikulumMerdekaLogo } from './Logos';
import { MediaStimulusRenderer } from './MediaStimulusRenderer';
import { KopDokumenResmi } from './KopDokumenResmi';
import { Printer } from 'lucide-react';

interface LampiranKisiKisiViewProps {
  identitas: IdentitasSekolahGuru;
  soalList: DataSoalItem[];
}

export const LampiranKisiKisiView: React.FC<LampiranKisiKisiViewProps> = ({
  identitas,
  soalList,
}) => {
  const [showKeyTable, setShowKeyTable] = useState(true);

  return (
    <div className="space-y-4">
      {/* Pengaturan cetak (tidak ikut tercetak) */}
      <div className="print:hidden bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div>
          <h2 className="text-base font-black text-slate-900">Lampiran Naskah Soal & Kunci</h2>
          <p className="text-sm text-slate-600">Instrumen butir soal lengkap dengan kunci dan penskoran. Arah kertas diatur di halaman Cetak (otomatis landscape).</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer min-h-10">
          <input type="checkbox" checked={showKeyTable} onChange={(e) => setShowKeyTable(e.target.checked)} className="w-5 h-5 accent-blue-600" />
          <span>Tampilkan rekap kunci jawaban</span>
        </label>
        <button onClick={() => window.print()} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-xl flex items-center justify-center gap-2 min-h-12">
          <Printer className="w-4 h-4" />
          <span>Cetak Lampiran</span>
        </button>
      </div>

      {/* Official Lampiran Document (Matches Page 13) */}
      <div className="bg-white border-2 border-slate-900 rounded-lg p-5 sm:p-6 shadow-xs text-xs font-sans text-slate-900 max-w-5xl mx-auto print:p-2 print:border-none print:shadow-none">
        {/* 1. Official School Header (KOP RESMI) */}
        <KopDokumenResmi identitas={identitas} className="mb-1.5 print:mb-1" />

        {/* Document Header */}
        <div className="flex items-center justify-between pb-2 border-b-2 border-slate-900 gap-3">
          <div className="flex-1">
            <h1 className="text-sm sm:text-base font-black tracking-tight uppercase leading-tight text-slate-900">
              LAMPIRAN KISI-KISI : INSTRUMEN / BUTIR SOAL
            </h1>
            <h2 className="text-xs sm:text-sm font-bold text-slate-800 tracking-wide mt-0.5">
              {(identitas.namaJenjangTesLengkap || 'ASESMEN').toUpperCase()}
            </h2>
            <p className="text-[11px] font-semibold text-slate-600">
              {[identitas.tahunAjaran && `TAHUN AJARAN ${identitas.tahunAjaran}`, identitas.mataPelajaran].filter(Boolean).join(' · ')}
            </p>
          </div>

          <KurikulumMerdekaLogo height={32} />
        </div>

        {/* Short Metadata Header */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2 border-b-2 border-slate-900 text-[11px] bg-slate-50 px-3 my-2 rounded">
          <div>
            <span className="text-slate-500 block">Mata Pelajaran:</span>
            <strong className="text-slate-900">{identitas.mataPelajaran}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Kelas / Semester:</span>
            <strong className="text-slate-900">{teksKelasSemester(identitas)}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Bentuk Soal:</span>
            <strong className="text-slate-900">{identitas.bentukTes} ({soalList.length} Soal)</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Alokasi Waktu:</span>
            <strong className="text-slate-900">{identitas.alokasiWaktu}</strong>
          </div>
        </div>

        {/* Quick Answer Key Summary Table if enabled */}
        {showKeyTable && (
          <div className="mb-6 p-4 bg-amber-50/70 border border-amber-300 rounded-lg text-xs">
            <div className="font-bold text-amber-950 mb-2 flex items-center justify-between">
              <span>TABEL REKAP KUNCI JAWABAN (1 s/d {soalList.length}):</span>
              <span className="text-[10px] text-amber-800 font-normal">Kunci resmi untuk pedoman penskoran</span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 text-center font-mono">
              {soalList.map(s => (
                <div key={s.no} className="p-1 bg-white border border-amber-200 rounded">
                  <span className="block text-[9px] text-slate-500 leading-none">{s.no}</span>
                  <span className="block font-black text-amber-900 text-xs mt-0.5 leading-none">{s.kunci}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Instrument Table matching Page 13 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-900 border-collapse">
            <thead className="bg-[#E0F2FE] text-slate-900 font-bold border-b-2 border-slate-900 text-center">
              <tr>
                <th className="p-2 border border-slate-900 w-12">No. Soal</th>
                <th className="p-2 border border-slate-900 min-w-[380px] text-left">
                  Butir Soal & Pilihan Jawaban
                </th>
                <th className="p-2 border border-slate-900 w-16">Kunci</th>
                <th className="p-2 border border-slate-900 w-16">Skor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {soalList.map((item) => {
                const isMcma = item.tipeSoal === 'PGK_MCMA';
                const isKategori = item.tipeSoal === 'PGK_KATEGORI';

                return (
                  <tr key={item.no} className="hover:bg-slate-50/80">
                    <td className="p-2.5 border border-slate-900 text-center font-bold font-mono align-top">
                      {item.no}
                    </td>
                    <td className="p-2.5 border border-slate-900 space-y-2 align-top">
                      {/* Badge Tipe Soal */}
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${
                          isMcma 
                            ? 'bg-purple-100 text-purple-900 border-purple-300' 
                            : isKategori 
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300' 
                            : 'bg-blue-100 text-blue-900 border-blue-300'
                        }`}>
                          {isMcma 
                            ? 'PG Kompleks MCMA (5 Pernyataan)' 
                            : isKategori 
                            ? 'PG Kompleks Kategori (3 Pernyataan)' 
                            : 'Pilihan Ganda Sederhana (A - E)'}
                        </span>
                      </div>

                      <p className="font-semibold text-slate-900 leading-relaxed text-xs whitespace-pre-line">
                        {item.rumusanSoal}
                      </p>

                      {/* Stimulus Media / Embed */}
                      <MediaStimulusRenderer soal={item} />

                      {/* 1. Format PG Sederhana (A sampai E) */}
                      {!isMcma && !isKategori && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] pt-1 text-slate-800">
                          <div className={`p-1 rounded flex items-start gap-1.5 ${item.kunci.toUpperCase() === 'A' ? 'bg-amber-100 font-bold' : ''}`}>
                            <span className="font-bold text-slate-600">A.</span>
                            <span>{item.pilihanA}</span>
                          </div>
                          <div className={`p-1 rounded flex items-start gap-1.5 ${item.kunci.toUpperCase() === 'B' ? 'bg-amber-100 font-bold' : ''}`}>
                            <span className="font-bold text-slate-600">B.</span>
                            <span>{item.pilihanB}</span>
                          </div>
                          <div className={`p-1 rounded flex items-start gap-1.5 ${item.kunci.toUpperCase() === 'C' ? 'bg-amber-100 font-bold' : ''}`}>
                            <span className="font-bold text-slate-600">C.</span>
                            <span>{item.pilihanC}</span>
                          </div>
                          <div className={`p-1 rounded flex items-start gap-1.5 ${item.kunci.toUpperCase() === 'D' ? 'bg-amber-100 font-bold' : ''}`}>
                            <span className="font-bold text-slate-600">D.</span>
                            <span>{item.pilihanD}</span>
                          </div>
                          {item.pilihanE && (
                            <div className={`p-1 rounded flex items-start gap-1.5 sm:col-span-2 ${item.kunci.toUpperCase() === 'E' ? 'bg-amber-100 font-bold' : ''}`}>
                              <span className="font-bold text-slate-600">E.</span>
                              <span>{item.pilihanE}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. Format PG Kompleks MCMA (5 Pernyataan) */}
                      {isMcma && (
                        <div className="space-y-1 pt-1 text-[11px] text-slate-800">
                          <div className="text-[10px] text-purple-800 font-semibold italic">
                            (Pilihan Ganda Kompleks: Centang kotak pada setiap pernyataan yang benar)
                          </div>
                          {[
                            { key: 'A', text: item.pilihanA },
                            { key: 'B', text: item.pilihanB },
                            { key: 'C', text: item.pilihanC },
                            { key: 'D', text: item.pilihanD },
                            { key: 'E', text: item.pilihanE },
                          ].map(({ key, text }) => {
                            const isKey = item.kunci.toUpperCase().includes(key);
                            return (
                              <div
                                key={key}
                                className={`mcma-row grid grid-cols-[1.25rem_5.5rem_1fr] items-start gap-x-2 px-2 py-1.5 rounded border break-inside-avoid ${
                                  isKey ? 'bg-purple-50/80 border-purple-200 font-semibold text-purple-950' : 'bg-slate-50 border-slate-200'
                                }`}
                              >
                                <span
                                  aria-label={isKey ? 'Dicentang' : 'Kosong'}
                                  className="mcma-box inline-flex items-center justify-center w-4 h-4 mt-px border-2 border-slate-700 rounded-xs leading-none"
                                >
                                  {isKey && (
                                    <svg viewBox="0 0 12 12" className="w-3 h-3" aria-hidden="true">
                                      <path d="M2 6.5 4.8 9.2 10 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                  )}
                                </span>
                                <span className="font-bold text-slate-600 whitespace-nowrap">Pernyataan {key}:</span>
                                <span className="min-w-0 leading-snug break-words">{text || '-'}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* 3. Format PG Kompleks Kategori (3 Pernyataan) */}
                      {isKategori && (
                        <div className="pt-1 text-[11px]">
                          <table className="w-full text-left text-xs border border-slate-400 border-collapse">
                            <thead className="bg-slate-100 font-bold">
                              <tr>
                                <th className="p-1.5 border border-slate-300 w-8 text-center">No</th>
                                <th className="p-1.5 border border-slate-300">Pernyataan</th>
                                <th className="p-1.5 border border-slate-300 text-center w-20">{item.kategoriLabel1 || 'Benar'}</th>
                                <th className="p-1.5 border border-slate-300 text-center w-20">{item.kategoriLabel2 || 'Salah'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[
                                { no: 1, text: item.pilihanA },
                                { no: 2, text: item.pilihanB },
                                { no: 3, text: item.pilihanC },
                              ].map(({ no, text }, idx) => {
                                const parts = item.kunci.split(',').map(p => p.trim());
                                const answer = parts[idx] || 'Benar';
                                const isLabel1 = answer.toLowerCase().includes('benar') || answer.toLowerCase().includes('sesuai') || answer.toLowerCase() === 'b' || answer.toLowerCase() === 'ya';

                                return (
                                  <tr key={no} className="hover:bg-slate-50">
                                    <td className="p-1.5 border border-slate-300 text-center font-bold font-mono">{no}</td>
                                    <td className="p-1.5 border border-slate-300">{text}</td>
                                    <td className={`p-1.5 border border-slate-300 text-center ${isLabel1 ? 'bg-emerald-100 font-bold text-emerald-900' : 'text-slate-400'}`}>
                                      {isLabel1 ? '●' : '○'}
                                    </td>
                                    <td className={`p-1.5 border border-slate-300 text-center ${!isLabel1 ? 'bg-rose-100 font-bold text-rose-900' : 'text-slate-400'}`}>
                                      {!isLabel1 ? '●' : '○'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </td>
                    <td className="p-2.5 border border-slate-900 text-center align-top">
                      {isMcma ? (
                        <span className="inline-block px-2 py-1 rounded bg-purple-600 text-white font-black text-[11px] shadow-2xs whitespace-nowrap">
                          {item.kunci}
                        </span>
                      ) : isKategori ? (
                        <span className="inline-block px-1.5 py-1 rounded bg-emerald-700 text-white font-bold text-[10px] leading-tight">
                          {item.kunci}
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-amber-400 text-amber-950 font-black text-xs shadow-2xs">
                          {item.kunci}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 border border-slate-900 text-center font-bold text-slate-800 align-top">
                      {item.skor}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Signature Block */}
        <div className="grid grid-cols-2 pt-8 px-6 text-center text-xs break-inside-avoid">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala {identitas.namaSekolah}</p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 underline">{identitas.kepalaSekolah}</p>
            <p className="text-[11px] text-slate-600">{formatNomorTtd(identitas, 'kepala')}</p>
          </div>
          <div>
            <p className="text-slate-600">{getTempatTanggal(identitas).teks}</p>
            <p className="font-bold text-slate-900">Guru Penyusun / Pengampu</p>
            <div className="h-16"></div>
            <p className="font-bold text-slate-900 underline">{identitas.penyusun}</p>
            <p className="text-[11px] text-slate-600">{formatNomorTtd(identitas, 'penyusun')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
