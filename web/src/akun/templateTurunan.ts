import { JENJ_LABEL, TEMPLATE_KURIKULUM, type TplKur } from './templateKurikulum';

import { JENIS, normal, type Jenis } from './templateWarna';
import { isiTopik, type Interaksi, type IsiTopik } from './isi';
import { susunMisi } from '../game-studio/templateMisi';
import { BATAS_INSPEKSI, panjangTampil } from '../perangkat-ajar/materi/utils/aturanSlide';
import { cariIkonDariTeks } from '../perangkat-ajar/materi/utils/ikonIlustrasi';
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

const HURUF = 'ABCDE';
const MOTS = 'MOTS · ', HOTS = 'HOTS · ';

const isiDari = (t: TplKur): IsiTopik | undefined => isiTopik(Number(t.id.replace('kur-', '')), t.topik);

const bersih = (s: string): string => s.replace(/\s*\|\s*/g, ' / ');

const inggris = (t: TplKur): boolean => /Bahasa Inggris/.test(t.mapel);

const EN = /\b(the|you|your|is|are|write|what|how|they|this)\b/i, ID = /\b(yang|dan|untuk|dengan|adalah|kamu|atau)\b/i;

const namaKonsep = (k: string): string => {
  const i = k.indexOf(':');
  return i > 0 && i <= 48 ? k.slice(0, i).trim() : '';
};

type Pg = { q: string; opsi: string[]; benar: number; bahas: string };

const soalPg = (q: Pg): string => `[Soal] ${bersih(q.q)} | ${q.opsi.map((o, j) => `${HURUF[j]}. ${bersih(o)}`).join(' | ')} | Kunci: ${HURUF[q.benar]}`;

const IKON_MAPEL: [RegExp, string[]][] = [
  [/Jasmani/, ['trofi', 'hati', 'jam']],
  [/Agama|Qur|Akidah|Fikih|Kebudayaan Islam/, ['buku', 'hati', 'bintang']],
  [/Pancasila/, ['perisai', 'orang', 'bintang']],
  [/Bahasa Indonesia/, ['buku', 'pensil', 'speaker']],
  [/Bahasa Inggris/, ['speaker', 'buku', 'bumi']],
  [/Bahasa Arab/, ['speaker', 'buku', 'bulan']],
  [/Matematika/, ['kalkulator', 'segitiga', 'kubus']],
  [/Fisika/, ['atom', 'magnet', 'roket']],
  [/Kimia/, ['labu', 'atom', 'api']],
  [/Biologi/, ['tumbuhan', 'mata', 'otak']],
  [/Alam/, ['tumbuhan', 'matahari', 'air']],
  [/Sejarah/, ['buku', 'jam', 'lokasi']],
  [/Sosial|Sosiologi|Geografi/, ['bumi', 'lokasi', 'orang']],
  [/Ekonomi|Akuntansi|Bisnis|Perkantoran/, ['koin', 'grafik', 'kalkulator']],
  [/Informatika|Jaringan|Perangkat Lunak|Basis Data/, ['komputer', 'roda-gigi', 'gembok']],
  [/Seni Musik/, ['speaker', 'telinga', 'bintang']],
  [/Teater/, ['orang', 'speaker', 'bintang']],
  [/Seni Rupa|Desain/, ['pensil', 'kamera', 'bintang']],
  [/Prakarya/, ['roda-gigi', 'pensil', 'lampu']],
  [/Otomotif|Sasis|Pemesinan/, ['mobil', 'roda-gigi', 'perisai']],
  [/Ketenagalistrikan|Penerangan/, ['lampu', 'baterai', 'petir']],
  [/Perhotelan/, ['rumah', 'orang', 'bintang']],
  [/Kuliner/, ['api', 'apel', 'jam']],
  [/Agribisnis/, ['tumbuhan', 'air', 'matahari']],
  [/Kesehatan/, ['hati', 'perisai', 'orang']],
  [/Busana/, ['pensil', 'orang', 'bintang']],
];

const ikonMapel = (m: string): string[] => IKON_MAPEL.find(([r]) => r.test(m))?.[1] ?? ['buku', 'lampu', 'bintang'];

const label = (s: string, n = 22): string => {
  const x = s.replace(/[,>|:]/g, ' ').replace(/\s+/g, ' ').trim();
  return x.length <= n ? x : x.slice(0, n).replace(/\s+\S*$/, '').replace(/\s+(dan|atau|and|or|of|the|dengan|di|untuk|pada|yang|sebagai)$/i, '');
};

