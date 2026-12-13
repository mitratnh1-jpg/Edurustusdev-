import type { PromptFormData } from '../types';

export interface ContextOption {
  title: string; phenomenon: string; problem: string; relevance: string; product: string; environment: string;
}

export function profilJenjang(data: Pick<PromptFormData, 'jenjangKelasFase' | 'sekolahJurusanKelompok'>): 'SD' | 'SMP' | 'SMA' | 'SMK' {
  const jenjang = data.jenjangKelasFase.toLowerCase();
  if (/\bsd\b|madrasah ibtidaiyah/.test(jenjang)) return 'SD';
  if (/\bsmp\b|madrasah tsanawiyah/.test(jenjang)) return 'SMP';
  if (/\bsmk\b|sekolah menengah kejuruan/.test(jenjang)) return 'SMK';
  if (/\bsma\b|sekolah menengah atas/.test(jenjang)) return 'SMA';
  const jurusan = data.sekolahJurusanKelompok.toLowerCase();
  if (/teknik|otomotif|tjkt|tkj|akl|perbankan|kejuruan/.test(jurusan)) return 'SMK';
  return 'SMA';
}

export function rekomendasiKonteks(data: PromptFormData): ContextOption[] {
  const topic = data.topikMateri.trim() || data.mataPelajaran.trim() || 'topik pembelajaran';
  const env = data.konteksDekatSiswa.trim() || data.konteksMasalah?.lingkunganPenerapan || 'lingkungan sekitar murid';
  const profile = profilJenjang(data);
  const jurusan = data.sekolahJurusanKelompok.trim();
  const isSMK = profile === 'SMK';
  const isSD = profile === 'SD';
  return [
    {
      title: isSMK ? 'Kasus pekerjaan nyata' : isSD ? 'Pengalaman sehari-hari' : 'Fenomena di sekitar',
      phenomenon: isSMK ? `Sebuah pekerjaan atau layanan di ${env} membutuhkan penerapan ${topic}.` : `Murid menjumpai ${topic} dalam aktivitas sehari-hari di ${env}.`,
      problem: isSMK ? `Bagaimana menyelesaikan pekerjaan terkait ${topic} dengan prosedur, mutu, dan keselamatan yang tepat?` : `Mengapa ${topic} terjadi dan bagaimana murid dapat menjelaskannya dengan bukti?`,
      relevance: isSMK ? `Menghubungkan pembelajaran dengan kompetensi ${jurusan || 'keahlian'} dan standar praktik kerja.` : `Menghubungkan konsep ${topic} dengan pengalaman yang sudah dikenal murid.`,
      product: isSMK ? 'Hasil kerja, catatan pemeriksaan, demonstrasi, atau laporan praktik.' : isSD ? 'Gambar berlabel, model sederhana, cerita, atau demonstrasi.' : 'Penjelasan berbasis bukti, laporan singkat, model, atau presentasi.',
      environment: env,
    },
    { title: 'Tantangan pemecahan masalah', phenomenon: `Ada situasi di ${env} yang dapat dianalisis menggunakan konsep ${topic}.`, problem: `Informasi apa yang perlu dikumpulkan dan keputusan apa yang paling masuk akal terkait ${topic}?`, relevance: 'Melatih penalaran, pengambilan keputusan, dan penggunaan informasi secara bertanggung jawab.', product: 'Analisis kasus, solusi beralasan, atau rekomendasi.', environment: env },
    { title: 'Proyek atau produk kontekstual', phenomenon: `Murid dapat membuat atau memperbaiki sesuatu yang berkaitan dengan ${topic}.`, problem: 'Bagaimana menghasilkan produk atau solusi sederhana yang memenuhi kriteria keberhasilan?', relevance: 'Memberi ruang penerapan konsep, kolaborasi, kreativitas, dan refleksi.', product: 'Prototipe, poster informatif, panduan, karya, atau produk sesuai mata pelajaran.', environment: env },
  ];
}

export function auditAlignment(data: PromptFormData): string[] {
  const issues: string[] = [];
  const objectives = data.petaKonsep?.tujuan || [];
  const concepts = data.petaKonsep?.konsep || [];
  const activities = data.aktivitasTerpilih || [];
  const mappings = data.pemetaanAktivitas || [];
  const assessments = data.butirAsesmen || [];
  if (!data.cpTpAtp.trim() && objectives.length === 0) issues.push('Tujuan pembelajaran belum diisi atau belum dirumuskan terukur.');
  if (!data.konteksMasalah?.fenomena?.trim() && !data.konteksDekatSiswa.trim()) issues.push('Konteks nyata belum ditentukan; pilih konteks atau isi lingkungan murid.');
  if (activities.length === 0) issues.push('Belum ada aktivitas pembelajaran yang dipilih.');
  if (activities.length > 0 && mappings.length === 0) issues.push('Aktivitas belum dipetakan ke tujuan, konsep, dan bukti belajar.');
  const objectiveIds = new Set(objectives.map((x) => x.id));
  const conceptIds = new Set(concepts.map((x) => x.id));
  activities.forEach((id) => {
    const map = mappings.find((x) => x.aktivitasId === id);
    if (!map) return;
    if (!map.tujuanIds.some((x) => objectiveIds.has(x)) && objectives.length) issues.push(`Aktivitas "${id}" belum terhubung dengan tujuan yang tersedia.`);
    if (!map.konsepIds.some((x) => conceptIds.has(x)) && concepts.length) issues.push(`Aktivitas "${id}" belum terhubung dengan konsep yang tersedia.`);
    if (!map.buktiBelajar.trim()) issues.push(`Aktivitas "${id}" belum memiliki bukti belajar yang dapat diamati.`);
    if (!map.asesmen.trim()) issues.push(`Aktivitas "${id}" belum menjelaskan cara pemeriksaan hasil belajar.`);
  });
  if (assessments.length && objectives.length && !assessments.some((a) => a.objectiveIds.some((id) => objectiveIds.has(id)))) issues.push('Butir asesmen belum dipetakan ke tujuan pembelajaran.');
  objectives.forEach((o) => {
    if (!assessments.some((a) => a.objectiveIds.includes(o.id)) && !(o.asesmenIds || []).length) issues.push(`Tujuan "${o.pernyataan || o.id}" belum memiliki instrumen asesmen.`);
  });
  return [...new Set(issues)];
}
