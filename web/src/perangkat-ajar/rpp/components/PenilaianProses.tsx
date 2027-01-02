import React from 'react';
import type { SchoolIdentity } from '../types';
import { DASAR_STANDAR } from '../utils/standarProses';

interface Props {
  identity: SchoolIdentity;
  kop: () => React.ReactNode;
  judul: (judul: string, sub?: string) => React.ReactNode;
}

const ASPEK: [string, string[]][] = [
  ['Perencanaan', [
    'Tujuan pembelajaran jelas dan sesuai karakteristik murid serta sumber daya sekolah.',
    'Langkah pembelajaran mengantar murid mencapai tujuan.',
    'Asesmen memakai teknik dan instrumen yang beragam serta sesuai tujuan.',
  ]],
  ['Pelaksanaan', [
    'Pembelajaran berkesadaran, bermakna, dan menggembirakan.',
    'Suasana belajar aman, nyaman, dan inklusif.',
    'Guru memberi keteladanan, pendampingan, dan fasilitasi.',
    'Murid memahami, mengaplikasi, dan merefleksi.',
    'Kemitraan, lingkungan belajar, dan teknologi dimanfaatkan.',
  ]],
];
const SURVEI = [
  'Saya tahu apa yang ingin dicapai dalam pelajaran ini.',
  'Saya merasa aman dan nyaman untuk bertanya dan berpendapat.',
  'Guru membantu saat saya mengalami kesulitan.',
  'Saya bisa menghubungkan pelajaran dengan kehidupan sehari-hari.',
  'Kegiatan belajarnya menarik dan menantang.',
  'Saya diberi kesempatan menilai cara dan hasil belajar saya sendiri.',
];
const TITIK = '............................................................................................';

const Isian: React.FC<{ judul: string; baris?: number }> = ({ judul, baris = 2 }) => (
  <div className="border border-black p-2.5 bg-white text-xs page-break-inside-avoid">
    <p className="font-bold text-neutral-900">{judul}</p>
    {Array.from({ length: baris }, (_, i) => <p key={i} className="text-neutral-400 overflow-hidden whitespace-nowrap leading-7" aria-hidden="true">{TITIK.repeat(3)}</p>)}
  </div>
);

