import { JENJ_LABEL, TEMPLATE_KURIKULUM, type TplKur } from './templateKurikulum';

import { JENIS, normal, type Jenis } from './templateWarna';

export type Tpl = {
  key: string;
  app: Jenis;
  title: string;
  desc: string;
  level: string;
  mapel?: string;
  jurusan?: string;
  jenj?: string;
  kelas?: string;
  fase?: string;
  model?: string;
  dimensi?: string[];
  muat: () => Record<string, unknown>;
  cari: string;
};

const FASE: Record<string, string> = { I: 'A', II: 'A', III: 'B', IV: 'B', V: 'C', VI: 'C', VII: 'D', VIII: 'D', IX: 'D', X: 'E', XI: 'F', XII: 'F' };
const SINONIM: Record<string, string> = { SD: 'sd mi sekolah dasar', SMP: 'smp mts sekolah menengah pertama', SMA: 'sma sekolah menengah atas', MA: 'ma madrasah aliyah', SMK: 'smk mak kejuruan vokasi' };


const huruf = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function langkahDari(kegiatan: string): string[] {
  return kegiatan.replace(/\.\s*$/, '').split(/,\s*(?:lalu\s+|kemudian\s+|dan\s+)?|\s+lalu\s+|\s+kemudian\s+/).map(x => x.trim()).filter(x => x.length > 3).slice(0, 7).map(x => huruf(x) + '.');
}

const huruf1 = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export function slideTeks(t: TplKur): string {
  const l = langkahDari(t.kegiatan);
  return [
    `[Slide] Mari Mulai Belajar`,
    `${t.mapel} kelas ${t.kelas}`,
    'Pembelajaran Mendalam: Memahami, Mengaplikasi, Merefleksi',
    '[Tips] Suasana belajar: Mindful, Meaningful, Joyful.',
    '[Slide] Menenangkan Diri (Mindful)',
    '[Langkah] Duduk dengan tenang dan tarik napas pelan tiga kali.',
    '[Langkah] Sebutkan satu hal yang kamu syukuri hari ini.',
    `[Langkah] Siapkan dirimu untuk belajar ${t.topik}.`,
    '[Slide] Apersepsi dan Pemantik',
    `Apersepsi: Apa yang sudah kamu ketahui atau alami terkait ${t.topik}?`,
    `Pemantik: Mengapa ${t.topik} penting dalam kehidupanmu?`,
    'Pemantik: Bagaimana kamu akan menunjukkan bahwa kamu sudah memahaminya?',
    '[Slide] Tujuan Pembelajaran',
    `Memahami konsep inti ${t.topik}.`,
    'Mengaplikasikan pemahaman lewat kegiatan nyata.',
    'Merefleksikan proses dan hasil belajarmu.',
    '[Info] Guru: sesuaikan rumusan dengan tujuan pembelajaran pada ATP Anda.',
    `[Slide] Konsep Kunci: ${t.topik}`,
    '[Penting] Guru: tuliskan konsep, istilah, atau rumus kunci sesuai buku ajar dan materi Anda.',
    'Konsep 1: …',
    'Konsep 2: …',
    '[Slide] Contoh dan Latihan Terbimbing',
    '[Info] Guru: tambahkan satu contoh yang dikerjakan langkah demi langkah, lalu satu latihan bersama.',
    `[Slide] Tantangan Seru (${t.model})`,
    ...l.map(x => `[Langkah] ${x}`),
    '[Slide] Penerapan dalam Kehidupan (Meaningful)',
    `Di mana ${t.topik} muncul di sekitarmu?`,
    'Bagaimana hasil belajar ini bermanfaat bagi orang lain?',
    `Dimensi profil yang dilatih: ${t.dimensi.join(', ')}.`,
    '[Slide] Refleksi 3-2-1',
    '3 hal yang kupelajari.',
    '2 hal yang menarik atau sulit bagiku.',
    '1 hal yang ingin kuperbaiki.',
    '[Tips] Kaizen: pilih satu perbaikan kecil untuk pertemuan berikutnya.',
  ].join('\n');
}

export function kuisMd(t: TplKur): string {
  const k = huruf1(t.kegiatan.replace(/\.\s*$/, ''));
  return [
    `# Kuis ${t.topik}`,
    '## Memahami',
    `### 1. Tuliskan apa yang sudah kamu ketahui atau alami terkait ${t.topik}.`,
    'TYPE: essay',
    'ANSWER: Pedoman: jawaban menunjukkan pengetahuan awal dan pengalaman murid. Tidak ada jawaban salah; gunakan untuk memetakan kesiapan.',
    `### 2. Jelaskan konsep inti ${t.topik} dengan kata-katamu sendiri, disertai satu contoh.`,
    'TYPE: essay',
    'ANSWER: Pedoman: konsep inti benar sesuai materi guru, bahasa sendiri, dan contoh relevan.',
    '## Mengaplikasi',
    `### 3. Bagaimana kamu menerapkan ${t.topik} pada situasi nyata di sekitarmu? Jelaskan langkahnya.`,
    'TYPE: essay',
    'ANSWER: Pedoman: situasi nyata, langkah runtut, dan alasan yang masuk akal.',
    `### 4. Pada kegiatan belajar ini murid ${k}. Jelaskan peranmu dan hasil yang kamu capai.`,
    'TYPE: essay',
    'ANSWER: Pedoman: peran jelas, hasil sesuai kegiatan, dan ada bukti kerja atau contoh konkret.',
    '## Merefleksi',
    '### 5. Bagian mana yang paling sulit, dan bagaimana kamu mengatasinya?',
    'TYPE: essay',
    'ANSWER: Pedoman: kesulitan dikenali jujur, strategi mengatasi disebutkan.',
    '### 6. Tulis refleksi 3-2-1: 3 hal yang kamu pelajari, 2 hal yang menarik atau sulit, 1 hal yang ingin kamu perbaiki.',
    'TYPE: essay',
    'ANSWER: Pedoman: ketiga bagian terisi dan spesifik pada materi.',
  ].join('\n');
}

