/**
 * Instructional Design Studio: logika murni (tanpa React) untuk konteks masalah, peta konsep,
 * tujuh lapisan kedalaman materi, profil jenjang, validasi kualitas, dan ekspor/impor JSON.
 * Semua field baru bersifat opsional, sehingga proyek dan materi lama tetap valid.
 */
import type {
  ButirAsesmen,
  SumberRujukan,
  KedalamanMateri,
  KonsepPembelajaran,
  KonteksMasalah,
  LapisanId,
  PetaKonsep,
  PromptFormData,
  TujuanTerukur,
} from '../types';

// ---------------------------------------------------------------------------
// Tujuh lapisan kedalaman materi
// ---------------------------------------------------------------------------

export interface InfoLapisan {
  id: LapisanId;
  nama: string;
  fungsi: string;
  /** Representasi di slide (hubungan peta konsep dan slide). */
  wujudSlide: string;
}

export const LAPISAN: InfoLapisan[] = [
  { id: 'konteks', nama: 'Konteks dan fenomena', fungsi: 'Situasi nyata, peristiwa, objek, atau persoalan yang menjadi alasan mempelajari materi.', wujudSlide: 'Foto, video, ilustrasi, atau kasus nyata.' },
  { id: 'pemantik', nama: 'Pertanyaan pemantik', fungsi: 'Pertanyaan yang memancing rasa ingin tahu dan mengaktifkan pengetahuan awal.', wujudSlide: 'Pertanyaan terbuka dan polling singkat.' },
  { id: 'konsep', nama: 'Konsep dan prinsip', fungsi: 'Konsep inti, istilah, fakta, prinsip, rumus, dan hubungan antarkonsep.', wujudSlide: 'Penjelasan, diagram, dan visualisasi; satu konsep utama per kartu.' },
  { id: 'contoh', nama: 'Contoh konkret dan pemodelan', fungsi: 'Contoh pengerjaan, demonstrasi, atau penyelesaian kasus secara bertahap.', wujudSlide: 'Demonstrasi dan contoh penyelesaian langkah demi langkah.' },
  { id: 'analisis', nama: 'Analisis dan latihan terbimbing', fungsi: 'Murid mengidentifikasi masalah, menghubungkan konsep, dan mencoba dengan bantuan.', wujudSlide: 'Studi kasus, bagan sebab-akibat, dan latihan dengan umpan balik.' },
  { id: 'penerapan', nama: 'Penerapan mandiri', fungsi: 'Murid mengerjakan kasus, praktik, proyek, atau tugas sesuai jenjang.', wujudSlide: 'Simulasi, tugas praktik, atau tantangan.' },
  { id: 'sintesis', nama: 'Sintesis dan refleksi', fungsi: 'Murid menyimpulkan hubungan antarkonsep dan menunjukkan bukti penguasaan.', wujudSlide: 'Rangkuman visual dan pertanyaan refleksi.' },
];

export const SEMUA_LAPISAN: LapisanId[] = LAPISAN.map((l) => l.id);

export const lapisanAktif = (k?: KedalamanMateri): LapisanId[] =>
  k && Array.isArray(k.aktif) && k.aktif.length > 0 ? SEMUA_LAPISAN.filter((id) => k.aktif.includes(id)) : SEMUA_LAPISAN;

// ---------------------------------------------------------------------------
// Profil jenjang: kedalaman, bahasa, dan bentuk penerapan
// ---------------------------------------------------------------------------

export type Jenjang = 'SD' | 'SMP' | 'SMA' | 'SMK';

export interface ProfilJenjang {
  jenjang: Jenjang;
  karakter: string;
  penerapan: string;
  contohEnergi: string;
}

export const PROFIL_JENJANG: Record<Jenjang, ProfilJenjang> = {
  SD: {
    jenjang: 'SD',
    karakter: 'konkret, visual, berangkat dari pengalaman sehari-hari; kalimat pendek dan kosakata sederhana',
    penerapan: 'mengamati, mengelompokkan, mencoba',
    contohEnergi: 'mengidentifikasi perubahan energi pada kipas angin',
  },
  SMP: {
    jenjang: 'SMP',
    karakter: 'konseptual awal dengan hubungan sebab-akibat yang eksplisit',
    penerapan: 'eksperimen, perbandingan, pemecahan masalah',
    contohEnergi: 'menjelaskan perubahan energi listrik menjadi energi gerak',
  },
  SMA: {
    jenjang: 'SMA',
    karakter: 'analitis, abstrak, dan argumentatif; menuntut penalaran dan bukti',
    penerapan: 'analisis data, penelitian, argumentasi',
    contohEnergi: 'menganalisis hubungan energi, daya, dan efisiensi',
  },
  SMK: {
    jenjang: 'SMK',
    karakter: 'kompetensi teknis dan prosedural, selaras standar kerja dan keselamatan (K3)',
    penerapan: 'demonstrasi, praktik, job sheet, produk kerja',
    contohEnergi: 'mengukur konsumsi daya dan memeriksa instalasi sesuai prosedur keselamatan',
  },
};

/** Tebak jenjang dari isian identitas. Kembali undefined jika tidak ada petunjuk. */
export function deteksiJenjang(data: Pick<PromptFormData, 'jenjangKelasFase' | 'sekolahJurusanKelompok'>): Jenjang | undefined {
  const t = `${data.jenjangKelasFase || ''} ${data.sekolahJurusanKelompok || ''}`.toLowerCase();
  if (/\bsmk\b|\bmak\b|vokasi|kejuruan/.test(t)) return 'SMK';
  if (/\bsma\b|\bma\b|madrasah aliyah/.test(t)) return 'SMA';
  if (/\bsmp\b|\bmts\b|madrasah tsanawiyah/.test(t)) return 'SMP';
  if (/\bsd\b|\bmi\b|madrasah ibtidaiyah/.test(t)) return 'SD';
  if (/fase\s*[abc]\b/.test(t)) return 'SD';
  if (/fase\s*d\b/.test(t)) return 'SMP';
  if (/fase\s*e\b/.test(t)) return /\bsmk\b|\bmak\b|vokasi|kejuruan/.test(t) ? 'SMK' : 'SMA';
  if (/fase\s*f\b/.test(t)) return /\bsmk\b|\bmak\b|vokasi|kejuruan/.test(t) ? 'SMK' : 'SMA';
  return undefined;
}

// ---------------------------------------------------------------------------
// Pembuat objek kosong dan normalisasi
// ---------------------------------------------------------------------------

let urut = 0;
const idBaru = (awalan: string) => `${awalan}${Date.now().toString(36)}${(urut++).toString(36)}`;

export const konteksKosong = (): KonteksMasalah => ({
  fenomena: '',
  masalah: '',
  relevansi: '',
  produkBelajar: '',
  subtopik: '',
  lingkunganPenerapan: '',
});

export const konsepBaru = (judul = ''): KonsepPembelajaran => ({
  id: idBaru('k'),
  judul,
  deskripsi: '',
  prasyarat: [],
  prasyaratIds: [],
  subKonsep: [],
  subKonsepNodes: [],
  relasi: [],
  tujuanIds: [],
  indikator: [],
  miskonsepsi: [],
  contoh: [],
  penerapan: '',
  slideIds: [],
});

export const tujuanBaru = (pernyataan = ''): TujuanTerukur => ({
  id: idBaru('t'),
  pernyataan,
  tindakanTeramati: '',
  kriteria: [],
  buktiBelajar: '',
  asesmenIds: [],
});

export const petaKosong = (): PetaKonsep => ({
  masalahUtama: '',
  capaianAkhir: '',
  konsep: [],
  tujuan: [],
  disetujui: false,
  approval: { status: 'draft', currentRevision: 1 },
});

