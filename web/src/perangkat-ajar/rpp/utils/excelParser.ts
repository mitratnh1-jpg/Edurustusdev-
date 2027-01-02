import type { WorkBook } from 'xlsx';
import { muatExcel, type PustakaExcel } from '../../../lib/excel';
import {
  ExcelRawRow,
  ExcelRppRawRow,
  ParsedExcelResult,
  AlurTujuanPembelajaranItem,
  SchoolIdentity,
  ModulAjarData,
} from '../types';
import { GalatBerkas, pesanBerkas } from '../../../lib/berkas';
import { getLangkahKegiatanAwal, langkahToExcelCell } from './kegiatanAwal';
import { butirToExcelCell, parseButir } from '../../materi/utils/apersepsiMateri';
import { CONTOH_LKPD, gabungKolomLkpd, LKPD_KOLOM, lkpdKeKolom, parseLkpd } from '../../materi/utils/lkpd';
import { formatLingkunganUntukExcel } from './lingkunganBelajar';
import {
  faseDariKelas,
  getJenjang,
  labelJenjang,
  normalisasiFase,
  normalisasiKelas,
  type Jenjang,
} from './jenjang';

/**
 * Normalizes header string to recognize variations in teacher spreadsheets
 */
function normalizeKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Nama kolom Template RPP Terintegrasi. Sama persis dengan nama kolom pada prompt AI. */
export const RPP_TEMPLATE_HEADERS: string[] = [
  'No / Unit',
  'Elemen',
  'CP',
  'ATP / TP',
  'Tahapan Alur',
  'Lingkup Materi Pokok',
  'Alokasi Waktu (JP)',
  'Fase',
  'Kelas',
  'Semester',
  'Lintas Disiplin Ilmu',
  'Kesiapan Murid',
  'Karakteristik Materi',
  'Dimensi Profil Lulusan',
  'Metode & Model',
  'Kemitraan & Orang Tua',
  'Lingkungan Belajar',
  'Pemanfaatan Digital',
  'Sintaks Pendahuluan (Mindful)',
  'Sintaks Inti 1 (Memahami & Eksplorasi)',
  'Sintaks Inti 2 (Mengaplikasi)',
  'Sintaks Inti 3 (Merefleksi)',
  'Sintaks Penutup',
  'Asesmen Awal (Diagnostik)',
  'Asesmen Proses (Formatif)',
  'Asesmen Akhir (Sumatif)',
  'Pengayaan dan Remedial',
  'Tabel Hasil Eksplorasi',
  'Tautan Materi',
  'Kode Embed Materi',
  'Tautan LKPD',
  'Kode Embed LKPD',
  'Kode Embed Rubrik',
  'Jenis Kegiatan',
  'Soal Latihan',
  'Apersepsi dan Pemantik',
  'Materi Lampiran',
  ...LKPD_KOLOM.map((k) => k.header),
  'Pendekatan Bahasa',
  'Bentuk Refleksi',
  'Rubrik Penilaian',
  'Deskripsi Pembelajaran',
  'Kondisi Kelas',
  'Sarana Prasarana & Lingkungan',
  'Saling Memuliakan',
  'Suasana Belajar',
  'Peran Guru',
  'Pemanfaatan Nondigital',
  'Kaitan PKL (SMK)',
  'Keselarasan Asesmen',
];

export const RPP_TEMPLATE_WIDTHS: number[] = [8, 28, 45, 45, 35, 35, 16, 8, 8, 12, 28, 35, 35, 30, 30, 32, 30, 28, 45, 45, 45, 45, 40, 32, 35, 35, 35, 45, 32, 40, 32, 40, 45, 50, 70, 50, 70, 35, 45, 45, 35, 50, 60, 60, 40, 32, 40, 60, 45, 40, 45, 45, 45, 45, 35, 40, 50];

/**
 * Mengurai isi lembar kerja (array of arrays) menjadi baris CP/ATP/RPP.
 * Dipisahkan dari pembacaan berkas agar bisa diuji tanpa peramban.
 */
const TANPA_KOLOM = 'Berkas ini tidak memuat kolom rencana pembelajaran. Pakai template Excel dari halaman ini, atau pastikan ada baris judul dengan kolom Elemen, Capaian Pembelajaran, dan Lingkup Materi Pokok.';

export interface DefaultUnggahan {
  fase?: string;
  kelas?: string;
  semester?: string;
}

const normalisasiSemester = (raw?: string): string => {
  const t = String(raw ?? '').toLowerCase();
  if (!t.trim()) return '';
  if (t.includes('genap') || /(^|\D)2(\D|$)/.test(t)) return '2 (Genap)';
  if (t.includes('ganjil') || /(^|\D)1(\D|$)/.test(t)) return '1 (Ganjil)';
  return '';
};

const deteksiJenjang = (raw?: string): Jenjang | undefined => {
  const t = String(raw ?? '').toUpperCase();
  if (/\b(SMK|MAK)\b/.test(t)) return 'SMK';
  if (/\b(SMA|MA)\b/.test(t)) return 'SMA';
  if (/\b(SMP|MTS)\b/.test(t)) return 'SMP';
  if (/\b(SD|MI)\b/.test(t)) return 'SD';
  return undefined;
};

/** Baca keterangan di atas header: Jenjang, Mata Pelajaran, Kelas, Fase, Semester (format label/nilai atau "label : nilai"). */
export function bacaMeta(rows: any[][]): { mapel: string; kelas: string; fase: string; semester: string; jenjang?: Jenjang } {
  const out = { mapel: '', kelas: '', fase: '', semester: '', jenjang: undefined as Jenjang | undefined };
  for (const row of rows) {
    const cells = (row || []).map((c) => String(c ?? '').trim()).filter((c) => c && c !== ':' && c !== '=');
    if (cells.length === 0) continue;

    let label = cells[0];
    let value = cells.slice(1).join(' ').trim();
    const idx = label.search(/[:=]/);
    if (idx > -1 && idx < 40) {
      value = `${label.slice(idx + 1)} ${value}`.trim();
      label = label.slice(0, idx);
    }
    const key = normalizeKey(label);

    if (key === 'matapelajaran' || key === 'mapel') {
      if (value) out.mapel = value.split('|')[0].trim();
    } else if (key === 'jenjang') {
      out.jenjang = deteksiJenjang(value) ?? out.jenjang;
    } else if (key === 'kelas') {
      out.kelas = normalisasiKelas(value) || out.kelas;
    } else if (key === 'fase') {
      out.fase = normalisasiFase(value) || out.fase;
    } else if (key === 'semester') {
      out.semester = normalisasiSemester(value) || out.semester;
    }

    // Berkas lama: satu sel berisi "Kelas/Fase: XI/Fase F | Semester: ..." atau "Fase / Kelas / Semester : Fase F / Kelas XI / ..."
    const gabung = cells.join(' ');
    if (!out.mapel) out.mapel = gabung.match(/mata\s*pelajaran\s*[:=]\s*([^|]+)/i)?.[1]?.trim() ?? '';
    if (!out.fase) out.fase = normalisasiFase(gabung.match(/fase\s*([A-F])\b/i)?.[0]);
    if (!out.kelas) out.kelas = normalisasiKelas(gabung.match(/kelas\s*([IVX]+|\d{1,2})\b/i)?.[1]);
    if (!out.semester && /semester/i.test(gabung)) out.semester = normalisasiSemester(gabung.replace(/^.*semester/i, ''));
  }
  return out;
}

