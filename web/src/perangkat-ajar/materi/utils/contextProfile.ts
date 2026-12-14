/**
 * Context Profile + Instructional Content Engine (Wave 5A/5B).
 *
 * - Profil konteks: dimensi (identitas, peserta didik, lingkungan, sumber daya, target, kedalaman) lengkap dengan
 *   SUMBER datanya: `guru` (diisi eksplisit), `fallback-jenjang` (profil umum jenjang), atau `kosong`.
 *   Data yang tidak diisi guru tidak pernah ditulis seolah-olah fakta; ia ditandai asumsi.
 * - Strategi mata pelajaran dan pemilihan lapisan kedalaman materi berdasarkan tujuan, waktu, jenjang, kompleksitas.
 * - Semuanya murni (tanpa efek samping), berjalan lokal di peramban, dan hanya MEMBACA data form yang sudah ada.
 */
import type { PromptFormData } from '../types';
import { PROFIL_JENJANG, deteksiJenjang, type Jenjang } from './rancangan';

export type SumberData = 'guru' | 'fallback-jenjang' | 'kosong';

export interface DimensiKonteks {
  kunci: 'identitas' | 'peserta-didik' | 'lingkungan' | 'sumber-daya' | 'target' | 'kedalaman';
  nama: string;
  nilai: string;
  sumber: SumberData;
  /** Bagian materi yang dipengaruhi dimensi ini. */
  dampak: string;
}

export type KelompokMapel = 'bahasa' | 'matematika' | 'sains' | 'teknik-vokasi' | 'sosial-humaniora' | 'umum';

export interface StrategiMapel {
  kelompok: KelompokMapel;
  nama: string;
  pola: string[];
}

export const STRATEGI_MAPEL: Record<KelompokMapel, StrategiMapel> = {
  bahasa: { kelompok: 'bahasa', nama: 'Bahasa', pola: ['model teks/contoh', 'noticing (mengamati pola)', 'pola bahasa', 'latihan terbimbing', 'produksi', 'umpan balik', 'transfer ke situasi komunikasi'] },
  matematika: { kelompok: 'matematika', nama: 'Matematika', pola: ['konsep dan representasi', 'contoh terselesaikan', 'strategi alternatif', 'kesalahan umum', 'latihan bertingkat', 'masalah kontekstual'] },
  sains: { kelompok: 'sains', nama: 'Sains', pola: ['fenomena', 'prediksi', 'observasi/data', 'model penjelasan', 'sebab-akibat', 'eksperimen atau alternatifnya', 'evaluasi bukti'] },
  'teknik-vokasi': { kelompok: 'teknik-vokasi', nama: 'Teknik/SMK', pola: ['konteks pekerjaan', 'komponen dan fungsi', 'prinsip kerja', 'alat dan bahan', 'K3', 'SOP', 'demonstrasi', 'troubleshooting', 'kriteria mutu'] },
  'sosial-humaniora': { kelompok: 'sosial-humaniora', nama: 'Sosial-humaniora', pola: ['konteks/peristiwa', 'konsep', 'sumber/bukti', 'perspektif', 'sebab-akibat', 'argumentasi', 'refleksi dan penerapan'] },
  umum: { kelompok: 'umum', nama: 'Umum', pola: ['konteks', 'konsep', 'contoh', 'latihan', 'refleksi'] },
};