const teks = (v: unknown): string => (typeof v === 'string' ? v : '');
const daftar = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Rapikan objek dari penyimpanan atau impor JSON: tipe yang salah dibuang, field yang hilang diisi bawaan. */
export function normalisasiPeta(raw: unknown): PetaKonsep {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const konsepRaw = Array.isArray(r.konsep) ? r.konsep : [];
  const tujuanRaw = Array.isArray(r.tujuan) ? r.tujuan : [];
  const konsep: KonsepPembelajaran[] = konsepRaw
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const k = x as Record<string, unknown>;
      const base = konsepBaru(teks(k.judul));
      return {
        ...base,
        id: teks(k.id) || base.id,
        deskripsi: teks(k.deskripsi),
        prasyarat: daftar(k.prasyarat),
        prasyaratIds: daftar(k.prasyaratIds),
        subKonsep: daftar(k.subKonsep),
        subKonsepNodes: (Array.isArray(k.subKonsepNodes) ? k.subKonsepNodes : []).filter(x => x && typeof x === 'object').slice(0, 100).map(x => { const n=x as Record<string, unknown>; return { id: teks(n.id) || idBaru('sub'), judul: teks(n.judul).slice(0, 300), deskripsi: teks(n.deskripsi).slice(0, 2000), indikator: daftar(n.indikator).slice(0, 30), contoh: daftar(n.contoh).slice(0, 30) }; }),
        relasi: (Array.isArray(k.relasi) ? k.relasi : [])
          .filter((y) => y && typeof y === 'object')
          .map((y) => y as Record<string, unknown>)
          .filter((y) => teks(y.targetId))
          .map((y) => ({
            targetId: teks(y.targetId),
            jenis: (['sebab-akibat', 'bagian', 'perbandingan', 'pengembangan'].includes(teks(y.jenis)) ? teks(y.jenis) : 'pengembangan') as KonsepPembelajaran['relasi'][number]['jenis'],
          })),
        tujuanIds: daftar(k.tujuanIds),
        indikator: daftar(k.indikator),
        miskonsepsi: daftar(k.miskonsepsi),
        contoh: daftar(k.contoh),
        penerapan: teks(k.penerapan),
        slideIds: daftar(k.slideIds),
      };
    });
  const tujuan: TujuanTerukur[] = tujuanRaw
    .filter((x) => x && typeof x === 'object')
    .map((x) => {
      const t = x as Record<string, unknown>;
      const base = tujuanBaru(teks(t.pernyataan));
      return {
        ...base,
        id: teks(t.id) || base.id,
        tindakanTeramati: teks(t.tindakanTeramati),
        kriteria: daftar(t.kriteria),
        buktiBelajar: teks(t.buktiBelajar),
        asesmenIds: daftar(t.asesmenIds),
      };
    });
  const ids = new Set(konsep.map((k) => k.id));
  const byTitle = new Map(konsep.map((k) => [k.judul.trim().toLowerCase(), k.id]));
  const konsepMigrasi = konsep.map((k) => ({
    ...k,
    prasyaratIds: Array.from(new Set([
      ...k.prasyaratIds.filter((id) => ids.has(id)),
      ...k.prasyarat.map((nama) => byTitle.get(nama.trim().toLowerCase())).filter((id): id is string => !!id),
    ])),
  }));
  const a = r.approval && typeof r.approval === 'object' ? r.approval as Record<string, unknown> : {};
  const revisi = typeof a.currentRevision === 'number' ? Math.max(1, Math.floor(a.currentRevision)) : 1;
  const hasApproval = !!(r.approval && typeof r.approval === 'object');
  const legacy = !hasApproval && r.disetujui === true;
  const status = legacy ? 'approved' : (['draft', 'review', 'approved', 'revision-required'].includes(teks(a.status)) ? teks(a.status) : 'draft');
  return {
    masalahUtama: teks(r.masalahUtama), capaianAkhir: teks(r.capaianAkhir), konsep: konsepMigrasi, tujuan,
    sumberRujukan: (Array.isArray(r.sumberRujukan) ? r.sumberRujukan : []).filter(x => x && typeof x === 'object').slice(0, 100).map(x => { const v=x as Record<string, unknown>; return { id: teks(v.id) || idBaru('src'), judul: teks(v.judul).slice(0, 500), penulis: teks(v.penulis).slice(0, 300), tahun: teks(v.tahun).slice(0, 20), penerbit: teks(v.penerbit).slice(0, 300), url: teks(v.url).slice(0, 2000), jenis: (['buku','jurnal','dokumen-resmi','situs'].includes(teks(v.jenis)) ? teks(v.jenis) : 'situs') as SumberRujukan['jenis'], statusVerifikasi: v.statusVerifikasi === 'diperiksa-guru' ? 'diperiksa-guru' : 'belum-diverifikasi', catatan: teks(v.catatan).slice(0, 2000) }; }),
    disetujui: status === 'approved',
    approval: { status: status as 'draft' | 'review' | 'approved' | 'revision-required', currentRevision: revisi,
      ...(typeof a.approvedRevision === 'number' ? { approvedRevision: a.approvedRevision } : legacy ? { approvedRevision: revisi } : {}),
      ...(teks(a.approvedAt) ? { approvedAt: teks(a.approvedAt) } : {}) },
  };
}

export const petaDari = (data: Pick<PromptFormData, 'petaKonsep'>): PetaKonsep => normalisasiPeta(data.petaKonsep);
export const konteksDari = (data: Pick<PromptFormData, 'konteksMasalah'>): KonteksMasalah => ({
  ...konteksKosong(),
  ...(data.konteksMasalah || {}),
});

/** Hapus konsep dan bersihkan semua rujukan ke konsep itu (relasi), agar peta tidak punya tautan menggantung. */
export function hapusKonsep(peta: PetaKonsep, id: string): PetaKonsep {
  return {
    ...peta,
    disetujui: false,
    approval: { ...(peta.approval || { currentRevision: 1 }), status: 'revision-required', currentRevision: (peta.approval?.currentRevision || 1) + 1 },
    konsep: peta.konsep
      .filter((k) => k.id !== id)
      .map((k) => ({ ...k, prasyaratIds: k.prasyaratIds.filter((x) => x !== id), relasi: k.relasi.filter((r) => r.targetId !== id) })),
  };
}

/** Hapus tujuan dan bersihkan rujukan tujuanIds pada konsep. */
export function hapusTujuan(peta: PetaKonsep, id: string): PetaKonsep {
  return {
    ...peta,
    disetujui: false,
    approval: { ...(peta.approval || { currentRevision: 1 }), status: 'revision-required', currentRevision: (peta.approval?.currentRevision || 1) + 1 },
    tujuan: peta.tujuan.filter((t) => t.id !== id),
    konsep: peta.konsep.map((k) => ({ ...k, tujuanIds: k.tujuanIds.filter((x) => x !== id) })),
  };
}

export interface HasilUrutanBelajar {
  konsep: KonsepPembelajaran[];
  siklus: string[][];
  prasyaratTidakValid: { konsepId: string; prasyaratId: string }[];
}

