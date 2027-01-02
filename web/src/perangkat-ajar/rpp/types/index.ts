export interface ExcelRawRow {
  kunci?: string;
  no?: number | string;
  elemen: string;
  capaianPembelajaran: string;
  materi: string;
  jp?: number | string;
  fase?: string;
  kelas?: string;
  semester?: string;
  lintasDisiplin?: string;
  /** Opsional (format ATP): TP bernomor. Bila diisi, dipakai langsung sebagai butir ATP. */
  tujuanPembelajaran?: string;
  /** Opsional (format ATP): tahapan alur, mis. "Tahap 1 (30 menit): ...". */
  alurPembelajaran?: string;
}

/**
 * Format Excel RPP Terintegrasi dengan seluruh kolom yang disesuaikan
 * agar terhubung langsung dengan CP, ATP, materi, metode, sintaks dan asesmen
 */
export interface ExcelRppRawRow {
  kunci?: string;
  no?: number | string;
  elemen: string;
  capaianPembelajaran: string;
  tujuanPembelajaran: string; // ATP / TP
  alurPembelajaran?: string; // Urutan logis / tahapan alur ATP
  materi: string; // Lingkup materi pokok
  jp?: number | string; // Alokasi waktu (JP)
  fase?: string;
  kelas?: string;
  semester?: string;
  lintasDisiplin?: string;
  kesiapanPesertaDidik?: string; // Minat, cara belajar, latar belakang
  karakteristikMateri?: string; // Deskripsi & sifat materi (konseptual & aplikatif)
  profilLulusan?: string; // Dimensi profil pelajar pancasila / profil lulusan
  metodePembelajaran?: string; // Model/metode (PBL, PjBL, Inquiry, dll.)
  kemitraan?: string; // Mitra industri & Orang Tua
  lingkunganBelajar?: string; // Lingkungan belajar: ruang fisik & ruang virtual
  lingkunganDigital?: string; // Pemanfaatan digital: alat/aplikasi yang dipakai guru & murid
  sintaksPendahuluan?: string; // Kegiatan Awal (Mindful Learning): satu langkah per baris, atau bernomor 1. 2. 3.
  sintaksInti1?: string; // Kegiatan Inti 1 (Memahami & Eksplorasi - Meaningful)
  sintaksInti2?: string; // Kegiatan Inti 2 (Aplikasi & Refleksi - Joyful)
  sintaksInti3?: string;
  salingMemuliakan?: string;
  suasanaBelajar?: string;
  peranGuru?: string;
  pemanfaatanNondigital?: string;
  kaitanPkl?: string;
  keselarasanAsesmen?: string;
  sintaksPenutup?: string; // Kegiatan Penutup (Refleksi 3-2-1 & Kaizen)
  asesmenAwal?: string; // Asesmen Awal / Diagnostik
  asesmenProses?: string; // Asesmen Proses / Formatif (Diskusi, Presentasi, Unjuk Kerja)
  asesmenAkhir?: string; // Asesmen Akhir / Sumatif (LKPD, Proyek, Uji Teori/Praktik)
  pengayaanRemedial?: string; // Program pengayaan dan bimbingan remedial
  tabelEksplorasi?: string; // Format teks tabel eksplorasi pengamatan dalam RPP (diubah via Excel / manual)
  tautanMateri?: string; // Link bahan ajar yang bisa dibuka via hyperlink di PDF
  embedMateri?: string; // Kode embed HTML / script bahan ajar multimedia
  tautanLkpd?: string; // Link LKPD yang bisa dibuka via hyperlink di PDF
  embedLkpd?: string; // Kode embed HTML / iframe LKPD interaktif
  embedRubrik?: string; // Kode embed rubrik penilaian
  jenisKegiatan?: string; // Jenis kegiatan belajar, satu per baris (mis. Diskusi kelompok: ...)
  soalLatihan?: string; // Soal latihan, satu per baris: pilihan ganda "Soal | A. .. | B. .. | Kunci: B" atau uraian "Soal => pedoman"
  pendekatanBahasa?: string; // Pendekatan pembelajaran bahasa (mis. Genre-Based Approach, CLT, TBLT), dipisah koma
  bentukRefleksi?: string; // Bentuk refleksi murid dan guru, satu per baris: "Nama: cara pelaksanaan"
  rubrikPenilaian?: string; // Rubrik penilaian, satu rubrik per baris: "Nama :: Aspek | Skor 4 | Skor 3 | Skor 2 | Skor 1 ; Aspek ..."
  deskripsiPembelajaran?: string; // Gambaran pembelajaran yang diinginkan guru
  kondisiKelas?: string; // Kondisi kelas: jumlah murid, kemampuan, kebiasaan belajar
  saranaPrasarana?: string; // Lingkungan sekolah, sarana dan prasarana yang tersedia
  apersepsiPemantik?: string; // Apersepsi dan pertanyaan pemantik, satu butir per baris. Tampil di Kegiatan Awal RPP dan slide HTML materi
  materiLampiran?: string; // Materi ajar ringkas, satu butir per baris ("Judul: uraian"). Tampil di Lampiran 1 RPP dan slide HTML materi
  lkpdIsi?: string; // Isi LKPD (Judul, Tujuan, Petunjuk, Alat dan Bahan, Langkah Kerja, Tabel Pengamatan, Tugas, Refleksi). Dicetak di Lampiran 2 RPP; lihat materi/utils/lkpd.ts
}

