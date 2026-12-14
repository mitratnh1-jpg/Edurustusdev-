/**
 * Jembatan data antar tiga langkah:
 *   ATP  →  RPP  →  Materi (HTML slide dan prompt AI)
 *
 * Semua fungsi di sini murni (tanpa state/React) agar mudah diuji dan dipakai ulang.
 */

import { isSmk } from '../rpp/utils/jenjang';
import type { PromptFormData } from '../materi/types';
import { BLANK_FORM_DATA } from '../materi/data/presets';
import { barisSoal } from '../materi/utils/soalLatihan';
import { apersepsiUnit, materiUnit, refleksiUnit } from '../materi/utils/materiHtml';
import { adaPenandaDalamButir } from '../materi/utils/slideKaya';
import { parseRefleksi, parseRubrik, pecahDaftar } from '../materi/utils/rubrikRefleksi';
import type {
  AlurTujuanPembelajaranItem,
  ExcelRppRawRow,
  ModulAjarData,
  SchoolIdentity,
} from '../rpp/types';
import type { MateriState, WorkflowUnit } from './types';

// ---------------------------------------------------------------------------
// Unit: pasangan ATP ↔ Modul RPP
// ---------------------------------------------------------------------------

/** Normalisasi judul materi menjadi kunci penyimpanan yang stabil terhadap urutan baris. */
export function unitKeyOf(judul: string, index: number): string {
  const k = (judul || '').toLowerCase().replace(/\s+/g, ' ').trim();
  return k || `unit-${index + 1}`;
}

/** Tentukan butir ATP ini milik unit (indeks modul) yang mana. Mengembalikan -1 bila tidak bisa dipastikan. */
function unitIndexOfAtp(
  item: AlurTujuanPembelajaranItem,
  position: number,
  atpCount: number,
  modulCount: number
): number {
  // Mode Excel RPP Terintegrasi: atp-rpp-{nomorUnit} atau atp-rpp-{nomorUnit}-{nomorTp}
  let m = /^atp-rpp-(\d+)(?:-\d+)?$/.exec(item.id);
  if (m) return Number(m[1]) - 1;
  // Mode Excel CP: atp-{indeksBaris}-{1|2}
  m = /^atp-(\d+)-\d+$/.exec(item.id);
  if (m) return Number(m[1]);
  // Cadangan: jumlah sama → berurutan 1:1
  if (atpCount === modulCount) return position;
  return -1;
}

export function buildUnits(
  atpList: AlurTujuanPembelajaranItem[],
  modulList: ModulAjarData[]
): WorkflowUnit[] {
  const buckets: AlurTujuanPembelajaranItem[][] = modulList.map(() => []);

  atpList.forEach((item, position) => {
    let idx = unitIndexOfAtp(item, position, atpList.length, modulList.length);
    if (idx < 0 || idx >= modulList.length) {
      // Cocokkan lewat nama elemen; jika tetap gagal, taruh di unit terdekat.
      const byElemen = modulList.findIndex((m) => m.elemenTerkait && m.elemenTerkait === item.elemen);
      idx = byElemen >= 0 ? byElemen : Math.min(position, modulList.length - 1);
    }
    if (idx >= 0 && buckets[idx]) buckets[idx].push(item);
  });

  return modulList.map((modul, index) => ({
    nomor: index + 1,
    index,
    key: unitKeyOf(modul.judulMateri, index),
    judul: modul.judulMateri || `Unit ${index + 1}`,
    elemen: modul.elemenTerkait || '',
    jp: modul.alokasiWaktuMateri || '',
    modul,
    atpItems: buckets[index],
  }));
}

// ---------------------------------------------------------------------------
// Pembagian field form: bersama (semua unit) vs khusus-unit
// ---------------------------------------------------------------------------

/**
 * Field yang cukup diisi sekali dan berlaku untuk semua unit (identitas visual sekolah,
 * pengaturan pengiriman nilai, perangkat kelas). Sisanya disimpan per unit.
 */
