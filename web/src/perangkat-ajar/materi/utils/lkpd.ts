/**
 * LKPD (Lembar Kerja Peserta Didik) untuk Lampiran 2 RPP.
 *
 * Satu sumber teks (kolom Excel "Isi LKPD", panel Langkah 2, atau tempelan dari AI) dibaca oleh satu parser,
 * lalu dicetak di Lampiran 2 RPP. Format teks mengikuti pola kolom lain: judul bagian lalu butir bernomor,
 * satu butir per baris. Contoh:
 *
 *   Judul: Percobaan Siklus Air
 *   Tujuan:
 *   1. Murid mampu menjelaskan tahapan siklus air.
 *   Petunjuk:
 *   1. Bekerjalah dalam kelompok 4 orang.
 *   Alat dan Bahan:
 *   1. Gelas bening
 *   Langkah Kerja:
 *   1. Tuang air hangat ke dalam gelas.
 *   Tabel Pengamatan: Hasil Pengamatan :: Perlakuan | Hasil :: Air dipanaskan | ; Uap didinginkan |
 *   Tugas:
 *   1. Mengapa muncul titik air di tutup gelas? => Uap mengembun karena bertemu permukaan dingin.
 *   Refleksi:
 *   1. Bagian mana yang paling sulit bagimu?
 *
 * Aturan baca:
 *  - Judul bagian dikenali tanpa memperhatikan huruf besar/kecil. Boleh ditulis dengan **tebal** atau "## ".
 *  - Bagian boleh dihapus atau diurutkan ulang. Baris tanpa judul bagian ikut bagian sebelumnya.
 *  - "Langkah 2: ..." dan "Tugas 3: ..." dibaca sebagai satu butir pada bagian itu.
 *  - Tugas: teks setelah "=>" adalah pedoman jawaban untuk guru dan TIDAK ikut dicetak di lembar murid.
 *  - Tabel: "Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel". Sel boleh kosong agar diisi murid.
 */

import { parseButir } from './apersepsiMateri';

export interface LkpdTabel {
  judul: string;
  kolom: string[];
  /** Setiap baris sudah dirapatkan ke jumlah kolom. Sel kosong = diisi murid. */
  baris: string[][];
}

export interface LkpdTugas {
  q: string;
  /** Pedoman jawaban untuk guru. Tidak dicetak di lembar murid. */
  pedoman?: string;
}

export interface Lkpd {
  judul: string;
  tujuan: string[];
  petunjuk: string[];
  alatBahan: string[];
  langkah: string[];
  tabel?: LkpdTabel;
  tugas: LkpdTugas[];
  refleksi: string[];
}

type Bagian = 'judul' | 'tujuan' | 'petunjuk' | 'alatBahan' | 'langkah' | 'tabel' | 'tugas' | 'refleksi';

const LABEL: [Bagian, RegExp][] = [
  ['judul', /^judul(?:\s+lkpd)?$/],
  ['tujuan', /^tujuan(?:\s+(?:kegiatan|pembelajaran|lkpd))?$/],
  ['petunjuk', /^(?:petunjuk(?:\s+(?:belajar|pengerjaan|kerja|lkpd))?|pengantar)$/],
  ['alatBahan', /^(?:alat\s*(?:dan|&|\/|,)?\s*bahan|alat|bahan)$/],
  ['langkah', /^(?:langkah(?:\s+(?:kerja|kegiatan))?|prosedur|cara\s+kerja)$/],
  ['tabel', /^(?:tabel(?:\s+(?:pengamatan|data|hasil(?:\s+pengamatan)?|eksplorasi))?|data\s+pengamatan)$/],
  ['tugas', /^(?:tugas(?:\s+(?:kelompok|individu|mandiri))?|pertanyaan(?:\s+diskusi)?|soal|latihan|kegiatan\s+murid)$/],
  ['refleksi', /^(?:refleksi(?:\s+(?:murid|diri))?|kesimpulan)$/],
];

const NAMA_BAGIAN: Record<Bagian, string> = {
  judul: 'Judul',
  tujuan: 'Tujuan',
  petunjuk: 'Petunjuk',
  alatBahan: 'Alat dan Bahan',
  langkah: 'Langkah Kerja',
  tabel: 'Tabel Pengamatan',
  tugas: 'Tugas',
  refleksi: 'Refleksi',
};

const MAKS_KOLOM = 6;
const BARIS_TABEL_KOSONG = 4;

const bersihMarkdown = (l: string): string => l.replace(/^\s*#{1,6}\s*/, '').replace(/\*\*|__|`/g, '').trim();
const adaPenanda = (l: string): boolean => /^\s*(?:\d{1,2}\s*[.)]|[-•*–—▪●])\s+/.test(l);

