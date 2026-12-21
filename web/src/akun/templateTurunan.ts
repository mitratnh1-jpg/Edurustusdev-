import { JENJ_LABEL, TEMPLATE_KURIKULUM, type TplKur } from './templateKurikulum';

import { JENIS, normal, type Jenis } from './templateWarna';
import { isiTopik, type IsiTopik } from './isi';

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

const HURUF = 'ABCD';

const isiDari = (t: TplKur): IsiTopik | undefined => isiTopik(Number(t.id.replace('kur-', '')), t.topik);

const bersih = (s: string): string => s.replace(/\s*\|\s*/g, ' / ');

const inggris = (t: TplKur): boolean => /Bahasa Inggris/.test(t.mapel);

const EN = /\b(the|you|your|is|are|write|what|how|they|this)\b/i, ID = /\b(yang|dan|untuk|dengan|adalah|kamu|atau)\b/i;

const namaKonsep = (k: string): string => {
  const i = k.indexOf(':');
  return i > 0 && i <= 48 ? k.slice(0, i).trim() : '';
};

const opsiSoal = (q: { q: string; opsi: string[] }): string[] => [`[Poin] ${bersih(q.q)}`, ...q.opsi.map((o, j) => `${HURUF[j]}. ${bersih(o)}`)];

export function slideTeks(t: TplKur): string {
  const isi = isiDari(t), ing = inggris(t);
  const en = ing ? ' | Bahasa: en-US' : '', id = ing ? ' | Bahasa: id-ID' : '';
  const tag = (s: string): string => (ing ? (EN.test(s) && !ID.test(s) ? en : id) : '');
  const pembuka = [
    `[Slide] ${t.topik}${en}`,
    `${t.mapel} kelas ${t.kelas}${FASE[t.kelas] ? `, Fase ${FASE[t.kelas]}` : ''}`,
  ];
  if (!isi || !isi.tujuan.length) return [
    ...pembuka,
    '[Slide] Tujuan Pembelajaran',
    `[Poin] Menjelaskan konsep inti ${t.topik} dengan kata-kata sendiri.`,
    `[Poin] Menerapkan ${t.topik} pada satu contoh nyata.`,
    '[Slide] Apersepsi dan Pemantik',
    `[Poin] Apa yang sudah kamu ketahui atau alami terkait ${t.topik}?`,
    `[Slide] Materi: ${t.topik}`,
    '[Penting] Guru: tuliskan konsep, istilah, atau rumus kunci sesuai buku ajar dan materi Anda.',
    '[Slide] Refleksi',
    '[Poin] Apa satu hal baru yang kamu pahami hari ini?',
    '[Poin] Bagian mana yang masih membingungkan?',
  ].join('\n');
  const jw = ing ? 'Answer' : 'Jawaban';
  const latihan = [
    { judul: ing ? 'Practice 1: Easy' : 'Latihan 1: Mudah', q: isi.soal[0] },
    { judul: ing ? 'Practice 2: Medium' : 'Latihan 2: Sedang', q: isi.soal[1] },
    { judul: ing ? 'Practice 3: Challenging' : 'Latihan 3: Menantang', q: isi.soalSulit[0] },
  ].filter(x => x.q);
  const nama = isi.konsep.map(namaKonsep);
  const kunci = nama.filter(Boolean).slice(0, 2);
  const lb = isi.terbimbing;
  return [
    ...pembuka,
    `[Info] Pertanyaan besar hari ini: ${bersih(isi.pemantik[0] || t.topik)}${tag(isi.pemantik[0] || '')}`,
    '[Slide] Tujuan Pembelajaran',
    '[Info] Setelah pelajaran ini, kamu mampu:',
    ...isi.tujuan.slice(0, 4).map(x => `[Poin] ${bersih(x)}.`),
    `[Slide] Apersepsi dan Pemantik${tag(isi.apersepsi)}`,
    `[Bacaan] ${bersih(isi.apersepsi)}`,
    ...isi.pemantik.slice(0, 3).map(x => `[Poin] ${bersih(x)}`),
    `[Tips] Diskusikan dengan teman sebangku selama dua menit, lalu bagikan satu jawaban.${id}`,
    `[Slide] Materi: Gambaran Umum${en}`,
    `[Bacaan] ${bersih(isi.ringkas)}`,
    `[Penting] Mengapa penting? ${bersih(isi.mengapa)}${tag(isi.mengapa)}`,
    ...isi.konsep.flatMap((k, i) => nama[i]
      ? [`[Slide] ${bersih(nama[i])}${en}`, `[Bacaan] ${huruf(bersih(k.slice(k.indexOf(':') + 1).trim()))}`]
      : [`[Slide] ${ing ? 'Key Idea' : 'Konsep Kunci'} ${i + 1}${en}`, `[Bacaan] ${bersih(k)}`]),
    `[Slide] Contoh dalam Kehidupan${en}`,
    `[Bacaan] ${bersih(isi.contoh)}`,
    `[Tips] Bagian mana dari contoh ini yang pernah kamu alami atau lihat sendiri?${id}`,
    ...(lb ? [
      `[Slide] Contoh Terbimbing: ${bersih(lb.judul)}${tag(lb.langkah.join(' '))}`,
      ...lb.langkah.slice(0, 6).map(x => `[Langkah] ${bersih(x)}`),
    ] : []),
    ...(isi.miskonsepsi.length ? [
      '[Slide] Hindari Miskonsepsi',
      ...isi.miskonsepsi.slice(0, 2).flatMap(m => [`[Penting] Keliru: ${bersih(m.keliru)}`, `[Tips] Yang benar: ${bersih(m.benar)}`]),
    ] : []),
    ...latihan.flatMap((x, i) => [
      `[Slide] ${x.judul}${en}`,
      ...opsiSoal(x.q),
      ...(i === latihan.length - 1 ? [`[Info] Pilih jawabanmu dulu, lalu cocokkan pada slide Pembahasan.${id}`] : []),
    ]),
    `[Slide] ${ing ? 'Discussion' : 'Pembahasan'}${en}`,
    ...latihan.map((x, i) => `[Poin] ${i + 1}. ${jw} ${HURUF[x.q.benar]}. ${bersih(x.q.bahas)}`),
    ...(isi.tugas ? [
      `[Slide] Tantangan Penerapan${tag(isi.tugas.q)}`,
      `[Bacaan] ${bersih(isi.tugas.q)}`,
      `[Tips] Kriteria berhasil: ${bersih(isi.tugas.pedoman)}${tag(isi.tugas.pedoman)}`,
    ] : []),
    `[Slide] Refleksi${id}`,
    kunci.length ? `[Poin] Jelaskan dengan kata-katamu sendiri: ${kunci.map(bersih).join(' dan ')}.` : `[Poin] Jelaskan inti ${t.topik} dengan kata-katamu sendiri dalam dua kalimat.`,
    lb ? `[Poin] Langkah mana pada "${bersih(lb.judul)}" yang paling sulit bagimu, dan bagaimana kamu mengatasinya?` : '[Poin] Bagian mana yang paling sulit bagimu, dan bagaimana kamu mengatasinya?',
    `[Poin] Kapan kamu akan memakai ${t.topik} minggu ini? Sebutkan satu situasi nyata.`,
  ].join('\n');
}

