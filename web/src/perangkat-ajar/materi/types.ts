export type OutputFormatType = 'A' | 'B' | 'C' | 'D';

export type WorkModeType = 'rancangan dulu, tunggu persetujuan' | 'langsung jadi';

export type InternetCondition = 'stabil' | 'terbatas' | 'offline';

export type AssessmentType = 'diagnostik' | 'formatif' | 'sumatif';

export type SubmissionType = 'tidak dikirim' | 'dikirim ke guru lewat formulir' | 'lokal saja';

export interface AlurItem {
  id: string;
  label: string;
  enabled: boolean;
  customNote?: string;
}

// Bentuk soal kuis. Boleh dipilih lebih dari satu (disimpan sebagai array).
export type BentukSoalType =
  | 'pilihan ganda'
  | 'mcma'
  | 'pg_kompleks_kategori_3'
  | 'essay';

// Pengaturan permintaan pencarian media (gambar & video YouTube) oleh AI untuk satu target
export interface AiMediaTarget {
  gambar: boolean;
  video: boolean;
  maksGambar: number;
  maksVideo: number;
  kataKunci: string;
}

export interface AiMediaSettings {
  materi: AiMediaTarget;
  soal: AiMediaTarget;
}

export interface QuizSettings {
  web3formKey: string;
  submissionTarget: 'web3forms' | 'appscript' | 'both';
  appScriptUrl: string;
  sheetName: string;
  namaGuru: string;
  /** Jalur kumpul nilai tanpa server (opsional): nomor WhatsApp guru, tautan grup WhatsApp, email guru. */
  waGuru?: string;
  waGrup?: string;
  emailGuru?: string;
  bentukSoal: BentukSoalType[];
  hitungNilaiLangsung: boolean;
  timerDurasi: boolean;
  timerMenit: number;
  antiKopas: boolean;
  antiTranslate: boolean;
  antiScreenshot: boolean;
  singleSubmission: boolean;
  modeLatihanSetelahKirim: boolean;
  pantauWaktuBelajar: boolean;
  pantauKeluarTab: boolean;
  pantauLayarPenuh: boolean;
}


// ---------------------------------------------------------------------------
// Instructional Design Studio: konteks masalah, peta konsep, kedalaman materi
// ---------------------------------------------------------------------------

/** Jenis hubungan antarkonsep pada peta konsep. */
export type JenisRelasi = 'sebab-akibat' | 'bagian' | 'perbandingan' | 'pengembangan';

/** Tujuh lapisan kedalaman materi. */
export type LapisanId =
  | 'konteks'
  | 'pemantik'
  | 'konsep'
  | 'contoh'
  | 'analisis'
  | 'penerapan'
  | 'sintesis';

export interface RelasiKonsep {
  targetId: string;
  jenis: JenisRelasi;
}

/** Satu node peta konsep. Setiap node menjadi sumber pembentukan bagian materi dan slide. */
export interface SubKonsepPembelajaran {
  id: string;
  judul: string;
  deskripsi: string;
  indikator: string[];
  contoh: string[];
}

export interface KonsepPembelajaran {
  id: string;
  judul: string;
  deskripsi: string;
  /** Pengetahuan yang harus dikuasai sebelum konsep ini. */
  prasyarat: string[];
  /** ID konsep prasyarat; field teks di atas dipertahankan untuk kompatibilitas. */
  prasyaratIds: string[];
  subKonsep: string[];
  /** Subkonsep terstruktur; subKonsep teks dipertahankan untuk kompatibilitas lama. */
  subKonsepNodes?: SubKonsepPembelajaran[];
  relasi: RelasiKonsep[];
  /** Id tujuan pembelajaran (TujuanTerukur) yang dilayani konsep ini. */
  tujuanIds: string[];
  /** Bukti bahwa konsep sudah dikuasai. */
  indikator: string[];
  miskonsepsi: string[];
  contoh: string[];
  /** Penggunaan konsep dalam situasi nyata. */
  penerapan: string;
  /** Id slide yang mewakili konsep (diisi dari penyunting slide). */
  slideIds: string[];
}

export interface TujuanTerukur {
  id: string;
  pernyataan: string;
  /** Kata kerja operasional yang dapat diamati. */
  tindakanTeramati: string;
  kriteria: string[];
  /** Bukti belajar yang harus dihasilkan murid. */
  buktiBelajar: string;
  asesmenIds: string[];
}

export type StatusPersetujuan = 'draft' | 'review' | 'approved' | 'revision-required';

export interface ApprovalState {
  status: StatusPersetujuan;
  currentRevision: number;
  approvedRevision?: number;
  approvedAt?: string;
}

/** Konteks dan permasalahan nyata. Kolom konteks sendiri memakai konteksDekatSiswa (kompatibel dengan data lama). */
export interface LearningProgression {
  /** Kompetensi yang dibawa murid sebelum unit dimulai. */
  entryCompetency: string;
  /** Kompetensi inti yang harus berkembang pada unit ini. */
  targetCompetency: string;
  /** Bukti performa yang menunjukkan penguasaan. */
  performanceEvidence: string;
  /** Kesiapan untuk pembelajaran berikutnya. */
  nextLearningReadiness: string;
}