/** Kenali baris "Judul bagian: isi". Mengembalikan null bila bukan judul bagian. */
function kenaliLabel(mentah: string): { bagian: Bagian; sisa: string; butir: boolean } | null {
  const heading = /^\s*#{1,6}\s/.test(mentah);
  const l = bersihMarkdown(mentah);
  // Butir bernomor/bullet adalah isi, bukan judul bagian. Judul tebal ("**Tujuan:**") sudah dibersihkan di atas.
  if (adaPenanda(l) && !heading) return null;
  const m = /^([^:：]{2,40}?)\s*[:：]\s*(.*)$/.exec(l);
  const kepala = (m ? m[1] : heading ? l : '').trim();
  if (!kepala) return null;
  const bernomor = /\s+\d{1,2}$/.test(kepala);
  const inti = kepala.replace(/\s+\d{1,2}$/, '').toLowerCase().replace(/\s+/g, ' ');
  const hit = LABEL.find(([, re]) => re.test(inti));
  if (!hit) return null;
  return { bagian: hit[0], sisa: (m ? m[2] : '').trim(), butir: bernomor };
}

const kosongLkpd = (): Lkpd => ({ judul: '', tujuan: [], petunjuk: [], alatBahan: [], langkah: [], tugas: [], refleksi: [] });

const rapikanSel = (v: string): string => v.replace(/\s+/g, ' ').trim();

/** Baca spesifikasi tabel: "Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel" (baris lanjutan boleh di baris baru). */
function parseTabel(buf: string[]): LkpdTabel | undefined {
  const [kepala0 = '', ...lanjut0] = buf.map((b) => b.trim()).filter(Boolean);
  if (!kepala0) return undefined;
  // "Tabel: Judul" lalu baris kolom di baris berikutnya: gabungkan menjadi "Judul :: Kolom1 | Kolom2".
  const judulSaja = !kepala0.includes('::') && !kepala0.includes('|');
  const kolomDiBawah = judulSaja && lanjut0.length > 0 && lanjut0[0].includes('|');
  const kepala = kolomDiBawah ? `${kepala0} :: ${lanjut0[0]}` : kepala0;
  const lanjut = kolomDiBawah ? lanjut0.slice(1) : lanjut0;
  const bagian = kepala.split('::').map((p) => p.trim());
  let judul = '';
  let kolomTeks = '';
  let data = '';
  if (bagian.length >= 2) {
    [judul, kolomTeks, data = ''] = bagian;
  } else if (kepala.includes('|')) {
    kolomTeks = kepala;
  } else {
    judul = kepala;
  }
  let kolom = kolomTeks.split('|').map(rapikanSel).filter(Boolean).slice(0, MAKS_KOLOM);
  if (kolom.length < 2) kolom = ['Yang Diamati', 'Hasil Pengamatan'];

  const barisTeks = [...data.split(';'), ...lanjut.flatMap((l) => parseButir(l))]
    .map((b) => b.trim())
    .filter(Boolean);
  let baris = barisTeks.map((b) => {
    const sel = b.split('|').map(rapikanSel);
    return kolom.map((_, i) => sel[i] ?? '');
  });
  if (baris.length === 0) baris = Array.from({ length: BARIS_TABEL_KOSONG }, () => kolom.map(() => ''));
  return { judul: rapikanSel(judul), kolom, baris };
}

/** Baca teks LKPD menjadi struktur. Teks kosong menghasilkan LKPD kosong. */
export function parseLkpd(text?: string | null): Lkpd {
  const out = kosongLkpd();
  const baris = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  let kini: Bagian | null = null;
  const tabelBuf: string[] = [];
  // Bila ada judul bagian, baris biasa sebelum judul bagian pertama (kata pengantar AI, "## Judul") diabaikan.
  const adaLabel = baris.some((b) => b.trim() && kenaliLabel(b));

  const tambah = (bagian: Bagian, isi: string) => {
    if (!isi) return;
    switch (bagian) {
      case 'judul':
        out.judul = out.judul ? `${out.judul} ${isi}` : isi;
        break;
      case 'tabel':
        tabelBuf.push(isi);
        break;
      case 'tugas': {
        const [q, ...p] = isi.split('=>');
        const pedoman = p.join('=>').trim();
        if (q.trim()) out.tugas.push(pedoman ? { q: q.trim(), pedoman } : { q: q.trim() });
        break;
      }
      default:
        out[bagian].push(isi);
    }
  };

  for (const mentah of baris) {
    if (!mentah.trim()) continue;
    const label = kenaliLabel(mentah);
    if (label) {
      kini = label.bagian;
      // Tabel dan judul menyimpan sisa baris apa adanya; bagian daftar memecahnya menjadi satu butir.
      const sisa = label.bagian === 'tabel' || label.bagian === 'judul' ? label.sisa : parseButir(label.sisa)[0] || '';
      tambah(label.bagian, sisa);
      continue;
    }
    // Baris tanpa judul bagian: ikut bagian terakhir. Tanpa bagian sama sekali, semua butir dianggap tugas.
    if (!kini && adaLabel && !adaPenanda(mentah)) continue;
    const target: Bagian = kini ?? 'tugas';
    const teks = bersihMarkdown(mentah);
    const isi = target === 'tabel' ? teks : parseButir(teks)[0] ?? '';
    if (isi) tambah(target, isi);
  }

  if (tabelBuf.length > 0) out.tabel = parseTabel(tabelBuf);
  return out;
}