export function kuisMd(t: TplKur): string {
  const isi = isiDari(t);
  const blok = (q: { q: string; opsi: string[]; benar: number; bahas: string }, n: number): string[] => [
    `### ${n}. ${q.q}`,
    ...q.opsi.map((o, j) => `${HURUF[j]}. ${o}`),
    `ANSWER: ${HURUF[q.benar]}`,
    `EXPLANATION: ${q.bahas}`,
  ];
  if (!isi) return [
    `# Kuis ${t.topik}`,
    '## Memahami',
    `### 1. Tuliskan apa yang sudah kamu ketahui atau alami terkait ${t.topik}.`,
    'TYPE: essay',
    'ANSWER: Pedoman: jawaban menunjukkan pengetahuan awal dan pengalaman murid.',
    `### 2. Jelaskan konsep inti ${t.topik} dengan kata-katamu sendiri, disertai satu contoh.`,
    'TYPE: essay',
    'ANSWER: Pedoman: konsep inti benar sesuai materi guru, bahasa sendiri, dan contoh relevan.',
    '## Merefleksi',
    '### 3. Tulis refleksi 3-2-1: 3 hal yang kamu pelajari, 2 hal yang menarik atau sulit, 1 hal yang ingin kamu perbaiki.',
    'TYPE: essay',
    'ANSWER: Pedoman: ketiga bagian terisi dan spesifik pada materi.',
  ].join('\n');
  let n = 0;
  const pg = isi.soal.flatMap(q => blok(q, ++n));
  const jodoh = isi.pasang.length >= 2 ? [
    `### ${++n}. Pasangkan istilah dengan penjelasan yang tepat.`,
    'TYPE: matching',
    `PAIR: ${isi.pasang.map(([a, b]) => `${a} = ${b}`).join('; ')}`,
  ] : [];
  const sulit = isi.soalSulit.flatMap(q => blok(q, ++n));
  const konsep = isi.konsep.map(x => x.split(':')[0]).join('; ');
  const terap = isi.tugas
    ? [`### ${++n}. ${isi.tugas.q}`, 'TYPE: essay', `ANSWER: Pedoman: ${isi.tugas.pedoman}`]
    : [`### ${++n}. Pada kegiatan belajar ini murid ${huruf1(t.kegiatan.replace(/\.\s*$/, ''))}. Jelaskan peranmu dan hasil yang kamu capai.`, 'TYPE: essay', `ANSWER: Pedoman: peran jelas, hasil sesuai kegiatan, dan memakai konsep berikut dengan benar: ${konsep}.`];
  const m = isi.miskonsepsi[0];
  const refleksi = m
    ? [`### ${++n}. Temanmu berpendapat: ${m.keliru.replace(/[.?!]?$/, '.')} Setujukah kamu? Jelaskan alasanmu dan perbaiki pendapat itu.`, 'TYPE: essay', `ANSWER: Pedoman: murid tidak setuju dan menjelaskan bahwa ${huruf1(m.benar)}`]
    : [`### ${++n}. Bagian mana dari ${t.topik} yang paling sulit, dan bagaimana kamu mengatasinya?`, 'TYPE: essay', 'ANSWER: Pedoman: kesulitan dikenali jujur dan strategi mengatasinya disebutkan.'];
  return [
    `# Kuis ${t.topik}`,
    '## Memahami',
    ...pg,
    ...jodoh,
    ...(sulit.length ? ['## Menalar', ...sulit] : []),
    '## Mengaplikasi',
    ...terap,
    '## Merefleksi',
    ...refleksi,
  ].join('\n');
}