export function parseWorksheetRows(rawAoA: any[][], defaults: DefaultUnggahan = {}): ParsedExcelResult {
  if (!rawAoA || rawAoA.length === 0) {
    throw new GalatBerkas('Berkas Excel ini kosong. Isi dulu template dari halaman ini, lalu unggah lagi.');
  }

  let headerRowIndex = -1;
  let colMap: { [key: string]: number } = {};
  let isRppFormat = false;

  // Scan the first 15 rows to find the main header
  for (let r = 0; r < Math.min(rawAoA.length, 15); r++) {
    const row = rawAoA[r];
    if (!Array.isArray(row)) continue;

    const rowKeys = row.map((c) => (c ? normalizeKey(String(c)) : ''));

    // Baris header punya banyak sel terisi; judul, petunjuk, dan keterangan (1-2 sel) dilewati
    if (rowKeys.filter(Boolean).length < 3) continue;

    // Check for RPP specific keys
    const rppKeyMatches = rowKeys.filter((k) =>
      k.includes('sintaks') ||
      k.includes('kegiatanawal') ||
      k.includes('metode') ||
      k.includes('mindful') ||
      k.includes('meaningful') ||
      k.includes('joyful') ||
      k.includes('pedagogik') ||
      k.includes('kesiapan') ||
      k.includes('asesmenawal') ||
      k.includes('asesmenproses') ||
      k.includes('asesmenakhir') ||
      k.includes('diagnostik') ||
      k.includes('sumatif') ||
      k.includes('profillulusan') ||
      k.includes('apersepsi') ||
      k.includes('materilampiran') ||
      k.includes('rubrikpenilaian') ||
      k === 'rubrik' ||
      k.includes('isilkpd') ||
      LKPD_KOLOM.some((l) => normalizeKey(l.header) === k)
    );

    const hasElemen = rowKeys.some((k) => k.includes('elemen') || k.includes('aspek') || k.includes('bidang'));
    const hasCP = rowKeys.some((k) => k.includes('capaian') || k === 'cp' || k.includes('pembelajaran'));
    const hasMateri = rowKeys.some((k) => k.includes('materi') || k.includes('konten') || k.includes('topik'));

    if (rppKeyMatches.length >= 2 || (hasElemen && hasCP && rppKeyMatches.length >= 1)) {
      headerRowIndex = r;
      isRppFormat = true;
    } else if ((hasElemen && (hasCP || hasMateri)) || (hasCP && hasMateri)) {
      headerRowIndex = r;
      isRppFormat = false;
    }

    if (headerRowIndex !== -1) {
      rowKeys.forEach((key, idx) => {
        // Urutan penting: kolom yang lebih spesifik dicek lebih dulu. Contoh: "Kode Embed Materi" dan
        // "Karakteristik & Sifat Materi" mengandung "materi"; "Pengayaan" mengandung "gaya"; "Asesmen Awal
        // (Diagnostik)" mengandung "awal" dan "no". Tanpa urutan ini kolom tersebut saling menimpa.
        // Kolom LKPD dicek paling dulu: "LKPD Tujuan" juga mengandung "tujuan", dst.
        const kolomLkpd = LKPD_KOLOM.find((l) => normalizeKey(l.header) === key);
        if (kolomLkpd) colMap[`lkpd_${kolomLkpd.bagian}`] = idx;
        else if (key.includes('inti3') || /^merefleksi/.test(key)) colMap['sintaksInti3'] = idx;
        else if (key.includes('memuliakan') || key.includes('olahpikir')) colMap['salingMemuliakan'] = idx;
        else if (key.startsWith('suasana')) colMap['suasanaBelajar'] = idx;
        else if (key.startsWith('peranguru')) colMap['peranGuru'] = idx;
        else if (key.includes('nondigital')) colMap['pemanfaatanNondigital'] = idx;
        else if (key.includes('kaitanpkl') || key.includes('praktikkerjalapangan')) colMap['kaitanPkl'] = idx;
        else if (key.includes('keselarasan')) colMap['keselarasanAsesmen'] = idx;
        // Kolom baru dicek paling awal: "Kondisi Kelas" mengandung "kelas" dan "Sarana Prasarana & Lingkungan"
        // mengandung "lingkungan", sehingga akan tertimpa kolom lama bila dicek belakangan.
        else if (key.includes('pendekatanbahasa') || key.includes('pendekatanlinguistik')) colMap['pendekatanBahasa'] = idx;
        else if (key.includes('bentukrefleksi') || key.includes('jenisrefleksi') || key === 'refleksi') colMap['bentukRefleksi'] = idx;
        else if (key.includes('rubrikpenilaian') || key.includes('jenisrubrik') || key === 'rubrik') colMap['rubrikPenilaian'] = idx;
        else if (key.includes('deskripsipembelajaran') || key.includes('gambaranpembelajaran')) colMap['deskripsiPembelajaran'] = idx;
        else if (key.includes('kondisikelas')) colMap['kondisiKelas'] = idx;
        else if (key.includes('saranaprasarana') || key.includes('sarpras')) colMap['saranaPrasarana'] = idx;
        else if (key.includes('jeniskegiatan') || key.includes('bentukkegiatan')) colMap['jenisKegiatan'] = idx;
        else if (key.includes('soallatihan') || key.includes('latihansoal') || key.includes('bsoal')) colMap['soalLatihan'] = idx;
        else if (key.includes('isilkpd') || key.includes('lkpdisi') || key.includes('lembarkerja') || key === 'lkpd') colMap['lkpdIsi'] = idx;
        else if (key.includes('apersepsi') || key.includes('pemantik')) colMap['apersepsi'] = idx;
        else if (key.includes('materilampiran') || key.includes('lampiranmateri') || key.includes('bahanbacaan') || key.includes('bahanajar')) colMap['materiLampiran'] = idx;
        else if (key.includes('asesmenawal') || key.includes('diagnostik')) colMap['asesmenAwal'] = idx;
        else if (key.includes('asesmenproses') || key.includes('formatif') || key.includes('unjukkerja')) colMap['asesmenProses'] = idx;
        else if (key.includes('asesmenakhir') || key.includes('sumatif')) colMap['asesmenAkhir'] = idx;
        else if (key.includes('tautanmateri') || key.includes('linkmateri')) colMap['tautanMateri'] = idx;
        else if (key.includes('embedmateri') || key.includes('scriptmateri') || key.includes('htmlmateri')) colMap['embedMateri'] = idx;
        else if (key.includes('tautanlkpd') || key.includes('linklkpd')) colMap['tautanLkpd'] = idx;
        else if (key.includes('embedlkpd') || key.includes('scriptlkpd') || key.includes('htmllkpd')) colMap['embedLkpd'] = idx;
        else if (key.includes('embedrubrik') || key.includes('rubrikembed')) colMap['embedRubrik'] = idx;
        else if (key.includes('pengayaan') || key.includes('remedial')) colMap['pengayaan'] = idx;
        else if (/^(no|nomor|unit|nounit|nourut|nomorunit)$/.test(key)) colMap['no'] = idx;
        else if (key.includes('karakteristik') || key.includes('sifat')) colMap['karakteristik'] = idx;
        else if (key.includes('kesiapan') || key.includes('minat') || key.includes('gaya')) colMap['kesiapan'] = idx;
        else if (key.includes('elemen') || key.includes('aspek')) colMap['elemen'] = idx;
        else if (key.includes('capaian') || key === 'cp') colMap['cp'] = idx;
        else if (key.includes('tujuan') || key === 'tp' || key.includes('atp')) colMap['tp'] = idx;
        else if (key.includes('alur') || key.includes('tahapan')) colMap['alur'] = idx;
        else if (key.includes('materi') || key.includes('konten') || key.includes('topik')) colMap['materi'] = idx;
        else if (key.includes('waktu') || key.includes('jp') || key.includes('jam') || key.includes('alokasi')) colMap['jp'] = idx;
        else if (key.includes('fase')) colMap['fase'] = idx;
        else if (key.includes('kelas') || key.includes('tingkat')) colMap['kelas'] = idx;
        else if (key.includes('semester')) colMap['semester'] = idx;
        else if (key.includes('disiplin') || key.includes('lintas')) colMap['lintasDisiplin'] = idx;
        else if (key.includes('profil') || key.includes('lulusan') || key.includes('p5')) colMap['profil'] = idx;
        else if (key.includes('metode') || key.includes('model') || key.includes('pbl') || key.includes('pjbl')) colMap['metode'] = idx;
        else if (key.includes('mitra') || key.includes('kemitraan') || key.includes('dudi')) colMap['kemitraan'] = idx;
        else if (key.includes('lingkungan') && !key.includes('digital')) colMap['lingkungan'] = idx;
        else if (key.includes('digital') || key.includes('pemanfaatan')) colMap['digital'] = idx;
        else if (key.includes('pendahuluan') || key.includes('kegiatanawal') || key.includes('sintaksawal') || key === 'awal' || key.includes('mindful')) colMap['sintaksAwal'] = idx;
        else if (key.includes('inti1') || key.includes('memahami') || key.includes('meaningful')) colMap['sintaksInti1'] = idx;
        else if (key.includes('inti2') || key.includes('aplikasi') || key.includes('joyful') || key.includes('refleksiberkesadaran')) colMap['sintaksInti2'] = idx;
        else if (key.includes('penutup') || key.includes('refleksi321') || key.includes('kaizen')) colMap['sintaksPenutup'] = idx;
        else if (key.includes('tabeleksplorasi') || key.includes('hasileksplorasi') || key.includes('eksplorasi') || key.includes('datapengamatan')) colMap['tabelEksplorasi'] = idx;
      });
      break;
    }
  }

  const kolomInti = ['elemen', 'cp', 'materi', 'tp'].filter((k) => colMap[k] !== undefined);
  if (headerRowIndex === -1 || kolomInti.length < 2) throw new GalatBerkas(TANPA_KOLOM);

  const cpRows: ExcelRawRow[] = [];
  const rppRows: ExcelRppRawRow[] = [];
  const meta = bacaMeta(rawAoA.slice(0, Math.max(headerRowIndex, 0)));
  const detectedSubject: string | undefined = meta.mapel || undefined;
  const mapelLower = (meta.mapel || '').toLowerCase();
  const detectedCategory: 'kejuruan' | 'umum' | undefined = /\b(?:indonesia|matematika|pancasila|inggris|sejarah|agama|pjok|seni|umum|normatif|ipa|ips|ipas|bahasa|prakarya|informatika|pkn)\b/.test(
    mapelLower
  )
    ? 'umum'
    : undefined;
  let detectedClass: string | undefined = meta.kelas || undefined;
  let detectedPhase: string | undefined = meta.fase || faseDariKelas(meta.kelas) || undefined;
  const detectedSemester: string | undefined = meta.semester || undefined;

  // Parse content rows
  for (let r = headerRowIndex + 1; r < rawAoA.length; r++) {
    const row = rawAoA[r];
    if (!row || !Array.isArray(row) || row.every((c) => c === undefined || c === null || String(c).trim() === '')) {
      continue;
    }

    const elemenVal = colMap['elemen'] !== undefined ? String(row[colMap['elemen']] || '').trim() : '';
    const cpVal = colMap['cp'] !== undefined ? String(row[colMap['cp']] || '').trim() : '';
    const materiVal = colMap['materi'] !== undefined ? String(row[colMap['materi']] || '').trim() : '';
    const jpRaw = colMap['jp'] !== undefined ? row[colMap['jp']] : '';
    const faseVal = colMap['fase'] !== undefined ? String(row[colMap['fase']] || '').trim() : '';
    const kelasVal = colMap['kelas'] !== undefined ? String(row[colMap['kelas']] || '').trim() : '';
    const semesterVal = colMap['semester'] !== undefined ? String(row[colMap['semester']] || '').trim() : '';
    const tpVal = colMap['tp'] !== undefined ? String(row[colMap['tp']] || '').trim() : '';
    const alurVal = colMap['alur'] !== undefined ? String(row[colMap['alur']] || '').trim() : '';
    const lintasVal = colMap['lintasDisiplin'] !== undefined ? String(row[colMap['lintasDisiplin']] || '').trim() : '';
    const kesiapanVal = colMap['kesiapan'] !== undefined ? String(row[colMap['kesiapan']] || '').trim() : '';
    const karakteristikVal = colMap['karakteristik'] !== undefined ? String(row[colMap['karakteristik']] || '').trim() : '';
    const profilVal = colMap['profil'] !== undefined ? String(row[colMap['profil']] || '').trim() : '';
    const metodeVal = colMap['metode'] !== undefined ? String(row[colMap['metode']] || '').trim() : '';
    const kemitraanVal = colMap['kemitraan'] !== undefined ? String(row[colMap['kemitraan']] || '').trim() : '';
    const digitalVal = colMap['digital'] !== undefined ? String(row[colMap['digital']] || '').trim() : '';
    const lingkunganVal = colMap['lingkungan'] !== undefined ? String(row[colMap['lingkungan']] || '').trim() : '';
    const sintaksAwalVal = colMap['sintaksAwal'] !== undefined ? String(row[colMap['sintaksAwal']] || '').trim() : '';
    const sintaksInti1Val = colMap['sintaksInti1'] !== undefined ? String(row[colMap['sintaksInti1']] || '').trim() : '';
    const sintaksInti2Val = colMap['sintaksInti2'] !== undefined ? String(row[colMap['sintaksInti2']] || '').trim() : '';
    const sintaksPenutupVal = colMap['sintaksPenutup'] !== undefined ? String(row[colMap['sintaksPenutup']] || '').trim() : '';
    const asesmenAwalVal = colMap['asesmenAwal'] !== undefined ? String(row[colMap['asesmenAwal']] || '').trim() : '';
    const asesmenProsesVal = colMap['asesmenProses'] !== undefined ? String(row[colMap['asesmenProses']] || '').trim() : '';
    const asesmenAkhirVal = colMap['asesmenAkhir'] !== undefined ? String(row[colMap['asesmenAkhir']] || '').trim() : '';
    const pengayaanVal = colMap['pengayaan'] !== undefined ? String(row[colMap['pengayaan']] || '').trim() : '';
    const tabelEksplorasiVal = colMap['tabelEksplorasi'] !== undefined ? String(row[colMap['tabelEksplorasi']] || '').trim() : '';
    const tautanMateriVal = colMap['tautanMateri'] !== undefined ? String(row[colMap['tautanMateri']] || '').trim() : '';
    const embedMateriVal = colMap['embedMateri'] !== undefined ? String(row[colMap['embedMateri']] || '').trim() : '';
    const tautanLkpdVal = colMap['tautanLkpd'] !== undefined ? String(row[colMap['tautanLkpd']] || '').trim() : '';
    const embedLkpdVal = colMap['embedLkpd'] !== undefined ? String(row[colMap['embedLkpd']] || '').trim() : '';
    const jenisKegiatanVal = colMap['jenisKegiatan'] !== undefined ? String(row[colMap['jenisKegiatan']] || '').trim() : '';
    const soalLatihanVal = colMap['soalLatihan'] !== undefined ? String(row[colMap['soalLatihan']] || '').trim() : '';
    const apersepsiVal = colMap['apersepsi'] !== undefined ? String(row[colMap['apersepsi']] || '').trim() : '';
    const materiLampiranVal = colMap['materiLampiran'] !== undefined ? String(row[colMap['materiLampiran']] || '').trim() : '';
    const teksSel = (nama: string): string => (colMap[nama] !== undefined ? String(row[colMap[nama]] ?? '').trim() : '');
    const lkpdIsiVal = gabungKolomLkpd(
      Object.fromEntries(LKPD_KOLOM.map((l) => [l.bagian, teksSel(`lkpd_${l.bagian}`)])),
      teksSel('lkpdIsi')
    );
    const embedRubrikVal = colMap['embedRubrik'] !== undefined ? String(row[colMap['embedRubrik']] || '').trim() : '';
    const pendekatanBahasaVal = colMap['pendekatanBahasa'] !== undefined ? String(row[colMap['pendekatanBahasa']] || '').trim() : '';
    const bentukRefleksiVal = colMap['bentukRefleksi'] !== undefined ? String(row[colMap['bentukRefleksi']] || '').trim() : '';
    const rubrikPenilaianVal = colMap['rubrikPenilaian'] !== undefined ? String(row[colMap['rubrikPenilaian']] || '').trim() : '';
    const deskripsiPembelajaranVal = colMap['deskripsiPembelajaran'] !== undefined ? String(row[colMap['deskripsiPembelajaran']] || '').trim() : '';
    const kondisiKelasVal = colMap['kondisiKelas'] !== undefined ? String(row[colMap['kondisiKelas']] || '').trim() : '';
    const saranaPrasaranaVal = colMap['saranaPrasarana'] !== undefined ? String(row[colMap['saranaPrasarana']] || '').trim() : '';

    // Skip purely blank or explanatory rows
    if (!elemenVal && !cpVal && !materiVal && !tpVal) continue;
    if (elemenVal.toLowerCase().startsWith('catatan') || elemenVal.toLowerCase().startsWith('keterangan') || elemenVal.toLowerCase().startsWith('petunjuk')) continue;

    const kelasRow = normalisasiKelas(kelasVal);
    const faseRow = normalisasiFase(faseVal) || faseDariKelas(kelasRow);
    const semesterRow = normalisasiSemester(semesterVal);
    if (!detectedClass && kelasRow) detectedClass = kelasRow;
    if (!detectedPhase && faseRow) detectedPhase = faseRow;
    const faseAkhir = faseRow || detectedPhase || faseDariKelas(defaults.kelas) || defaults.fase || 'E';
    const kelasAkhir = kelasRow || detectedClass || defaults.kelas || 'X';
    const semesterAkhir = semesterRow || detectedSemester || defaults.semester || '1 (Ganjil)';

    const numJp = typeof jpRaw === 'number' ? jpRaw : parseInt(String(jpRaw).replace(/\D/g, ''), 10) || 12;

    const standardElemen = elemenVal || (cpRows.length > 0 ? cpRows[cpRows.length - 1].elemen : 'Elemen Pembelajaran');
    const standardCp = cpVal || (cpRows.length > 0 ? cpRows[cpRows.length - 1].capaianPembelajaran : 'Memahami konsep dan menerapkannya dalam pemecahan masalah');
    const standardMateri = materiVal || standardElemen || `Materi Unit ${cpRows.length + 1}`;

    cpRows.push({
      no: cpRows.length + 1,
      elemen: standardElemen,
      capaianPembelajaran: standardCp,
      materi: standardMateri,
      jp: numJp,
      fase: faseAkhir,
      kelas: kelasAkhir,
      semester: semesterAkhir,
      lintasDisiplin: lintasVal,
      tujuanPembelajaran: tpVal || undefined,
      alurPembelajaran: alurVal || undefined,
    });

    if (isRppFormat) {
      rppRows.push({
        no: rppRows.length + 1,
        elemen: standardElemen,
        capaianPembelajaran: standardCp,
        tujuanPembelajaran: tpVal || `Murid mampu menganalisis, mempraktikkan, dan memecahkan permasalahan pada materi ${standardMateri} dengan bernalar kritis dan mandiri.`,
        alurPembelajaran: alurVal,
        materi: standardMateri,
        jp: numJp,
        fase: faseAkhir,
        kelas: kelasAkhir,
        semester: semesterAkhir,
        lintasDisiplin: lintasVal,
        kesiapanPesertaDidik: kesiapanVal,
        karakteristikMateri: karakteristikVal,
        profilLulusan: profilVal || 'Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian',
        metodePembelajaran: metodeVal || 'Problem-Based Learning (PBL) & Praktik Eksploratif',
        kemitraan: kemitraanVal,
        lingkunganBelajar: lingkunganVal,
        lingkunganDigital: digitalVal,
        sintaksPendahuluan: sintaksAwalVal,
        sintaksInti1: sintaksInti1Val,
        sintaksInti2: sintaksInti2Val,
        sintaksInti3: teksSel('sintaksInti3'),
        sintaksPenutup: sintaksPenutupVal,
        asesmenAwal: asesmenAwalVal,
        asesmenProses: asesmenProsesVal,
        asesmenAkhir: asesmenAkhirVal,
        pengayaanRemedial: pengayaanVal,
        tabelEksplorasi: tabelEksplorasiVal,
        tautanMateri: tautanMateriVal,
        embedMateri: embedMateriVal,
        tautanLkpd: tautanLkpdVal,
        embedLkpd: embedLkpdVal,
        embedRubrik: embedRubrikVal,
        jenisKegiatan: jenisKegiatanVal,
        soalLatihan: soalLatihanVal,
        apersepsiPemantik: apersepsiVal,
        materiLampiran: materiLampiranVal,
        lkpdIsi: lkpdIsiVal,
        pendekatanBahasa: pendekatanBahasaVal,
        bentukRefleksi: bentukRefleksiVal,
        rubrikPenilaian: rubrikPenilaianVal,
        deskripsiPembelajaran: deskripsiPembelajaranVal,
        kondisiKelas: kondisiKelasVal,
        saranaPrasarana: saranaPrasaranaVal,
        salingMemuliakan: teksSel('salingMemuliakan'),
        suasanaBelajar: teksSel('suasanaBelajar'),
        peranGuru: teksSel('peranGuru'),
        pemanfaatanNondigital: teksSel('pemanfaatanNondigital'),
        kaitanPkl: teksSel('kaitanPkl'),
        keselarasanAsesmen: teksSel('keselarasanAsesmen'),
      });
    }
  }

  if (cpRows.length === 0) {
    throw new GalatBerkas('Tidak ada data yang dapat diekstrak dari file Excel. Isi minimal kolom Elemen, CP, Lingkup Materi Pokok, dan Alokasi Waktu (JP) pada lembar pertama.');
  }

  return {
    fileType: isRppFormat ? 'rpp' : 'cp',
    cpRows,
    rppRows: isRppFormat ? rppRows : undefined,
    detectedSubject,
    detectedClass,
    detectedPhase,
    detectedCategory,
    detectedSemester,
    detectedJenjang: meta.jenjang,
  };
}