/** Apakah ada isi yang layak dicetak (judul saja tidak cukup). */
export function adaIsiLkpd(l: Lkpd | null | undefined): boolean {
  if (!l) return false;
  return (
    l.tujuan.length + l.petunjuk.length + l.alatBahan.length + l.langkah.length + l.tugas.length + l.refleksi.length > 0 ||
    !!l.tabel
  );
}

/** Ringkasan satu kalimat untuk panel ("2 tujuan, 5 langkah, ..."). Kosong bila tidak ada isi. */
export function ringkasLkpd(l: Lkpd): string {
  const bagian = [
    l.tujuan.length && `${l.tujuan.length} tujuan`,
    l.petunjuk.length && `${l.petunjuk.length} petunjuk`,
    l.alatBahan.length && `${l.alatBahan.length} alat/bahan`,
    l.langkah.length && `${l.langkah.length} langkah`,
    l.tabel && `tabel ${l.tabel.kolom.length} kolom`,
    l.tugas.length && `${l.tugas.length} tugas`,
    l.refleksi.length && `${l.refleksi.length} refleksi`,
  ].filter(Boolean);
  return bagian.join(', ');
}

const butirKeTeks = (judul: string, butir: string[]): string[] =>
  butir.length ? [`${judul}:`, ...butir.map((b, i) => `${i + 1}. ${b}`)] : [];

const bersihPemisahTabel = (v: string): string => rapikanSel(v.replace(/::|[|;]/g, ' - '));