export interface ParsedExcelResult {
  fileType: 'cp' | 'rpp' | 'atp';
  cpRows: ExcelRawRow[];
  atpRows?: ExcelRawRow[];
  rppRows?: ExcelRppRawRow[];
  detectedSubject?: string;
  detectedClass?: string;
  detectedPhase?: string;
  detectedCategory?: 'kejuruan' | 'umum';
  detectedSemester?: string;
  detectedJenjang?: 'SD' | 'SMP' | 'SMA' | 'SMK';
}

export interface SchoolIdentity {
  /** Jenjang satuan pendidikan. Kosong pada data lama; lihat getJenjang() di utils/jenjang.ts. */
  jenjang?: 'SD' | 'SMP' | 'SMA' | 'SMK';
  schoolName: string;
  kabupaten: string;
  provinsi: string;
  majelisLine1: string;
  majelisLine2: string;
  statusAkreditasi: string;
  alamatLengkap: string;
  email: string;
  website: string;
  kodePos: string;
  telepon: string;
  fax: string;
  kategoriMapel?: 'kejuruan' | 'umum'; // Kejuruan (Produktif) vs Normatif-Adaptif (Umum)
  programKeahlian: string;
  konsentrasiKeahlian: string;
  mataPelajaran: string;
  fase: string; // 'A' sampai 'F'
  kelas: string; // 'I' sampai 'XII' (angka romawi)
  semester: string; // '1 (Ganjil)' | '2 (Genap)'
  tahunPelajaran: string;
  alokasiWaktuTotal: string;
  namaGuru: string;
  nipGuru: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  /** Jenis nomor induk yang dicetak di samping nomor guru / kepala sekolah. */
  jenisIdGuru?: 'NBM' | 'NIP';
  jenisIdKepalaSekolah?: 'NBM' | 'NIP';
  tanggalPenyusunan: string;
  /** Tempat penyusunan pada tanda tangan (mis. "Batang"). Kosong = tidak dicetak. */
  tempatPenyusunan?: string;
  /** Cetak tanpa kop surat (logo, nama sekolah, alamat, dan garis ganda kop). */
  tanpaKop?: boolean;
  /** Alamat gambar logo sekolah (URL atau data URI) untuk kop & watermark. Kosong = tanpa logo. */
  logoSekolah?: string;
  /** Asal logo yang dipilih pengguna. */
  logoSumber?: 'bawaan' | 'unggah' | 'url';
  /** Teks URL / kode embed yang diketik pengguna, disimpan agar bisa diedit lagi. */
  logoKode?: string;
}