/**
 * Parse an uploaded Excel/CSV file into structured objects.
 * Automatically identifies whether the file is:
 * 1. 'cp'  : Format Capaian Pembelajaran (CP, Elemen, Materi, JP, Fase, Kelas)
 * 2. 'rpp' : Format RPP Terintegrasi (Lengkap dengan CP, ATP, Materi, Metode, Sintaks Pembelajaran, dan Asesmen)
 */
export async function parseExcelFile(file: File, defaults: DefaultUnggahan = {}): Promise<ParsedExcelResult> {
  const XLSX = await muatExcel();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });

        // Grab first sheet
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Convert to array of arrays to find real header row
        const rawAoA: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        resolve(parseWorksheetRows(rawAoA, defaults));
      } catch (err: any) {
        reject(new GalatBerkas(pesanBerkas(err, 'Berkas Excel tidak dapat dibaca. Simpan ulang sebagai .xlsx, lalu coba lagi.')));
      }
    };

    reader.onerror = () => reject(new GalatBerkas('Berkas tidak dapat dibaca. Pilih ulang berkasnya.'));
    reader.readAsBinaryString(file);
  });
}

/* ------------------------------------------------------------------------------------------------
 * SATU TEMPLATE EXCEL UNTUK ATP DAN RPP (semua jenjang SD/MI sampai SMA/MA/SMK/MAK)
 *
 * Satu baris = satu unit materi = satu ATP + satu RPP. Hanya 4 kolom yang wajib; kolom lain opsional
 * dan disusun otomatis bila kosong. Unduhan hanya lewat satu tombol (Langkah 1): bila belum ada data
 * yang terunggah hasilnya template kosong, bila sudah ada hasilnya data Anda dalam format yang sama
 * sehingga bisa diedit di Excel lalu diunggah lagi.
 * ---------------------------------------------------------------------------------------------- */