/** Topological sort stabil: prasyarat dan pengembangan selalu mendahului konsep tujuan. */
export function analisisUrutanBelajar(peta: PetaKonsep): HasilUrutanBelajar {
  const ada = new Set(peta.konsep.map((k) => k.id));
  const masuk = new Map(peta.konsep.map((k) => [k.id, 0]));
  const berikutnya = new Map<string, string[]>();
  const prasyaratTidakValid: { konsepId: string; prasyaratId: string }[] = [];
  peta.konsep.forEach((k) => {
    const deps = new Set([...(k.prasyaratIds || []), ...k.relasi.filter((r) => r.jenis === 'pengembangan').map((r) => r.targetId)]);
    deps.forEach((id) => {
      if (!ada.has(id)) { if ((k.prasyaratIds || []).includes(id)) prasyaratTidakValid.push({ konsepId: k.id, prasyaratId: id }); return; }
      if (id === k.id) return;
      berikutnya.set(id, [...(berikutnya.get(id) || []), k.id]);
      masuk.set(k.id, (masuk.get(k.id) || 0) + 1);
    });
  });
  const antrean = peta.konsep.filter((k) => masuk.get(k.id) === 0).map((k) => k.id);
  const konsep: KonsepPembelajaran[] = [];
  while (antrean.length) {
    const id = antrean.shift()!;
    konsep.push(peta.konsep.find((k) => k.id === id)!);
    (berikutnya.get(id) || []).forEach((next) => { masuk.set(next, (masuk.get(next) || 0) - 1); if (masuk.get(next) === 0) antrean.push(next); });
  }
  // Tarjan: simpul sisa topological sort tidak otomatis merupakan anggota siklus.
  const adjacency = new Map<string, string[]>();
  peta.konsep.forEach((k) => {
    const deps = [...new Set([...(k.prasyaratIds || []), ...k.relasi.filter((r) => r.jenis === 'pengembangan').map((r) => r.targetId)])];
    adjacency.set(k.id, deps.filter((id) => ada.has(id)));
  });
  let index = 0;
  const indices = new Map<string, number>(); const low = new Map<string, number>();
  const stack: string[] = []; const onStack = new Set<string>(); const siklus: string[][] = [];
  const visit = (id: string) => {
    indices.set(id, index); low.set(id, index++); stack.push(id); onStack.add(id);
    for (const next of adjacency.get(id) || []) {
      if (!indices.has(next)) { visit(next); low.set(id, Math.min(low.get(id)!, low.get(next)!)); }
      else if (onStack.has(next)) low.set(id, Math.min(low.get(id)!, indices.get(next)!));
    }
    if (low.get(id) === indices.get(id)) {
      const component: string[] = []; let member: string;
      do { member = stack.pop()!; onStack.delete(member); component.push(member); } while (member !== id);
      if (component.length > 1 || (adjacency.get(id) || []).includes(id)) siklus.push(component);
    }
  };
  peta.konsep.forEach((k) => { if (!indices.has(k.id)) visit(k.id); });
  return { konsep, siklus, prasyaratTidakValid };
}

export function urutanBelajar(peta: PetaKonsep): KonsepPembelajaran[] { return analisisUrutanBelajar(peta).konsep; }

// ---------------------------------------------------------------------------
// Validasi kualitas: delapan indikator, rubrik tetap, disertai rekomendasi perbaikan
// ---------------------------------------------------------------------------

export type KodeIndikator =
  | 'spesifisitas'
  | 'kontekstualitas'
  | 'keterukuran'
  | 'struktur'
  | 'koherensi'
  | 'kedalaman'
  | 'slide'
  | 'asesmen';

export interface HasilIndikator {
  kode: KodeIndikator;
  nama: string;
  /** null = belum dapat dinilai (mis. belum ada slide). */
  skor: number | null;
  rubrik: string;
  rekomendasi: string[];
}

export interface HasilValidasi {
  /** Rata-rata indikator yang dapat dinilai, 0 sampai 100. */
  skor: number;
  indikator: HasilIndikator[];
  rekomendasi: string[];
  status?: 'belum-siap' | 'perlu-revisi' | 'siap-review' | 'disetujui';
  struktural?: number;
  pedagogis?: number;
  akademik?: number;
  /** Syarat wajib yang gagal tidak dapat ditutupi oleh skor rata-rata. */
  wajibLulus?: boolean;
  hambatanWajib?: string[];
}

export interface SlideRingkas {
  id: string;
  judul: string;
  conceptId?: string;
  conceptIds?: string[];
  kind?: string;
}

const isi = (v: unknown, min = 8): boolean => typeof v === 'string' && v.trim().length >= min && !/^buatkan/i.test(v.trim());
const kata = (v: string): number => v.trim().split(/\s+/).filter(Boolean).length;
const batas = (n: number): number => Math.max(0, Math.min(100, Math.round(n)));
const rasio = (benar: number, total: number): number => (total === 0 ? 0 : benar / total);

const KATA_KERJA_UMUM =
  /^(memahami|mengerti|mengetahui|menyadari|menghayati|mempelajari|belajar tentang)\b/i;

const TOPIK_GENERIK = /\b(pengertian|definisi|jenis-jenis|macam-macam|fungsi dan jenis|konsep dasar)\b/i;