/** Tebak kelompok mata pelajaran dari mapel, jurusan, dan topik. `umum` bila tidak ada petunjuk. */
export function kelompokMapel(data: Pick<PromptFormData, 'mataPelajaran' | 'sekolahJurusanKelompok' | 'topikMateri' | 'jenjangKelasFase'>): KelompokMapel {
  const mapel = (data.mataPelajaran || '').toLowerCase();
  const semua = `${mapel} ${(data.sekolahJurusanKelompok || '').toLowerCase()} ${(data.topikMateri || '').toLowerCase()}`;
  if (/bahasa|english|inggris|indonesia|arab|jawa|sunda|mandarin|jepang|literasi|sastra/.test(mapel)) return 'bahasa';
  if (/matematika|\bmtk\b|aritmetika|aljabar|geometri|statistika|kalkulus/.test(mapel)) return 'matematika';
  if (/ipa\b|ipas|fisika|kimia|biologi|sains|alam/.test(mapel)) return 'sains';
  const vokasi = deteksiJenjang(data) === 'SMK';
  if (/teknik|otomotif|tkj|tjkt|dasar-dasar|dasar program keahlian|produktif|keahlian|elektro|mesin|konstruksi|akuntansi|perkantoran|perhotelan|tata boga|kuliner|rpl|multimedia|las\b|k3/.test(semua) || (vokasi && !/bahasa|matematika|agama|pkn|pancasila|sejarah|seni|olahraga|pjok/.test(mapel))) return 'teknik-vokasi';
  if (/sejarah|geografi|ekonomi|sosiologi|ips\b|pkn|pancasila|kewarganegaraan|antropologi|agama|budi pekerti/.test(mapel)) return 'sosial-humaniora';
  return 'umum';
}

const KATA_TINGGI = /menganalisis|mengevaluasi|merancang|membuat|menyusun|mencipta|mengkreasi|menilai|membandingkan|mendiagnosis|menyimpulkan|memecahkan|menerapkan|menginterpretasi/i;
const KATA_PRAKTIK = /praktik|mengoperasikan|memasang|membongkar|memeriksa|mengukur|menggunakan alat|mendemonstrasikan|merakit|memperbaiki|menyetel|melakukan prosedur/i;
const KATA_MEKANISME = /menjelaskan|alur|cara kerja|prinsip kerja|proses|mengapa|sebab|akibat|mekanisme|hubungan|pengaruh/i;

/** Hitung menit total dari teks durasi bebas ("2 pertemuan × 45 menit (90 menit)", "2 JP", "90 menit"). undefined bila tak terbaca. */
export function parseMenit(durasi: string): number | undefined {
  const t = String(durasi || '').toLowerCase();
  const total = /\(\s*(?:[^)=]*=\s*)?(\d{1,3})\s*menit\s*\)/.exec(t);
  if (total) return Number(total[1]);
  const kali = /(\d{1,2})\s*(?:pertemuan|kali|x|×)\s*(\d{1,3})\s*menit/.exec(t);
  if (kali) return Number(kali[1]) * Number(kali[2]);
  const mnt = /(\d{1,3})\s*menit/.exec(t);
  if (mnt) return Number(mnt[1]);
  const jp = /(\d{1,2})\s*jp\b/.exec(t);
  if (jp) return Number(jp[1]) * 45;
  return undefined;
}

// ---------------------------------------------------------------------------
// Lapisan materi (8 lapisan pada rancangan 4.1). Dipilih, tidak dipaksakan semua.
// ---------------------------------------------------------------------------

export type LapisanMateriId = 'orientasi' | 'konsep-inti' | 'alasan-mekanisme' | 'contoh' | 'aplikasi' | 'miskonsepsi' | 'latihan-bertahap' | 'transfer';

export interface InfoLapisanMateri {
  id: LapisanMateriId;
  nama: string;
  pertanyaan: string;
  keluaran: string;
}

export const LAPISAN_MATERI: InfoLapisanMateri[] = [
  { id: 'orientasi', nama: 'Orientasi', pertanyaan: 'Mengapa topik ini dipelajari? Masalah apa yang akan dijawab?', keluaran: 'Pemantik, konteks, tujuan' },
  { id: 'konsep-inti', nama: 'Konsep inti', pertanyaan: 'Apa definisi, prinsip, istilah, atau ide utamanya?', keluaran: 'Penjelasan ringkas dan istilah kunci' },
  { id: 'alasan-mekanisme', nama: 'Alasan & mekanisme', pertanyaan: 'Mengapa hal itu terjadi? Bagaimana prosesnya?', keluaran: 'Hubungan sebab-akibat, proses, prinsip' },
  { id: 'contoh', nama: 'Contoh', pertanyaan: 'Seperti apa penerapannya dalam situasi nyata?', keluaran: 'Contoh terarah dan contoh tandingan' },
  { id: 'aplikasi', nama: 'Aplikasi', pertanyaan: 'Bagaimana peserta didik menggunakannya?', keluaran: 'Tugas, demonstrasi, prosedur, pemecahan masalah' },
  { id: 'miskonsepsi', nama: 'Miskonsepsi', pertanyaan: 'Kesalahan pemahaman apa yang umum terjadi?', keluaran: 'Kontra-contoh, klarifikasi, pertanyaan diagnostik' },
  { id: 'latihan-bertahap', nama: 'Latihan bertahap', pertanyaan: 'Bagaimana dukungan dikurangi secara bertahap?', keluaran: 'Worked example → latihan terbimbing → mandiri' },
  { id: 'transfer', nama: 'Transfer', pertanyaan: 'Bagaimana konsep dipakai pada situasi baru?', keluaran: 'Kasus baru, proyek, refleksi, tantangan' },
];