/** Susun ulang menjadi teks baku (dipakai saat menyimpan dan mengekspor ke Excel). */
export function lkpdKeTeks(l: Lkpd): string {
  const tabel = l.tabel
    ? `${NAMA_BAGIAN.tabel}: ${bersihPemisahTabel(l.tabel.judul)} :: ${l.tabel.kolom.map(bersihPemisahTabel).join(' | ')} :: ${l.tabel.baris
        .map((b) => b.map(bersihPemisahTabel).join(' | '))
        .join(' ; ')}`
    : '';
  return [
    l.judul ? `${NAMA_BAGIAN.judul}: ${l.judul}` : '',
    ...butirKeTeks(NAMA_BAGIAN.tujuan, l.tujuan),
    ...butirKeTeks(NAMA_BAGIAN.petunjuk, l.petunjuk),
    ...butirKeTeks(NAMA_BAGIAN.alatBahan, l.alatBahan),
    ...butirKeTeks(NAMA_BAGIAN.langkah, l.langkah),
    tabel,
    ...butirKeTeks(NAMA_BAGIAN.tugas, l.tugas.map((t) => (t.pedoman ? `${t.q} => ${t.pedoman}` : t.q))),
    ...butirKeTeks(NAMA_BAGIAN.refleksi, l.refleksi),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Rapikan teks mentah (mis. hasil tempel dari AI dengan **tebal** atau ##) ke format baku. */
export const normalisasiLkpd = (text?: string | null): string => lkpdKeTeks(parseLkpd(text));

/** Contoh singkat untuk panel dan petunjuk. */
export const CONTOH_LKPD = [
  'Judul: Percobaan Siklus Air',
  'Tujuan:',
  '1. Murid mampu menjelaskan tahapan siklus air berdasarkan hasil pengamatan.',
  'Petunjuk:',
  '1. Bekerjalah dalam kelompok 4 orang.',
  '2. Tuliskan hasil pengamatan pada tabel yang tersedia.',
  'Alat dan Bahan:',
  '1. Gelas bening',
  '2. Air hangat',
  'Langkah Kerja:',
  '1. Tuang air hangat ke dalam gelas bening.',
  '2. Tutup gelas dengan piring kecil berisi es, lalu amati selama 5 menit.',
  'Tabel Pengamatan: Hasil Pengamatan :: Perlakuan | Hasil Pengamatan :: Air hangat ditutup | ; Penutup diberi es | ',
  'Tugas:',
  '1. Mengapa muncul titik air di bawah penutup gelas? => Uap air mengembun karena bertemu permukaan dingin.',
  'Refleksi:',
  '1. Bagian mana yang paling sulit bagi kelompokmu?',
].join('\n');

// ---------------------------------------------------------------------------
// Prompt AI: hasilnya langsung bisa ditempel ke panel LKPD atau kolom Excel "Isi LKPD"
// ---------------------------------------------------------------------------

export interface KonteksLkpd {
  mapel?: string;
  jenjangKelas?: string;
  judulMateri: string;
  jp?: string;
  tujuan?: string[];
  materi?: string[];
  soalLatihan?: string[];
  model?: string;
}

/** Aturan format yang sama dipakai prompt panel dan prompt Excel supaya hasilnya selalu terbaca parser. */
export const ATURAN_FORMAT_LKPD = `Tulis sebagai teks biasa dengan judul bagian persis seperti di bawah (urutan tetap; bagian yang tidak relevan boleh dihapus). Butir bernomor, satu butir per baris:
Judul: judul kegiatan LKPD, maksimal 10 kata
Tujuan:
1. satu atau dua kalimat "Murid mampu ..." selaras dengan tujuan pembelajaran
Petunjuk:
1. dua sampai empat butir: cara bekerja (individu atau kelompok), waktu, dan aturan keselamatan bila perlu
Alat dan Bahan:
1. alat atau bahan nyata yang mudah didapat (hapus bagian ini bila kegiatan tanpa alat)
Langkah Kerja:
1. tiga sampai enam langkah berurutan, kalimat perintah untuk murid, selaras dengan kegiatan inti
Tabel Pengamatan: Judul tabel :: Kolom1 | Kolom2 | Kolom3 :: sel | sel | sel ; sel | sel | sel
(dua sampai empat kolom, tiga sampai lima baris; sel yang harus diisi murid dibiarkan kosong; isi sel tidak boleh memuat "::", "|", atau ";")
Tugas:
1. pertanyaan atau perintah diskusi/analisis, tiga sampai lima butir, dari mengingat sampai menalar => pedoman jawaban singkat untuk guru
Refleksi:
1. satu atau dua pertanyaan refleksi untuk murid`;

/** Prompt siap salin untuk satu unit. Balasan AI ditempel ke panel "Isi LKPD" di Langkah 2. */
export function susunPromptLkpd(k: KonteksLkpd): string {
  const baris = (judul: string, isi?: string[]) => (isi && isi.length ? `${judul}:\n${isi.map((i) => `- ${i}`).join('\n')}` : '');
  const konteks = [
    k.mapel && `Mata pelajaran: ${k.mapel}`,
    k.jenjangKelas && `Jenjang / kelas / fase: ${k.jenjangKelas}`,
    `Materi: ${k.judulMateri}`,
    k.jp && `Alokasi waktu: ${k.jp}`,
    k.model && `Model / metode belajar: ${k.model}`,
    baris('Tujuan pembelajaran', k.tujuan),
    baris('Materi lampiran (acuan isi, jangan bertentangan)', k.materi),
    baris('Soal latihan (jangan diulang persis)', k.soalLatihan),
  ]
    .filter(Boolean)
    .join('\n');

  return `PERAN
Kamu asisten guru Kurikulum Merdeka (Pembelajaran Mendalam). Tugasmu: menyusun satu LKPD (Lembar Kerja Peserta Didik, disebut "murid") siap cetak untuk Lampiran 2 RPP.

DATA UNIT
${konteks}

FORMAT KELUARAN (WAJIB)
${ATURAN_FORMAT_LKPD}

ATURAN
- Bahasa Indonesia sesuai jenjang. Sebut "murid", bukan "siswa".
- Kegiatan harus bisa dikerjakan di kelas dengan alat sederhana, selaras dengan materi dan tujuan di atas, maksimal satu halaman A4 (sekitar 350 kata).
- Jangan mengarang data, nama orang, atau URL. Ragu = pilih kegiatan yang pasti benar.
- Jangan memakai markdown (tanpa **, #, atau tabel markdown), emoji, atau ikon.
- Balas HANYA dengan isi LKPD sesuai format, tanpa kalimat pembuka atau penutup, sehingga bisa langsung saya tempel ke aplikasi.`;
}
