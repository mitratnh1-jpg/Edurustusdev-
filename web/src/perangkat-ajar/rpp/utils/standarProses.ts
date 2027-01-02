import type { ModulAjarData, SchoolIdentity } from '../types';
import { adaIsiLkpd, parseLkpd } from '../../materi/utils/lkpd';
import { parseRubrik } from '../../materi/utils/rubrikRefleksi';
import { getJenjang } from './jenjang';

type Rpp = ModulAjarData['rppFormat'];
type Inti = Rpp['pengalamanBelajar']['kegiatanInti'];
export type KunciStandar = 'salingMemuliakan' | 'suasanaBelajar' | 'peranGuru' | 'pemanfaatanNondigital' | 'kaitanPkl' | 'keselarasanAsesmen';
export interface ButirLabel { label: string; isi: string }
export interface BarisSelaras { tp: string; teknik: string; instrumen: string }

export const DASAR_STANDAR = 'Permendikdasmen Nomor 1 Tahun 2026';
export const LABEL_MULIA = ['Olah Pikir', 'Olah Hati', 'Olah Rasa', 'Olah Raga'];
export const LABEL_SUASANA = ['Aman dan Nyaman', 'Inklusif', 'Bakat dan Minat'];
export const LABEL_PERAN = ['Keteladanan', 'Pendampingan', 'Fasilitasi'];

export const JURNAL_REFLEKSI = [
  'Proses: cara belajar apa yang paling membantu saya, dan bagian mana yang masih sulit?',
  'Hasil: tujuan pembelajaran mana yang sudah saya capai, dan apa buktinya?',
  'Rencana: apa yang akan saya pelajari lagi secara mandiri, dengan cara apa, dan kapan?',
];

const rapi = (s: string): string => s.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim();

export function pecahLabel(teks: string | undefined, label: string[]): Record<string, string> {
  const t = (teks || '').trim(), out: Record<string, string> = {};
  if (!t) return out;
  const re = new RegExp(`(^|[\\n.;])\\s*(?:\\d+[.)]\\s*|[-•*]\\s*)?(${label.join('|').replace(/ /g, '\\s+')})\\s*[:：]\\s*`, 'gi');
  const temu = [...t.matchAll(re)];
  if (!temu.length) return { [label[0]]: t };
  temu.forEach((m, i) => {
    const nama = label.find((l) => l.toLowerCase() === m[2].toLowerCase().replace(/\s+/g, ' '));
    const akhir = temu[i + 1];
    const isi = t.slice(m.index + m[0].length, akhir ? akhir.index + (akhir[1] === '.' ? 1 : 0) : undefined).replace(/[\s;]+$/, '').trim();
    if (nama && isi) out[nama] = isi;
  });
  return out;
}

const lengkapi = (teks: string | undefined, label: string[], bawaan: string[]): ButirLabel[] => {
  const ada = pecahLabel(teks, label);
  return label.map((l, i) => ({ label: l, isi: ada[l] || bawaan[i] }));
};

const bawaanMulia = (materi: string) => [
  `Murid menganalisis masalah tentang ${materi} dan memberi alasan atas jawabannya.`,
  'Murid berdoa, jujur mencatat hasil, dan bertanggung jawab atas tugasnya.',
  'Murid menyimak dan menghargai pendapat teman, serta menata hasil kerja dengan rapi.',
  'Murid bergerak aktif, misalnya saat praktik, berpindah kelompok, atau peregangan singkat.',
];
const bawaanSuasana = (materi: string) => [
  'Kelas menyepakati aturan saling menghargai. Pertanyaan dan kesalahan diterima sebagai bagian dari belajar.',
  'Semua murid mendapat kesempatan yang setara. Tugas, waktu, atau bantuan disesuaikan dengan kebutuhan murid.',
  `Murid boleh memilih peran dan bentuk hasil karya (tulisan, gambar, lisan, atau digital) tentang ${materi}.`,
];
const bawaanPeran = (materi: string) => [
  'Guru bertutur santun, tepat waktu, terbuka pada pendapat murid, dan ikut bekerja bersama murid.',
  `Guru mendatangi tiap kelompok, memberi pertanyaan penuntun, dan mendorong murid mencari jawaban tentang ${materi} dari berbagai sumber.`,
  'Guru menyediakan pilihan sumber dan cara belajar sesuai kebutuhan, serta memberi ruang bagi murid untuk menentukan strategi belajarnya sendiri.',
];

const pecahButir = (t: string): string[] => t.split(/\n+/).map(rapi).filter(Boolean);

export const bawaanMerefleksi = (): string[] => [
  'Murid menilai proses belajarnya: cara belajar yang membantu dan kesulitan yang dihadapi.',
  'Murid menilai hasil belajarnya dengan membandingkan karyanya terhadap tujuan pembelajaran.',
  'Murid menulis rencana belajar mandiri: apa yang dipelajari lagi, caranya, dan waktunya.',
];