const ikonDari = (s: string): string => {
  const i = cariIkonDariTeks(s);
  return i.jenis === 'svg' ? i.nama : i.jenis === 'emoji' ? i.emoji : '';
};

const panjangBaris = (baris: string[]): number =>
  panjangTampil({ judul: baris[0].replace(/^\[Slide\]\s*/, '').split(' | ')[0], isi: baris.slice(1).join('\n') });

const denganGambar = (baris: string[], gambar: string): string[] =>
  panjangBaris(baris) > BATAS_INSPEKSI.perluVisual ? [baris[0], gambar, ...baris.slice(1)] : baris;

const gambarKonsep = (judul: string, poin: string[], cadangan: string[], gerak: string): string => {
  const item = poin.map(x => {
    const nama = x.includes(':') ? x.slice(0, x.indexOf(':')).trim() : '';
    return { ikon: ikonDari(nama) || ikonDari(x), nama: nama.length <= 22 ? label(nama) : '' };
  }).filter((x, i, a) => x.ikon && x.nama && x.ikon !== 'silang' && a.findIndex(y => y.ikon === x.ikon) === i).slice(0, 3);
  const pakai = item.length >= 2 ? item.map(x => `${x.ikon}:${x.nama}`) : cadangan;
  return `[Ilustrasi] ${pakai.join(', ')} | gerak: ${gerak} | ukuran: kecil | teks: ${bersih(judul)}`;
};

const GERAK_KONSEP = ['melayang', 'berdenyut', 'gelombang', 'lompat'];

const bahasaMapel = (t: TplKur): boolean => /^Bahasa (Indonesia|Inggris|Arab)/.test(t.mapel);

const tanpaKutip = (s: string): string => s.trim().replace(/^["“]([\s\S]*)["”]$/, '$1');