export function validasiRancangan(data: PromptFormData, slides?: SlideRingkas[]): HasilValidasi {
  const peta = petaDari(data);
  const kon = konteksDari(data);
  const hasil: HasilIndikator[] = [];

  // 1. Spesifisitas
  {
    const rek: string[] = [];
    const topik = data.topikMateri || '';
    let s = 0;
    if (kata(topik) >= 4) s += 30;
    else rek.push('Topik terlalu luas atau terlalu pendek: persempit menjadi satu persoalan atau kemampuan yang jelas, atau pecah menjadi beberapa subtopik.');
    if (isi(kon.subtopik, 4)) s += 20;
    else rek.push('Isi subtopik agar cakupan materi terbatas dan terarah.');
    if (isi(kon.masalah) || isi(peta.masalahUtama)) s += 30;
    else rek.push('Rumuskan masalah utama yang akan dipecahkan murid, bukan hanya nama pokok bahasan.');
    if (!TOPIK_GENERIK.test(topik)) s += 20;
    else rek.push('Topik berbunyi umum (pengertian, jenis, definisi). Ubah menjadi persoalan nyata, mis. "Menganalisis ... pada kondisi ...".');
    hasil.push({ kode: 'spesifisitas', nama: 'Spesifisitas', skor: batas(s), rubrik: 'Topik 4 kata atau lebih (30), subtopik (20), masalah utama (30), topik tidak generik (20).', rekomendasi: rek });
  }

  // 2. Kontekstualitas
  {
    const rek: string[] = [];
    const bobot: [boolean, number, string][] = [
      [isi(data.konteksDekatSiswa), 25, 'Isi konteks: di mana dan dalam situasi apa pembelajaran diterapkan.'],
      [isi(kon.fenomena), 25, 'Tambahkan fenomena nyata yang dapat diamati murid.'],
      [isi(kon.masalah), 25, 'Tambahkan masalah yang perlu diselesaikan.'],
      [isi(kon.relevansi), 15, 'Jelaskan mengapa murid perlu mempelajarinya (relevansi hidup atau dunia kerja).'],
      [isi(kon.produkBelajar), 10, 'Tentukan produk belajar yang dihasilkan murid.'],
    ];
    let s = 0;
    bobot.forEach(([ok, b, saran]) => (ok ? (s += b) : rek.push(saran)));
    hasil.push({ kode: 'kontekstualitas', nama: 'Kontekstualitas', skor: batas(s), rubrik: 'Konteks (25), fenomena (25), masalah (25), relevansi (15), produk belajar (10).', rekomendasi: rek });
  }

  // 3. Keterukuran tujuan
  {
    const rek: string[] = [];
    let s = 0;
    if (peta.tujuan.length === 0) {
      s = isi(data.indikatorBerhasil, 15) ? 35 : 0;
      rek.push('Susun tujuan terukur di peta konsep: pernyataan, tindakan teramati, kriteria, dan bukti belajar.');
    } else {
      const per = peta.tujuan.map((t) => {
        let n = 0;
        if (isi(t.pernyataan, 10)) n += 30;
        if (isi(t.tindakanTeramati, 4) && !KATA_KERJA_UMUM.test(t.tindakanTeramati.trim())) n += 25;
        if (t.kriteria.filter((c) => isi(c, 4)).length > 0) n += 25;
        if (isi(t.buktiBelajar, 6)) n += 20;
        return n;
      });
      s = per.reduce((a, b) => a + b, 0) / per.length;
      peta.tujuan.forEach((t, i) => {
        if (KATA_KERJA_UMUM.test(t.tindakanTeramati.trim()) || KATA_KERJA_UMUM.test(t.pernyataan.trim())) {
          rek.push(`Tujuan ${i + 1} memakai kata kerja yang tidak teramati (memahami, mengetahui). Ubah menjadi tindakan yang dapat diamati, mis. menjelaskan, menganalisis, menyusun.`);
        } else if (per[i] < 100) {
          rek.push(`Tujuan ${i + 1} belum lengkap: pastikan ada tindakan teramati, kriteria keberhasilan, dan bukti belajar.`);
        }
      });
    }
    hasil.push({ kode: 'keterukuran', nama: 'Keterukuran tujuan', skor: batas(s), rubrik: 'Per tujuan: pernyataan (30), tindakan teramati (25), kriteria (25), bukti belajar (20); rata-rata semua tujuan.', rekomendasi: rek });
  }

  // 4. Struktur konsep
  {
    const rek: string[] = [];
    const n = peta.konsep.length;
    let s = 0;
    if (n === 0) rek.push('Belum ada konsep. Tambahkan konsep utama dan subkonsepnya.');
    else {
      s += (Math.min(n, 4) / 4) * 40;
      s += rasio(peta.konsep.filter((k) => k.subKonsep.filter((x) => x.trim()).length > 0 || (k.subKonsepNodes || []).some((x) => x.judul.trim())).length, n) * 30;
      s += rasio(peta.konsep.filter((k) => isi(k.deskripsi, 10)).length, n) * 30;
      if (n < 3) rek.push('Peta konsep minimal memuat 3 konsep agar materi tidak dangkal.');
      const tanpaSub = peta.konsep.filter((k) => k.subKonsep.filter((x) => x.trim()).length === 0 && !(k.subKonsepNodes || []).some((x) => x.judul.trim()));
      if (tanpaSub.length > 0) rek.push(`Tambahkan subkonsep pada: ${tanpaSub.map((k) => k.judul || '(tanpa judul)').join(', ')}.`);
    }
    hasil.push({ kode: 'struktur', nama: 'Struktur konsep', skor: batas(s), rubrik: 'Jumlah konsep hingga 4 (40), subkonsep terisi (30), deskripsi konsep (30).', rekomendasi: rek });
  }

  // 5. Koherensi
  {
    const rek: string[] = [];
    let s = 0;
    const n = peta.konsep.length;
    if (n === 0) rek.push('Koherensi belum dapat dinilai tanpa konsep.');
    else {
      const ids = new Set(peta.konsep.map((k) => k.id));
      const semuaRelasi = peta.konsep.flatMap((k) => k.relasi.map((r) => ({ dari: k.id, ...r })));
      const rusak = semuaRelasi.filter((r) => !ids.has(r.targetId) || r.targetId === r.dari);
      s += semuaRelasi.length === 0 ? 0 : (1 - rusak.length / semuaRelasi.length) * 40;
      if (semuaRelasi.length === 0) rek.push('Hubungkan konsep satu sama lain (sebab-akibat, bagian, perbandingan, pengembangan).');
      if (rusak.length > 0) rek.push('Ada hubungan konsep yang menunjuk konsep yang tidak ada atau ke dirinya sendiri. Periksa dan perbaiki.');
      const terhubung = new Set<string>();
      semuaRelasi.forEach((r) => {
        terhubung.add(r.dari);
        terhubung.add(r.targetId);
      });
      const terpisah = peta.konsep.filter((k, i) => n > 1 && !terhubung.has(k.id) && k.prasyarat.filter((x) => x.trim()).length === 0 && i !== 0);
      s += (1 - terpisah.length / Math.max(1, n - 1)) * 40;
      if (terpisah.length > 0) rek.push(`Konsep tidak terhubung dan tanpa prasyarat: ${terpisah.map((k) => k.judul || '(tanpa judul)').join(', ')}. Periksa urutan dan prasyaratnya.`);
      if (isi(peta.capaianAkhir)) s += 20;
      else rek.push('Tulis capaian akhir: apa yang mampu dilakukan murid setelah seluruh rangkaian konsep.');
    }
    hasil.push({ kode: 'koherensi', nama: 'Koherensi', skor: batas(s), rubrik: 'Hubungan valid (40), tiap konsep terhubung atau berprasyarat (40), capaian akhir (20).', rekomendasi: rek });
  }

  // 6. Kedalaman
  {
    const rek: string[] = [];
    const n = peta.konsep.length;
    let s = 0;
    if (n === 0) rek.push('Kedalaman belum dapat dinilai tanpa konsep.');
    else {
      s += rasio(peta.konsep.filter((k) => k.contoh.filter((x) => x.trim()).length > 0).length, n) * 35;
      s += rasio(peta.konsep.filter((k) => isi(k.penerapan)).length, n) * 35;
      s += rasio(peta.konsep.filter((k) => k.miskonsepsi.filter((x) => x.trim()).length > 0).length, n) * 30;
      if (peta.konsep.some((k) => k.contoh.filter((x) => x.trim()).length === 0)) rek.push('Beberapa konsep belum punya contoh konkret.');
      if (peta.konsep.some((k) => !isi(k.penerapan))) rek.push('Beberapa konsep belum punya penerapan dalam situasi nyata.');
      if (peta.konsep.some((k) => k.miskonsepsi.filter((x) => x.trim()).length === 0)) rek.push('Catat miskonsepsi umum pada tiap konsep agar pengecoh soal dan pembahasan tepat sasaran.');
    }
    const aktif = lapisanAktif(data.kedalaman);
    if (aktif.length < 5) {
      s = Math.min(s, 70);
      rek.push('Kurang dari 5 lapisan kedalaman aktif. Aktifkan lapisan konteks, konsep, contoh, penerapan, dan sintesis.');
    }
    hasil.push({ kode: 'kedalaman', nama: 'Kedalaman materi', skor: batas(s), rubrik: 'Contoh (35), penerapan (35), miskonsepsi (30) per konsep; maksimal 70 bila lapisan aktif kurang dari 5.', rekomendasi: rek });
  }

  // 7. Kesesuaian slide (hanya jika slide tersedia)
  {
    const rek: string[] = [];
    let s: number | null = null;
    const n = peta.konsep.length;
    if (slides && slides.length > 0 && n > 0) {
      const ids = new Set(peta.konsep.map((k) => k.id));
      const terkait = slides.filter((x) => (x.conceptIds || []).some((id) => ids.has(id)) || (x.conceptId && ids.has(x.conceptId)));
      const konsepTercakup = peta.konsep.filter((k) => slides.some((x) => (x.conceptIds || []).includes(k.id) || x.conceptId === k.id));
      s = rasio(konsepTercakup.length, n) * 60 + rasio(terkait.length, slides.length) * 40;
      const tanpa = slides.filter((x) => !((x.conceptIds || []).some((id) => ids.has(id)) || (x.conceptId && ids.has(x.conceptId))));
      if (tanpa.length > 0) rek.push(`Slide belum terkait konsep: ${tanpa.slice(0, 4).map((x) => `"${x.judul}"`).join(', ')}${tanpa.length > 4 ? ` dan ${tanpa.length - 4} lainnya` : ''}. Hubungkan, revisi, atau hapus.`);
      const belum = peta.konsep.filter((k) => !slides.some((x) => (x.conceptIds || []).includes(k.id) || x.conceptId === k.id));
      if (belum.length > 0) rek.push(`Konsep belum muncul di slide mana pun: ${belum.map((k) => k.judul || '(tanpa judul)').join(', ')}.`);
    } else if (slides && slides.length > 0) {
      rek.push('Slide belum dapat diselaraskan karena peta konsep masih kosong.');
    }
    hasil.push({ kode: 'slide', nama: 'Kesesuaian slide', skor: s === null ? null : batas(s), rubrik: 'Konsep yang tampil di slide (60) dan slide yang terkait konsep (40). Belum dinilai bila belum ada slide.', rekomendasi: rek });
  }

  // 8. Asesmen: periksa tujuan/indikator dan butir instrumen bila metadata tersedia.
  {
    const rek: string[] = [];
    const nk = peta.konsep.length; const nt = peta.tujuan.length;
    const butir = data.butirAsesmen || [];
    let s = 0;
    if (nk === 0 || nt === 0) rek.push('Asesmen belum dapat dikaitkan: lengkapi tujuan dan konsep.');
    else {
      const tujuanTerlayani = peta.tujuan.filter((t) => peta.konsep.some((k) => k.tujuanIds.includes(t.id)));
      const konsepBerindikator = peta.konsep.filter((k) => k.indikator.some((x) => isi(x, 4)));
      s = rasio(tujuanTerlayani.length, nt) * 35 + rasio(konsepBerindikator.length, nk) * 25;
      const yatim = peta.tujuan.filter((t) => !peta.konsep.some((k) => k.tujuanIds.includes(t.id)));
      if (yatim.length) rek.push(`Tujuan tanpa konsep pendukung: ${yatim.map((t) => t.pernyataan || t.id).join('; ')}.`);
      if (konsepBerindikator.length < nk) rek.push('Setiap konsep perlu indikator penguasaan yang dapat diamati.');
      if (butir.length) {
        const idsK = new Set(peta.konsep.map((k) => k.id)); const idsT = new Set(peta.tujuan.map((t) => t.id));
        const valid = butir.filter((b) => b.pertanyaan.trim() && b.conceptIds.some((id) => idsK.has(id)) && b.objectiveIds.some((id) => idsT.has(id)) && b.kunciAtauKriteria.trim() && b.pembahasan.trim());
        s += rasio(valid.length, butir.length) * 40;
        if (valid.length !== butir.length) rek.push(`${butir.length - valid.length} butir asesmen belum memiliki pertanyaan, konsep, tujuan, kunci/kriteria, dan pembahasan yang valid.`);
        const tujuanTerukur = new Set(valid.flatMap((b) => b.objectiveIds));
        const belumDiukur = peta.tujuan.filter((t) => !tujuanTerukur.has(t.id));
        if (belumDiukur.length) rek.push(`Tujuan belum diukur oleh butir asesmen: ${belumDiukur.map((t) => t.pernyataan || t.id).join('; ')}.`);
      } else {
        rek.push('Belum ada metadata butir asesmen. Skor saat ini hanya menilai kesiapan tujuan dan indikator, bukan mutu soal aktual.');
      }
    }
    hasil.push({ kode: 'asesmen', nama: 'Kesesuaian asesmen', skor: batas(s), rubrik: 'Tujuan terlayani (35), konsep berindikator (25), butir asesmen tervalidasi (40) bila metadata butir tersedia.', rekomendasi: rek });
  }

  if (!peta.sumberRujukan?.some((src) => src.judul.trim() && src.penulis.trim() && src.tahun.trim())) {
    hasil.find((h) => h.kode === 'kedalaman')?.rekomendasi.push('Belum ada sumber rujukan dengan judul, penulis/lembaga, dan tahun yang tercatat. Tambahkan referensi yang benar-benar diperiksa, terutama untuk fakta, angka, rumus, dan prosedur.');
  }
  const urutan = analisisUrutanBelajar(peta);
  if (urutan.siklus.length) hasil.find((h) => h.kode === 'koherensi')!.rekomendasi.push(`Siklus prasyarat terdeteksi pada konsep: ${urutan.siklus.flat().join(', ')}. Putuskan salah satu arah hubungan.`);
  if (urutan.prasyaratTidakValid.length) hasil.find((h) => h.kode === 'koherensi')!.rekomendasi.push(`Ada ${urutan.prasyaratTidakValid.length} prasyarat yang menunjuk ID konsep yang tidak ada.`);

  const dinilai = hasil.filter((h) => h.skor !== null) as (HasilIndikator & { skor: number })[];
  const skor = dinilai.length === 0 ? 0 : Math.round(dinilai.reduce((a, b) => a + b.skor, 0) / dinilai.length);
  const rekomendasi = hasil.flatMap((h) => h.rekomendasi);
  const nilai = (kode: KodeIndikator): number => hasil.find((h) => h.kode === kode)?.skor || 0;
  const struktural = Math.round((nilai('struktur') + nilai('koherensi') + nilai('keterukuran') + nilai('asesmen')) / 4);
  const pedagogis = Math.round((nilai('kontekstualitas') + nilai('kedalaman') + nilai('koherensi') + nilai('keterukuran')) / 4);
  const akademik = Math.round((nilai('spesifisitas') + nilai('struktur') + nilai('asesmen')) / 3);

  // These are hard gates. A high average must never make an incomplete design look ready.
  const hambatanWajib: string[] = [];
  if (!isi(data.topikMateri, 4)) hambatanWajib.push('Topik materi belum diisi secara spesifik.');
  if (!isi(kon.masalah) && !isi(peta.masalahUtama)) hambatanWajib.push('Masalah utama atau konteks masalah belum dirumuskan.');
  if (peta.konsep.length < 2) hambatanWajib.push('Peta konsep minimal memerlukan dua konsep.');
  if (peta.tujuan.length === 0) hambatanWajib.push('Belum ada tujuan pembelajaran terukur.');
  if (peta.tujuan.some((t) => !isi(t.pernyataan, 10) || !isi(t.tindakanTeramati, 4) || t.kriteria.filter((x) => isi(x, 4)).length === 0)) {
    hambatanWajib.push('Ada tujuan yang belum memiliki tindakan teramati dan kriteria keberhasilan.');
  }
  if (urutan.siklus.length > 0) hambatanWajib.push('Siklus prasyarat harus diperbaiki sebelum rancangan dapat ditinjau.');
  if (urutan.prasyaratTidakValid.length > 0) hambatanWajib.push('Ada prasyarat yang menunjuk konsep yang tidak tersedia.');
  if (nilai('asesmen') < 50) hambatanWajib.push('Asesmen belum terhubung cukup kuat dengan tujuan dan indikator.');
  if (peta.konsep.length > 0 && peta.tujuan.length > 0 && data.aktivitasTerpilih.length > 0) {
    const mappings = new Map((data.pemetaanAktivitas || []).map((item) => [item.aktivitasId, item]));
    const belumSelaras = data.aktivitasTerpilih.filter((id) => {
      const item = mappings.get(id);
      return !item || item.tujuanIds.length === 0 || item.konsepIds.length === 0 || !isi(item.buktiBelajar, 4) || !isi(item.asesmen, 4);
    });
    if (belumSelaras.length > 0) hambatanWajib.push(`${belumSelaras.length} aktivitas belum memiliki tujuan, konsep, bukti belajar, dan asesmen yang lengkap.`);
  }

  const wajibLulus = hambatanWajib.length === 0;
  const status = !wajibLulus
    ? (skor >= 50 ? 'perlu-revisi' : 'belum-siap')
    : (peta.approval?.status === 'approved' && peta.approval.approvedRevision === peta.approval.currentRevision
      ? 'disetujui'
      : skor >= 70 && struktural >= 60 && pedagogis >= 60 && akademik >= 60 ? 'siap-review' : 'perlu-revisi');
  hambatanWajib.forEach((x) => rekomendasi.unshift(`WAJIB: ${x}`));
  return { skor, indikator: hasil, rekomendasi, struktural, pedagogis, akademik, status, wajibLulus, hambatanWajib };
}