export interface AlurTujuanPembelajaranItem {
  id: string;
  kodeTp: string;
  elemen: string;
  capaianPembelajaran: string;
  lingkupMateri: string;
  kompetensi: string[];
  tujuanPembelajaran: string; // [Kompetensi + Konten + Keterampilan Berpikir]
  alurTujuanPembelajaran: string; // Urutan logis pembelajaran dalam fase
  profilPelajarPancasila: string[];
  alokasiWaktuJp: number;
  asesmenRencana: {
    diagnostik: string;
    formatif: string;
    sumatif: string;
  };
}

export interface DeepLearningPillars {
  mindfulLearning: {
    definisi: string;
    aktivitas: string[];
    pemicuNalarKritis: string[];
  };
  meaningfulLearning: {
    definisi: string;
    aktivitas?: string[];
    koneksiIndustri: string[];
    aplikasiDuniaNyata: string[];
  };
  joyfulLearning: {
    definisi: string;
    aktivitas?: string[];
    metodeInteraktif: string[];
    eksplorasiMenyenangkan: string[];
  };
}

export interface PertemuanPembelajaran {
  pertemuanKe: number;
  alokasiWaktu: string;
  topikFokus: string;
  pendahuluan: {
    durasi: string;
    kegiatan: string[];
    mindfulActivity: string;
  };
  kegiatanInti: {
    durasi: string;
    sintaksModel: string;
    kegiatan: string[];
    meaningfulActivity: string;
    joyfulActivity: string;
  };
  penutup: {
    durasi: string;
    kegiatan: string[];
    refleksiKaizen: string;
    refleksi321: {
      tigaHalDikuasai: string;
      duaHalDitingkatkan: string;
      satuStrategiPerbaikan: string;
    };
  };
}

export interface AsesmenFormatifRubrik {
  indikator: string;
  skor1: string; // Perlu Bimbingan (0-60)
  skor2: string; // Cukup (61-75)
  skor3: string; // Baik (76-88)
  skor4: string; // Sangat Baik (89-100)
}

/**
 * Format RPP Pendekatan Deep Learning lengkap sesuai dokumen PDF resmi
 */