export function lkpdSpek(t: TplKur): Record<string, unknown> {
  const l = langkahDari(t.kegiatan);
  const lv = t.jenj === 'MA' ? 'SMA' : t.jenj;
  return {
    schemaVersion: 1,
    title: `LKPD ${t.topik}`,
    level: lv,
    kelas: t.kelas,
    fase: FASE[t.kelas] || '',
    subject: t.mapel,
    desc: `Pembelajaran Mendalam: memahami, mengaplikasi, merefleksi. Kerjakan dengan tenang, bermakna, dan menyenangkan.`,
    blocks: [
      { type: 'heading', text: 'Memahami' },
      { type: 'text', text: `Tujuan: kamu mampu memahami, mengaplikasikan, dan merefleksikan ${t.topik}.` },
      { type: 'essay', q: `Apa yang sudah kamu ketahui atau alami tentang ${t.topik}?`, req: true },
      { type: 'text', text: 'Guru: tempel bacaan, gambar, atau tautan sumber materi di bawah judul ini.' },
      { type: 'heading', text: 'Mengaplikasi' },
      { type: 'text', text: `Kegiatan: ${t.kegiatan}` },
      { type: 'checklist', q: 'Langkah kerja', items: l, gate: false },
      { type: 'table', q: 'Catatan hasil kerja', cols: ['Temuan atau hasil', 'Bukti atau alasan'], rows: ['Temuan 1', 'Temuan 2', 'Temuan 3'], req: true },
      { type: 'essay', q: 'Jelaskan hasil kerjamu dan bagaimana kamu mengerjakannya.', req: true },
      { type: 'photo', q: 'Foto bukti hasil kerja (jika ada)' },
      { type: 'heading', text: 'Merefleksi' },
      { type: 'reflect', q: 'Apa tiga hal yang kamu pelajari hari ini?', req: true },
      { type: 'reflect', q: 'Apa yang masih membuatmu bingung atau sulit?' },
      { type: 'rubric', q: 'Nilai dirimu sendiri', items: ['Pemahaman konsep', ...t.dimensi.slice(0, 3)] },
    ],
  };
}

const arahan = (t: TplKur): Record<string, unknown> => ({ jenjang: t.jenj === 'MA' ? 'SMA' : t.jenj, kelas: t.kelas, mapel: t.mapel, jurusan: t.jurusan, topik: t.topik, kegiatan: t.kegiatan, model: t.model, dimensi: t.dimensi });

function cariTeks(t: TplKur, app: Jenis): string {
  return normal([t.topik, t.kegiatan, t.mapel, t.jurusan, JENJ_LABEL[t.jenj], SINONIM[t.jenj], `kelas ${t.kelas} ${t.kelas}`, `fase ${FASE[t.kelas]}`, t.model, t.dimensi.join(' '), JENIS[app].kata, JENIS[app].nama].join(' '));
}

export function templateTurunan(): Tpl[] {
  const out: Tpl[] = [];
  const dasar = (t: TplKur, app: Jenis, muat: () => Record<string, unknown>, desc: string): Tpl => ({
    key: `${app}-${t.id}`, app, title: t.topik, desc, level: `${JENJ_LABEL[t.jenj]} kelas ${t.kelas}`, mapel: t.mapel, jurusan: t.jurusan, jenj: t.jenj, kelas: t.kelas, fase: FASE[t.kelas],
    model: t.model, dimensi: t.dimensi, muat, cari: cariTeks(t, app),
  });
  for (const t of TEMPLATE_KURIKULUM) {
    out.push(dasar(t, 'lesson-planner', () => arahan(t), t.kegiatan));
    out.push(dasar(t, 'learning-media-studio', () => ({ judul: t.topik, mapel: t.mapel, kelas: t.kelas, teks: slideTeks(t) }), `Kerangka slide 9 bagian (Mindful, Meaningful, Joyful) dengan tantangan dari kegiatan: ${t.kegiatan}`));
    out.push(dasar(t, 'quiz-studio', () => ({ judul: `Kuis ${t.topik}`, mapel: t.mapel, kelas: t.kelas, md: kuisMd(t) }), `Kuis 6 soal uraian bertahap Memahami, Mengaplikasi, Merefleksi beserta pedoman penilaian untuk ${t.topik}.`));
    out.push(dasar(t, 'worksheet-studio', () => ({ ws: lkpdSpek(t) }), `LKPD tiga tahap dengan checklist langkah, tabel hasil, dan penilaian diri untuk ${t.topik}.`));
  }
  return out;
}