const Tabel: React.FC<{ kelompok: [string, string[]][]; kolom: string[]; catatan?: boolean }> = ({ kelompok, kolom, catatan }) => {
  let no = 0;
  return (
    <div className="border border-black overflow-hidden rpp-table-wrap bg-white text-xs">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-neutral-100 border-b border-black font-bold">
            <th className="p-1.5 border-r border-black w-10 text-center">No</th>
            <th className="p-1.5 border-r border-black text-left">{catatan ? 'Hal yang dinilai' : 'Pernyataan'}</th>
            {kolom.map((k, i) => <th key={k} className={`p-1.5 w-20 text-center ${catatan || i < kolom.length - 1 ? 'border-r border-black' : ''}`}>{k}</th>)}
            {catatan && <th className="p-1.5 w-1/4 text-left">Catatan atau bukti</th>}
          </tr>
        </thead>
        <tbody>
          {kelompok.map(([nama, butir]) => (
            <React.Fragment key={nama || 'x'}>
              {nama && <tr className="border-b border-neutral-300"><td colSpan={kolom.length + (catatan ? 3 : 2)} className="dok-label p-1.5 font-bold bg-neutral-50/70">{nama}</td></tr>}
              {butir.map((b) => (
                <tr key={b} className="border-b border-neutral-300">
                  <td className="p-1.5 border-r border-neutral-300 text-center font-bold">{++no}</td>
                  <td className="p-1.5 border-r border-neutral-300">{b}</td>
                  {kolom.map((k, i) => <td key={k} className={catatan || i < kolom.length - 1 ? 'border-r border-neutral-300' : ''} />)}
                  {catatan && <td />}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const PenilaianProses: React.FC<Props> = ({ identity, kop, judul }) => {
  const sub = [identity.semester && `Semester ${identity.semester}`, 'paling sedikit 1 kali dalam 1 semester'].filter(Boolean).join(', ');
  const ada = (v?: string) => (v && v.trim() && v.trim() !== '-' ? v : '');
  const paraf = (peran: string, nama?: string) => (
    <div className="text-center">
      <p className="font-bold text-neutral-900">{peran}</p>
      <div className="h-12" />
      <p className={ada(nama) ? 'font-black underline' : 'text-neutral-400'}>{ada(nama) || '........................................'}</p>
    </div>
  );
  const info = (isi: [string, string?][]) => (
    <div className="border border-black bg-white text-xs grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1 p-2.5">
      {isi.map(([l, v]) => <p key={l}><span className="font-bold text-neutral-800">{l}: </span>{ada(v) || <span className="text-neutral-400">..............................</span>}</p>)}
    </div>
  );
  const cara = (isi: string[]) => <p className="text-xs"><span className="font-bold">Cara yang dipakai: </span>{isi.map((c) => <span key={c} className="inline-block mr-4">☐ {c}</span>)}</p>;
  const pasal = (p: string) => <p className="text-[11px] text-neutral-700">Dasar: {DASAR_STANDAR} tentang Standar Proses, {p}.</p>;
  const umum: [string, string?][] = [['Guru', identity.namaGuru], ['Mata pelajaran', identity.mataPelajaran], ['Materi atau unit', ''], ['Tanggal', '']];
  const SKALA = ['Sudah baik', 'Perlu diperbaiki'];

  return (
    <>
      <section className="space-y-3">
        {kop()}
        {judul('PENILAIAN PROSES PEMBELAJARAN: REFLEKSI DIRI GURU', sub)}
        {info(umum)}
        <Tabel kelompok={ASPEK} kolom={SKALA} catatan />
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3">
          <Isian judul="Hasil belajar murid yang menjadi dasar refleksi" />
          <Isian judul="Yang akan saya perbaiki dan kapan" />
        </div>
        {pasal('Pasal 15')}
        <div className="grid grid-cols-2 gap-8 text-xs page-break-inside-avoid"><div />{paraf('Guru', identity.namaGuru)}</div>
      </section>
      <section className="space-y-3 page-break-before pt-6 print:pt-0">
        {kop()}
        {judul('PENILAIAN PROSES PEMBELAJARAN OLEH SESAMA GURU', sub)}
        {info([...umum, ['Rekan guru yang menilai', '']])}
        {cara(['Diskusi perencanaan atau pelaksanaan', 'Pengamatan pembelajaran', 'Refleksi hasil diskusi atau pengamatan'])}
        <Tabel kelompok={ASPEK} kolom={SKALA} catatan />
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3">
          <Isian judul="Praktik baik yang bisa ditiru" />
          <Isian judul="Saran dan dukungan dari rekan guru" />
        </div>
        {pasal('Pasal 17')}
        <div className="grid grid-cols-2 gap-8 text-xs page-break-inside-avoid">{paraf('Rekan guru')}{paraf('Guru', identity.namaGuru)}</div>
      </section>
      <section className="space-y-3 page-break-before pt-6 print:pt-0">
        {kop()}
        {judul('PENILAIAN PROSES PEMBELAJARAN OLEH KEPALA SEKOLAH', sub)}
        {info(umum)}
        {cara(['Supervisi akademik', 'Analisis hasil belajar murid', 'Umpan balik kepada guru'])}
        <Tabel kelompok={ASPEK} kolom={SKALA} catatan />
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3">
          <Isian judul="Umpan balik kepada guru" />
          <Isian judul="Tindak lanjut yang disepakati" />
        </div>
        {pasal('Pasal 18')}
        <div className="grid grid-cols-2 gap-8 text-xs page-break-inside-avoid">{paraf('Kepala Sekolah', identity.namaKepalaSekolah)}{paraf('Guru', identity.namaGuru)}</div>
      </section>
      <section className="space-y-3 page-break-before pt-6 print:pt-0">
        {kop()}
        {judul('SURVEI REFLEKSI MURID TENTANG PROSES PEMBELAJARAN', sub)}
        {info([['Mata pelajaran', identity.mataPelajaran], ['Kelas', identity.kelas], ['Guru', identity.namaGuru], ['Nama murid (boleh dikosongkan)', '']])}
        <p className="text-xs">Jawablah dengan jujur. Jawabanmu tidak memengaruhi nilai. Beri tanda centang pada satu kolom.</p>
        <Tabel kelompok={[['', SURVEI]]} kolom={['Selalu', 'Sering', 'Kadang', 'Belum']} />
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3">
          <Isian judul="Kegiatan yang paling membantu saya belajar" />
          <Isian judul="Saran saya agar pembelajaran berikutnya lebih baik" />
        </div>
        {pasal('Pasal 19')}
      </section>
    </>
  );
};