/** Syarat struktural sebelum guru dapat memberi persetujuan. */
export function petaStrukturalSiap(data: PromptFormData): boolean {
  const peta = petaDari(data);
  const u = analisisUrutanBelajar(peta);
  return peta.konsep.length >= 2 && peta.tujuan.length >= 1 && isi(peta.masalahUtama) && u.siklus.length === 0 && u.prasyaratTidakValid.length === 0;
}

/** Kesiapan final: struktur valid dan approval masih berlaku untuk revisi aktif. */
export function petaSiap(data: PromptFormData): boolean {
  const peta = petaDari(data);
  return petaStrukturalSiap(data) && peta.approval?.status === 'approved' && peta.approval.approvedRevision === peta.approval.currentRevision;
}

// ---------------------------------------------------------------------------
// Keterkaitan slide dan konsep
// ---------------------------------------------------------------------------

const token = (v: string): string[] =>
  v
    .toLowerCase()
    .split(/[^a-z0-9\u00c0-\u024f]+/i)
    .filter((w) => w.length > 3);

/**
 * Saran konsep untuk satu slide berdasarkan kata yang sama dengan judul/isi konsep.
 * Hanya saran: kembali undefined bila tidak ada kecocokan sama sekali.
 */
export function sarankanKonsep(slide: { judul: string; isi?: string }, peta: PetaKonsep): string | undefined {
  const kataSlide = new Set(token(`${slide.judul} ${slide.isi || ''}`));
  let terbaik: { id: string; skor: number } | undefined;
  peta.konsep.forEach((k) => {
    const kataKonsep = token([k.judul, ...k.subKonsep].join(' '));
    const skor = kataKonsep.filter((w) => kataSlide.has(w)).length;
    if (skor > 0 && (!terbaik || skor > terbaik.skor)) terbaik = { id: k.id, skor };
  });
  return terbaik?.id;
}