export const SHARED_FIELDS: (keyof PromptFormData)[] = [
  'bahasaSlide',
  'bahasaInstruksiSiswa',
  'perangkat',
  'internet',
  'formatKeluaran',
  'modeKerja',
  'jumlahSlide',
  'temaVisual',
  'paletFont',
  'efekSlide',
  'logoGambar',
  'htmlLogoSekolah',
  'htmlBackgroundSekolah',
  'emojiIkon',
  'quizSettings',
];

const SHARED_SET = new Set<string>(SHARED_FIELDS as string[]);

export function splitPatch(patch: Partial<PromptFormData>): {
  shared: Partial<PromptFormData>;
  unit: Partial<PromptFormData>;
} {
  const shared: Record<string, unknown> = {};
  const unit: Record<string, unknown> = {};
  (Object.keys(patch) as (keyof PromptFormData)[]).forEach((k) => {
    if (patch[k] === undefined) return;
    (SHARED_SET.has(k as string) ? shared : unit)[k as string] = patch[k];
  });
  return { shared: shared as Partial<PromptFormData>, unit: unit as Partial<PromptFormData> };
}

/** Ambil hanya field khusus-unit dari sebuah form/patch. */
export function pickUnitFields(form: Partial<PromptFormData>): Partial<PromptFormData> {
  return splitPatch(form).unit;
}

// ---------------------------------------------------------------------------
// ATP → isian otomatis form Materi
// ---------------------------------------------------------------------------

const clean = (v: string | undefined | null): string => (v || '').replace(/\s+/g, ' ').trim();
const meaningful = (v: string | undefined | null): string => {
  const c = clean(v);
  return c === '-' ? '' : c;
};

function joinLines(parts: (string | false | undefined | null)[]): string {
  return parts.filter((p): p is string => !!p && p.trim().length > 0).join('\n');
}

