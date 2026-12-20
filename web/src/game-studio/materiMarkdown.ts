import type { GameGenre, Mission, SortItem } from './types';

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

export const CONTOH_MARKDOWN = `# Ekosistem Sawah
Mapel: IPA
Kelas: VII

## Soal
1. Organisme yang berperan sebagai produsen di sawah adalah?
- [ ] Belalang
- [x] Padi
- [ ] Ular
- [ ] Elang
> Pembahasan: Padi membuat makanan sendiri lewat fotosintesis.
> Petunjuk: Cari makhluk hidup yang berfotosintesis.

2. Belalang termasuk konsumen tingkat pertama.
- [x] Benar
- [ ] Salah
> Pembahasan: Belalang memakan tumbuhan secara langsung.

## Kelompok
### Produsen
- Padi
- Rumput liar
### Konsumen
- Belalang
- Katak
- Ular
`;

export function buatPromptAi(opts: { materi: string; subject: string; className: string; jumlah: number; genre: GameGenre }): string {
  const sort = opts.genre === 'sort-match';
  return [
    'Kamu adalah guru yang menyusun soal latihan untuk game belajar.',
    `Mata pelajaran: ${opts.subject || '-'}`,
    `Kelas: ${opts.className || '-'}`,
    'Materi:',
    opts.materi.trim() || '-',
    '',
    `Buat ${opts.jumlah} soal pilihan ganda (4 pilihan, satu jawaban benar) dan boleh beberapa soal benar/salah, sesuai tingkat kelas tersebut, dalam bahasa Indonesia.`,
    sort ? 'Buat juga bagian Kelompok: 2 sampai 4 kelompok, masing-masing 3 sampai 6 kata atau istilah singkat dari materi.' : 'Bagian Kelompok boleh ditambahkan bila materinya cocok untuk mengelompokkan istilah.',
    'Jawab HANYA dengan teks Markdown persis seperti format di bawah, tanpa penjelasan lain, tanpa tabel, tanpa HTML, tanpa blok kode.',
    'Tandai jawaban benar dengan [x] dan pilihan lain dengan [ ]. Pembahasan dan petunjuk singkat (maksimal 1 kalimat).',
    '',
    'FORMAT:',
    CONTOH_MARKDOWN,
  ].join('\n');
}

export function parseMateriMarkdown(md: string): RancanganMateri {
  const out: RancanganMateri = { title: '', subject: '', className: '', missions: [], categories: [], items: [], warnings: [] };
  const lines = md.replace(/\r/g, '').replace(/^```[a-z]*\n?|```$/gm, '').split('\n').slice(0, 800);
  let bagian: 'soal' | 'kelompok' | 'lain' = 'soal';
  let cur: { prompt: string; options: string[]; correct: number[]; explanation: string; hint: string } | null = null;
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
        title: `Soal ${i + 1}`,
        kind: tf ? 'tf' : 'mcq',
        prompt: cur.prompt,
        options: tf ? ['Benar', 'Salah'] : opts,
        correctIndex: benar.length ? benar[0] : 0,
        points: 100,
        explanation: cur.explanation,
        hint: cur.hint || undefined,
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
      cur = { prompt: bersih(m[1], 320), options: [], correct: [], explanation: '', hint: '' };
      continue;
    }
    if (!cur) continue;
    if ((m = /^[-*]\s+\[([ xX])\]\s*(.+)$/.exec(line))) {
      if (m[1].toLowerCase() === 'x') cur.correct.push(cur.options.length);
      cur.options.push(bersih(m[2], 120));
      continue;
    }
    if ((m = /^[-*]\s+(.+)$/.exec(line))) { cur.options.push(bersih(m[1], 120)); continue; }
    if ((m = /^>\s*(pembahasan|penjelasan)\s*:\s*(.+)$/i.exec(line))) { cur.explanation = bersih(m[2], 280); continue; }
    if ((m = /^>\s*petunjuk\s*:\s*(.+)$/i.exec(line))) { cur.hint = bersih(m[1], 200); continue; }
    if ((m = /^>\s*(.+)$/.exec(line))) { cur.explanation = bersih(`${cur.explanation} ${m[1]}`, 280); continue; }
    cur.prompt = bersih(`${cur.prompt} ${line}`, 320);
  }
  tutup();
  if (out.categories.length === 1) out.warnings.push('Bagian Kelompok perlu minimal 2 kelompok.');
  if (!out.missions.length && !out.items.length) out.warnings.push('Tidak ada soal yang terbaca. Pastikan memakai format contoh.');
  return out;
}