/** Isi slideIds tiap konsep dari kaitan slide saat ini. Mengembalikan peta yang sama bila tidak ada perubahan. */
export function sinkronSlideIds(peta: PetaKonsep, slides: { id: string; conceptId?: string; conceptIds?: string[] }[]): PetaKonsep {
  let berubah = false;
  const konsep = peta.konsep.map((k) => {
    const ids = slides.filter((x) => (x.conceptIds || []).includes(k.id) || x.conceptId === k.id).map((x) => x.id);
    if (ids.length === k.slideIds.length && ids.every((x, i) => x === k.slideIds[i])) return k;
    berubah = true;
    return { ...k, slideIds: ids };
  });
  return berubah ? { ...peta, konsep } : peta;
}

// ---------------------------------------------------------------------------
// Ekspor dan impor JSON
// ---------------------------------------------------------------------------

export const VERSI_RANCANGAN = 3;

export function eksporRancangan(data: PromptFormData): string {
  return JSON.stringify(
    {
      jenis: 'rutusdev-rancangan-pembelajaran',
      versi: VERSI_RANCANGAN,
      topikMateri: data.topikMateri || '',
      jenjangKelasFase: data.jenjangKelasFase || '',
      konteks: data.konteksDekatSiswa || '',
      konteksMasalah: konteksDari(data),
      kedalaman: { aktif: lapisanAktif(data.kedalaman) },
      petaKonsep: petaDari(data),
      learningProgression: data.learningProgression || undefined,
      pemetaanAktivitas: data.pemetaanAktivitas || undefined,
      butirAsesmen: data.butirAsesmen || undefined,
    },
    null,
    2
  );
}

export interface HasilImpor {
  ok: boolean;
  pesan: string;
  patch?: Partial<PromptFormData>;
}