/** [kolom, status, penjelasan] untuk lembar Petunjuk, urut sesuai RPP_TEMPLATE_HEADERS. */
const PETUNJUK_KOLOM: [string, string, string][] = [
  ['No / Unit', 'Wajib', 'Nomor urut. Satu baris = satu unit materi = satu RPP.'],
  ['Elemen', 'Wajib', 'Elemen / aspek / strand dari Capaian Pembelajaran.'],
  ['CP', 'Wajib', 'Capaian Pembelajaran sesuai fase (salin dari dokumen CP resmi).'],
  ['ATP / TP', 'Disarankan', 'Tujuan pembelajaran bernomor, satu per baris: "1. ...", "2. ...". Setiap nomor menjadi satu baris ATP. Kosong = disusun otomatis.'],
  ['Tahapan Alur', 'Opsional', 'Urutan belajar, mis. "Tahap 1: ..., Tahap 2: ...". Tahap dipasangkan dengan TP bernomor sama.'],
  ['Lingkup Materi Pokok', 'Wajib', 'Judul singkat kontekstual, maks. 8 kata. Rincian sub-materi tulis di Materi Lampiran.'],
  ['Alokasi Waktu (JP)', 'Wajib', 'Jumlah jam pelajaran, hanya angka.'],
  ['Fase', 'Opsional', 'Huruf A sampai F. Kosong = mengikuti kelas.'],
  ['Kelas', 'Opsional', 'Angka romawi I sampai XII. Kosong = mengikuti Identitas.'],
  ['Semester', 'Opsional', '1 (Ganjil) atau 2 (Genap).'],
  ['Lintas Disiplin Ilmu', 'Opsional', 'Mapel/bidang lain yang terkait.'],
  ['Kesiapan Murid', 'Opsional', 'Minat, gaya belajar, dan lingkungan murid.'],
  ['Karakteristik Materi', 'Opsional', 'Sifat materi (konseptual, prosedural, praktik, dll).'],
  ['Dimensi Profil Lulusan', 'Opsional', 'Pisahkan dengan koma, mis. Penalaran Kritis, Kreativitas, Kolaborasi.'],
  ['Metode & Model', 'Opsional', 'Mis. PBL, PjBL, Discovery Learning.'],
  ['Kemitraan & Orang Tua', 'Opsional', 'Format: "Mitra: ... Peran Ortu: ... Rekan Guru: ...". Mitra bisa narasumber, komunitas, atau dunia kerja.'],
  ['Lingkungan Belajar', 'Opsional', 'Format: "Ruang Fisik: ... Ruang Virtual: ... Budaya Belajar: ... Penerapan Ruang Fisik: ... Penerapan Ruang Virtual: ... Penerapan Budaya Belajar: ...". Butir bernomor 1. 2. 3. dipisah baris baru. Bagian yang dikosongkan diisi otomatis.'],
  ['Pemanfaatan Digital', 'Opsional', 'Aplikasi/perangkat yang dipakai.'],
  ['Sintaks Pendahuluan (Mindful)', 'Opsional', 'Langkah kegiatan awal, satu langkah per baris atau bernomor.'],
  ['Sintaks Inti 1 (Memahami & Eksplorasi)', 'Opsional', 'Kegiatan inti bagian 1.'],
  ['Sintaks Inti 2 (Mengaplikasi)', 'Opsional', 'Kegiatan murid memakai pengetahuan dalam situasi nyata.'],
  ['Sintaks Inti 3 (Merefleksi)', 'Opsional', 'Kegiatan murid menilai proses dan hasil belajarnya, lalu menyusun rencana belajar mandiri. Kosong = disusun otomatis.'],
  ['Sintaks Penutup', 'Opsional', 'Kegiatan penutup dan refleksi.'],
  ['Asesmen Awal (Diagnostik)', 'Opsional', 'Asesmen sebelum pembelajaran.'],
  ['Asesmen Proses (Formatif)', 'Opsional', 'Asesmen selama pembelajaran.'],
  ['Asesmen Akhir (Sumatif)', 'Opsional', 'Asesmen di akhir unit.'],
  ['Pengayaan dan Remedial', 'Opsional', 'Format: "Pengayaan: ... Remedial: ...".'],
  ['Tabel Hasil Eksplorasi', 'Opsional', 'Format: "Judul :: Kolom1 | Kolom2 :: Data1a | Data1b ; Data2a | Data2b".'],
  ['Tautan Materi', 'Opsional', 'URL materi, web, atau blog. Boleh kosong.'],
  ['Kode Embed Materi', 'Opsional', 'HTML yang tercetak langsung di Lampiran 1 (teks, tabel, dan gambar). Gambar: <img src="tautan Google Drive">. Skrip dan iframe tidak ikut. Boleh kosong.'],
  ['Tautan LKPD', 'Opsional', 'URL LKPD digital. Boleh kosong.'],
  ['Kode Embed LKPD', 'Opsional', 'HTML yang tercetak langsung di Lampiran 2. Aturan sama dengan Kode Embed Materi.'],
  ['Kode Embed Rubrik', 'Opsional', 'HTML tambahan di Lampiran 3, di bawah tabel rubrik. Aturan sama dengan Kode Embed Materi.'],
  ['Jenis Kegiatan', 'Opsional', 'Satu jenis per baris, mis. "Diskusi kelompok: membahas data percobaan". Tampil di slide Blogger.'],
  ['Soal Latihan', 'Opsional', 'Satu soal per baris. Pilihan ganda: "Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B". Kompleks: "... | Kunci: A, C". Benar/salah: "Pernyataan | Kunci: Benar". Menjodohkan: "Instruksi | kiri = kanan | kiri = kanan". Isian: "Soal | Isian: jawaban". Uraian: "Soal => pedoman jawaban". Soal listening: tambahkan " | Audio: kalimat yang dibacakan" di akhir baris (suara komputer; teks audio tidak tampil ke murid; bahasa Inggris bawaan, tambah " | Bahasa: id-ID" untuk bahasa Indonesia). Tampil di slide HTML dan Lampiran 1 RPP.'],
  ['Apersepsi dan Pemantik', 'Disarankan', 'Satu butir per baris, bernomor. Awali \"Apersepsi: ...\" untuk mengaitkan pengalaman murid, dan \"Pemantik: ...\" untuk pertanyaan pemantik terbuka. Tampil di Kegiatan Awal RPP dan di slide Apersepsi HTML materi. Kalimat panjang otomatis dipecah menjadi poin-poin di slide. Untuk media audio, tambahkan \" | Audio: kalimat\" di akhir butir (atau butir berisi \"Audio: kalimat\" saja) agar slide memuat tombol Dengar. Slide kaya (opsional, bukan hanya poin): awali dengan [Slide] Judul untuk slide baru, lalu baris [Bacaan] paragraf, [Kosakata] kata | arti | contoh, [Dengar] kalimat yang dibacakan, [Dialog] Nama: ucapan, [Ilustrasi] matahari:Cahaya > tumbuhan:Tumbuh | gerak: melayang, [Info] catatan. Tambahkan | Bahasa: id-ID bila suara bukan bahasa Inggris. Butir tanpa penanda tetap menjadi poin.'],
  ['Materi Lampiran', 'Disarankan', 'Materi ajar ringkas, satu butir per baris, format \"Judul: uraian\" (disarankan disusun sebagai 8-12 slide: tiap slide diawali [Slide] Judul, lalu 3-5 baris pendek). Tampil di Lampiran 1 RPP dan di slide Materi HTML materi. Uraian panjang otomatis dipecah menjadi poin-poin di slide; tulis kalimat ringkas. Untuk media audio (mis. kosakata atau listening), tambahkan \" | Audio: kalimat\" di akhir butir agar slide memuat tombol Dengar. Slide kaya (opsional, bukan hanya poin): awali dengan [Slide] Judul untuk slide baru, lalu baris [Bacaan] paragraf, [Kosakata] kata | arti | contoh, [Dengar] kalimat yang dibacakan, [Dialog] Nama: ucapan, [Ilustrasi] matahari:Cahaya > tumbuhan:Tumbuh | gerak: melayang, [Info] catatan. Tambahkan | Bahasa: id-ID bila suara bukan bahasa Inggris. Butir tanpa penanda tetap menjadi poin.'],
  ['LKPD Judul', 'Disarankan', 'Judul kegiatan LKPD (Lampiran 2 RPP), maks. 10 kata.'],
  ['LKPD Tujuan', 'Disarankan', 'Tujuan untuk murid, satu butir per baris, bernomor.'],
  ['LKPD Petunjuk', 'Opsional', 'Cara bekerja, waktu, dan keselamatan, satu butir per baris.'],
  ['LKPD Alat dan Bahan', 'Opsional', 'Satu alat atau bahan per baris.'],
  ['LKPD Langkah Kerja', 'Disarankan', 'Langkah berurutan, satu per baris.'],
  ['LKPD Tabel Pengamatan', 'Opsional', 'Format: \"Judul :: Kolom1 | Kolom2 :: sel | sel ; sel | sel\". Sel kosong diisi murid.'],
  ['LKPD Tugas', 'Disarankan', 'Satu per baris: \"Soal => pedoman jawaban\". Pedoman hanya untuk guru, tidak dicetak.'],
  ['LKPD Refleksi', 'Opsional', 'Pertanyaan refleksi, satu per baris.'],
  ['Pendekatan Bahasa', 'Opsional', 'Pendekatan pembelajaran bahasa, mis. Genre-Based Approach, CLT, TBLT. Pisahkan dengan titik koma. Tampil di Praktik Pedagogik RPP dan slide HTML.'],
  ['Bentuk Refleksi', 'Opsional', 'Satu bentuk per baris, format "Nama: cara pelaksanaan", mis. "Exit Ticket: satu kalimat tentang hal terpenting". Tampil di Kegiatan Penutup dan bagian Refleksi RPP, serta slide Refleksi HTML.'],
  ['Rubrik Penilaian', 'Opsional', 'Satu rubrik per baris. Format: "Nama Rubrik :: Aspek | Level 4 | Level 3 | Level 2 | Level 1 ; Aspek berikutnya | ...". Baris pertama tabel boleh berupa judul level ("Aspek | Mahir | Cakap | Berkembang"). Tanpa "::" hanya nama rubrik. Tampil di Asesmen dan Lampiran 3 RPP, serta slide Asesmen HTML.'],
  ['Deskripsi Pembelajaran', 'Opsional', 'Gambaran pembelajaran yang diinginkan guru. Tampil di Identifikasi RPP dan slide pembuka HTML.'],
  ['Kondisi Kelas', 'Opsional', 'Jumlah murid, rentang kemampuan, dan kebiasaan belajar. Tampil di Identifikasi Kesiapan Murid RPP dan menjadi bahan penyesuaian kegiatan di HTML.'],
  ['Sarana Prasarana & Lingkungan', 'Opsional', 'Sarana, prasarana, dan lingkungan sekolah yang benar-benar tersedia. Tampil di Lingkungan Belajar RPP.'],
  ['Saling Memuliakan', 'Opsional', 'Format: "Olah Pikir: ... Olah Hati: ... Olah Rasa: ... Olah Raga: ...", satu per baris. Bagian yang kosong disusun otomatis.'],
  ['Suasana Belajar', 'Opsional', 'Format: "Aman dan Nyaman: ... Inklusif: ... Bakat dan Minat: ...", satu per baris.'],
  ['Peran Guru', 'Opsional', 'Format: "Keteladanan: ... Pendampingan: ... Fasilitasi: ...", satu per baris.'],
  ['Pemanfaatan Nondigital', 'Opsional', 'Alat, bahan, atau media bukan digital, satu per baris.'],
  ['Kaitan PKL (SMK)', 'Opsional', 'Khusus SMK/MAK: hubungan materi dengan praktik kerja lapangan. Jenjang lain dikosongkan.'],
  ['Keselarasan Asesmen', 'Opsional', 'Satu TP per baris, format: "TP 1 | teknik | instrumen". Kosong = disusun otomatis dari TP.'],
];

