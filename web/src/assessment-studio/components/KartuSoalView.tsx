import React, { useState, useEffect, useCallback } from 'react';
import { kurikulumFase } from '../utils/jenjang';
import { getTempatTanggal } from '../utils/tempatTanggal';
import { formatNomorTtd } from '../utils/nomorPegawai';
import { IdentitasSekolahGuru, DataMasterItem, DataSoalItem, KartuSoalValidation } from '../types';
import { KurikulumMerdekaLogo } from './Logos';
import { MediaStimulusRenderer } from './MediaStimulusRenderer';
import { KopDokumenResmi } from './KopDokumenResmi';
import { Printer, ChevronLeft, ChevronRight } from 'lucide-react';

interface KartuSoalViewProps {
  orientasi?: 'portrait' | 'landscape';
  identitas: IdentitasSekolahGuru;
  masterList: DataMasterItem[];
  soalList: DataSoalItem[];
  currentSoalNo: number;
  onSelectSoalNo: (no: number) => void;
  validationData: KartuSoalValidation;
  onUpdateValidation: (no: number, val: Partial<KartuSoalValidation[number]>) => void;
}

export const KartuSoalView: React.FC<KartuSoalViewProps> = ({
  orientasi = 'portrait',
  identitas,
  masterList,
  soalList,
  currentSoalNo,
  onSelectSoalNo,
  validationData,
  onUpdateValidation,
}) => {
  const [printAllMode, setPrintAllMode] = useState(false);

  const activeMaster = masterList.find(m => m.no === currentSoalNo) || masterList[0] || {
    no: currentSoalNo,
    elemen: 'Membaca - Memirsa',
    capaianPembelajaran: 'By the end of Phase F...',
    ipk: 'Indikator Pencapaian Kompetensi',
    materi: 'Materi Soal',
    indikatorSoal: 'Indikator Butir Soal',
    bentukTes: 'Pilihan Ganda',
    levelKognitif: 'L2 (MOTS)',
    deepLearningDimension: 'Mindful Learning',
    tingkatKesukaran: 'Sedang'
  };

  const activeSoal = soalList.find(s => s.no === currentSoalNo) || soalList[0] || {
    no: currentSoalNo,
    kunci: 'A',
    rumusanSoal: 'Rumusan butir soal belum diisi.',
    pilihanA: 'Pilihan A',
    pilihanB: 'Pilihan B',
    pilihanC: 'Pilihan C',
    pilihanD: 'Pilihan D',
    pilihanE: 'Pilihan E',
    skor: 2
  };

  const currentVal = validationData[currentSoalNo] || {
    jumlahSiswa: 36,
    dayaPembeda: '0.45 (Baik)',
    proporsiA: 10,
    proporsiB: 65,
    proporsiC: 15,
    proporsiD: 10,
    proporsiE: 0,
    validatorStatus: 'Diterima',
    validatorCatatan: 'Sesuai dengan capaian pembelajaran dan indikator'
  };

  // ---- Paksa setiap kartu soal muat 1 halaman A4 (portrait atau landscape) ----
  // Area cetak A4 = 210x297 mm dikurangi margin @page (10mm atas/bawah, 12mm kiri/kanan)
  const PAGE_W_MM = orientasi === 'landscape' ? 273 : 186;
  const PAGE_H_MM = orientasi === 'landscape' ? 187 : 274;
  const MM_TO_PX = 96 / 25.4;

  const resetFit = useCallback(() => {
    document.querySelectorAll<HTMLElement>('.kartu-page').forEach((page) => {
      const card = page.firstElementChild as HTMLElement | null;
      if (!card) return;
      card.style.width = '';
      card.style.transform = '';
      card.style.transformOrigin = '';
      page.style.width = '';
    });
  }, []);

  const fitAllCards = useCallback(() => {
    const availH = PAGE_H_MM * MM_TO_PX * 0.975; // margin aman 2.5%
    document.querySelectorAll<HTMLElement>('.kartu-page').forEach((page) => {
      const card = page.firstElementChild as HTMLElement | null;
      if (!card) return;
      page.style.width = PAGE_W_MM + 'mm';
      card.style.transformOrigin = 'top left';
      let scale = 1;
      for (let i = 0; i < 40; i++) {
        // lebar logis diperlebar saat diskala, supaya hasil skala tepat selebar halaman
        card.style.width = PAGE_W_MM / scale + 'mm';
        card.style.transform = scale < 1 ? `scale(${scale})` : '';
        if (card.offsetHeight * scale <= availH || scale <= 0.4) break;
        scale = Math.round((scale - 0.02) * 100) / 100;
      }
    });
  }, [PAGE_W_MM, PAGE_H_MM]);

  useEffect(() => {
    const mql = window.matchMedia ? window.matchMedia('print') : null;
    const onMql = (e: MediaQueryListEvent) => (e.matches ? fitAllCards() : resetFit());
    window.addEventListener('beforeprint', fitAllCards);
    window.addEventListener('afterprint', resetFit);
    mql?.addEventListener?.('change', onMql);
    return () => {
      window.removeEventListener('beforeprint', fitAllCards);
      window.removeEventListener('afterprint', resetFit);
      mql?.removeEventListener?.('change', onMql);
    };
  }, [fitAllCards, resetFit]);

  const doPrint = () => {
    fitAllCards();
    requestAnimationFrame(() => {
      window.print();
      resetFit();
    });
  };

  const handlePrint = (all: boolean = false) => {
    if (all) {
      setPrintAllMode(true);
      setTimeout(() => {
        doPrint();
        setPrintAllMode(false);
      }, 300);
    } else {
      doPrint();
    }
  };

  const renderSingleCard = (soal: DataSoalItem, master: DataMasterItem, isBatch = false) => {
    return (
      <div key={soal.no} className={`kartu-page ${isBatch ? 'mb-8 print:mb-0' : ''}`}>
      <div 
        className="bg-white border-2 border-slate-900 rounded-lg p-4 sm:p-5 shadow-xs text-xs font-sans text-slate-900 max-w-4xl mx-auto print:max-w-none print:mx-0 print:p-2 print:rounded-none print:border print:border-black print:shadow-none"
      >
        {/* 1. Official School Header (KOP RESMI) */}
        <KopDokumenResmi identitas={identitas} className="mb-1.5 print:mb-1" />

        {/* Card Header matching Kurikulum Merdeka */}
        <div className="flex items-center justify-between pb-2 border-b-2 border-slate-900 gap-3">
          <div>
            <h2 className="text-base font-black tracking-tight uppercase leading-tight text-slate-900">
              KARTU SOAL {(identitas.namaJenjangTesLengkap || 'ASESMEN').toUpperCase()}
            </h2>
            <div className="text-[11px] font-semibold text-slate-600">
              {[identitas.tahunAjaran && `TAHUN AJARAN ${identitas.tahunAjaran}`, identitas.mataPelajaran].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-3">
            <KurikulumMerdekaLogo height={32} />
            <div className="w-10 h-10 bg-amber-400 border-2 border-amber-600 rounded-lg flex flex-col items-center justify-center font-black text-amber-950 shadow-2xs">
              <span className="text-[8.5px] font-bold leading-none">NO</span>
              <span className="text-sm font-black leading-none">{soal.no}</span>
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 gap-4 py-2 border-b-2 border-slate-900 text-[11px]">
          <div className="space-y-1">
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Satuan Pendidikan</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{identitas.namaSekolah}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Mata Pelajaran</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{identitas.mataPelajaran}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-bold text-slate-700">Kurikulum / Fase</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{kurikulumFase(identitas)}</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex">
              <span className="w-28 font-bold text-slate-700">Bentuk Soal</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{identitas.bentukTes}</span>
            </div>
            <div className="flex">
              <span className="w-28 font-bold text-slate-700">Jumlah Soal</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{identitas.jumlahSoal || soalList.length} Butir</span>
            </div>
            <div className="flex">
              <span className="w-28 font-bold text-slate-700">Penyusun</span>
              <span className="w-3">:</span>
              <span className="font-semibold text-slate-900">{identitas.penyusun}</span>
            </div>
          </div>
        </div>

        {/* Two-Column Official Card Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 border-b-2 border-slate-900">
          {/* Left Column (5 cols) */}
          <div className="md:col-span-5 print:col-span-5 border-b md:border-b-0 print:border-b-0 md:border-r-2 print:border-r-2 border-slate-900 p-3 space-y-3 bg-slate-50/50">
            <div>
              <span className="font-bold text-slate-800 block text-[11px]">Elemen:</span>
              <p className="mt-0.5 text-blue-900 font-semibold text-xs">{master.elemen}</p>
            </div>

            <div>
              <span className="font-bold text-slate-800 block text-[11px]">Capaian Pembelajaran (CP / ATP):</span>
              <p className="mt-1 text-[11px] text-slate-700 leading-relaxed max-h-40 overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                {master.capaianPembelajaran}
              </p>
            </div>

            <div>
              <span className="font-bold text-slate-800 block text-[11px]">Materi Pokok:</span>
              <p className="mt-0.5 font-bold text-slate-900 text-xs">{master.materi}</p>
            </div>

            <div className="pt-2 border-t border-slate-300 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="font-bold text-slate-700">Digunakan Untuk:</span>
                <span className="font-semibold text-slate-900">{identitas.jenjangTes}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-slate-700">Tanggal Asesmen:</span>
                <span className="text-slate-900">{getTempatTanggal(identitas).tanggal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-700">Dimensi Deep Learning:</span>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-bold rounded text-[10px]">
                  {master.deepLearningDimension}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-700">Level Kognitif:</span>
                <span className="font-black text-rose-700">{master.levelKognitif}</span>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols) */}
          <div className="md:col-span-7 print:col-span-7 p-3 space-y-3">
            <div className="flex items-center justify-between text-[11px] pb-2 border-b border-slate-200">
              <span className="text-slate-600 font-medium">Buku Sumber: <strong className="text-slate-800">{identitas.bukuSumber}</strong></span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300">
                  {soal.tipeSoal === 'PGK_MCMA' ? 'PGK MCMA (5 Pernyataan)' : soal.tipeSoal === 'PGK_KATEGORI' ? 'PGK Kategori (3 Pernyataan)' : 'PG Sederhana (A-E)'}
                </span>
                <span className="font-bold text-slate-800">Nomor: <strong className="text-blue-700 font-black">{soal.no}</strong></span>
              </div>
            </div>

            {/* Rumusan Butir Soal (matches light green background in screenshot page 11) */}
            <div>
              <span className="font-bold text-slate-800 text-[11px] block mb-1">Rumusan Butir Soal:</span>
              <div className="p-3 rounded bg-[#DCFCE7] border border-emerald-300 text-slate-900 text-xs font-medium leading-relaxed whitespace-pre-line">
                {soal.rumusanSoal}
              </div>
            </div>

            {/* Stimulus Media / Embed (Gambar / Suara / Video) */}
            <MediaStimulusRenderer soal={soal} />

            {/* Pilihan Jawaban - Conditionally Rendered by Question Type */}
            {(!soal.tipeSoal || soal.tipeSoal === 'PG_SEDERHANA') && (
              <div className="space-y-1.5">
                <span className="font-bold text-slate-800 text-[11px] block">Pilihan Jawaban (A - E):</span>
                <div className="space-y-1">
                  {(['A', 'B', 'C', 'D', 'E'] as const).map((k) => {
                    const teks = (soal as any)['pilihan' + k] as string | undefined;
                    if (k === 'E' && !teks) return null;
                    const isKey = soal.kunci.toUpperCase().trim() === k;
                    return (
                      <div
                        key={k}
                        className={`p-2 rounded flex items-start gap-2 break-inside-avoid ${
                          isKey
                            ? 'bg-amber-100 border border-amber-300 font-bold print:border-2 print:border-black'
                            : 'bg-[#E0F2FE] print:border print:border-slate-400'
                        }`}
                      >
                        <span className="font-bold text-slate-700 w-5">{k.toLowerCase()}.</span>
                        <span className="flex-1 text-slate-900">{teks}</span>
                        {isKey && <span className="font-black shrink-0">{'\u2713'}</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pilihan Ganda Kompleks MCMA (5 Pernyataan) */}
            {soal.tipeSoal === 'PGK_MCMA' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-[11px]">
                    Daftar Lima Pernyataan (MCMA - Multiple Choices):
                  </span>
                  <span className="text-[10px] text-purple-700 font-semibold italic">
                    Centang [✓] menunjukkan kunci jawaban benar
                  </span>
                </div>
                <div className="space-y-1">
                  {[
                    { key: 'A', text: soal.pilihanA },
                    { key: 'B', text: soal.pilihanB },
                    { key: 'C', text: soal.pilihanC },
                    { key: 'D', text: soal.pilihanD },
                    { key: 'E', text: soal.pilihanE },
                  ].map(({ key, text }) => {
                    const isKey = soal.kunci.toUpperCase().includes(key);
                    return (
                      <div 
                        key={key} 
                        className={`p-2 rounded flex items-start gap-2 border transition-colors ${
                          isKey 
                            ? 'bg-purple-100/90 border-purple-300 font-bold text-purple-950' 
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <span className={`w-5 h-5 rounded flex items-center justify-center font-black text-xs shrink-0 ${
                          isKey ? 'bg-purple-700 text-white' : 'bg-slate-200 text-slate-500'
                        }`}>
                          {isKey ? '✓' : key}
                        </span>
                        <span className="font-bold text-slate-700 w-24 shrink-0">Pernyataan {key}:</span>
                        <span className="flex-1">{text || '-'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pilihan Ganda Kompleks Kategori (3 Pernyataan) */}
            {soal.tipeSoal === 'PGK_KATEGORI' && (
              <div className="space-y-1.5">
                <span className="font-bold text-slate-800 text-[11px] block">
                  Matriks Tiga Pernyataan & Kategori ({soal.kategoriLabel1 || 'Benar'} / {soal.kategoriLabel2 || 'Salah'}):
                </span>
                <div className="overflow-x-auto border border-slate-300 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#E0F2FE] text-slate-900 font-bold border-b border-slate-300">
                      <tr>
                        <th className="p-2 border-r border-slate-300 text-center w-8">No</th>
                        <th className="p-2 border-r border-slate-300">Pernyataan yang Dievaluasi</th>
                        <th className="p-2 border-r border-slate-300 text-center w-24">{soal.kategoriLabel1 || 'Benar'}</th>
                        <th className="p-2 text-center w-24">{soal.kategoriLabel2 || 'Salah'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {[
                        { no: 1, text: soal.pilihanA },
                        { no: 2, text: soal.pilihanB },
                        { no: 3, text: soal.pilihanC },
                      ].map(({ no, text }, idx) => {
                        const parts = soal.kunci.split(',').map(p => p.trim());
                        const answer = parts[idx] || (soal.kunci.includes('B') && !soal.kunci.includes('Salah') ? 'Benar' : 'Benar');
                        const isLabel1 = answer.toLowerCase().includes('benar') || answer.toLowerCase().includes('sesuai') || answer.toLowerCase() === 'b' || answer.toLowerCase() === 'ya';
                        
                        return (
                          <tr key={no} className="hover:bg-slate-50">
                            <td className="p-2 border-r border-slate-300 text-center font-bold font-mono">{no}</td>
                            <td className="p-2 border-r border-slate-300 font-medium text-slate-800">{text}</td>
                            <td className={`p-2 border-r border-slate-300 text-center ${isLabel1 ? 'bg-emerald-100 font-bold text-emerald-900' : 'text-slate-400'}`}>
                              {isLabel1 ? '● ' + (soal.kategoriLabel1 || 'Benar') : '○'}
                            </td>
                            <td className={`p-2 text-center ${!isLabel1 ? 'bg-rose-100 font-bold text-rose-900' : 'text-slate-400'}`}>
                              {!isLabel1 ? '● ' + (soal.kategoriLabel2 || 'Salah') : '○'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Kunci Jawaban & Indikator Pencapaian Kompetensi */}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="font-black text-slate-800 text-xs">KUNCI JAWABAN:</span>
                <span className="px-3 py-1 rounded-lg bg-[#FB923C] text-white flex items-center justify-center font-black text-sm shadow-xs tracking-wide print:border-2 print:border-black">
                  {soal.kunci}
                </span>
              </div>
              <div className="flex-1 text-right text-[11px]">
                <span className="text-slate-500 font-medium">Skor Bobot:</span>{' '}
                <span className="font-bold text-slate-800">{soal.skor} Poin</span>
              </div>
            </div>

            <div className="pt-1">
              <span className="font-bold text-slate-800 text-[11px] block">Indikator Soal / IPK:</span>
              <p className="text-[11px] text-slate-700 italic mt-0.5">{master.indikatorSoal}</p>
            </div>
          </div>
        </div>

        {/* Bottom Validation & Psychometric Table (matching page 11) */}
        <div className="p-3 bg-slate-50 border-b-2 border-slate-900 text-[10px]">
          <div className="font-bold text-slate-800 mb-1">ANALISIS BUTIR SOAL & STATUS VALIDASI:</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
            <div>
              <span className="text-slate-500">Tingkat Kesukaran:</span>{' '}
              <strong className="text-slate-900">{master.tingkatKesukaran}</strong>
            </div>
            <div>
              <span className="text-slate-500">Daya Pembeda:</span>{' '}
              <strong className="text-slate-900">{currentVal.dayaPembeda || '0.42 (Baik)'}</strong>
            </div>
            <div>
              <span className="text-slate-500">Jumlah Murid Uji:</span>{' '}
              <strong className="text-slate-900">{currentVal.jumlahSiswa || 36}</strong>
            </div>
            <div>
              <span className="text-slate-500">Status Validator:</span>{' '}
              <span className="font-bold text-emerald-700 px-1.5 py-0.5 bg-emerald-100 rounded">
                {currentVal.validatorStatus || 'Diterima'}
              </span>
            </div>
          </div>
        </div>

        {/* Signature Block */}
        <div className="grid grid-cols-2 pt-4 px-6 text-center text-[11px]">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala {identitas.namaSekolah}</p>
            <div className="h-14"></div>
            <p className="font-bold text-slate-900 underline">{identitas.kepalaSekolah}</p>
            <p className="text-[10px] text-slate-600">{formatNomorTtd(identitas, 'kepala')}</p>
          </div>
          <div>
            <p className="text-slate-600">{getTempatTanggal(identitas).teks}</p>
            <p className="font-bold text-slate-900">Guru Penyusun / Pengampu</p>
            <div className="h-14"></div>
            <p className="font-bold text-slate-900 underline">{identitas.penyusun}</p>
            <p className="text-[10px] text-slate-600">{formatNomorTtd(identitas, 'penyusun')}</p>
          </div>
        </div>
      </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Kontrol (tidak ikut tercetak) */}
      <div className="print:hidden bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div>
          <h2 className="text-base font-black text-slate-900">Kartu Soal</h2>
          <p className="text-sm text-slate-600">Pilih nomor soal, lalu cetak satu kartu atau semuanya.</p>
        </div>

        <div className="space-y-2">
          <select
            value={currentSoalNo}
            onChange={(e) => onSelectSoalNo(Number(e.target.value))}
            aria-label="Pilih nomor soal"
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-bold text-slate-800 min-h-11"
          >
            {soalList.map((s) => (
              <option key={s.no} value={s.no}>
                Soal {s.no} dari {soalList.length} (kunci {s.kunci})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSelectSoalNo(Math.max(1, currentSoalNo - 1))}
              disabled={currentSoalNo <= 1}
              className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-800 disabled:opacity-40 flex items-center justify-center gap-1 min-h-11"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>
            <button
              onClick={() => onSelectSoalNo(Math.min(soalList.length, currentSoalNo + 1))}
              disabled={currentSoalNo >= soalList.length}
              className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-800 disabled:opacity-40 flex items-center justify-center gap-1 min-h-11"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button onClick={() => handlePrint(false)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-4 py-3 rounded-xl flex items-center justify-center gap-2 min-h-12">
            <Printer className="w-4 h-4" />
            <span>Cetak Kartu Ini</span>
          </button>
          <button onClick={() => handlePrint(true)} className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm px-4 py-3 rounded-xl flex items-center justify-center gap-2 min-h-12">
            <Printer className="w-4 h-4" />
            <span>Cetak Semua ({soalList.length} Kartu)</span>
          </button>
        </div>
      </div>

      {/* Render Single or All */}
      {printAllMode ? (
        <div className="space-y-8 print:space-y-0">
          {soalList.map((s) => {
            const m = masterList.find(x => x.no === s.no) || masterList[0];
            return renderSingleCard(s, m, true);
          })}
        </div>
      ) : (
        renderSingleCard(activeSoal, activeMaster, false)
      )}
    </div>
  );
};
