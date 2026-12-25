import { JENJ_LABEL, TEMPLATE_KURIKULUM, type TplKur } from './templateKurikulum';

import { JENIS, normal, type Jenis } from './templateWarna';
import { bersih, FASE, huruf, HURUF, huruf1, ID, inggris, isiDari, slideBiasa, slideKelas } from './templateSlide';
import type { KonsepSlide } from '../perangkat-ajar/materi/utils/konsepSlide';
import { susunMisi } from '../game-studio/templateMisi';
import type { GameTemplate, GameTheme, SortItem } from '../game-studio/types';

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
  konsep?: KonsepSlide;
  fase?: string;
  model?: string;
  dimensi?: string[];
  muat: () => Record<string, unknown>;
  cari: string;
};

const SINONIM: Record<string, string> = { SD: 'sd mi sekolah dasar', SMP: 'smp mts sekolah menengah pertama', SMA: 'sma sekolah menengah atas', MA: 'ma madrasah aliyah', SMK: 'smk mak kejuruan vokasi' };


export function langkahDari(kegiatan: string): string[] {
  return kegiatan.replace(/\.\s*$/, '').split(/,\s*(?:lalu\s+|kemudian\s+|dan\s+)?|\s+lalu\s+|\s+kemudian\s+/).map(x => x.trim()).filter(x => x.length > 3).slice(0, 7).map(x => huruf(x) + '.');
}

function kuisDasar(t: TplKur): string {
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

function lkpdDasar(t: TplKur): Record<string, unknown> {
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

export type Logat = 'us' | 'gb';

const EJAAN: [string, string][] = [
  ['color', 'colour'], ['favorite', 'favourite'], ['behavior', 'behaviour'], ['neighbor', 'neighbour'], ['honor', 'honour'],
  ['flavor', 'flavour'], ['humor', 'humour'], ['labor', 'labour'], ['harbor', 'harbour'], ['center', 'centre'], ['theater', 'theatre'],
  ['meter', 'metre'], ['liter', 'litre'], ['kilometer', 'kilometre'], ['centimeter', 'centimetre'], ['organize', 'organise'],
  ['organization', 'organisation'], ['realize', 'realise'], ['recognize', 'recognise'], ['apologize', 'apologise'], ['memorize', 'memorise'],
  ['analyze', 'analyse'], ['gray', 'grey'], ['traveled', 'travelled'], ['traveling', 'travelling'], ['canceled', 'cancelled'],
  ['jewelry', 'jewellery'], ['catalog', 'catalogue'], ['defense', 'defence'],
];
const KOSAKATA_GB: [string, string][] = [
  ['vacation', 'holiday'], ['mom', 'mum'], ['math', 'maths'], ['soccer', 'football'], ['apartment', 'flat'], ['elevator', 'lift'],
  ['cookies', 'biscuits'], ['cookie', 'biscuit'], ['candy', 'sweets'], ['movie', 'film'], ['movies', 'films'], ['trash', 'rubbish'],
  ['garbage', 'rubbish'], ['eraser', 'rubber'], ['french fries', 'chips'], ['sneakers', 'trainers'], ['pants', 'trousers'], ['cell phone', 'mobile phone'],
];
const AKHIRAN = '(s|ed|ing|d|r)?';
const ganti = (s: string, dari: string, ke: string): string => s.replace(new RegExp(`\\b${dari}${AKHIRAN}\\b`, 'gi'), (m: string, a = '') => {
  const k = ke + a;
  return m === m.toUpperCase() && m.length > 1 ? k.toUpperCase() : m[0] === m[0].toUpperCase() ? k[0].toUpperCase() + k.slice(1) : k;
});
export function logatBaris(s: string, v: Logat): string {
  if (ID.test(s.replace(/\|\s*Bahasa:[^|]*/g, ''))) return v === 'gb' ? s.replace(/Bahasa: en-US/g, 'Bahasa: en-GB') : s;
  let o = s;
  for (const [us, gb] of EJAAN) o = v === 'gb' ? ganti(o, us, gb) : ganti(o, gb, us);
  if (v === 'gb') for (const [us, gb] of KOSAKATA_GB) o = ganti(o, us, gb);
  return v === 'gb' ? o.replace(/Bahasa: en-US/g, 'Bahasa: en-GB') : o;
}
const logatTeks = (s: string, v: Logat): string => s.split('\n').map(x => logatBaris(x, v)).join('\n');
const logatObj = (x: unknown, v: Logat): unknown =>
  typeof x === 'string' ? logatTeks(x, v) : Array.isArray(x) ? x.map(y => logatObj(y, v)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, logatObj(y, v)])) : x;