export interface ModulAjarData {
  kunci?: string;
  id: string;
  nomorModul: number;
  judulMateri: string;
  elemenTerkait: string;
  alokasiWaktuMateri: string;
  identity: SchoolIdentity;
  // Format RPP Deep Learning
  rppFormat: {
    // A. Identitas
    identitasTabel: {
      mataPelajaran: string;
      kelas: string;
      semesterTahunPelajaran: string;
      lingkupMateri: string;
      waktuJp: string;
    };
    // B. Perencanaan Pembelajaran Mendalam
    perencanaanMendalam: {
      // 1. Identifikasi
      identifikasi: {
        kesiapanPesertaDidik: {
          minat: string;
          caraBelajar: string;
          lingkunganTempatTinggal: string;
        };
        karakteristikMateri: {
          deskripsiMateri: string;
          poinKarakteristik: string[];
          sifatMateri: {
            konseptualDanAplikatif: string;
            kemampuanBerpikirIlmiah: string;
          };
        };
        dimensiProfilLulusan: {
          keimananKetakwaan: boolean;
          kesehatan: boolean;
          kemandirian: boolean;
          bernalarKritis: boolean;
          kolaborasi: boolean;
          komunikasi: boolean;
          kreativitas: boolean;
          kewargaan: boolean;
        };
      };
      // 2. Desain Pembelajaran
      desainPembelajaran: {
        capaianPembelajaran: string;
        lintasDisiplinIlmu: string;
        tujuanPembelajaran: string[];
        topikKontekstual: string[];
        kerangkaPembelajaran: {
          praktikPedagogik: {
            pbl: string;
            pjbl: string;
          };
          kemitraanPembelajaran: {
            mitraIndustri: { nama: string; peran: string[]; terkaitPbl: string };
            orangTuaWali: { peran: string[]; terkaitMetode: string };
            rekanGuru?: string;
          };
          lingkunganBelajar: {
            ruangFisik: string[];
            ruangVirtual: string[];
            budayaBelajar: string[];
            penerapanNyataBudaya: {
              ruangFisik: string;
              ruangVirtual: string;
              budayaBelajar: string;
            };
          };
          pemanfaatanDigital: string[];
        };
      };
    };
    // 3. Pengalaman Belajar (Langkah Pembelajaran)
    pengalamanBelajar: {
      // Kegiatan Awal (berkesadaran-bermakna): daftar langkah bernomor, satu elemen = satu langkah
      kegiatanAwal: {
        langkah: string[];
      };
      kegiatanInti: {
        memahamiBermaknaMenggembirakan: {
          instruksiGuru: string;
          tabelEksplorasi?: {
            judul: string;
            kolom: [string, string];
            data: [string, string][];
          };
          rangkumanTemuan: string[];
        };
        merefleksiBerkesadaranBermakna: {
          instruksiAplikasi: string;
          penguatanKonsep: string;
        };
        merefleksi?: string;
      };
      kegiatanPenutup: {
        refleksiIndividu321: {
          tigaHalPenting: string;
          duaPertanyaan: string;
          satuHalMenarik: string;
        };
        kesimpulanDanPenguatan: string;
        tindakLanjut: string;
      };
    };
    // 4. Asesmen
    asesmen: {
      ringkasan: {
        asesmenAwal: string;
        asesmenProses: string;
        asesmenAkhir: string;
      };
      asesmenAwalInstrumen: {
        tujuan: string;
        daftarPertanyaan: { no: number; pertanyaan: string }[];
        tujuanEvaluasi: string;
      };
      asesmenProsesDetail: {
        diskusi: string;
        presentasi: string;
        unjukKerja: string;
      };
      asesmenSumatifDetail: {
        pengantar: string;
        sikapSpiritual: { teknik: string; instrumen: string; indikator: string[] };
        sikapSosial: { teknik: string; instrumen: string; indikator: string[] };
        pengetahuanKelompok: {
          aspek: string[];
          pedomanSkor: { skor: number; predikat: string; kriteria: string }[];
          rumus: string;
        };
        penilaianKeterampilan: {
          aspek: string[];
          pedomanSkor: { skor: number; predikat: string; kriteria: string }[];
          rumus: string;
        };
        hasilKerjaKelompok: {
          aspek: string[];
          pedomanSkor: { skor: number; predikat: string; kriteria: string }[];
          rumus: string;
        };
        /** Lama (tidak dipakai lagi): rubrik bawaan dihapus. Rubrik kini hanya dari kolom Excel / editor (rppFormat.rubrikPenilaian). */
        rubrikPenilaianSikapObservasi?: {
          kriteria: string;
          sangatBaik: string;
          baik: string;
          cukup: string;
          perluDikembangkan: string;
        }[];
      };
    };
    /** Jenis kegiatan dan soal latihan dari kolom Excel (teks mentah; lihat materi/utils/soalLatihan.ts). */
    jenisKegiatan?: string;
    soalLatihan?: string;
    /** Masukan guru dari kolom Excel (teks mentah; lihat materi/utils/rubrikRefleksi.ts). */
    pendekatanBahasa?: string;
    bentukRefleksi?: string;
    rubrikPenilaian?: string;
    deskripsiPembelajaran?: string;
    kondisiKelas?: string;
    saranaPrasarana?: string;
    salingMemuliakan?: string;
    suasanaBelajar?: string;
    peranGuru?: string;
    pemanfaatanNondigital?: string;
    kaitanPkl?: string;
    keselarasanAsesmen?: string;
    /** Apersepsi dan pertanyaan pemantik (teks mentah, satu butir per baris; lihat materi/utils/apersepsiMateri.ts). */
    apersepsiPemantik?: string;
    /** Materi lampiran (teks mentah, satu butir per baris). Dicetak di Lampiran 1 dan jadi slide Materi di HTML. */
    materiLampiran?: string;
    /** Isi LKPD (teks mentah berjudul bagian; lihat materi/utils/lkpd.ts). Dicetak di Lampiran 2. */
    lkpdIsi?: string;
    // F. Pengayaan dan Remedial
    pengayaanDanRemedial: {
      pengayaan: string;
      remedial: string;
    };
    // G. Refleksi Guru dan Murid
    refleksiGuruDanPesertaDidik: {
      refleksiGuru: { no: number; aspek: string; refleksi: string }[];
      refleksiPesertaDidik: {
        pertanyaanJurnal: string[];
        angketEmoticon: { no: number; kompetensi: string }[];
      };
      hasilTindakLanjut: string[];
    };
    // Lampiran-Lampiran
    lampiran: {
      lkpd: {
        nomor: string;
        judul: string;
        tautan?: string;
        embedCode?: string;
        rangkumanHasilDiskusi?: string;
        pertanyaanDiskusi?: { no: number; pertanyaan: string }[];
        soalAnalisisKontekstual?: string[];
      };
      bahanBacaan: {
        judul: string;
        tautan?: string;
        embedCode?: string;
        pengantarFungsi?: string;
        analogiIlustrasi?: string;
        pembahasan1?: { judul: string; uraian: string };
        pembahasan2?: { judul: string; uraian: string };
        pertanyaanUji?: string[];
      };
      /** Lama (tidak dipakai lagi): rubrik bawaan dihapus; Lampiran 3 memakai rppFormat.rubrikPenilaian. */
      rubrikObservasiKelompok?: {
        no: number;
        aspek: string;
        kriteria: string[];
        embedCode?: string;
      }[];
      /** HTML Lampiran 3 (boleh memuat gambar bertautan Google Drive); tampil langsung di bawah tabel rubrik. */
      embedCodeRubrik?: string;
      /** Gambar / thumbnail video yang diunggah manual, ditampilkan di bawah Lampiran 1-3. */
      media?: LampiranMedia[];
      rekapNilaiSiswaContoh: {
        no: number;
        nama: string;
        keaktifan: number;
        kerjasama: number;
        tanggungJawab: number;
        disiplin: number;
        ketuntasan: number;
        totalSkor: number;
        nilaiAkhir: number;
      }[];
    };
  };
  // Fallbacks for older compatibility
  informasiUmum?: any;
  komponenInti?: any;
  lampiran?: any;
}

export interface GeneratedPerangkatAjar {
  identity: SchoolIdentity;
  atpList: AlurTujuanPembelajaranItem[];
  modulAjarList: ModulAjarData[];
  createdAt: string;
}

/** Gambar atau thumbnail video yang diunggah manual untuk Lampiran RPP. */
export interface LampiranMedia {
  id: string;
  /** Lampiran tujuan: materi = Lampiran 1, lkpd = Lampiran 2, rubrik = Lampiran 3. */
  target: 'materi' | 'lkpd' | 'rubrik';
  jenis: 'gambar' | 'video' | 'tautan';
  /** Gambar yang sudah dikompres (data URL). Untuk video, ini adalah thumbnail. Kosong bila gambar memakai `url`. */
  dataUrl: string;
  /** Gambar dari tautan (mis. Google Drive yang dibagikan "Siapa saja yang memiliki link"). Dipakai bila dataUrl kosong. */
  url?: string;
  keterangan: string;
  /** Tautan video (dicetak di bawah thumbnail) atau tautan web/blog (jenis tautan, tanpa gambar). */
  tautan?: string;
}