export interface KeputusanLapisan {
  id: LapisanMateriId;
  dipakai: boolean;
  alasan: string;
}

/** Pilih lapisan kedalaman. Setiap keputusan membawa alasan agar guru dapat menolak/menambah. Tidak memaksa semua lapisan. */
export function pilihLapisanMateri(data: PromptFormData): KeputusanLapisan[] {
  const menit = parseMenit(data.durasi);
  const pendek = menit !== undefined && menit < 45;
  const panjang = menit === undefined || menit >= 90;
  const jenjang = deteksiJenjang(data);
  const kel = kelompokMapel(data);
  const target = `${data.cpTpAtp || ''} ${data.indikatorBerhasil || ''} ${(data.petaKonsep?.tujuan || []).map((t) => `${t.pernyataan} ${t.tindakanTeramati}`).join(' ')}`;
  const adaMiskonsepsi = (data.petaKonsep?.konsep || []).some((k) => (k.miskonsepsi || []).length > 0);
  const tinggi = KATA_TINGGI.test(target);
  const praktik = KATA_PRAKTIK.test(target) || kel === 'teknik-vokasi';
  const mekanisme = KATA_MEKANISME.test(target) || kel === 'sains' || kel === 'teknik-vokasi';

  const k = (id: LapisanMateriId, dipakai: boolean, alasan: string): KeputusanLapisan => ({ id, dipakai, alasan });
  return [
    k('orientasi', true, 'Selalu dipakai: memberi alasan belajar dan mengaitkan konteks kelas.'),
    k('konsep-inti', true, 'Selalu dipakai: inti yang diukur oleh tujuan.'),
    k('alasan-mekanisme', mekanisme && !(pendek && !tinggi), mekanisme ? (pendek && !tinggi ? 'Waktu singkat: mekanisme cukup disebut di konsep inti.' : 'Tujuan/mapel menuntut penjelasan sebab-akibat atau cara kerja.') : 'Tujuan tidak meminta penjelasan mekanisme.'),
    k('contoh', true, 'Selalu dipakai: konsep perlu contoh nyata yang sesuai konteks kelas.'),
    k('aplikasi', praktik || tinggi || jenjang === 'SMK', praktik ? 'Tujuan/mapel bersifat praktik atau prosedural.' : tinggi ? 'Tujuan menuntut penerapan atau analisis.' : 'Tujuan belum menuntut penerapan; cukup contoh.'),
    k('miskonsepsi', adaMiskonsepsi || kel === 'sains' || kel === 'matematika', adaMiskonsepsi ? 'Peta konsep sudah mencatat miskonsepsi.' : kel === 'sains' || kel === 'matematika' ? 'Mapel ini rawan miskonsepsi yang perlu diuji diagnostik.' : 'Belum ada miskonsepsi dicatat; tambahkan bila diketahui guru.'),
    k('latihan-bertahap', !pendek, pendek ? 'Waktu sangat singkat: gunakan satu latihan cek pemahaman.' : 'Latihan dari contoh terselesaikan → terbimbing → mandiri.'),
    k('transfer', panjang && (tinggi || jenjang === 'SMA' || jenjang === 'SMK'), panjang && (tinggi || jenjang === 'SMA' || jenjang === 'SMK') ? 'Waktu dan tujuan memadai untuk kasus baru atau refleksi.' : 'Waktu/tujuan belum memadai; cukup refleksi singkat.'),
  ];
}

// ---------------------------------------------------------------------------
// Profil konteks
// ---------------------------------------------------------------------------

