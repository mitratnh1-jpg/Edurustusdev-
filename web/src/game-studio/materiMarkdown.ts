import { rapikanSoalBantu } from './remedial';
import type { GameGenre, Mission, SoalBantu, SortItem } from './types';

export interface RancanganMateri {
  title: string;
  subject: string;
  className: string;
  missions: Mission[];
  categories: string[];
  items: SortItem[];
  warnings: string[];
}

const bersih = (v: string, n: number) => v.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const uid = (p: string, i: number) => `${p}${i + 1}-${Math.random().toString(36).slice(2, 7)}`;

export type JenisPrompt = GameGenre | 'petualangan' | 'nusantara';

type Label = 'Istilah' | 'Kategori' | 'Petunjuk' | 'Pembahasan' | 'Prasyarat' | 'Penjelasan konsep' | 'Penguatan';

const BANTUAN: Label[] = ['Prasyarat', 'Penjelasan konsep', 'Penguatan'];

const LABEL: Record<JenisPrompt, Label[]> = {
  'quiz-racing': ['Istilah', 'Pembahasan', ...BANTUAN],
  platform: ['Istilah', 'Petunjuk', 'Pembahasan', ...BANTUAN],
  'mystery-escape': ['Istilah', 'Kategori', 'Petunjuk', 'Pembahasan', ...BANTUAN],
  'sort-match': ['Kategori', 'Pembahasan'],
  'mystery-island-3d': ['Istilah', 'Pembahasan', ...BANTUAN],
  'kart-racing': ['Istilah', 'Pembahasan', ...BANTUAN],
  petualangan: ['Istilah', 'Kategori', 'Petunjuk', 'Pembahasan', ...BANTUAN],
  nusantara: ['Istilah', 'Pembahasan', ...BANTUAN],
};

const CONTOH_SOAL: { tanya: string; opsi: string[]; benar: number; kelompok: string; isi: Record<Label, string> }[] = [
  {
    tanya: 'Organisme yang berperan sebagai produsen di sawah adalah ...',
    opsi: ['Belalang', 'Padi', 'Ular', 'Elang'],
    benar: 1,
    kelompok: 'Produsen',
    isi: { Istilah: 'Produsen', Kategori: 'Peran Makhluk Hidup', Petunjuk: 'Cari makhluk hidup yang membuat makanannya sendiri.', Pembahasan: 'Padi membuat makanan sendiri lewat fotosintesis.', Prasyarat: 'Proses tumbuhan membuat makanan dengan bantuan cahaya disebut ... | [x] Fotosintesis | [ ] Pernapasan | [ ] Penguapan', 'Penjelasan konsep': 'Produsen adalah makhluk hidup yang membuat makanannya sendiri, sedangkan konsumen memakan makhluk hidup lain.', Penguatan: 'Manakah yang membuat makanannya sendiri di kolam? | [x] Ganggang | [ ] Ikan | [ ] Katak' },
  },
  {
    tanya: 'Belalang termasuk konsumen tingkat pertama.',
    opsi: ['Benar', 'Salah'],
    benar: 0,
    kelompok: 'Konsumen',
    isi: { Istilah: 'Konsumen I', Kategori: 'Peran Makhluk Hidup', Petunjuk: 'Perhatikan apa yang dimakan belalang.', Pembahasan: 'Belalang memakan tumbuhan secara langsung.', Prasyarat: 'Makhluk hidup yang memakan makhluk hidup lain disebut ... | [x] Konsumen | [ ] Produsen | [ ] Pengurai', 'Penjelasan konsep': 'Konsumen tingkat pertama memakan produsen, konsumen tingkat kedua memakan konsumen tingkat pertama.', Penguatan: 'Kambing memakan rumput, maka kambing adalah konsumen tingkat ... | [x] Pertama | [ ] Kedua | [ ] Ketiga' },
  },
];

const CONTOH_KELOMPOK: [string, string[]][] = [
  ['Produsen', ['Padi', 'Rumput liar']],
  ['Konsumen', ['Belalang', 'Katak', 'Ular']],
];