/** Satu baris contoh terisi lengkap (netral untuk semua jenjang). Hanya tampil di lembar "Contoh". */
const CONTOH_BARIS: any[] = [
  1,
  'Pemahaman IPAS',
  'Pada akhir fase B, murid mampu mengidentifikasi siklus air dan menjelaskan pengaruhnya terhadap kehidupan makhluk hidup di lingkungan sekitar.',
  '1. Murid mampu menjelaskan tahapan siklus air dengan bahasa sendiri.\n2. Murid mampu membuat model sederhana siklus air dan mempresentasikannya.',
  'Tahap 1: Mengamati fenomena hujan, Tahap 2: Membuat model siklus air, Tahap 3: Presentasi dan refleksi',
  'Siklus Air, Peran Air bagi Makhluk Hidup',
  8,
  'B',
  'IV',
  '1 (Ganjil)',
  'Bahasa Indonesia dan Seni Rupa',
  'Minat: percobaan sederhana. Gaya belajar: visual dan kinestetik. Lingkungan: sekitar sekolah dan rumah.',
  'Materi konseptual dengan contoh konkret yang dapat diamati langsung.',
  'Penalaran Kritis, Kreativitas, Kolaborasi',
  'Problem-Based Learning (PBL)',
  'Mitra: Petani atau pengelola sumber air di sekitar sekolah. Peran Ortu: Mendampingi pengamatan air di rumah. Rekan Guru: Guru seni rupa memberi masukan tentang model siklus air.',
  'Ruang Fisik:\n1. Ruang kelas dengan meja berkelompok\n2. Halaman sekolah\nRuang Virtual:\n1. Kelas daring sekolah\nBudaya Belajar:\n1. Budaya inkuiri dan berpikir kritis\n2. Budaya kolaboratif dan empatik\nPenerapan Ruang Fisik: Murid mengamati dan mencatat proses penguapan di halaman sekolah.\nPenerapan Ruang Virtual: Murid mengunggah foto hasil pengamatan ke kelas daring.\nPenerapan Budaya Belajar: Murid berdiskusi santun dan saling memberi masukan.',
  'Video pendek, gambar, dan lembar kerja digital',
  '1. Guru membuka dengan salam dan doa.\n2. Guru memeriksa kehadiran dan kesiapan murid.\n3. Guru menunjukkan video hujan dan bertanya: "Dari mana air hujan berasal?"\n4. Guru menyampaikan tujuan pembelajaran.',
  'Murid mengamati percobaan air yang dipanaskan dan didinginkan, lalu mencatat hasil pengamatan.',
  'Murid membuat model siklus air secara berkelompok dan mempresentasikannya.',
  '1. Murid menilai bagian kerja kelompok yang berjalan baik dan yang sulit.\n2. Murid membandingkan modelnya dengan tujuan pembelajaran.\n3. Murid menulis satu hal yang akan dipelajari lagi di rumah.',
  'Murid menuliskan 3 hal yang dipelajari, 2 pertanyaan, dan 1 rencana tindak lanjut. Guru memberi penguatan.',
  'Tanya jawab lisan tentang pengalaman murid dengan hujan.',
  'Observasi diskusi kelompok dan ketepatan model yang dibuat.',
  'Tes tertulis singkat dan penilaian produk model siklus air.',
  'Pengayaan: Membuat poster hemat air. Remedial: Pendampingan dengan gambar bertahap.',
  'Hasil Pengamatan Percobaan :: Perlakuan | Hasil Pengamatan :: Air dipanaskan | Muncul uap ; Uap didinginkan | Terbentuk titik air',
  '',
  '',
  '',
  '',
  '',
  'Diskusi kelompok: membahas data percobaan\nPercobaan: memanaskan dan mendinginkan air\nPresentasi: memaparkan model siklus air',
  'Apa yang terjadi pada air saat dipanaskan? | A. Membeku | B. Menjadi uap | C. Menjadi batu | D. Hilang | Kunci: B\nSebutkan tiga tahapan siklus air! => Penguapan, pengembunan, dan hujan.',
  '1. Apersepsi: Murid mengingat saat melihat jemuran cepat kering di bawah matahari.\n2. Pemantik: Ke mana perginya air genangan setelah hujan berhenti?\n3. Pemantik: Dari mana air hujan berasal?',
  '1. Penguapan: air berubah menjadi uap karena panas matahari.\n2. Pengembunan: uap air mendingin dan menjadi titik-titik air di awan.\n3. Hujan: titik air yang berat jatuh ke bumi sebagai hujan.\n4. Siklus: ketiga tahap berulang terus-menerus sehingga air tidak habis.',
  ...lkpdKeKolom(parseLkpd(CONTOH_LKPD)),
  'Pendekatan Literasi; Scaffolding',
  'Refleksi 3-2-1: murid menulis 3 hal yang dipelajari, 2 hal menarik, dan 1 hal yang ingin diperbaiki\nExit Ticket: satu kalimat tentang hal terpenting hari ini sebelum murid keluar kelas',
  'Rubrik Presentasi Model :: Aspek | Sangat Baik (4) | Baik (3) | Cukup (2) | Perlu Bimbingan (1) ; Ketepatan isi | Semua tahap siklus air benar | Sebagian besar tahap benar | Sebagian kecil tahap benar | Belum ada tahap yang benar ; Kejelasan penyampaian | Runtut dan percaya diri | Runtut | Kadang terputus | Belum runtut',
  'Pembelajaran berbasis percobaan sederhana yang menyenangkan; murid banyak bergerak, berdiskusi, dan mengamati langsung.',
  '28 murid dengan kemampuan beragam; 5 murid perlu pendampingan membaca; murid lebih aktif bila ada kegiatan praktik.',
  'Ruang kelas dengan proyektor, halaman sekolah yang bertaman, tidak ada laboratorium, sinyal internet terbatas.',
  'Olah Pikir: Murid menjelaskan sebab air menguap.\nOlah Hati: Murid jujur mencatat hasil percobaan.\nOlah Rasa: Murid menghargai model buatan kelompok lain.\nOlah Raga: Murid bergerak mengamati air di halaman sekolah.',
  'Aman dan Nyaman: Guru menjaga jarak aman dari air panas.\nInklusif: Murid yang perlu pendampingan membaca mendapat kartu bergambar.\nBakat dan Minat: Murid memilih membuat model, gambar, atau cerita.',
  'Keteladanan: Guru menghemat air saat percobaan.\nPendampingan: Guru mendatangi tiap kelompok dengan pertanyaan penuntun.\nFasilitasi: Guru menyediakan video, gambar, dan percobaan sebagai pilihan sumber belajar.',
  'Gelas, air, dan es batu\nKertas, pensil warna, dan karton',
  '',
  'TP 1 | Formatif: tes tertulis singkat | Soal latihan\nTP 2 | Sumatif: penilaian produk dan presentasi | Rubrik Presentasi Model',
];