export const SORT_KATEGORI = ['Pernyataan tepat', 'Pernyataan keliru'];
const pendek = (s: string, n = 80): string => {
  const x = s.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  if (x.length <= n) return x;
  const potong = x.slice(0, n - 1), i = Math.max(potong.lastIndexOf(', '), potong.lastIndexOf('; '), potong.lastIndexOf(' ('));
  return (i > n * 0.55 ? potong.slice(0, i) : potong.slice(0, potong.lastIndexOf(' '))) + '…';
};
const potong = (s: string, n: number): string => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…';
const temaSort = (t: TplKur): GameTheme => t.jenj === 'SMK' && t.jurusan ? 'bengkel'
  : /IPA|Fisika|Kimia|Biologi|Alam/.test(t.mapel) ? 'laboratorium'
  : /Sejarah|IPS|Pancasila|Seni|Budaya|Agama|Geografi|Sosiologi|Ekonomi|Daerah/.test(t.mapel) ? 'nusantara' : 'sekolah';
const awal = (s: string): string => /^[a-z][a-z]/.test(s) ? huruf(s) : s;
const acak = (n: number, a: SortItem[]): SortItem[] => a.map((x, i) => ({ x, k: (i * 7 + n * 3) % 11 })).sort((p, q) => p.k - q.k).map(p => p.x);

export function sortSpek(t: TplKur): GameTemplate | null {
  const isi = isiDari(t);
  if (!isi || isi.konsep.length < 2 || isi.pasang.length < 2 || !isi.miskonsepsi.length || isi.soal.length < 2) return null;
  const n = Number(t.id.replace(/\D/g, '')) || 0, items: SortItem[] = [];
  const add = (label: string, cat: number, explanation: string) => items.push({ id: `si${items.length + 1}`, label: bersih(pendek(label)), categoryIndex: cat, points: 100, explanation: potong(bersih(explanation), 240) });
  isi.konsep.slice(0, 4).forEach(k => add(awal(k), 0, `Tepat. ${awal(k).replace(/\.?$/, '.')}`));
  isi.pasang.forEach(([a, b]) => add(`${a} → ${b}`, 0, `Tepat. ${a} berpasangan dengan ${b}.`));
  isi.pasang.forEach(([a, b], i) => {
    const salah = isi.pasang[(i + 1) % isi.pasang.length][1];
    if (salah !== b) add(`${a} → ${salah}`, 1, `Keliru. Pasangan yang tepat: ${a} → ${b}.`);
  });
  isi.miskonsepsi.forEach(m => add(awal(m.keliru), 1, `Keliru. ${awal(m.benar).replace(/\.?$/, '.')}`));
  const missions = susunMisi(isi.soal.slice(0, 4).map((q, i) => ({
    id: `m${i + 1}`, title: `Soal Konsep ${i + 1}`, kind: 'mcq' as const, prompt: potong(q.q, 300), options: q.opsi.map(o => potong(o, 120)),
    correctIndex: q.benar, points: 100, explanation: potong(q.bahas, 240),
  })));
  return {
    id: `tpl-sort-${t.id}`, name: `Sortir: ${t.topik}`, genre: 'sort-match', theme: temaSort(t), tier: 'free', accent: '#7c3aed',
    description: `Sort & Match ${t.mapel} kelas ${t.kelas}: ${items.length} kartu dipilah ke pernyataan tepat atau keliru (konsep, pasangan, dan miskonsepsi) ditambah ${missions.length} soal konsep tentang ${t.topik}.`,
    config: { genre: 'sort-match', theme: temaSort(t), worldWidth: 1950, sortMode: 'classic', sortCategories: [...SORT_KATEGORI], sortItems: acak(n, items), missions, stars: [] },
  };
}