export function contohMarkdown(genre: JenisPrompt): string {
  const baris = ['# Ekosistem Sawah', 'Mapel: IPA', 'Kelas: VII', '', '## Soal'];
  CONTOH_SOAL.forEach((c, i) => {
    baris.push(`${i + 1}. ${c.tanya}`);
    c.opsi.forEach((o, j) => baris.push(`- [${j === c.benar ? 'x' : ' '}] ${o}`));
    LABEL[genre].forEach(l => baris.push(`> ${l}: ${l === 'Kategori' && genre === 'sort-match' ? c.kelompok : c.isi[l]}`));
    baris.push('');
  });
  if (genre === 'sort-match') {
    baris.push('## Kelompok');
    CONTOH_KELOMPOK.forEach(([nama, isi]) => {
      baris.push(`### ${nama}`);
      isi.forEach(x => baris.push(`- ${x}`));
    });
    baris.push('');
  }
  baris.push('## Selesai');
  return baris.join('\n');
}

const ALUR: Record<JenisPrompt, string[]> = {
  'quiz-racing': [
    'Game: Quiz Racing (balapan, murid menjawab cepat sambil melaju).',
    'Soal pendek, paling banyak 20 kata. Pilihan jawaban paling banyak 5 kata.',
    'Istilah adalah label topik singkat di kartu soal (1 sampai 3 kata) dan tidak boleh berisi jawaban.',
    'Urutkan dari mudah ke sulit.',
  ],
  platform: [
    'Game: Adventure Quest (murid menjelajah peta 2D dan berhenti di pos misi).',
    'Setiap soal adalah satu pos misi. Istilah dipakai sebagai nama pos (1 sampai 3 kata).',
    'Urutkan sesuai alur materi dari pengenalan ke penerapan.',
  ],
  'mystery-escape': [
    'Game: Mystery Escape (murid menyelidiki ruangan terkunci; tiap soal adalah benda atau petunjuk yang harus dipecahkan).',
    'Susun alur penyelidikan: 1/3 awal soal mengamati fakta, 1/3 tengah menganalisis sebab-akibat, 1/3 akhir menyimpulkan atau menerapkan.',
    'Istilah adalah nama benda atau konsep yang diselidiki (1 sampai 3 kata), misalnya Termometer atau Rantai Makanan.',
    'Petunjuk harus mengarahkan cara berpikir tanpa menyebut jawaban.',
  ],
  'sort-match': [
    'Game: Sort & Match (murid memasukkan kartu istilah ke kelompok yang benar).',
    'Bagian Kelompok WAJIB: 2 sampai 4 kelompok, masing-masing 3 sampai 6 istilah singkat (paling banyak 4 kata), total paling banyak 24 istilah.',
    'Setiap istilah hanya boleh muncul di satu kelompok.',
  ],
  'kart-racing': [
    'Game: Kart Racing (balapan kart, murid menjawab soal di gerbang pengetahuan sepanjang lintasan).',
    'Soal pendek, paling banyak 20 kata. Pilihan jawaban paling banyak 5 kata.',
    'Istilah adalah label topik singkat (1 sampai 3 kata) dan tidak boleh berisi jawaban.',
    'Urutkan dari mudah ke sulit.',
  ],
  'mystery-island-3d': [
    'Game: Mystery Island 3D (murid menjelajah pulau dan membuka gerbang dengan menjawab soal).',
    'Istilah dipakai sebagai nama gerbang atau tugu (1 sampai 3 kata).',
    'Urutkan dari mudah ke sulit.',
  ],
  nusantara: [
    'Game: Ekspedisi Nusantara 3D (petualangan delapan bab: balap kart, candi, sungai, kapal, dan pulau; soal muncul acak di sepanjang jalan).',
    'Soal pendek, paling banyak 20 kata. Pilihan jawaban paling banyak 5 kata.',
    'Setiap soal harus bisa dijawab sendiri tanpa bergantung pada soal lain karena urutannya diacak.',
    'Istilah adalah label topik singkat (1 sampai 3 kata) dan tidak boleh berisi jawaban.',
  ],
  petualangan: [
    'Game: Petualangan Dunia (soal dibagi otomatis ke beberapa dunia berurutan; dunia awal mudah, dunia akhir paling menantang).',
    'Urutkan soal dari mudah ke sulit karena urutan menentukan dunia.',
    'Setiap soal WAJIB punya Istilah (1 sampai 3 kata, nama konsep) dan Kategori.',
    'Pakai 2 sampai 4 nama Kategori yang sama berulang di seluruh soal agar dunia pengelompokan bisa dibuat.',
  ],
};