export interface ProfilKonteks {
  jenjang?: Jenjang;
  kelompok: KelompokMapel;
  strategi: StrategiMapel;
  dimensi: DimensiKonteks[];
  /** Asumsi yang dipakai karena data guru kosong. Harus tampak ke guru. */
  asumsi: string[];
  /** Dimensi penting yang benar-benar kosong (tidak ada fallback aman). */
  kosong: string[];
  lapisan: KeputusanLapisan[];
  menit?: number;
}

const isi = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export function bangunProfilKonteks(data: PromptFormData): ProfilKonteks {
  const jenjang = deteksiJenjang(data);
  const kelompok = kelompokMapel(data);
  const prof = jenjang ? PROFIL_JENJANG[jenjang] : undefined;
  const menit = parseMenit(data.durasi);
  const asumsi: string[] = []; const kosong: string[] = [];

  const ambil = (guru: string, cadangan: string | undefined, label: string): { nilai: string; sumber: SumberData } => {
    if (guru) return { nilai: guru, sumber: 'guru' };
    if (cadangan) { asumsi.push(`${label}: memakai profil umum ${jenjang}; "${cadangan}" bukan data kelas Anda.`); return { nilai: cadangan, sumber: 'fallback-jenjang' }; }
    kosong.push(label); return { nilai: '', sumber: 'kosong' };
  };

  const identitasNilai = [data.mataPelajaran, data.topikMateri, data.jenjangKelasFase, data.sekolahJurusanKelompok].map(isi).filter(Boolean).join(' · ');
  if (!isi(data.topikMateri)) kosong.push('Topik materi');
  if (!isi(data.jenjangKelasFase)) kosong.push('Jenjang/kelas/fase');

  const awal = ambil(isi(data.pengetahuanAwalSiswa), undefined, 'Pengetahuan awal peserta didik');
  const kendala = ambil(isi(data.karakterSiswaKendala), prof?.karakter, 'Karakter dan hambatan peserta didik');
  const lingkungan = ambil(isi(data.konteksDekatSiswa) || isi(data.konteksMasalah?.lingkunganPenerapan), prof ? `lingkungan umum jenjang ${prof.jenjang} (${prof.penerapan})` : undefined, 'Lingkungan belajar');
  const perangkat = (data.perangkat || []).length ? `${data.perangkat.join(', ')}; internet ${data.internet || 'tidak dinyatakan'}` : '';
  const sumberDaya = ambil(perangkat, undefined, 'Sumber daya (perangkat dan internet)');
  const target = ambil([isi(data.cpTpAtp), isi(data.indikatorBerhasil), isi(data.konteksMasalah?.produkBelajar)].filter(Boolean).join(' | '), undefined, 'Tujuan dan indikator keberhasilan');

  const lapisan = pilihLapisanMateri(data);
  const dimensi: DimensiKonteks[] = [
    { kunci: 'identitas', nama: 'Identitas pembelajaran', nilai: identitasNilai, sumber: identitasNilai ? 'guru' : 'kosong', dampak: 'Tingkat bahasa, kompleksitas, contoh, prasyarat' },
    { kunci: 'peserta-didik', nama: 'Peserta didik', nilai: [awal.nilai && `Pengetahuan awal: ${awal.nilai}`, kendala.nilai && `Karakter/hambatan: ${kendala.nilai}`].filter(Boolean).join('; '), sumber: awal.sumber === 'guru' || kendala.sumber === 'guru' ? 'guru' : kendala.sumber, dampak: 'Scaffolding, diferensiasi, tempo, dukungan' },
    { kunci: 'lingkungan', nama: 'Lingkungan', nilai: lingkungan.nilai, sumber: lingkungan.sumber, dampak: 'Pemilihan kasus yang dekat; tidak mengarang kondisi setempat' },
    { kunci: 'sumber-daya', nama: 'Sumber daya', nilai: sumberDaya.nilai, sumber: sumberDaya.sumber, dampak: 'Aktivitas realistis dan alternatif low-resource' },
    { kunci: 'target', nama: 'Target', nilai: target.nilai, sumber: target.sumber, dampak: 'Mengikat isi, aktivitas, dan asesmen' },
    { kunci: 'kedalaman', nama: 'Kedalaman', nilai: lapisan.filter((l) => l.dipakai).map((l) => LAPISAN_MATERI.find((x) => x.id === l.id)?.nama).join(', '), sumber: 'fallback-jenjang', dampak: 'Kedalaman penjelasan dan kompleksitas tugas' },
  ];
  if (menit === undefined && isi(data.durasi) === '') kosong.push('Durasi');
  return { jenjang, kelompok, strategi: STRATEGI_MAPEL[kelompok], dimensi, asumsi, kosong, lapisan, menit };
}