/** Baris keterangan (jenjang, mapel, kelas, fase, semester) di atas header, dibaca kembali saat diunggah. */
export function bangunMetaRows(identity?: Partial<SchoolIdentity> | null): any[][] {
  return [
    ['Jenjang', labelJenjang(getJenjang(identity))],
    ['Mata Pelajaran', identity?.mataPelajaran || ''],
    ['Kelas', identity?.kelas || ''],
    ['Fase', identity?.fase || ''],
    ['Semester', identity?.semester || ''],
  ];
}

const JUDUL_TEMPLATE = 'TEMPLATE EXCEL ATP DAN RPP (SD/MI - SMP/MTs - SMA/MA - SMK/MAK)';
const CATATAN_TEMPLATE = [
  'Satu baris = satu unit materi = satu ATP dan satu RPP. Isi minimal kolom Elemen, CP, Lingkup Materi Pokok, dan Alokasi Waktu (JP); kolom lain boleh dikosongkan dan akan disusun otomatis.',
  'Keterangan di bawah (Jenjang, Mata Pelajaran, Kelas, Fase, Semester) terbaca otomatis saat diunggah. Lihat lembar "Petunjuk" dan "Contoh".',
];

/** Isi lembar utama (pure, bisa diuji tanpa peramban). Header selalu RPP_TEMPLATE_HEADERS. */
export function bangunLembarUtama(identity: Partial<SchoolIdentity> | null | undefined, dataRows: any[][]): any[][] {
  const kosong: any[][] = [1, 2, 3].map((n) => [n]);
  return [
    [JUDUL_TEMPLATE],
    [CATATAN_TEMPLATE[0]],
    [CATATAN_TEMPLATE[1]],
    ...bangunMetaRows(identity),
    [],
    RPP_TEMPLATE_HEADERS,
    ...(dataRows.length > 0 ? dataRows : kosong),
  ];
}