const SLIDE: Record<KonsepSlide, (t: TplKur) => string> = { kelas: slideKelas, biasa: slideBiasa };
export const slideTeks = (t: TplKur, v: Logat = 'us', konsep: KonsepSlide = 'kelas'): string => inggris(t) ? logatTeks(SLIDE[konsep](t), v) : SLIDE[konsep](t);
export const kuisMd = (t: TplKur, v: Logat = 'us'): string => inggris(t) ? logatTeks(kuisDasar(t), v) : kuisDasar(t);
export const lkpdSpek = (t: TplKur, v: Logat = 'us'): Record<string, unknown> => inggris(t) ? logatObj(lkpdDasar(t), v) as Record<string, unknown> : lkpdDasar(t);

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
  const DS: Record<KonsepSlide, (t: TplKur) => string> = {
    kelas: t => `Dipakai langsung bersama murid di kelas. MOTS: tebak dulu, konsep singkat, contoh nyata, kerja bersama, dan kuis kilat ${t.topik}. HOTS: studi kasus, adu pendapat, uji nalar, dan curah ide. Jawaban murid tampil langsung, dari memahami, mengaplikasi, sampai merefleksi.`,
    biasa: t => `Untuk presentasi atau belajar mandiri, tanpa jajak pendapat. MOTS: penjelasan lengkap ${t.topik}, contoh dikerjakan, dan latihan. HOTS: cara menganalisis kasus, menilai dua pendapat, soal menalar, dan tugas mencipta. Ditutup pembahasan, refleksi, dan rangkuman.`,
  };
  const KATA_KONSEP: Record<KonsepSlide, string> = { kelas: 'interaktif interaksi kelas jajak pendapat langsung', biasa: 'biasa presentasi mandiri tanpa interaksi' };
  const DK = (t: TplKur): string => `Kuis siap pakai: 4 soal pilihan ganda, 1 menjodohkan, 2 soal menalar tingkat lanjut, tugas penerapan, dan soal miskonsepsi, semuanya berkunci atau berpedoman untuk ${t.topik}.`;
  const DL = (t: TplKur): string => `LKPD siap pakai: tujuan, apersepsi, ringkasan materi, konsep kunci, contoh terbimbing, 3 soal pilihan ganda, menjodohkan, miskonsepsi, langkah kerja, tantangan penerapan, dan penilaian diri untuk ${t.topik}.`;
  const LOGAT = { us: ' Ejaan dan suara American English (en-US).', gb: ' Ejaan, kosakata, dan suara British English (en-GB).' };
  for (const t of TEMPLATE_KURIKULUM) {
    out.push(dasar(t, 'lesson-planner', () => arahan(t), t.kegiatan));
    const sm = sortSpek(t);
    if (sm) out.push({ ...dasar(t, 'game-studio', () => ({ id: sm.id, tpl: sm, subject: t.mapel, kelas: t.kelas }), sm.description), key: `game-sort-${t.id}`, title: sm.name, model: 'Sort & Match', cari: `${cariTeks(t, 'game-studio')} sort match sortir pilah kartu` });
    const ing = inggris(t);
    for (const v of (ing ? ['us', 'gb'] : ['us']) as Logat[]) {
      const gb = v === 'gb', akhir = ing ? LOGAT[v] : '', jdl = gb ? `${t.topik} (British English)` : t.topik;
      const pasang = (x: Tpl): Tpl => gb ? { ...x, key: `${x.key}-gb`, title: jdl, cari: `${x.cari} british english inggris britania uk en gb` } : ing ? { ...x, cari: `${x.cari} american english amerika us en us` } : x;
      for (const konsep of ['kelas', 'biasa'] as KonsepSlide[]) {
        const d = dasar(t, 'learning-media-studio', () => ({ judul: jdl, mapel: t.mapel, kelas: t.kelas, konsep, teks: slideTeks(t, v, konsep) }), DS[konsep](t) + akhir);
        const x = pasang({ ...d, konsep, cari: `${d.cari} ${KATA_KONSEP[konsep]} mots hots pembelajaran mendalam` });
        out.push(konsep === 'biasa' ? { ...x, key: `${x.key}-biasa` } : x);
      }
      out.push(pasang(dasar(t, 'quiz-studio', () => ({ judul: `Kuis ${jdl}`, mapel: t.mapel, kelas: t.kelas, md: kuisMd(t, v) }), DK(t) + akhir)));
      out.push(pasang(dasar(t, 'worksheet-studio', () => ({ ws: { ...lkpdSpek(t, v), title: `LKPD ${jdl}` } }), DL(t) + akhir)));
    }
  }
  return out;
}