export function lkpdSpek(t: TplKur): Record<string, unknown> {
  const l = langkahDari(t.kegiatan), isi = isiDari(t);
  const lv = t.jenj === 'MA' ? 'SMA' : t.jenj;
  const materi = isi ? [
    { type: 'text', text: isi.ringkas },
    { type: 'text', text: isi.konsep.map((k, i) => `${i + 1}. ${k}`).join('\n') },
    { type: 'text', text: `Contoh: ${isi.contoh}` },
    ...isi.soal.slice(0, 3).map(q => ({ type: 'mc', q: q.q, opts: q.opsi.map((o, j) => (j === q.benar ? '*' : '') + o), req: true })),
    ...(isi.pasang.length >= 2 ? [{ type: 'match', q: 'Pasangkan dengan benar.', pairs: isi.pasang.map(([a, b]) => `${a} = ${b}`), req: true }] : []),
    ...(isi.terbimbing ? [{ type: 'text', text: `Contoh terbimbing: ${isi.terbimbing.judul}\n${isi.terbimbing.langkah.map((x, i) => `${i + 1}. ${x}`).join('\n')}` }] : []),
    ...isi.miskonsepsi.slice(0, 1).map(m => ({ type: 'essay', q: `Temanmu berpendapat: ${m.keliru.replace(/[.?!]?$/, '.')} Benarkah? Jelaskan dan perbaiki pendapat itu.`, req: true })),
  ] : [{ type: 'text', text: 'Guru: tempel bacaan, gambar, atau tautan sumber materi di bawah judul ini.' }];
  const tujuan = isi && isi.tujuan.length ? `Tujuan: setelah mengerjakan LKPD ini kamu mampu:\n${isi.tujuan.map((x, i) => `${i + 1}. ${x}.`).join('\n')}` : `Tujuan: kamu mampu memahami, mengaplikasikan, dan merefleksikan ${t.topik}.`;
  const awal = isi && isi.apersepsi ? `${isi.apersepsi} ${isi.pemantik[0] || ''}`.trim() : `Apa yang sudah kamu ketahui atau alami tentang ${t.topik}?`;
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
      { type: 'text', text: tujuan },
      { type: 'essay', q: awal, req: true },
      ...materi,
      { type: 'heading', text: 'Mengaplikasi' },
      { type: 'text', text: `Kegiatan: ${t.kegiatan}` },
      { type: 'checklist', q: 'Langkah kerja', items: l, gate: false },
      { type: 'table', q: 'Catatan hasil kerja', cols: ['Temuan atau hasil', 'Bukti atau alasan'], rows: ['Temuan 1', 'Temuan 2', 'Temuan 3'], req: true },
      { type: 'essay', q: 'Jelaskan hasil kerjamu dan hubungkan dengan konsep yang sudah kamu pelajari.', req: true },
      ...(isi && isi.tugas ? [{ type: 'essay', q: `Tantangan penerapan: ${isi.tugas.q}`, req: true }] : []),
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
    out.push(dasar(t, 'learning-media-studio', () => ({ judul: t.topik, mapel: t.mapel, kelas: t.kelas, teks: slideTeks(t) }), `Slide siap tayang untuk ${t.topik}: tujuan pembelajaran, apersepsi dan pemantik, satu konsep per slide, contoh terbimbing, miskonsepsi, latihan mudah sampai menantang beserta pembahasan, tantangan penerapan, dan refleksi.`));
    out.push(dasar(t, 'quiz-studio', () => ({ judul: `Kuis ${t.topik}`, mapel: t.mapel, kelas: t.kelas, md: kuisMd(t) }), `Kuis siap pakai: 4 soal pilihan ganda, 1 menjodohkan, 2 soal menalar tingkat lanjut, tugas penerapan, dan soal miskonsepsi, semuanya berkunci atau berpedoman untuk ${t.topik}.`));
    out.push(dasar(t, 'worksheet-studio', () => ({ ws: lkpdSpek(t) }), `LKPD siap pakai: tujuan, apersepsi, ringkasan materi, konsep kunci, contoh terbimbing, 3 soal pilihan ganda, menjodohkan, miskonsepsi, langkah kerja, tantangan penerapan, dan penilaian diri untuk ${t.topik}.`));
  }
  return out;
}