export function buatPromptAi(opts: { materi: string; subject: string; className: string; jumlah: number; genre: JenisPrompt }): string {
  const sort = opts.genre === 'sort-match';
  const label = LABEL[opts.genre];
  const petunjuk = label.includes('Petunjuk');
  return [
    'Kamu adalah guru yang menyusun soal untuk game belajar. Kerjakan tugas ini tanpa bertanya balik.',
    '',
    'DATA',
    `Mata pelajaran: ${opts.subject.trim() || '-'}`,
    `Kelas: ${opts.className.trim() || '-'}`,
    'Materi:',
    opts.materi.trim() || '-',
    '',
    'ALUR GAME',
    ...ALUR[opts.genre].map(t => `- ${t}`),
    '',
    'TUGAS',
    `- Buat tepat ${opts.jumlah} soal dalam bahasa Indonesia yang baku dan sesuai tingkat kelas.`,
    '- Pilihan ganda: tepat 4 pilihan, tepat satu benar. Boleh ada beberapa soal Benar/Salah dengan pilihan persis "Benar" dan "Salah".',
    '- Pilihan salah harus masuk akal (miskonsepsi umum), bukan asal.',
    '- Jangan pakai pilihan "semua benar", "semua salah", atau "A dan B".',
    petunjuk ? '- Petunjuk dan Pembahasan masing-masing tepat 1 kalimat. Petunjuk tidak boleh menyebut jawaban.' : '- Pembahasan tepat 1 kalimat.',
    ...(label.includes('Prasyarat') ? [
      '- Prasyarat adalah soal lebih mudah tentang konsep dasar yang dibutuhkan. Penguatan adalah soal setara dengan contoh atau angka berbeda. Keduanya satu baris: pertanyaan, lalu 3 pilihan dipisah tanda |, jawaban benar diawali [x] dan yang lain [ ].',
      '- Penjelasan konsep 1 sampai 2 kalimat. Prasyarat, Penjelasan konsep, dan Penguatan tidak boleh menyebut jawaban soal utama.',
    ] : []),
    sort ? '- Isi juga bagian Kelompok sesuai alur game di atas.' : '- Jangan menulis bagian Kelompok.',
    '',
    'ATURAN KELUARAN (WAJIB DIPATUHI, GURU AKAN MENYALIN JAWABANMU APA ADANYA)',
    '- Balas dengan SATU blok kode saja: baris pertama ```markdown, isi sesuai FORMAT, baris terakhir ```. Satu blok itu adalah seluruh jawabanmu.',
    '- Tidak boleh ada satu huruf pun di luar blok kode: tanpa salam, pengantar, penutup, catatan, saran, ajakan, atau penjelasan.',
    '- Di dalam blok kode dilarang memakai tabel, HTML, emoji, huruf tebal (**), huruf miring, atau rumus LaTeX. Tulis rumus dengan teks biasa, misalnya x^2 atau H2O.',
    '- Baris pertama di dalam blok kode harus diawali "# " lalu judul. Tutup isi dengan baris "## Selesai" dan jangan menulis apa pun setelahnya selain penutup blok kode.',
    '- Tandai jawaban benar dengan "- [x]" dan pilihan lain dengan "- [ ]". Jangan beri huruf A/B/C/D di depan pilihan.',
    `- Setiap soal diikuti baris keterangan yang diawali "> " dengan label berikut, berurutan, satu baris per label: ${label.join(', ')}.`,
    '- Jangan bertanya balik. Bila materi kurang lengkap, tetap buat soal terbaik dari materi yang ada.',
    '',
    'PERIKSA SEBELUM MEMBALAS (jangan tulis hasil pemeriksaan)',
    `- Jumlah soal tepat ${opts.jumlah}, bernomor 1 sampai ${opts.jumlah}.`,
    '- Setiap soal punya tepat satu "- [x]".',
    `- Setiap soal punya semua baris keterangan: ${label.join(', ')}.`,
    sort ? '- Bagian Kelompok ada, 2 sampai 4 kelompok, tidak ada istilah yang muncul dua kali.' : '- Tidak ada bagian Kelompok.',
    '- Tidak ada teks di luar blok kode.',
    '',
    'FORMAT (salin strukturnya, ganti isinya)',
    '```markdown',
    contohMarkdown(opts.genre),
    '```',
  ].join('\n');
}