export interface KonteksMasalah {
  fenomena: string;
  masalah: string;
  relevansi: string;
  produkBelajar: string;
  subtopik: string;
  lingkunganPenerapan: string;
}

/** Satu baris alignment antara aktivitas kelas dan bukti belajar yang diharapkan. */
export interface PemetaanAktivitas {
  aktivitasId: string;
  tujuanIds: string[];
  konsepIds: string[];
  buktiBelajar: string;
  asesmen: string;
  alokasiMenit: number;
}

export interface SumberRujukan {
  id: string;
  judul: string;
  penulis: string;
  tahun: string;
  penerbit: string;
  url: string;
  jenis: 'buku' | 'jurnal' | 'dokumen-resmi' | 'situs';
  statusVerifikasi: 'belum-diverifikasi' | 'diperiksa-guru';
  catatan: string;
}

export interface PetaKonsep {
  masalahUtama: string;
  capaianAkhir: string;
  konsep: KonsepPembelajaran[];
  tujuan: TujuanTerukur[];
  /** Referensi yang menjadi landasan materi; status verifikasi dicatat, bukan diasumsikan benar. */
  sumberRujukan?: SumberRujukan[];
  /** Guru menyatakan struktur sudah diperiksa. AI tidak boleh membuat slide sebelum ini benar. */
  disetujui: boolean;
  /** Status berbasis revisi; disetujui tetap dipakai untuk data lama. */
  approval?: ApprovalState;
}

export interface KedalamanMateri {
  /** Lapisan yang dipakai. Kosong = semua lapisan. */
  aktif: LapisanId[];
}


/** Metadata pemetaan satu butir asesmen ke kompetensi yang benar-benar diukurnya. */
export interface ButirAsesmen {
  id: string;
  pertanyaan: string;
  jenis: 'pilihan-ganda' | 'pilihan-ganda-kompleks' | 'benar-salah' | 'isian' | 'uraian' | 'praktik';
  conceptIds: string[];
  objectiveIds: string[];
  levelKognitif: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6' | 'psikomotor';
  kesulitan: 'mudah' | 'sedang' | 'sulit';
  kunciAtauKriteria: string;
  pembahasan: string;
  miskonsepsiIds?: string[];
}

export interface PromptFormData {
  // 1. IDENTITAS
  mataPelajaran: string;
  topikMateri: string;
  jenjangKelasFase: string;
  sekolahJurusanKelompok: string;
  durasi: string;
  bahasaSlide: string;
  bahasaInstruksiSiswa: string;

  // 2. TUJUAN
  cpTpAtp: string;
  indikatorBerhasil: string;
  pengetahuanAwalSiswa: string;
  pendekatan: string;
  /** Teks Tujuan & Alur Pembelajaran untuk slide pembuka (wajib). Kosong = diturunkan dari CP/TP/ATP. */
  tujuanAlurSlide: string;

  // 3. KONDISI KELAS
  perangkat: string[];
  internet: InternetCondition;
  karakterSiswaKendala: string;
  konteksDekatSiswa: string;
  /** Fenomena, masalah, relevansi, produk belajar (opsional; data lama tidak memilikinya). */
  konteksMasalah?: KonteksMasalah;
  /** Jalur kompetensi agar unit tidak berdiri sendiri dan capaian dapat diverifikasi. */
  learningProgression?: LearningProgression;

  // 3b. PETA KONSEP & KEDALAMAN (opsional; data lama tetap valid)
  petaKonsep?: PetaKonsep;
  kedalaman?: KedalamanMateri;

  // 4. ALUR
  alurList: AlurItem[];

  // 5. MENU AKTIVITAS
  aktivitasTerpilih: string[];
  /** Pemetaan eksplisit aktivitas -> tujuan -> konsep -> bukti -> asesmen. */
  pemetaanAktivitas?: PemetaanAktivitas[];
  /** Pemetaan instrumen nyata ke tujuan dan konsep; opsional untuk kompatibilitas proyek lama. */
  butirAsesmen?: ButirAsesmen[];
  gameExternalUrl: string;

  // 6. ASESMEN
  jenisAsesmen: AssessmentType;
  skemaSkor: string;
  hasilAsesmen: SubmissionType;
  quizSettings: QuizSettings;

  // 7. FORMAT KELUARAN
  formatKeluaran: OutputFormatType;
  modeKerja: WorkModeType;
  jumlahSlide: string;

  // 8. GAYA VISUAL & LAMPIRAN MEDIA SEKOLAH
  temaVisual: string;
  paletFont: string;
  efekSlide: string;
  logoGambar: string;
  htmlLogoSekolah: string;
  htmlBackgroundSekolah: string;
  emojiIkon: 'ya' | 'tidak';

  // LAMPIRAN MEDIA HTML MATERI & SOAL
  htmlMediaMateri: string;
  htmlMediaSoal: string;

  // PENCARIAN MEDIA OLEH AI (gambar & embed YouTube dari internet)
  aiMedia: AiMediaSettings;

  // 9. CATATAN KHUSUS
  catatanKhusus: string;
}

export interface PresetTemplate {
  id: string;
  nama: string;
  tag: string;
  deskripsi: string;
  data: Partial<PromptFormData>;
}