/** Aturan bahasa dan contoh per jenjang (hanya arahan gaya; tidak mengarang fakta). */
const ARAHAN_JENJANG: Record<Jenjang, string[]> = {
  SD: ['Gunakan pengalaman konkret, bahasa sederhana, dan aktivitas yang dapat diamati.', 'Representasi visual secukupnya; hindari istilah teknis yang tidak diperlukan.'],
  SMP: ['Tingkatkan abstraksi secara bertahap dengan hubungan sebab-akibat yang eksplisit.', 'Beri contoh dekat kehidupan murid sebelum istilah formal.'],
  SMA: ['Tingkatkan abstraksi, penalaran, argumentasi, dan analisis sumber sesuai tujuan.', 'Minta alasan dan bukti, bukan hanya jawaban.'],
  SMK: ['Hubungkan materi dengan prosedur kerja, alat, keselamatan (K3), standar mutu, layanan, atau masalah industri bila relevan dengan kompetensi.', 'Jangan mengarang kondisi industri, standar, atau fasilitas bengkel yang tidak disebut guru.'],
};

/** Blok teks untuk prompt: profil konteks, strategi mapel, kedalaman, dan aturan asumsi. Dipakai generatePromptInduk. */
export function barisProfilKonteksPrompt(data: PromptFormData): string[] {
  const p = bangunProfilKonteks(data);
  const out: string[] = [];
  out.push('*PROFIL KONTEKS DAN KEDALAMAN MATERI (Context Profile)*');
  out.push('- Prioritas data: (1) isian eksplisit guru, (2) profil umum jenjang sebagai cadangan, (3) tanda asumsi. Jangan menyimpulkan fasilitas, budaya sekolah, data lokal, atau kondisi industri tanpa sumber.');
  p.dimensi.forEach((d) => {
    const tag = d.sumber === 'guru' ? 'data guru' : d.sumber === 'fallback-jenjang' ? 'ASUMSI dari profil jenjang' : 'KOSONG';
    if (d.nilai || d.sumber === 'kosong') out.push(`- ${d.nama} [${tag}]: ${d.nilai || '(belum diisi; minta guru melengkapi atau berikan opsi yang dapat dipilih)'} — memengaruhi: ${d.dampak}.`);
  });
  if (p.kosong.length) out.push(`- Data penting belum tersedia: ${p.kosong.join('; ')}. Tandai bagian materi yang bergantung pada data ini sebagai asumsi.`);
  if (p.jenjang) ARAHAN_JENJANG[p.jenjang].forEach((a) => out.push(`- Arahan jenjang ${p.jenjang}: ${a}`));
  out.push(`- Strategi mata pelajaran (${p.strategi.nama}): ${p.strategi.pola.join(' → ')}.`);
  out.push('- Lapisan kedalaman yang dipilih (jangan memaksakan semua lapisan; kedalaman bukan berarti teks panjang):');
  p.lapisan.forEach((l) => {
    const info = LAPISAN_MATERI.find((x) => x.id === l.id);
    out.push(`  ${l.dipakai ? '[x]' : '[ ]'} ${info?.nama} — ${l.dipakai ? info?.pertanyaan : 'dilewati'} (${l.alasan})`);
  });
  out.push('- Bedakan fakta, prinsip, contoh, analogi, asumsi, dan opini. Angka, standar, dan spesifikasi teknis harus bersumber atau ditandai "perlu verifikasi guru".');
  out.push('- Konteks harus memengaruhi contoh, tugas, bahasa, media, dan asesmen di seluruh rangkaian slide, bukan hanya slide pertama.');
  return out;
}