export function tigaPengalaman(inti: Inti): { memahami: string; mengaplikasi: string; merefleksi: string } {
  let memahami = inti.memahamiBermaknaMenggembirakan.instruksiGuru || '';
  let mengaplikasi = inti.merefleksiBerkesadaranBermakna.instruksiAplikasi || '';
  let merefleksi = (inti.merefleksi || '').trim();
  if (!merefleksi && /^\s*\[Merefleksi/i.test(mengaplikasi)) {
    merefleksi = mengaplikasi.trim();
    const k = memahami.search(/\[Mengaplikasi/i);
    mengaplikasi = k > -1 ? memahami.slice(k).trim() : '';
    if (k > -1) memahami = memahami.slice(0, k).trim();
  }
  return { memahami, mengaplikasi, merefleksi: merefleksi || bawaanMerefleksi().map((x, i) => `${i + 1}. ${x}`).join('\n') };
}

const teknikTp = (tp: string, k: number, n: number): 'paham' | 'terap' | 'refleksi' | 'akhir' => {
  if (/merefleksi|mengevaluasi|menilai diri/i.test(tp)) return 'refleksi';
  if (/memahami|menjelaskan|mengidentifikasi|menyebutkan|mendeskripsikan/i.test(tp)) return 'paham';
  return k === n - 1 && n > 1 ? 'akhir' : 'terap';
};

export function barisSelaras(rpp: Rpp): BarisSelaras[] {
  const tp = rpp.perencanaanMendalam.desainPembelajaran.tujuanPembelajaran;
  const isian = (rpp.keselarasanAsesmen || '').split(/\n+/).map((b) => b.split('|').map((s) => s.trim())).filter((s) => s.length >= 3 && s[0] && !/^tujuan|^tp$/i.test(s[0]));
  if (isian.length) {
    return isian.map(([a, teknik, ...sisa]) => {
      const no = /^(?:tp\s*)?(\d+)[.)]?$/i.exec(a);
      return { tp: (no && tp[Number(no[1]) - 1]) || rapi(a), teknik, instrumen: sisa.join(' | ') };
    });
  }
  const rubrik = parseRubrik(rpp.rubrikPenilaian)[0]?.nama;
  const lkpd = adaIsiLkpd(parseLkpd(rpp.lkpdIsi));
  const kinerja = rubrik ? `${rubrik} (Lampiran 3)` : 'Lembar observasi kinerja';
  return tp.map((t, k) => {
    const jenis = teknikTp(t, k, tp.length);
    if (jenis === 'paham') return { tp: t, teknik: 'Formatif: tanya jawab atau tes tertulis', instrumen: rpp.soalLatihan ? 'Soal latihan unit ini' : 'Daftar pertanyaan lisan atau tertulis' };
    if (jenis === 'refleksi') return { tp: t, teknik: 'Formatif: penilaian diri', instrumen: 'Jurnal dan angket refleksi murid (bagian G)' };
    if (jenis === 'akhir') return { tp: t, teknik: 'Sumatif: penilaian kinerja atau produk', instrumen: kinerja };
    return { tp: t, teknik: 'Formatif: observasi proses dan unjuk kerja', instrumen: lkpd ? `LKPD (Lampiran 2) dan ${kinerja.charAt(0).toLowerCase()}${kinerja.slice(1)}` : kinerja };
  });
}

export function standarProses(modul: ModulAjarData, identity: SchoolIdentity) {
  const rpp = modul.rppFormat, materi = modul.judulMateri, desain = rpp.perencanaanMendalam.desainPembelajaran;
  const smk = getJenjang(identity) === 'SMK' && identity.kategoriMapel !== 'umum';
  const nondigital = pecahButir(rpp.pemanfaatanNondigital || '');
  return {
    mulia: lengkapi(rpp.salingMemuliakan, LABEL_MULIA, bawaanMulia(materi)),
    suasana: lengkapi(rpp.suasanaBelajar, LABEL_SUASANA, bawaanSuasana(materi)),
    peran: lengkapi(rpp.peranGuru, LABEL_PERAN, bawaanPeran(materi)),
    nondigital: nondigital.length ? nondigital : ['Papan tulis, buku teks, dan lembar kerja cetak', 'Benda nyata atau alat sederhana di sekitar yang berkaitan dengan materi'],
    rekanGuru: (desain.kerangkaPembelajaran.kemitraanPembelajaran.rekanGuru || '').trim() || `Berdiskusi dengan rekan guru tentang rencana, bahan ajar, dan hasil belajar murid pada materi ${materi}.`,
    pkl: (rpp.kaitanPkl || '').trim() || (smk ? `Kompetensi ${materi} menjadi bekal praktik kerja lapangan (PKL). Murid menerapkannya di tempat kerja sesuai prosedur dan mencatat pengalamannya dalam jurnal PKL.` : ''),
    selaras: barisSelaras(rpp),
  };
}

export function teksOtomatis(kunci: KunciStandar, modul: ModulAjarData, identity: SchoolIdentity): string {
  const s = standarProses({ ...modul, rppFormat: { ...modul.rppFormat, [kunci]: '' } }, identity);
  const label = (d: ButirLabel[]) => d.map((x) => `${x.label}: ${x.isi}`).join('\n');
  if (kunci === 'salingMemuliakan') return label(s.mulia);
  if (kunci === 'suasanaBelajar') return label(s.suasana);
  if (kunci === 'peranGuru') return label(s.peran);
  if (kunci === 'pemanfaatanNondigital') return s.nondigital.join('\n');
  if (kunci === 'kaitanPkl') return s.pkl;
  return s.selaras.map((x, i) => `TP ${i + 1} | ${x.teknik} | ${x.instrumen}`).join('\n');
}