function bacaSoalBantu(baris: string): SoalBantu | undefined {
  const [tanya, ...sisa] = baris.split('|');
  const pilihan = sisa.map(x => /^\s*(?:\[\s*([xX✓✔]?)\s*\])?\s*(.*)$/.exec(x) || ['', '', '']);
  const benar = pilihan.map((p, i) => (p[1] ? i : -1)).filter(i => i >= 0);
  if (benar.length !== 1) return undefined;
  return rapikanSoalBantu({ prompt: tanya, options: pilihan.map(p => p[2]), correctIndex: benar[0] });
}

export function parseMateriMarkdown(md: string): RancanganMateri {
  const out: RancanganMateri = { title: '', subject: '', className: '', missions: [], categories: [], items: [], warnings: [] };
  const lines = md
    .replace(/\r/g, '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map(l => l.replace(/^\s*```.*$/, '').replace(/\*\*/g, '').replace(/^\s*\\?([#>*-])/, '$1'))
    .slice(0, 900);
  let bagian: 'soal' | 'kelompok' | 'lain' = 'soal';
  let cur: { prompt: string; options: string[]; correct: number[]; explanation: string; hint: string; term: string; category: string; prasyarat?: SoalBantu; penjelasan?: string; penguatan?: SoalBantu } | null = null;
  let kategori = -1;
  const tutup = () => {
    if (!cur) return;
    const opts = cur.options.slice(0, 4);
    const benar = cur.correct.filter(i => i < opts.length);
    const i = out.missions.length;
    if (cur.prompt.length < 4 || opts.length < 2) {
      out.warnings.push(`Soal ${i + 1} dilewati: perlu pertanyaan dan minimal 2 pilihan.`);
    } else if (out.missions.length >= 20) {
      out.warnings.push('Maksimal 20 soal; sisanya dilewati.');
    } else {
      if (benar.length !== 1) out.warnings.push(`Soal ${i + 1}: tandai tepat satu jawaban benar dengan [x]. Pilihan pertama dipakai.`);
      const tf = opts.length === 2 && /^benar$/i.test(opts[0]) && /^salah$/i.test(opts[1]);
      out.missions.push({
        id: uid('m', i),
        title: cur.term || `Soal ${i + 1}`,
        kind: tf ? 'tf' : 'mcq',
        prompt: cur.prompt,
        options: tf ? ['Benar', 'Salah'] : opts,
        correctIndex: benar.length ? benar[0] : 0,
        points: 100,
        explanation: cur.explanation,
        hint: cur.hint || undefined,
        ...(cur.category ? { category: cur.category } : {}),
        ...(cur.prasyarat ? { prasyarat: cur.prasyarat } : {}),
        ...(cur.penjelasan ? { penjelasan: cur.penjelasan } : {}),
        ...(cur.penguatan ? { penguatan: cur.penguatan } : {}),
        x: 500 + i * 440,
        y: 520,
      });
    }
    cur = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    let m: RegExpExecArray | null;
    if ((m = /^#\s+(.+)$/.exec(line))) { out.title = bersih(m[1], 80); continue; }
    if (/^##\s*selesai\b/i.test(line)) break;
    if ((m = /^##\s+(.+)$/.exec(line))) {
      tutup();
      const h = m[1].toLowerCase();
      bagian = /kelompok|kategori/.test(h) ? 'kelompok' : /soal|pertanyaan/.test(h) ? 'soal' : 'lain';
      continue;
    }
    if ((m = /^(mapel|mata pelajaran)\s*:\s*(.+)$/i.exec(line))) { out.subject = bersih(m[2], 50); continue; }
    if ((m = /^kelas\s*:\s*(.+)$/i.exec(line))) { out.className = bersih(m[1], 30); continue; }
    if (bagian === 'kelompok') {
      if ((m = /^###\s+(.+)$/.exec(line))) {
        if (out.categories.length >= 6) { out.warnings.push('Maksimal 6 kelompok.'); kategori = -1; continue; }
        out.categories.push(bersih(m[1], 48));
        kategori = out.categories.length - 1;
        continue;
      }
      if ((m = /^[-*]\s+(.+)$/.exec(line)) && kategori >= 0 && out.items.length < 30) {
        const label = bersih(m[1].replace(/^\[[ xX]\]\s*/, ''), 80);
        if (label) out.items.push({ id: uid('s', out.items.length), label, categoryIndex: kategori, points: 100, explanation: `${label} termasuk ${out.categories[kategori]}.` });
      }
      continue;
    }
    if (bagian !== 'soal') continue;
    if ((m = /^\d+[.)]\s+(.+)$/.exec(line))) {
      tutup();
      cur = { prompt: bersih(m[1].replace(/^soal\s*\d*\s*[:.)-]\s*/i, ''), 320), options: [], correct: [], explanation: '', hint: '', term: '', category: '' };
      continue;
    }
    if (!cur) continue;
    if ((m = /^[-*+]\s+\[\s*([xX✓✔]?)\s*\]\s*(.+)$/.exec(line))) {
      if (m[1]) cur.correct.push(cur.options.length);
      cur.options.push(bersih(m[2].replace(/^[A-Ea-e][.)]\s+/, ''), 120));
      continue;
    }
    if ((m = /^[-*+]\s+(.+)$/.exec(line))) { cur.options.push(bersih(m[1].replace(/^[A-Ea-e][.)]\s+/, ''), 120)); continue; }
    if ((m = /^>?\s*(?:jawaban|kunci)(?:\s+benar)?\s*:\s*\(?([A-Ea-e])\)?\b/i.exec(line)) && cur.options.length) {
      const idx = m[1].toLowerCase().charCodeAt(0) - 97;
      if (idx < cur.options.length) cur.correct = [idx];
      continue;
    }
    if ((m = /^[A-Ea-e][.)]\s+(.+)$/.exec(line))) { cur.options.push(bersih(m[1], 120)); continue; }
    if ((m = /^>\s*istilah\s*:\s*(.+)$/i.exec(line))) { cur.term = bersih(m[1], 56); continue; }
    if ((m = /^>\s*kategori\s*:\s*(.+)$/i.exec(line))) { cur.category = bersih(m[1], 48); continue; }
    if ((m = /^>\s*(prasyarat|penguatan)\s*:\s*(.+)$/i.exec(line))) {
      const jenis = m[1].toLowerCase() as 'prasyarat' | 'penguatan';
      cur[jenis] = bacaSoalBantu(m[2]);
      if (!cur[jenis]) out.warnings.push(`Soal ${out.missions.length + 1}: baris ${m[1]} dilewati. Tulis pertanyaan | [x] jawaban benar | [ ] pilihan lain.`);
      continue;
    }
    if ((m = /^>\s*penjelasan konsep\s*:\s*(.+)$/i.exec(line))) { cur.penjelasan = bersih(m[1], 400); continue; }
    if ((m = /^>\s*(pembahasan|penjelasan)\s*:\s*(.+)$/i.exec(line))) { cur.explanation = bersih(m[2], 280); continue; }
    if ((m = /^>\s*petunjuk\s*:\s*(.+)$/i.exec(line))) { cur.hint = bersih(m[1], 200); continue; }
    if ((m = /^>\s*(.+)$/.exec(line))) { cur.explanation = bersih(`${cur.explanation} ${m[1]}`, 280); continue; }
    if (!cur.options.length) cur.prompt = bersih(`${cur.prompt} ${line}`, 320);
  }
  tutup();
  if (out.categories.length === 1) out.warnings.push('Bagian Kelompok perlu minimal 2 kelompok.');
  if (!out.missions.length && !out.items.length) out.warnings.push('Tidak ada soal yang terbaca. Pastikan memakai format contoh.');
  return out;
}