/** Baca JSON rancangan dengan aman: hanya data, tidak pernah dieksekusi. */
export function imporRancangan(json: string): HasilImpor {
  if (typeof json !== 'string' || json.length > 2 * 1024 * 1024) return { ok: false, pesan: 'Ukuran berkas rancangan melebihi batas 2 MB.' };
  let obj: unknown;
  try {
    obj = JSON.parse(json);
  } catch {
    return { ok: false, pesan: 'Berkas bukan JSON yang valid.' };
  }
  if (!obj || typeof obj !== 'object') return { ok: false, pesan: 'Isi berkas tidak dikenali.' };
  const r = obj as Record<string, unknown>;
  if (r.jenis !== 'rutusdev-rancangan-pembelajaran') return { ok: false, pesan: 'Berkas ini bukan rancangan pembelajaran Rutusdev.' };
  const versi = typeof r.versi === 'number' ? r.versi : 0;
  if (!Number.isInteger(versi) || versi < 0 || versi > VERSI_RANCANGAN) return { ok: false, pesan: 'Versi berkas tidak valid atau lebih baru dari aplikasi.' };
  const rawPeta = r.petaKonsep && typeof r.petaKonsep === 'object' ? r.petaKonsep as Record<string, unknown> : {};
  const rawKonsep = Array.isArray(rawPeta.konsep) ? rawPeta.konsep : [];
  const rawTujuan = Array.isArray(rawPeta.tujuan) ? rawPeta.tujuan : [];
  const rawSumber = Array.isArray(rawPeta.sumberRujukan) ? rawPeta.sumberRujukan : [];
  if (rawKonsep.length > 200 || rawTujuan.length > 200 || rawSumber.length > 100) return { ok: false, pesan: 'Jumlah konsep/tujuan maksimal 200 dan sumber maksimal 100.' };
  const idsK = rawKonsep.map(x => x && typeof x === 'object' ? teks((x as Record<string, unknown>).id) : '').filter(Boolean);
  const idsT = rawTujuan.map(x => x && typeof x === 'object' ? teks((x as Record<string, unknown>).id) : '').filter(Boolean);
  if (new Set([...idsK, ...idsT]).size !== idsK.length + idsT.length) return { ok: false, pesan: 'Ditemukan ID konsep atau tujuan yang duplikat/tumpang tindih.' };
  const idsSub = rawKonsep.flatMap(x => x && typeof x === 'object' && Array.isArray((x as Record<string, unknown>).subKonsepNodes) ? ((x as Record<string, unknown>).subKonsepNodes as unknown[]).filter(y => y && typeof y === 'object').map(y => teks((y as Record<string, unknown>).id)).filter(Boolean) : []);
  const idsSumber = rawSumber.filter(x => x && typeof x === 'object').map(x => teks((x as Record<string, unknown>).id)).filter(Boolean);
  if (new Set(idsSub).size !== idsSub.length || new Set(idsSumber).size !== idsSumber.length) return { ok: false, pesan: 'Ditemukan ID subkonsep atau sumber rujukan yang duplikat.' };
  const urlSumberInvalid = rawSumber.some(x => { if (!x || typeof x !== 'object') return false; const url = teks((x as Record<string, unknown>).url).trim(); return !!url && !/^https?:\/\//i.test(url); });
  if (urlSumberInvalid) return { ok: false, pesan: 'URL sumber harus menggunakan alamat http:// atau https://.' };
  const setK = new Set(idsK); const setT = new Set(idsT);
  const referensiRusak = rawKonsep.some(x => { if (!x || typeof x !== 'object') return false; const k=x as Record<string, unknown>; const rel = (Array.isArray(k.relasi) ? k.relasi : []).filter(y => y && typeof y === 'object').map(y => teks((y as Record<string, unknown>).targetId)); return [...daftar(k.prasyaratIds), ...rel].some(id => !setK.has(id)) || daftar(k.tujuanIds).some(id => !setT.has(id)); });
  if (referensiRusak) return { ok: false, pesan: 'Ada hubungan konsep atau tujuan yang menunjuk ID yang tidak tersedia.' };
  const patch: Partial<PromptFormData> = {
    petaKonsep: normalisasiPeta(r.petaKonsep),
    ...(r.learningProgression && typeof r.learningProgression === 'object' ? { learningProgression: {
      entryCompetency: teks((r.learningProgression as Record<string, unknown>).entryCompetency),
      targetCompetency: teks((r.learningProgression as Record<string, unknown>).targetCompetency),
      performanceEvidence: teks((r.learningProgression as Record<string, unknown>).performanceEvidence),
      nextLearningReadiness: teks((r.learningProgression as Record<string, unknown>).nextLearningReadiness),
    } } : {}),
    konteksMasalah: { ...konteksKosong(), ...(r.konteksMasalah && typeof r.konteksMasalah === 'object' ? (Object.fromEntries(Object.entries(r.konteksMasalah as Record<string, unknown>).filter(([, v]) => typeof v === 'string')) as Partial<KonteksMasalah>) : {}) },
    ...(Array.isArray(r.pemetaanAktivitas) ? { pemetaanAktivitas: r.pemetaanAktivitas
      .filter((x) => x && typeof x === 'object')
      .map((x) => {
        const item = x as Record<string, unknown>;
        return {
          aktivitasId: teks(item.aktivitasId),
          tujuanIds: daftar(item.tujuanIds),
          konsepIds: daftar(item.konsepIds),
          buktiBelajar: teks(item.buktiBelajar),
          asesmen: teks(item.asesmen),
          alokasiMenit: typeof item.alokasiMenit === 'number' && Number.isFinite(item.alokasiMenit) ? Math.max(1, Math.round(item.alokasiMenit)) : 10,
        };
      })
      .filter((item) => item.aktivitasId) } : {}),
  };
  if (Array.isArray(r.butirAsesmen)) {
    if (r.butirAsesmen.length > 500) return { ok: false, pesan: 'Jumlah butir asesmen melebihi batas 500.' };
    const allowedJenis = ['pilihan-ganda', 'pilihan-ganda-kompleks', 'benar-salah', 'isian', 'uraian', 'praktik'];
    const allowedLevel = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'psikomotor'];
    const allowedDifficulty = ['mudah', 'sedang', 'sulit'];
    patch.butirAsesmen = r.butirAsesmen.filter(x => x && typeof x === 'object').map(x => {
      const b=x as Record<string, unknown>;
      return { id: teks(b.id), pertanyaan: teks(b.pertanyaan).slice(0, 4000), jenis: (allowedJenis.includes(teks(b.jenis)) ? teks(b.jenis) : 'uraian') as ButirAsesmen['jenis'], conceptIds: daftar(b.conceptIds), objectiveIds: daftar(b.objectiveIds), levelKognitif: (allowedLevel.includes(teks(b.levelKognitif)) ? teks(b.levelKognitif) : 'C2') as ButirAsesmen['levelKognitif'], kesulitan: (allowedDifficulty.includes(teks(b.kesulitan)) ? teks(b.kesulitan) : 'sedang') as ButirAsesmen['kesulitan'], kunciAtauKriteria: teks(b.kunciAtauKriteria).slice(0, 2000), pembahasan: teks(b.pembahasan).slice(0, 4000), miskonsepsiIds: daftar(b.miskonsepsiIds) };
    });
  }
  const aktivitasIds = (patch.pemetaanAktivitas || []).map(item => item.aktivitasId);
  if (new Set(aktivitasIds).size !== aktivitasIds.length) return { ok: false, pesan: 'Ditemukan pemetaan aktivitas dengan ID yang duplikat.' };
  const asesmenIds = (patch.butirAsesmen || []).map(item => item.id).filter(Boolean);
  if (new Set(asesmenIds).size !== asesmenIds.length) return { ok: false, pesan: 'Ditemukan ID butir asesmen yang duplikat.' };
  const petaImpor = patch.petaKonsep || petaKosong();
  const konsepIdsImpor = new Set(petaImpor.konsep.map(k => k.id));
  const tujuanIdsImpor = new Set(petaImpor.tujuan.map(t => t.id));
  if ((patch.pemetaanAktivitas || []).some(item => item.konsepIds.some(id => !konsepIdsImpor.has(id)) || item.tujuanIds.some(id => !tujuanIdsImpor.has(id)))) {
    return { ok: false, pesan: 'Pemetaan aktivitas memiliki referensi konsep atau tujuan yang tidak tersedia.' };
  }
  if ((patch.butirAsesmen || []).some(item => item.conceptIds.some(id => !konsepIdsImpor.has(id)) || item.objectiveIds.some(id => !tujuanIdsImpor.has(id)))) {
    return { ok: false, pesan: 'Butir asesmen memiliki referensi konsep atau tujuan yang tidak tersedia.' };
  }
  const ked = r.kedalaman as { aktif?: unknown } | undefined;
  if (ked && Array.isArray(ked.aktif)) {
    const aktif = SEMUA_LAPISAN.filter((id) => (ked.aktif as unknown[]).includes(id));
    patch.kedalaman = { aktif: aktif.length > 0 ? aktif : SEMUA_LAPISAN };
  }
  if (typeof r.konteks === 'string' && r.konteks.trim()) patch.konteksDekatSiswa = r.konteks;
  return { ok: true, pesan: 'Rancangan berhasil dimuat.', patch };
}

// ---------------------------------------------------------------------------
// Teks untuk prompt AI
// ---------------------------------------------------------------------------

const rapat = (v: string): string => v.replace(/\s*\n+\s*/g, ' | ').trim();
const butir = (label: string, arr: string[]): string | null => {
  const a = arr.map((x) => x.trim()).filter(Boolean);
  return a.length > 0 ? `${label}: ${a.join('; ')}` : null;
};

/** Bagian A.3b: konteks dan permasalahan (dipisah dari satu kolom bebas). */
export function barisKonteksMasalah(data: PromptFormData, bersih: boolean): string[] {
  const k = konteksDari(data);
  const kosong = (petunjuk: string) => (bersih ? '' : petunjuk);
  const out: string[] = [];
  out.push('*3b. KONTEKS DAN PERMASALAHAN NYATA*');
  out.push(`- Subtopik/cakupan: ${rapat(k.subtopik) || kosong('[ISI atau hapus]')}`);
  out.push(`- Fenomena (apa yang diamati): ${rapat(k.fenomena) || kosong('[ISI: situasi, peristiwa, atau objek nyata]')}`);
  out.push(`- Masalah (apa yang perlu diselesaikan): ${rapat(k.masalah) || kosong('[ISI: persoalan utama berbentuk pertanyaan]')}`);
  out.push(`- Lingkungan penerapan: ${rapat(k.lingkunganPenerapan) || kosong('[mis. bengkel, laboratorium, rumah, pasar, desa]')}`);
  out.push(`- Relevansi (mengapa murid perlu mempelajarinya): ${rapat(k.relevansi) || kosong('[ISI]')}`);
  out.push(`- Produk belajar (yang harus dihasilkan murid): ${rapat(k.produkBelajar) || kosong('[ISI: mis. diagram analisis, lembar pemeriksaan, rekomendasi]')}`);
  return out;
}

/** Bagian A.3c: peta konsep, tujuan terukur, dan lapisan kedalaman. */
export function barisPetaKonsep(data: PromptFormData, bersih: boolean): string[] {
  const peta = petaDari(data);
  const out: string[] = [];
  out.push('*3c. PETA KONSEP DAN STRUKTUR MATERI*');
  if (peta.konsep.length === 0 && peta.tujuan.length === 0 && !peta.masalahUtama) {
    out.push(
      bersih
        ? '- Belum diisi: rancang peta konsep dahulu (lihat Bagian B.PETA).'
        : '- [Belum diisi guru. AI WAJIB merancang peta konsep sendiri pada Tahap 0 (Bagian D), memakai struktur data di Bagian B.PETA, lalu menunggu persetujuan sebelum membuat slide.]'
    );
  } else {
    out.push(`- Masalah utama: ${rapat(peta.masalahUtama) || '[ISI]'}`);
    out.push(`- Capaian akhir: ${rapat(peta.capaianAkhir) || '[ISI]'}`);
    if (peta.tujuan.length > 0) {
      out.push('- Tujuan terukur:');
      peta.tujuan.forEach((t, i) => {
        const bagian = [
          `[${t.id}] ${rapat(t.pernyataan) || '(belum ditulis)'}`,
          t.tindakanTeramati.trim() && `tindakan teramati: ${rapat(t.tindakanTeramati)}`,
          t.kriteria.filter((c) => c.trim()).length > 0 && `kriteria: ${t.kriteria.filter((c) => c.trim()).join('; ')}`,
          t.buktiBelajar.trim() && `bukti belajar: ${rapat(t.buktiBelajar)}`,
        ].filter(Boolean);
        out.push(`  ${i + 1}. ${bagian.join(' | ')}`);
      });
    }
    const judul = new Map(peta.konsep.map((k) => [k.id, k.judul || k.id]));
    const tertata = urutanBelajar(peta);
    if (tertata.length > 0) out.push('- Konsep (urutan pembahasan):');
    tertata.forEach((k, i) => {
      out.push(`  ${i + 1}. [${k.id}] ${rapat(k.judul) || '(tanpa judul)'}${k.deskripsi.trim() ? `: ${rapat(k.deskripsi)}` : ''}`);
      const rel = k.relasi
        .filter((r) => judul.has(r.targetId))
        .map((r) => `${r.jenis} -> ${judul.get(r.targetId)}`);
      [
        butir('prasyarat', k.prasyarat),
        butir('subkonsep lama', k.subKonsep),
        ...(k.subKonsepNodes || []).map((sub) => `subkonsep [${sub.id}] ${rapat(sub.judul)}${sub.deskripsi ? `: ${rapat(sub.deskripsi)}` : ''}${sub.indikator.length ? ` | indikator: ${sub.indikator.join('; ')}` : ''}`),
        rel.length > 0 ? `hubungan: ${rel.join('; ')}` : null,
        k.tujuanIds.length > 0 ? `melayani tujuan: ${k.tujuanIds.join(', ')}` : null,
        butir('indikator penguasaan', k.indikator),
        butir('miskonsepsi yang diantisipasi', k.miskonsepsi),
        butir('contoh', k.contoh),
        k.penerapan.trim() ? `penerapan: ${rapat(k.penerapan)}` : null,
      ]
        .filter((x): x is string => !!x)
        .forEach((x) => out.push(`     - ${x}`));
    });
    if ((peta.sumberRujukan || []).length) {
      out.push('- Sumber rujukan yang dicatat (status harus diperiksa guru; jangan mengarang metadata):');
      (peta.sumberRujukan || []).forEach((src, i) => out.push(`  ${i + 1}. ${src.judul} — ${src.penulis || 'penulis/lembaga tidak dicatat'} (${src.tahun || 'tahun tidak dicatat'}), ${src.penerbit || src.jenis}; ${src.url || 'URL tidak dicatat'}; status: ${src.statusVerifikasi}; catatan: ${src.catatan || '-'}`));
    }
    out.push(
      `- Status peta: ${peta.disetujui ? 'SUDAH DIPERIKSA DAN DISETUJUI guru (boleh dilanjutkan ke slide)' : 'BELUM disetujui guru: tampilkan ringkasan peta lebih dulu dan tunggu persetujuan sebelum membuat slide'}`
    );
  }
  const aktif = lapisanAktif(data.kedalaman);
  out.push(`- Lapisan kedalaman yang dipakai: ${LAPISAN.filter((l) => aktif.includes(l.id)).map((l) => l.nama).join('; ')}`);
  return out;
}

/** Aturan tetap Bagian B untuk perancangan pembelajaran. Dipanggil dari promptGenerator. */
export function aturanDesain(data: PromptFormData): string[] {
  const jenjang = deteksiJenjang(data);
  const out: string[] = [];
  out.push('PETA. PERANCANGAN PEMBELAJARAN (WAJIB, berlaku sebelum dan selama menyusun slide):');
  out.push('   a. Materi spesifik: DILARANG berhenti pada definisi, pengertian, jenis, dan contoh umum. Setiap materi berangkat dari fenomena dan masalah nyata di A.3b, dan mengarah ke produk belajar yang disebut di sana. Dilarang mengulang definisi yang sama di beberapa slide.');
  out.push('   b. Peta konsep dahulu: kerangka utama materi adalah peta konsep di A.3c (konsep utama, subkonsep, prasyarat, hubungan sebab-akibat/bagian/perbandingan/pengembangan, miskonsepsi, penerapan, indikator). Jika A.3c kosong atau belum disetujui, susun dan tampilkan peta itu lebih dahulu dalam bentuk tabel, lalu BERHENTI dan minta persetujuan. Dilarang membuat slide sebelum peta selesai dan disetujui.');
  out.push('   c. Tujuh lapisan kedalaman (pakai yang aktif di A.3c; boleh beberapa slide per lapisan, tidak harus satu slide per lapisan): konteks dan fenomena; pertanyaan pemantik; konsep dan prinsip; contoh konkret dan pemodelan; analisis dan latihan terbimbing; penerapan mandiri; sintesis dan refleksi.');
  out.push('   d. Slide adalah representasi materi: fenomena (foto, kasus nyata) -> konsep dasar (penjelasan, diagram) -> hubungan konsep (bagan, alur, perbandingan) -> contoh (demonstrasi) -> analisis (studi kasus, aktivitas) -> penerapan (simulasi, tugas) -> sintesis (rangkuman visual, refleksi). Setiap slide punya fungsi pedagogis yang jelas, bukan sekadar kumpulan teks.');
  out.push('   e. Keterkaitan wajib: setiap slide Materi dan setiap soal memuat conceptIds berupa array satu atau lebih ID konsep yang benar-benar dibahas/diukur. conceptId boleh dipakai sebagai ID konsep utama untuk kompatibilitas. Setiap konsep punya tujuan dan indikator; setiap pertanyaan mengukur indikator konsep yang dirujuknya; setiap aktivitas menghasilkan bukti belajar. Urutan slide boleh diubah guru tanpa merusak ID.');
  out.push('   f. Validasi sebelum menyerahkan hasil: periksa delapan hal, yaitu spesifisitas, kontekstualitas, keterukuran tujuan, struktur konsep, koherensi urutan, kedalaman (penjelasan, contoh, penerapan), kesesuaian slide dengan tujuan, dan kesesuaian asesmen. Jika ada yang gagal, perbaiki dahulu, lalu tulis ringkasan pemeriksaan singkat di akhir.');
  if (jenjang) {
    const p = PROFIL_JENJANG[jenjang];
    out.push(`   g. Adaptasi jenjang (terdeteksi ${jenjang}): karakter materi ${p.karakter}; bentuk penerapan ${p.penerapan}. Sesuaikan kedalaman pengetahuan dan tuntutan berpikir, bukan hanya bahasanya. Contoh arah pada tema energi untuk jenjang ini: ${p.contohEnergi}.`);
  } else {
    out.push('   g. Adaptasi jenjang: sesuaikan kedalaman, bahasa, kompleksitas, dan bentuk penerapan dengan jenjang di A.1. SD: konkret dan visual (mengamati, mengelompokkan, mencoba). SMP: hubungan sebab-akibat (eksperimen, perbandingan, pemecahan masalah). SMA: analitis dan argumentatif (analisis data, penelitian, argumentasi). SMK: teknis dan prosedural (demonstrasi, praktik, job sheet, produk kerja).');
  }
  out.push('   h. Penanda verifikasi: tandai [VERIFIKASI] pada setiap fakta, angka, rumus, prosedur, dan sumber yang perlu dicek guru. Gunakan sumber rujukan yang tercatat di A.3c bila relevan; jangan mengarang penulis, tahun, penerbit, URL, kutipan, atau isi sumber. Status diperiksa guru bukan bukti validitas otomatis. Prosedur keselamatan wajib ditandai.');
  out.push('   i. Struktur empat bagian slide (Tujuan Pembelajaran, Apersepsi dan Pemantik, Materi, Quiz/Soal) TETAP dipertahankan. Yang diperdalam adalah isi bagian Materi: lapisan kedalaman dan peta konsep dipetakan ke dalam bagian itu.');
  return out;
}