function tambahLembarPendamping(XLSX: PustakaExcel, wb: WorkBook) {
  const petunjuk: any[][] = [
    ['PETUNJUK PENGISIAN'],
    ['Hanya satu template untuk ATP dan RPP. Kolom bertanda Wajib harus diisi; kolom Opsional boleh kosong.'],
    [],
    ['Kolom', 'Status', 'Cara mengisi'],
    ...PETUNJUK_KOLOM,
  ];
  const wsP = XLSX.utils.aoa_to_sheet(petunjuk);
  wsP['!cols'] = [{ wch: 40 }, { wch: 12 }, { wch: 95 }];
  XLSX.utils.book_append_sheet(wb, wsP, 'Petunjuk');

  const wsC = XLSX.utils.aoa_to_sheet([
    ['CONTOH PENGISIAN (lembar ini tidak ikut terbaca saat diunggah; salin pola barisnya ke lembar ATP_RPP)'],
    [],
    RPP_TEMPLATE_HEADERS,
    CONTOH_BARIS,
  ]);
  wsC['!cols'] = RPP_TEMPLATE_WIDTHS.map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, wsC, 'Contoh');
}

const namaBerkas = (s: string | undefined): string => (s || '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/**
 * SATU-SATUNYA unduhan Excel aplikasi.
 * - Belum ada unit: unduh template (kosong, siap diisi).
 * - Sudah ada unit: unduh data Anda dalam format yang sama (bisa diedit lalu diunggah kembali).
 */
export async function unduhExcelTerpadu(
  identity: SchoolIdentity,
  modulList: ModulAjarData[] = [],
  atpList?: AlurTujuanPembelajaranItem[]
): Promise<'template' | 'data'> {
  const XLSX = await muatExcel();
  const wb = XLSX.utils.book_new();
  const adaData = modulList.length > 0;
  const rows = adaData ? bangunBarisData(modulList, identity, atpList) : [];
  const ws = XLSX.utils.aoa_to_sheet(bangunLembarUtama(identity, rows));
  ws['!cols'] = RPP_TEMPLATE_WIDTHS.map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws, 'ATP_RPP');
  tambahLembarPendamping(XLSX, wb);

  if (adaData) {
    const nama = [namaBerkas(identity.mataPelajaran), namaBerkas(identity.schoolName)].filter(Boolean).join('_');
    XLSX.writeFile(wb, `ATP_RPP${nama ? `_${nama}` : ''}.xlsx`);
    return 'data';
  }
  XLSX.writeFile(wb, 'Template_ATP_RPP.xlsx');
  return 'template';
}


