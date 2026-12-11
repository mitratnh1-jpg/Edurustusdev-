import React, { useState } from 'react';
import { teksKelasSemester, labelKompetensi } from '../utils/jenjang';
import { getTempatTanggal } from '../utils/tempatTanggal';
import { formatNomorTtd } from '../utils/nomorPegawai';
import { IdentitasSekolahGuru, DataMasterItem, DataSoalItem } from '../types';
import { KurikulumMerdekaLogo, DeepLearningLogo } from './Logos';
import { KopDokumenResmi } from './KopDokumenResmi';
import { Printer } from 'lucide-react';

interface KisiKisiViewProps {
  identitas: IdentitasSekolahGuru;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
}

export const KisiKisiView: React.FC<KisiKisiViewProps> = ({
  identitas,
  masterList,
  soalList,
}) => {
  const [viewMode, setViewMode] = useState<'itemized' | 'grouped'>('grouped');

  // Compute grouped items by Materi & CP
  const groupedItems = React.useMemo(() => {
    const groups: {
      materi: string;
      elemen: string;
      cp: string;
      ipk: string;
      indikator: string;
      bentukSoal: string;
      nomorRentang: string;
      count: number;
      levelKognitif: string;
      deepLearning: string;
    }[] = [];

    let currentGroup: any = null;

    masterList.forEach((item) => {
      if (
        !currentGroup ||
        currentGroup.materi !== item.materi ||
        currentGroup.elemen !== item.elemen
      ) {
        if (currentGroup) {
          groups.push({
            ...currentGroup,
            nomorRentang: `${String(currentGroup.startNo).padStart(2, '0')} - ${String(currentGroup.endNo).padStart(2, '0')}`,
            count: currentGroup.endNo - currentGroup.startNo + 1
          });
        }
        currentGroup = {
          startNo: item.no,
          endNo: item.no,
          materi: item.materi,
          elemen: item.elemen,
          cp: item.capaianPembelajaran,
          ipk: item.ipk,
          indikator: item.indikatorSoal,
          bentukSoal: item.bentukTes,
          levelKognitif: item.levelKognitif,
          deepLearning: item.deepLearningDimension,
        };
      } else {
        currentGroup.endNo = item.no;
        if (item.levelKognitif === 'L3 (HOTS)') {
          currentGroup.levelKognitif = 'L3 (HOTS)';
        }
      }
    });

    if (currentGroup) {
      groups.push({
        ...currentGroup,
        nomorRentang: `${String(currentGroup.startNo).padStart(2, '0')} - ${String(currentGroup.endNo).padStart(2, '0')}`,
        count: currentGroup.endNo - currentGroup.startNo + 1
      });
    }

    return groups;
  }, [masterList]);

  return (
    <div className="space-y-4">
      {/* Pengaturan cetak (tidak ikut tercetak) */}
      <div className="print:hidden bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div>
          <h2 className="text-base font-black text-slate-900">Kisi-Kisi Penulisan Soal</h2>
          <p className="text-sm text-slate-600">Pilih tampilan tabel, lalu cetak. Arah kertas diatur di bagian atas (otomatis landscape).</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-100 p-1.5 rounded-xl">
          <button onClick={() => setViewMode('grouped')} className={`py-2.5 rounded-lg text-sm font-bold min-h-11 ${viewMode === 'grouped' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-slate-200'}`}>
            Ringkas (per rentang soal)
          </button>
          <button onClick={() => setViewMode('itemized')} className={`py-2.5 rounded-lg text-sm font-bold min-h-11 ${viewMode === 'itemized' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:bg-slate-200'}`}>
            Lengkap (per butir soal)
          </button>
        </div>
        <button onClick={() => window.print()} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-xl flex items-center justify-center gap-2 min-h-12">
          <Printer className="w-4 h-4" />
          <span>Cetak Kisi-Kisi</span>
        </button>
      </div>

      {/* Official Kisi-Kisi Document (Matches Page 12) */}
      <div className="bg-white border-2 border-slate-900 rounded-lg p-5 sm:p-6 shadow-xs text-xs font-sans text-slate-900 max-w-5xl mx-auto print:p-2 print:border-none print:shadow-none">
        {/* 1. Official School Header (KOP RESMI) */}
        <KopDokumenResmi identitas={identitas} className="mb-1.5 print:mb-1" />

        {/* Document Header */}
        <div className="flex items-center justify-between pb-2 border-b-2 border-slate-900 gap-3">
          <div className="flex-1">
            <h1 className="text-base sm:text-lg font-black tracking-tight uppercase leading-tight text-slate-900">
              KISI-KISI DAN SOAL {(identitas.namaJenjangTesLengkap || 'ASESMEN').toUpperCase()}
            </h1>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">
              {[identitas.tahunAjaran && `TAHUN AJARAN ${identitas.tahunAjaran}`, identitas.mataPelajaran].filter(Boolean).join(' · ')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <KurikulumMerdekaLogo height={32} />
            <DeepLearningLogo height={26} />
          </div>
        </div>

        {/* School Metadata Details */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 py-2.5 border-b-2 border-slate-900 text-xs">
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">Satuan Pendidikan</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{identitas.namaSekolah}</span>
          </div>
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">Mata Pelajaran</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{identitas.mataPelajaran}</span>
          </div>
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">{labelKompetensi(identitas.jenjangSekolah)}</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{identitas.kompetensiKeahlian}</span>
          </div>
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">Bentuk Tes</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{identitas.bentukTes} ({identitas.jumlahSoal || soalList.length} Butir)</span>
          </div>
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">Kelas / Semester</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{teksKelasSemester(identitas)}</span>
          </div>
          <div className="flex">
            <span className="w-36 font-bold text-slate-700">Alokasi Waktu</span>
            <span className="w-3">:</span>
            <span className="font-semibold text-slate-900">{identitas.alokasiWaktu}</span>
          </div>
        </div>

        {/* Official Kisi-Kisi Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-900 border-collapse">
            <thead className="bg-[#E0F2FE] text-slate-900 font-bold text-center border-b-2 border-slate-900">
              <tr>
                <th className="p-2 border border-slate-900 w-10">No</th>
                <th className="p-2 border border-slate-900 min-w-[200px]">Capaian Pembelajaran (CP / ATP)</th>
                <th className="p-2 border border-slate-900 min-w-[160px]">IPK (Alur Tujuan)</th>
                <th className="p-2 border border-slate-900 min-w-[140px]">Materi Pokok</th>
                <th className="p-2 border border-slate-900 min-w-[200px]">Indikator Soal</th>
                <th className="p-2 border border-slate-900 w-24">Bentuk Soal</th>
                <th className="p-2 border border-slate-900 w-20">No. Soal</th>
                <th className="p-2 border border-slate-900 w-28">Level / Deep Learning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {viewMode === 'grouped' ? (
                groupedItems.map((group, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2 border border-slate-900 text-center font-bold">{idx + 1}</td>
                    <td className="p-2 border border-slate-900 text-slate-700 text-[11px] leading-relaxed">
                      <strong className="block text-blue-900 font-semibold mb-1">[{group.elemen}]</strong>
                      {group.cp}
                    </td>
                    <td className="p-2 border border-slate-900 font-medium text-slate-800 leading-snug">
                      {group.ipk}
                    </td>
                    <td className="p-2 border border-slate-900 font-bold text-slate-900">
                      {group.materi}
                    </td>
                    <td className="p-2 border border-slate-900 text-slate-700 leading-snug">
                      {group.indikator}
                    </td>
                    <td className="p-2 border border-slate-900 text-center text-slate-800">
                      {group.bentukSoal}
                    </td>
                    <td className="p-2 border border-slate-900 text-center font-mono font-bold text-blue-900">
                      {group.nomorRentang}
                    </td>
                    <td className="p-2 border border-slate-900 text-center space-y-1">
                      <span className="block font-bold text-[10px] text-slate-900">
                        {group.levelKognitif}
                      </span>
                      <span className="inline-block px-1.5 py-0.5 rounded text-[9px] bg-slate-100 font-semibold text-slate-700">
                        {group.deepLearning}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                masterList.map((item) => (
                  <tr key={item.no} className="hover:bg-slate-50">
                    <td className="p-2 border border-slate-900 text-center font-bold">{item.no}</td>
                    <td className="p-2 border border-slate-900 text-slate-700 text-[11px] leading-relaxed">
                      <strong className="block text-blue-900 font-semibold">[{item.elemen}]</strong>
                      {item.capaianPembelajaran}
                    </td>
                    <td className="p-2 border border-slate-900 font-medium text-slate-800">
                      {item.ipk}
                    </td>
                    <td className="p-2 border border-slate-900 font-bold text-slate-900">
                      {item.materi}
                    </td>
                    <td className="p-2 border border-slate-900 text-slate-700">
                      {item.indikatorSoal}
                    </td>
                    <td className="p-2 border border-slate-900 text-center">
                      {item.bentukTes}
                    </td>
                    <td className="p-2 border border-slate-900 text-center font-mono font-bold text-blue-900">
                      {item.no}
                    </td>
                    <td className="p-2 border border-slate-900 text-center space-y-1">
                      <span className="block font-bold text-[10px] text-slate-900">
                        {item.levelKognitif}
                      </span>
                      <span className="inline-block px-1.5 py-0.5 rounded text-[9px] bg-slate-100 font-semibold text-slate-700">
                        {item.deepLearningDimension}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Signature Section */}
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