const dialogDari = (s: string): string[] => {
  const d = [...s.matchAll(/(?:^|\s)([A-Z][\w-]{0,15}):\s*["“]([^"”]+)["”]/g)].map(m => `[Dialog] ${m[1]}: ${bersih(m[2])}`);
  return d.length >= 2 && !/\b(Thesis|Argument|Reiteration):/.test(s) ? d.slice(0, 5) : [];
};

const akhiri = (s: string): string => bersih(s).replace(/[.?!]*$/, '.');

function barisInteraksi(i: Interaksi, geser: number): string {
  if (i.jenis !== 'j') return `[${i.jenis === 't' ? 'Terbuka' : 'Curah'}] ${bersih(i.tanya)}`;
  const n = i.opsi.length, g = i.kunci >= 0 ? geser % n : 0;
  const opsi = i.opsi.map((_, j) => bersih(i.opsi[(j + g) % n]));
  return `[Jajak] ${bersih(i.tanya)} | ${opsi.join(' | ')}${i.kunci >= 0 ? ` | Kunci: ${HURUF[(i.kunci - g + n) % n]}` : ''}`;
}

function cekPemahaman(isi: IsiTopik, dipakai: string, ing: boolean, no: number): string[] {
  const sisa = [isi.soal[3], isi.soal[2], isi.soalSulit[1]].find(q => q && q.q !== dipakai);
  return [
    ...(sisa ? [`[Jajak] ${bersih(sisa.q)} | ${sisa.opsi.map(bersih).join(' | ')} | Kunci: ${HURUF[sisa.benar]}`] : []),
    ...isi.miskonsepsi.slice(0, 2).map((m, i) => {
      const benar = (no + i) % 2 === 0 && m.benar.length >= 20 && m.benar.length <= 160;
      return `[Jajak] ${ing ? 'True or false?' : 'Benar atau keliru?'} ${akhiri(benar ? m.benar : m.keliru)} | ${ing ? 'True | False' : 'Benar | Keliru'} | Kunci: ${benar ? 'A' : 'B'}`;
    }),
  ];
}

function soalBs(isi: IsiTopik, no: number): { baris: string; benar: boolean; bahas: string; asal: string } | null {
  const cand = [isi.soal[2], isi.soal[3], isi.soalSulit[1]].filter(Boolean).find(q => /(?:\.\.\.|…)\s*$/.test(q.q) && !/(?:\.\.\.|…).*(?:\.\.\.|…)\s*$/.test(q.q));
  if (cand) {
    const benar = no % 2 === 0;
    const o = cand.opsi[benar ? cand.benar : (cand.benar + 1) % cand.opsi.length];
    const k = `${cand.q.replace(/\s*(?:\.\.\.|…)\s*$/, '')} ${o}`.replace(/ke-\s+/g, 'ke-').replace(/\s+/g, ' ').trim().replace(/[.?!]*$/, '.');
    return { baris: `[Soal] ${bersih(k)} | Kunci: ${benar ? 'Benar' : 'Salah'}`, benar, bahas: cand.bahas, asal: cand.q };
  }
  const m = isi.miskonsepsi[1] || isi.miskonsepsi[0];
  return m ? { baris: `[Soal] ${bersih(m.keliru).replace(/[.?!]*$/, '.')} | Kunci: Salah`, benar: false, bahas: m.benar, asal: '' } : null;
}

function slideDasar(t: TplKur): string {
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
  const no = Number(t.id.replace('kur-', '')) || 0;
  const nama = isi.konsep.map(namaKonsep);
  const kunci = (isi.kaya.length ? isi.kaya.map(x => x.judul) : nama.filter(Boolean)).slice(0, 2);
  const lb = isi.terbimbing;
  const ikm = ikonMapel(t.mapel);
  const bhs = bahasaMapel(t);
  const suara = ing ? 'en-US' : 'id-ID';
  const ps = isi.pasang.slice(0, 4);
  const arab = /Arab/.test(t.mapel);
  const bs = soalBs(isi, no);
  const ip = ps.length ? ps[no % ps.length] : null;
  const isian = ip ? `[Soal] ${ing ? `Write the English word for "${bersih(ip[1])}".` : arab ? `Tuliskan kosakata bahasa Arab untuk "${bersih(ip[1])}".` : `Istilah apa yang berarti "${bersih(ip[1])}"?`} | Isian: ${[...new Set([ip[0], ip[0].replace(/-/g, '')])].map(bersih).join('; ')}` : '';
  const jodoh = ps.length >= 2 ? `[Soal] ${ing ? 'Match each word with its meaning.' : 'Jodohkan setiap istilah dengan artinya.'} | ${ps.map(([k, v]) => `${bersih(k)} = ${bersih(v)}`).join(' | ')}` : '';
  const dengarSoal = bhs && ps.length >= 3 && ip
    ? `[Soal] ${ing ? 'Listen to the word. What does it mean?' : 'Dengarkan kata yang dibacakan. Apa artinya?'} | ${ps.map(([, v], j) => `${HURUF[j]}. ${bersih(v)}`).join(' | ')} | Kunci: ${HURUF[ps.indexOf(ip)]} | Audio: ${bersih(ip[0])} | Bahasa: ${suara}`
    : '';
  const ks = isi.kasus;
  const ksIng = !!ks && tag(ks.situasi) === en && ing;
  const lama = ing && ['VII', 'VIII', 'IX', 'X', 'XI', 'XII'].includes(t.kelas);
  const mis = isi.miskonsepsi[0];
  const nalar = mis ? `[Soal] Temanmu berpendapat: ${bersih(mis.keliru).replace(/[.?!]*$/, '')}. Setujukah kamu? Jelaskan alasanmu. => ${bersih(mis.benar)}` : '';
  const latihan = [
    { judul: ing ? 'Practice 1: Understand' : 'Latihan 1: Memahami', q: isi.soal[0], tambah: [bs?.baris || '', dengarSoal] },
    { judul: ing ? 'Practice 2: Apply' : 'Latihan 2: Menerapkan', q: isi.soal[1], tambah: [jodoh] },
    { judul: ing ? 'Practice 3: Reason' : 'Latihan 3: Menalar', q: isi.soalSulit[0], tambah: [isian, nalar] },
  ].filter(x => x.q);
  const peta = (isi.kaya.length >= 2 ? isi.kaya.map(x => x.judul) : nama.filter(Boolean).length >= 2 ? nama.filter(Boolean) : ps.map(p => p[0])).slice(0, 4);
  const dialog = bhs ? dialogDari(isi.contoh) : [];
  return [
    ...pembuka,
    `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | teks: ${bersih(t.mapel)}`,
    `[Bacaan] ${bersih(isi.apersepsi)}${tag(isi.apersepsi)}`,
    `[Curah] Tulis satu kata atau hal yang terlintas di pikiranmu saat mendengar "${bersih(t.topik)}".`,
    '[Slide] Tujuan Pembelajaran',
    '[Ilustrasi] lampu:Paham > roda-gigi:Terapkan > trofi:Berhasil | gerak: lompat',
    '[Info] Setelah pelajaran ini, kamu mampu:',
    ...isi.tujuan.slice(0, 4).map(x => `[Poin] ${bersih(x)}.`),
    ...(isi.kasus ? [
      `[Langkah] MOTS: memahami konsep, lalu menerapkannya pada contoh dan latihan.${id}`,
      `[Langkah] HOTS: menganalisis kasus nyata, menilai pendapat, lalu mencipta karya sendiri.${id}`,
    ] : []),
    `[Slide] Apersepsi dan Pemantik${id}`,
    `[Tips] Pikirkan sendiri dulu, diskusikan dengan teman sebangku selama dua menit, lalu tulis jawabanmu.${id}`,
    ...isi.pemantik.slice(0, 2).map(x => `[Terbuka] ${bersih(x)}`),
    ...(ps.length ? [
      ing ? `[Slide] Key Vocabulary${en}` : `[Slide] ${bhs ? 'Kosakata Kunci' : 'Istilah Kunci'} | Bahasa: id-ID`,
      ...ps.map(([k, v]) => { const ik = ikonDari(ing || arab ? v : k); return `[Kosakata] ${bersih(k)} | ${bersih(v)}${ik ? ` | Ikon: ${ik}` : ''}`; }),
      `[Tips] Tekan tombol suara, tirukan pengucapannya, lalu pakai satu istilah dalam kalimatmu sendiri.${id}`,
    ] : []),
    `[Slide] ${MOTS}${ing ? 'Overview' : 'Gambaran Umum'}${en}`,
    ...(peta.length >= 2 ? [`[Ilustrasi] ${peta.map((x, i) => `${ikonDari(x) || ikm[i % ikm.length]}:${label(x) || 'Ide'}`).join(' > ')} | gerak: gelombang | teks: Alur materi hari ini`] : []),
    `[Bacaan] ${bersih(isi.ringkas)} | Suara: ya`,
    `[Penting] Mengapa penting? ${bersih(isi.mengapa)}${tag(isi.mengapa)}`,
    ...isi.konsep.flatMap((k, i) => {
      const d = isi.kaya[i];
      if (!d) return nama[i]
        ? [`[Slide] ${MOTS}${bersih(nama[i])}${en}`, `[Bacaan] ${huruf(bersih(k.slice(k.indexOf(':') + 1).trim()))}`]
        : [`[Slide] ${MOTS}${ing ? 'Key Idea' : 'Konsep Kunci'} ${i + 1}${en}`, `[Bacaan] ${bersih(k)}`];
      const gambar = gambarKonsep(d.judul, d.poin, ikm, GERAK_KONSEP[i % GERAK_KONSEP.length]);
      const inti = [`[Slide] ${MOTS}${bersih(d.judul)}${en}`, `[Bacaan] ${bersih(d.jelas)}`, ...d.poin.map(x => `[Poin] ${bersih(x)}`)];
      const contoh = [`[Bacaan] ${bersih(d.contoh)} | Judul: ${ing ? 'Example' : 'Contoh di sekitarmu'}`, barisInteraksi(d.interaksi, no + i)];
      const utuh = denganGambar([...inti, ...contoh], gambar);
      return panjangBaris(utuh) <= BATAS_INSPEKSI.teksSlide
        ? utuh
        : [inti[0], gambar, ...inti.slice(1), ...denganGambar([`[Slide] ${MOTS}${ing ? 'Example' : 'Contoh'}: ${bersih(d.judul.split(':')[0])}${en}`, ...contoh], `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | ukuran: kecil`)];
    }),
    ...(isi.kegiatan ? [
      `[Slide] ${MOTS}${ing ? 'Match It' : 'Ayo Cocokkan'}${en}`,
      `[Soal] ${bersih(isi.kegiatan.instruksi)} | ${isi.kegiatan.pasang.map(([x, y]) => `${bersih(x)} = ${bersih(y)}`).join(' | ')}`,
    ] : []),
    `[Slide] ${MOTS}${ing ? 'Example in Real Life' : 'Contoh dalam Kehidupan'}${en}`,
    `[Bacaan] ${bersih(isi.contoh)}`,
    ...(isi.kaya.length > 1 ? [`[Jajak] ${lama ? 'Which ideas from the lesson can you find in this example?' : 'Konsep mana yang terlihat pada contoh ini?'} | ${isi.kaya.map(x => bersih(x.judul)).join(' | ')} | Pilih: banyak`] : []),
    `[Terbuka] ${lama ? 'Explain your choice. Then write one similar example from your own life.' : 'Jelaskan pilihanmu, lalu tulis satu contoh serupa yang pernah kamu lihat atau alami.'}`,
    ...(bhs ? [
      ing ? `[Slide] ${MOTS}Listening Practice${en}` : `[Slide] ${MOTS}${arab ? 'Menyimak dan Menirukan' : 'Menyimak'} | Bahasa: id-ID`,
      ...(dialog.length ? dialog : [`[Dengar] ${bersih(tanpaKutip(isi.contoh))} | Judul: ${ing ? 'Listening' : 'Simak'} | Tugas: ${ing ? 'Listen twice. What is the text about?' : 'Dengarkan dua kali. Apa inti yang kamu dengar?'} | Teks: sembunyi`]),
      `[Tips] Dengarkan dua kali: pertama untuk inti, kedua untuk rincian. Lalu tirukan dengan suara pelan.${id}`,
    ] : []),
    ...(lb ? denganGambar([
      `[Slide] ${MOTS}${ing ? 'Guided Example' : 'Contoh Terbimbing'}: ${bersih(lb.judul)}${tag(lb.langkah.join(' '))}`,
      ...lb.langkah.slice(0, 6).map(x => `[Langkah] ${bersih(x)}`),
      `[Jajak] ${lama ? 'Which step should we discuss again?' : 'Langkah mana yang perlu dijelaskan ulang?'} | ${lb.langkah.slice(0, 5).map((_, i) => `${lama ? 'Step' : 'Langkah'} ${i + 1}`).join(' | ')} | ${lama ? 'Everything is clear' : 'Semua sudah jelas'} | Pilih: banyak`,
    ], `[Ilustrasi] buku:${ing ? 'Read' : 'Baca'} > pensil:${ing ? 'Work' : 'Kerjakan'} > centang:${ing ? 'Check' : 'Periksa'} | gerak: gelombang | ukuran: kecil`) : []),
    `[Slide] ${MOTS}${ing ? 'Quick Check' : 'Cek Pemahaman'}${id}`,
    `[Tips] Pilih jawabanmu dulu, baru tekan Lihat kunci. Siapkan satu alasan untuk dibagikan.${id}`,
    ...cekPemahaman(isi, bs?.asal || '', ing, no),
    ...(isi.miskonsepsi.length ? [
      `[Slide] ${MOTS}Hindari Miskonsepsi`,
      '[Ilustrasi] silang:Keliru > centang:Benar | gerak: goyang',
      ...isi.miskonsepsi.slice(0, 2).flatMap(m => [`[Penting] Keliru: ${bersih(m.keliru)}`, `[Tips] Yang benar: ${bersih(m.benar)}`]),
    ] : []),
    ...latihan.slice(0, 2).flatMap(x => [`[Slide] ${MOTS}${x.judul}${en}`, soalPg(x.q), ...x.tambah.filter(Boolean)]),
    ...(ks ? [
      `[Slide] ${HOTS}${ksIng ? 'Case Study' : 'Studi Kasus'}${ksIng ? en : id}`,
      `[Ilustrasi] mikroskop:${ksIng ? 'Analyse' : 'Analisis'} > centang:${ksIng ? 'Evaluate' : 'Nilai'} > lampu:${ksIng ? 'Create' : 'Cipta'} | gerak: berdenyut`,
      `[Bacaan] ${bersih(ks.situasi)} | Judul: ${bersih(ks.judul)}`,
      `[Tips] ${bersih(ks.petunjuk)}`,
      `[Terbuka] ${bersih(ks.tanya)}`,
      `[Slide] ${HOTS}${ksIng ? 'Weigh the Opinions' : 'Adu Pendapat'}${ksIng ? en : id}`,
      `[Info] ${ksIng ? 'Two friends discuss the case. Check the reasons, not the person.' : 'Dua teman membahas kasus tadi. Nilailah alasannya, bukan orangnya.'}`,
      ...ks.pendapat.map(([n, x]) => `[Dialog] ${bersih(n)}: ${bersih(x)}`),
      `[Jajak] ${ksIng ? 'Whose reason is stronger?' : 'Pendapat siapa yang alasannya lebih kuat?'} | ${ks.pendapat.map(([n]) => bersih(n)).join(' | ')} | ${ksIng ? 'Both are partly right | Both need fixing' : 'Keduanya ada benarnya | Keduanya perlu diperbaiki'}`,
      `[Terbuka] ${ksIng ? 'Explain your choice. Use one idea from this lesson as evidence.' : `Jelaskan pilihanmu. Pakai satu konsep dari materi ${bersih(t.topik)} sebagai bukti.`}`,
    ] : []),
    ...latihan.slice(2).flatMap(x => [`[Slide] ${HOTS}${x.judul}${en}`, soalPg(x.q), ...x.tambah.filter(Boolean)]),
    ...(isi.tugas ? [
      `[Slide] ${HOTS}${ing ? 'Create Your Own' : 'Tantangan Mencipta'}${tag(isi.tugas.q)}`,
      `[Ilustrasi] roket:Coba > centang:Periksa > trofi:Bagikan | gerak: lompat`,
      `[Bacaan] ${bersih(isi.tugas.q)}`,
      `[Tips] Kriteria berhasil: ${bersih(isi.tugas.pedoman)}${tag(isi.tugas.pedoman)}`,
      `[Terbuka] ${lama ? 'Write your plan or your result here. What will you do first?' : 'Tuliskan rencana atau hasil tugasmu. Apa yang kamu kerjakan lebih dulu?'}`,
    ] : []),
    `[Slide] ${ing ? 'Discussion' : 'Pembahasan'}${en}`,
    `[Info] Cocokkan jawabanmu, lalu baca alasannya.${id}`,
    ...latihan.flatMap((x, i) => [
      `[Poin] ${x.judul.split(':')[0]}, ${ing ? 'no.' : 'soal'} 1: ${jw} ${HURUF[x.q.benar]}. ${bersih(x.q.bahas)}`,
      ...(i === 0 && bs ? [`[Poin] ${x.judul.split(':')[0]}, ${ing ? 'no.' : 'soal'} 2: ${bs.benar ? (ing ? 'True' : 'Benar') : (ing ? 'False' : 'Salah')}. ${bersih(bs.bahas)}${tag(bs.bahas)}`] : []),
    ]),
    `[Slide] ${ing ? 'Reflection' : 'Refleksi'}${id}`,
    '[Ilustrasi] otak:Paham, hati:Rasa, roket:Langkah | gerak: berdenyut',
    '[Jajak] Seberapa paham kamu dengan materi hari ini? | Jenis: paham',
    kunci.length ? `[Terbuka] Jelaskan dengan kata-katamu sendiri: ${kunci.map(bersih).join(' dan ')}.` : `[Terbuka] Jelaskan inti ${bersih(t.topik)} dengan kata-katamu sendiri dalam dua kalimat.`,
    '[Terbuka] Bagian mana yang paling sulit bagimu, dan apa rencanamu minggu ini untuk menguasainya?',
  ].join('\n');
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

export const slideTeks = (t: TplKur, v: Logat = 'us'): string => inggris(t) ? logatTeks(slideDasar(t), v) : slideDasar(t);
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
  const DS = (t: TplKur): string => `Slide siap tayang untuk ${t.topik}: bagian MOTS berisi materi tiap konsep, contoh kontekstual, kegiatan mencocokkan, dan latihan menerapkan; bagian HOTS berisi studi kasus, adu pendapat, soal menalar, dan tantangan mencipta. Dilengkapi jajak pendapat, jawaban terbuka, pembahasan, dan refleksi yang bisa diisi murid.`;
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
      out.push(pasang(dasar(t, 'learning-media-studio', () => ({ judul: jdl, mapel: t.mapel, kelas: t.kelas, teks: slideTeks(t, v) }), DS(t) + akhir)));
      out.push(pasang(dasar(t, 'quiz-studio', () => ({ judul: `Kuis ${jdl}`, mapel: t.mapel, kelas: t.kelas, md: kuisMd(t, v) }), DK(t) + akhir)));
      out.push(pasang(dasar(t, 'worksheet-studio', () => ({ ws: { ...lkpdSpek(t, v), title: `LKPD ${jdl}` } }), DL(t) + akhir)));
    }
  }
  return out;
}