export function buildPrefill(
  unit: WorkflowUnit,
  identity: SchoolIdentity,
  rppRow?: ExcelRppRawRow
): Partial<PromptFormData> {
  const { modul, atpItems } = unit;
  const first = atpItems[0];

  const kelas = meaningful(identity.kelas);
  const fase = meaningful(identity.fase);
  const semester = meaningful(identity.semester);
  const jenjang = [
    kelas ? `Kelas ${kelas}` : '',
    fase ? `Fase ${fase}` : '',
    semester ? `Semester ${semester}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const sekolah = [identity.schoolName, identity.programKeahlian, identity.konsentrasiKeahlian]
    .map(meaningful)
    .filter(Boolean)
    .join(' — ');

  const cpTpAtp = joinLines([
    first?.capaianPembelajaran && `CP${unit.elemen ? ` (Elemen ${unit.elemen})` : ''}: ${clean(first.capaianPembelajaran)}`,
    ...atpItems.map((a) => `${a.kodeTp}: ${clean(a.tujuanPembelajaran)}`),
    ...atpItems.map((a) => `Alur ${a.kodeTp}: ${clean(a.alurTujuanPembelajaran)}`),
    `Lingkup materi: ${unit.judul}`,
  ]);

  const formatif = atpItems.map((a) => clean(a.asesmenRencana?.formatif)).filter(Boolean)[0];
  const sumatif = atpItems.map((a) => clean(a.asesmenRencana?.sumatif)).filter(Boolean)[0];
  const indikator =
    'buatkan indikator ketercapaian (KKTP) yang diturunkan dari TP/ATP di atas' +
    (formatif ? `; selaraskan dengan asesmen formatif: ${formatif}` : '') +
    (sumatif ? `; dan asesmen sumatif: ${sumatif}` : '');

  const kesiapan = modul.rppFormat?.perencanaanMendalam?.identifikasi?.kesiapanPesertaDidik;
  const pengetahuanAwal =
    clean(rppRow?.kesiapanPesertaDidik) ||
    joinLines([
      kesiapan?.minat && `Minat: ${clean(kesiapan.minat)}`,
      kesiapan?.caraBelajar && `Cara belajar: ${clean(kesiapan.caraBelajar)}`,
    ]);

  const prefill: Partial<PromptFormData> = {
    mataPelajaran: meaningful(identity.mataPelajaran),
    topikMateri: unit.judul,
    jenjangKelasFase: jenjang,
    sekolahJurusanKelompok: sekolah,
    durasi: meaningful(unit.jp) || BLANK_FORM_DATA.durasi,
    cpTpAtp,
    indikatorBerhasil: indikator,
    pengetahuanAwalSiswa: pengetahuanAwal,
  };

  // Apersepsi, materi lampiran, dan soal latihan dari Excel ikut terbawa ke prompt AI manual
  const soal = barisSoal(modul.rppFormat?.soalLatihan);
  const apersepsi = apersepsiUnit(unit);
  const materiLampiran = materiUnit(unit);
  const catatan = joinLines([
    apersepsi.length > 0 &&
      `Apersepsi dan pemantik (dari Excel/RPP, WAJIB tampil persis apa adanya pada slide Apersepsi dan Pemantik. Gunakan poin hanya jika isinya memang daftar; pertanyaan atau kalimat pemantik tampil sebagai teks yang langsung dibaca murid. Penanda "| Audio: kalimat" di akhir butir = kalimat yang dibacakan suara komputer dengan tombol Dengar dan Dengar sangat lambat):\n${apersepsi.map((a) => `- ${a}`).join('\n')}`,
    materiLampiran.length > 0 &&
      `Materi lampiran (dari Excel/RPP, WAJIB menjadi isi slide Materi; boleh dirapikan bahasanya tetapi tidak boleh diubah maknanya. Sajikan uraian sebagai bacaan paragraf yang rapi; gunakan poin hanya untuk isi yang memang berupa daftar. Teks harus siap dibaca murid, bukan catatan atau instruksi untuk guru. Penanda "| Audio: kalimat" = kalimat untuk tombol Dengar):\n${materiLampiran.map((m) => `- ${m}`).join('\n')}`,
    `Pertanyaan refleksi (dari Excel/RPP, tampil pada slide Refleksi sebelum Kirim Hasil):\n${refleksiUnit(unit).pertanyaan.map((q) => `- ${q}`).join('\n')}`,
    soal.length > 0 &&
      `Soal latihan (dari Excel, WAJIB dimasukkan persis apa adanya sebagai latihan interaktif dengan umpan balik benar/salah; format "Soal | A. .. | B. .. | Kunci: X" = pilihan ganda, "Soal => pedoman" = uraian; penanda "| Audio: kalimat" = soal listening: kalimat itu dibacakan suara komputer (en-US kecuali ada "| Bahasa: ...") dan TIDAK ditampilkan, sediakan tombol Dengar dan Dengar sangat lambat):\n${soal.join('\n')}`,
  ]);

  // Masukan guru dari Generator Prompt: gambaran pembelajaran, kondisi kelas, sarpras, refleksi, rubrik
  const rf = modul.rppFormat;
  const deskripsi = clean(rf?.deskripsiPembelajaran || rppRow?.deskripsiPembelajaran);
  const kondisi = clean(rf?.kondisiKelas || rppRow?.kondisiKelas);
  const sarpras = clean(rf?.saranaPrasarana || rppRow?.saranaPrasarana);
  const refleksi = parseRefleksi(rf?.bentukRefleksi || rppRow?.bentukRefleksi);
  const rubrik = parseRubrik(rf?.rubrikPenilaian || rppRow?.rubrikPenilaian);
  const catatanGuru = joinLines([
    deskripsi && `Gambaran pembelajaran yang diinginkan guru (ikuti suasana dan gaya ini): ${deskripsi}`,
    sarpras && `Sarana, prasarana, dan lingkungan sekolah yang tersedia (jangan merancang aktivitas yang butuh sarana di luar ini): ${sarpras}`,
    refleksi.length > 0 &&
      `Bentuk refleksi pilihan guru (gunakan sebagai petunjuk pada slide Refleksi sebelum Kirim Hasil; jangan menambah bagian slide di luar struktur yang sudah ditetapkan):\n${refleksi.map((x) => `- ${x.cara ? `${x.nama}: ${x.cara}` : x.nama}`).join('\n')}`,
    rubrik.length > 0 &&
      `Rubrik penilaian pilihan guru (jadikan acuan aspek umpan balik pada kuis dan latihan; aspek dan level mengikuti rubrik ini):\n${rubrik.map((x) => `- ${x.nama}${x.baris.length ? ` (aspek: ${x.baris.map((b) => b.aspek).join(', ')})` : ''}`).join('\n')}`,
  ]);
  const catatanKaya = adaPenandaDalamButir([...apersepsi, ...materiLampiran])
    ? 'Butir berpenanda adalah format slide Rutusdev dan WAJIB dipertahankan: [Slide] = judul slide baru; [Bacaan] = paragraf bacaan rapi (bukan poin); [Kosakata] kata | arti | contoh = kartu kata dengan tombol Dengar kata dan Dengar contoh; [Dengar] = kartu listening dengan teks tersembunyi sampai murid menekan Lihat teks audio; [Dialog] Nama: ucapan = gelembung percakapan dengan tombol suara; [Ilustrasi] ikon > ikon | gerak: ... = gambar ikon beranimasi; [Info]/[Tips]/[Penting]/[K3] = kotak catatan; [Langkah] = daftar bernomor. Kode bahasa pada "| Bahasa: kode" memilih suara.'
    : '';
  const catatanAkhir = joinLines([catatan, catatanKaya, catatanGuru]);
  if (catatanAkhir) prefill.catatanKhusus = catatanAkhir;
  if (kondisi) prefill.karakterSiswaKendala = kondisi;

  const metode = clean(rppRow?.metodePembelajaran);
  const pendekatanBahasa = pecahDaftar(rf?.pendekatanBahasa || rppRow?.pendekatanBahasa);
  const pendekatan = [
    metode && `${metode} dipadukan dengan Deep Learning (Mindful, Meaningful, Joyful)`,
    pendekatanBahasa.length > 0 && `Pendekatan bahasa: ${pendekatanBahasa.join('; ')}`,
  ].filter((x): x is string => !!x);
  if (pendekatan.length > 0) prefill.pendekatan = pendekatan.join('. ');

  if (isSmk(identity) && identity.kategoriMapel !== 'umum') {
    const bidang = meaningful(identity.konsentrasiKeahlian) || meaningful(identity.programKeahlian);
    if (bidang) prefill.konteksDekatSiswa = `Konteks dunia kerja/industri pada bidang ${bidang}`;
  }

  return prefill;
}

/**
 * Susun form akhir untuk sebuah unit. Urutan prioritas (yang belakang menang):
 *   form kosong < isian otomatis dari ATP < pengaturan bersama < isian tersimpan unit.
 */
export function composeForm(
  unit: WorkflowUnit,
  identity: SchoolIdentity,
  rppRow: ExcelRppRawRow | undefined,
  materi: MateriState
): PromptFormData {
  const prefill = buildPrefill(unit, identity, rppRow);
  const saved = materi.units[unit.key]?.form;
  const sharedQuiz = materi.shared.quizSettings;

  return {
    ...BLANK_FORM_DATA,
    ...prefill,
    ...materi.shared,
    ...saved,
    quizSettings: {
      ...BLANK_FORM_DATA.quizSettings,
      namaGuru: identity.namaGuru || '',
      ...(sharedQuiz || {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Validasi
// ---------------------------------------------------------------------------

/** Validasi tautan: hanya http/https. Mengembalikan teks tautan yang sudah dirapikan, atau null bila tidak valid. */
export function normalizeUrl(input: string): string | null {
  const raw = (input || '').trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null;
    return withScheme;
  } catch {
    return null;
  }
}

/** Rapikan state materi hasil baca penyimpanan agar bentuknya selalu valid. */
export function sanitizeMateri(raw: unknown): MateriState {
  const r = raw as Partial<MateriState> | null;
  const shared = r && typeof r.shared === 'object' && r.shared ? (r.shared as MateriState['shared']) : {};
  const units: MateriState['units'] = {};
  if (r && typeof r.units === 'object' && r.units) {
    Object.entries(r.units).forEach(([k, v]) => {
      if (v && typeof v === 'object') units[k] = v as MateriState['units'][string];
    });
  }
  return { shared, units };
}