/** Tautan bawaan generator yang bukan tautan sungguhan; tidak ikut diekspor. */
const isPlaceholderLink = (u: string | undefined): boolean =>
  !u || u === 'https://guru.kemdikbud.go.id/' || u.includes('1sample-lkpd');

/** Satukan teks Tahapan Alur milik semua butir ATP pada satu unit (id: atp-{i}-{k}, atp-rpp-{n}, atp-rpp-{n}-{k}). */
function alurUntukUnit(atpList: AlurTujuanPembelajaranItem[] | undefined, index: number): string {
  if (!atpList) return '';
  return atpList
    .filter((a) => {
      let m = /^atp-rpp-(\d+)(?:-\d+)?$/.exec(a.id);
      if (m) return Number(m[1]) - 1 === index;
      m = /^atp-(\d+)-\d+$/.exec(a.id);
      return !!m && Number(m[1]) === index;
    })
    .map((a) => (a.alurTujuanPembelajaran || '').trim())
    .filter(Boolean)
    .join('\n');
}

/** Ubah tabel eksplorasi kembali ke format sel: Judul :: Kolom1 | Kolom2 :: Data1a | Data1b ; Data2a | Data2b */
function tabelEksplorasiKeSel(t?: { judul: string; kolom: [string, string]; data: [string, string][] }): string {
  if (!t) return '';
  const bersih = (v: string) => String(v ?? '').replace(/::|[|;]/g, ' - ').replace(/\s+/g, ' ').trim();
  const baris = (t.data || []).map((r) => `${bersih(r[0])} | ${bersih(r[1])}`).join(' ; ');
  return `${bersih(t.judul)} :: ${bersih(t.kolom[0])} | ${bersih(t.kolom[1])} :: ${baris}`;
}

/**
 * Susun baris data dari seluruh unit RPP aktif. Kolom, nama header, dan urutannya SAMA dengan template,
 * sehingga hasil unduhan bisa diunggah kembali tanpa kehilangan kolom (termasuk Tahapan Alur,
 * Tabel Eksplorasi, tautan, dan embed).
 */
export function bangunBarisData(
  modulList: ModulAjarData[],
  identity: SchoolIdentity,
  atpList?: AlurTujuanPembelajaranItem[]
): any[][] {
  return modulList.map((m, idx) => {
    const rpp = m.rppFormat;
    const ident = rpp.perencanaanMendalam.identifikasi;
    const desain = rpp.perencanaanMendalam.desainPembelajaran;
    const peng = rpp.pengalamanBelajar;
    const ases = rpp.asesmen;
    const lampiran = rpp.lampiran;
    const kerangka = desain.kerangkaPembelajaran;

    const profilList: string[] = [];
    if (ident.dimensiProfilLulusan.keimananKetakwaan) profilList.push('Keimanan dan Ketakwaan');
    if (ident.dimensiProfilLulusan.kewargaan) profilList.push('Kewargaan');
    if (ident.dimensiProfilLulusan.bernalarKritis) profilList.push('Penalaran Kritis');
    if (ident.dimensiProfilLulusan.kreativitas) profilList.push('Kreativitas');
    if (ident.dimensiProfilLulusan.kolaborasi) profilList.push('Kolaborasi');
    if (ident.dimensiProfilLulusan.kemandirian) profilList.push('Kemandirian');
    if (ident.dimensiProfilLulusan.kesehatan) profilList.push('Kesehatan');
    if (ident.dimensiProfilLulusan.komunikasi) profilList.push('Komunikasi');

    const peranOrtu = kerangka.kemitraanPembelajaran.orangTuaWali.peran.join(' ');
    const kemitraan = `Mitra: ${kerangka.kemitraanPembelajaran.mitraIndustri.nama}${peranOrtu ? ` Peran Ortu: ${peranOrtu}` : ''}${kerangka.kemitraanPembelajaran.rekanGuru ? ` Rekan Guru: ${kerangka.kemitraanPembelajaran.rekanGuru}` : ''}`;

    return [
      idx + 1,
      m.elemenTerkait,
      desain.capaianPembelajaran,
      desain.tujuanPembelajaran.map((t, i) => `${i + 1}. ${t}`).join('\n'),
      alurUntukUnit(atpList, idx),
      m.judulMateri,
      parseInt(m.alokasiWaktuMateri.replace(/\D/g, ''), 10) || 12,
      identity.fase,
      identity.kelas,
      identity.semester,
      desain.lintasDisiplinIlmu,
      `Minat: ${ident.kesiapanPesertaDidik.minat} Gaya belajar: ${ident.kesiapanPesertaDidik.caraBelajar} Lingkungan: ${ident.kesiapanPesertaDidik.lingkunganTempatTinggal}`,
      ident.karakteristikMateri.deskripsiMateri,
      profilList.join(', '),
      kerangka.praktikPedagogik.pbl,
      kemitraan,
      formatLingkunganUntukExcel(kerangka.lingkunganBelajar),
      kerangka.pemanfaatanDigital.join(', '),
      langkahToExcelCell(getLangkahKegiatanAwal(peng, m.judulMateri)),
      peng.kegiatanInti.memahamiBermaknaMenggembirakan.instruksiGuru,
      peng.kegiatanInti.merefleksiBerkesadaranBermakna.instruksiAplikasi,
      peng.kegiatanInti.merefleksi || '',
      peng.kegiatanPenutup.kesimpulanDanPenguatan,
      ases.ringkasan.asesmenAwal,
      ases.ringkasan.asesmenProses,
      ases.ringkasan.asesmenAkhir,
      `Pengayaan: ${rpp.pengayaanDanRemedial.pengayaan} Remedial: ${rpp.pengayaanDanRemedial.remedial}`,
      tabelEksplorasiKeSel(peng.kegiatanInti.memahamiBermaknaMenggembirakan.tabelEksplorasi),
      isPlaceholderLink(lampiran?.bahanBacaan?.tautan) ? '' : lampiran.bahanBacaan.tautan,
      lampiran?.bahanBacaan?.embedCode || '',
      isPlaceholderLink(lampiran?.lkpd?.tautan) ? '' : lampiran.lkpd.tautan,
      lampiran?.lkpd?.embedCode || '',
      lampiran?.embedCodeRubrik || '',
      rpp.jenisKegiatan || '',
      rpp.soalLatihan || '',
      butirToExcelCell(parseButir(rpp.apersepsiPemantik)),
      butirToExcelCell(parseButir(rpp.materiLampiran)),
      ...lkpdKeKolom(parseLkpd(rpp.lkpdIsi)),
      rpp.pendekatanBahasa || '',
      rpp.bentukRefleksi || '',
      rpp.rubrikPenilaian || '',
      rpp.deskripsiPembelajaran || '',
      rpp.kondisiKelas || '',
      rpp.saranaPrasarana || '',
      rpp.salingMemuliakan || '',
      rpp.suasanaBelajar || '',
      rpp.peranGuru || '',
      rpp.pemanfaatanNondigital || '',
      rpp.kaitanPkl || '',
      rpp.keselarasanAsesmen || '',
    ];
  });
}
