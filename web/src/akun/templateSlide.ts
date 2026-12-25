import type { TplKur } from './templateKurikulum';
import { isiTopik, type Interaksi, type IsiTopik, type KonsepKaya } from './isi';
import { BATAS_INSPEKSI, panjangTampil } from '../perangkat-ajar/materi/utils/aturanSlide';
import { cariIkonDariTeks } from '../perangkat-ajar/materi/utils/ikonIlustrasi';

export const FASE: Record<string, string> = { I: 'A', II: 'A', III: 'B', IV: 'B', V: 'C', VI: 'C', VII: 'D', VIII: 'D', IX: 'D', X: 'E', XI: 'F', XII: 'F' };

export const huruf = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const huruf1 = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export const HURUF = 'ABCDE';
const MOTS = 'MOTS · ', HOTS = 'HOTS · ';

export const isiDari = (t: TplKur): IsiTopik | undefined => isiTopik(Number(t.id.replace('kur-', '')), t.topik);

export const bersih = (s: string): string => s.replace(/\s*\|\s*/g, ' / ');

export const inggris = (t: TplKur): boolean => /Bahasa Inggris/.test(t.mapel);

const EN = /\b(the|you|your|is|are|write|what|how|they|this)\b/i;
export const ID = /\b(yang|dan|untuk|dengan|adalah|kamu|atau)\b/i;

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


const SINGKATAN = /(?:^|\s)(?:No|QS|HR|Hj|dll|dsb|dst|dr|Dr|Mr|Mrs|Ms|St|Jl|saw|swt|vs|[A-Z])\.$/;

export function kalimat(s: string): string[] {
  const out: string[] = [];
  let kini = '';
  for (const p of s.trim().split(/(?<=[.!?]["”)]?)\s+(?=["“(]?[A-Z0-9])/)) {
    kini = kini ? `${kini} ${p}` : p;
    if (!SINGKATAN.test(kini)) { out.push(kini); kini = ''; }
  }
  if (kini) out.push(kini);
  return out;
}

const intiSingkat = (s: string, maks = 240): string => {
  const k = kalimat(s);
  return k.length > 1 && `${k[0]} ${k[1]}`.length <= maks ? `${k[0]} ${k[1]}` : k[0] || s;
};

type Bahan = ReturnType<typeof siapkan>;

function siapkan(t: TplKur, isi: IsiTopik) {
  const ing = inggris(t), arab = /Arab/.test(t.mapel), bhs = bahasaMapel(t);
  const no = Number(t.id.replace('kur-', '')) || 0;
  const en = ing ? ' | Bahasa: en-US' : '', id = ing ? ' | Bahasa: id-ID' : '';
  const tag = (s: string): string => (ing ? (EN.test(s) && !ID.test(s) ? en : id) : '');
  const lama = ing && ['VII', 'VIII', 'IX', 'X', 'XI', 'XII'].includes(t.kelas);
  const ikm = ikonMapel(t.mapel);
  const ps = isi.pasang.slice(0, 4);
  const bs = soalBs(isi, no);
  const ks = isi.kasus;
  const ksIng = !!ks && ing && tag(ks.situasi) === en;
  const nama = (isi.kaya.length ? isi.kaya.map(x => x.judul) : isi.konsep.map(namaKonsep).filter(Boolean)).map(bersih);
  const jdl = (x: string, y: string): string => (ing ? x : y);
  const tanya = (x: string, y: string): string => (lama ? x : y);
  return { t, isi, ing, arab, bhs, no, en, id, tag, lama, ikm, ps, bs, ks, ksIng, nama, jdl, tanya };
}

const daftarNama = (a: string[], kata = 'dan'): string => {
  const q = a.map(x => `"${x}"`);
  return q.length < 3 ? q.join(` ${kata} `) : `${q.slice(0, -1).join(', ')}, ${kata} ${q[q.length - 1]}`;
};

const sampul = ({ t, isi, en, tag, ikm }: Bahan, suara: boolean): string[] => [
  `[Slide] ${t.topik}${en}`,
  `${t.mapel} kelas ${t.kelas}${FASE[t.kelas] ? `, Fase ${FASE[t.kelas]}` : ''}`,
  `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | teks: ${bersih(t.mapel)}`,
  `[Bacaan] ${bersih(isi.apersepsi)}${suara ? ' | Suara: ya' : ''}${tag(isi.apersepsi)}`,
];

const tujuan = ({ isi, ks, nama, id }: Bahan, akhir: string): string[] => [
  '[Slide] Tujuan Pembelajaran',
  '[Ilustrasi] lampu:Memahami > roda-gigi:Mengaplikasi > otak:Merefleksi | gerak: lompat',
  ...isi.tujuan.slice(0, 4).map(x => `[Poin] ${akhiri(x)}`),
  `[Langkah] Memahami (MOTS): ${daftarNama(nama.slice(0, 3))}.${id}`,
  `[Langkah] Mengaplikasi (MOTS ke HOTS): dari latihan sampai kasus nyata${ks ? ` "${bersih(ks.judul)}"` : ''}.${id}`,
  `[Langkah] Merefleksi: ${akhir}${id}`,
];

const istilah = ({ ps, ing, arab, bhs, en, id }: Bahan): string[] => ps.length ? [
  ing ? `[Slide] Key Vocabulary${en}` : `[Slide] ${bhs ? 'Kosakata Kunci' : 'Istilah Kunci'} | Bahasa: id-ID`,
  ...ps.map(([k, v]) => { const ik = ikonDari(ing || arab ? v : k); return `[Kosakata] ${bersih(k)} | ${bersih(v)}${ik ? ` | Ikon: ${ik}` : ''}`; }),
  `[Tips] Tekan tombol suara, tirukan pengucapannya, lalu pakai satu istilah dalam kalimatmu sendiri.${id}`,
] : [];

const cocokkan = ({ isi, jdl, en }: Bahan): string[] => isi.kegiatan ? [
  `[Slide] ${MOTS}${jdl('Match It', 'Ayo Cocokkan')}${en}`,
  `[Soal] ${bersih(isi.kegiatan.instruksi)} | ${isi.kegiatan.pasang.map(([x, y]) => `${bersih(x)} = ${bersih(y)}`).join(' | ')}`,
] : [];

function menyimak({ isi, ing, arab, bhs, en, id }: Bahan): string[] {
  if (!bhs) return [];
  const dialog = dialogDari(isi.contoh);
  return [
    ing ? `[Slide] ${MOTS}Listening Practice${en}` : `[Slide] ${MOTS}${arab ? 'Menyimak dan Menirukan' : 'Menyimak'} | Bahasa: id-ID`,
    ...(dialog.length ? dialog : [`[Dengar] ${bersih(tanpaKutip(isi.contoh))} | Judul: ${ing ? 'Listening' : 'Simak'} | Tugas: ${ing ? 'Listen twice. What is the text about?' : 'Dengarkan dua kali. Apa inti yang kamu dengar?'} | Teks: sembunyi`]),
    `[Tips] Dengarkan dua kali: pertama untuk inti, kedua untuk rincian. Lalu tirukan dengan suara pelan.${id}`,
  ];
}

function isianSoal({ ps, ing, arab, no }: Bahan): string {
  const ip = ps.length ? ps[no % ps.length] : null;
  if (!ip) return '';
  const q = ing ? `Write the English word for "${bersih(ip[1])}".` : arab ? `Tuliskan kosakata bahasa Arab untuk "${bersih(ip[1])}".` : `Istilah apa yang berarti "${bersih(ip[1])}"?`;
  return `[Soal] ${q} | Isian: ${[...new Set([ip[0], ip[0].replace(/-/g, '')])].map(bersih).join('; ')}`;
}

function dengarSoal({ ps, ing, bhs, no }: Bahan): string {
  const ip = ps.length >= 3 && bhs ? ps[no % ps.length] : null;
  if (!ip) return '';
  return `[Soal] ${ing ? 'Listen to the word. What does it mean?' : 'Dengarkan kata yang dibacakan. Apa artinya?'} | ${ps.map(([, v], j) => `${HURUF[j]}. ${bersih(v)}`).join(' | ')} | Kunci: ${HURUF[ps.indexOf(ip)]} | Audio: ${bersih(ip[0])} | Bahasa: ${ing ? 'en-US' : 'id-ID'}`;
}

const jodohSoal = ({ ps, ing }: Bahan): string =>
  ps.length >= 2 ? `[Soal] ${ing ? 'Match each word with its meaning.' : 'Jodohkan setiap istilah dengan artinya.'} | ${ps.map(([k, v]) => `${bersih(k)} = ${bersih(v)}`).join(' | ')}` : '';

const nalarSoal = ({ isi }: Bahan): string => {
  const m = isi.miskonsepsi[0];
  return m ? `[Soal] Temanmu berpendapat: ${bersih(m.keliru).replace(/[.?!]*$/, '')}. Setujukah kamu? Jelaskan alasanmu. => ${bersih(m.benar)}` : '';
};

const jajakPg = (q: Pg): string => `[Jajak] ${bersih(q.q)} | ${q.opsi.map(bersih).join(' | ')} | Kunci: ${HURUF[q.benar]}`;

const ikonKonsep = ({ ikm }: Bahan, d: KonsepKaya, i: number): string => gambarKonsep(d.judul, d.poin, ikm, GERAK_KONSEP[i % GERAK_KONSEP.length]);

const kerangka = (t: TplKur, konsep: 'kelas' | 'biasa'): string => {
  const ing = inggris(t), en = ing ? ' | Bahasa: en-US' : '';
  return [
    `[Slide] ${t.topik}${en}`,
    `${t.mapel} kelas ${t.kelas}${FASE[t.kelas] ? `, Fase ${FASE[t.kelas]}` : ''}`,
    '[Slide] Tujuan Pembelajaran',
    `[Poin] Menjelaskan konsep inti ${t.topik} dengan kata-kata sendiri.`,
    `[Poin] Menerapkan ${t.topik} pada satu contoh nyata.`,
    '[Slide] Apersepsi dan Pemantik',
    `[${konsep === 'kelas' ? 'Terbuka' : 'Poin'}] Apa yang sudah kamu ketahui atau alami terkait ${t.topik}?`,
    `[Slide] Materi: ${t.topik}`,
    '[Penting] Guru: tuliskan konsep, istilah, atau rumus kunci sesuai buku ajar dan materi Anda.',
    '[Slide] Refleksi',
    '[Poin] Apa satu hal baru yang kamu pahami hari ini?',
    '[Poin] Bagian mana yang masih membingungkan?',
  ].join('\n');
};

export function slideKelas(t: TplKur): string {
  const isi = isiDari(t);
  if (!isi || !isi.tujuan.length) return kerangka(t, 'kelas');
  const b = siapkan(t, isi), { ing, en, id, tag, lama, no, bs, ks, ksIng, nama, jdl, tanya, ikm } = b;
  const m = isi.miskonsepsi[0], lb = isi.terbimbing;
  const cek = [isi.soal[3], isi.soal[2], isi.soalSulit[1]].find(q => q && q.q !== bs?.asal);
  const nalar = isi.soalSulit[0];
  return [
    ...sampul(b, false),
    `[Curah] Tulis satu kata atau hal yang terlintas di pikiranmu saat mendengar "${bersih(t.topik)}".`,
    ...tujuan(b, 'bandingkan dugaan awalmu dengan pemahaman barumu.'),
    `[Slide] Apersepsi dan Pemantik${id}`,
    `[Tips] Pikirkan sendiri dulu, bicarakan dengan teman sebangku selama dua menit, lalu tulis jawabanmu.${id}`,
    `[Terbuka] ${bersih(isi.pemantik[0])}`,
    ...(m ? [
      `[Slide] Tebak Dulu${id}`,
      '[Ilustrasi] tanya, otak, lampu | gerak: goyang | ukuran: kecil',
      `[Info] Pilih dugaanmu sekarang. Kita periksa lagi pernyataan ini setelah belajar.${id}`,
      `[Jajak] ${akhiri(m.keliru)} Bagaimana menurutmu? | Benar | Keliru | Belum yakin`,
    ] : []),
    ...istilah(b),
    ...isi.kaya.flatMap((d, i) => [
      `[Slide] ${MOTS}${bersih(d.judul)}${en}`,
      ikonKonsep(b, d, i),
      `[Bacaan] ${bersih(intiSingkat(d.jelas))}`,
      ...d.poin.map(x => `[Poin] ${bersih(x)}`),
      `[Slide] ${MOTS}${jdl('Example', 'Contoh')}: ${bersih(d.judul.split(':')[0])}${en}`,
      `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | ukuran: kecil`,
      `[Bacaan] ${bersih(d.contoh)} | Judul: ${jdl('Example', 'Contoh di sekitarmu')}`,
      barisInteraksi(d.interaksi, no + i),
    ]),
    ...menyimak(b),
    ...cocokkan(b),
    ...(lb ? [
      `[Slide] ${MOTS}${jdl('Work It Out Together', 'Kerjakan Bersama')}: ${bersih(lb.judul)}${tag(lb.langkah.join(' '))}`,
      `[Ilustrasi] buku:${jdl('Read', 'Baca')} > pensil:${jdl('Work', 'Kerjakan')} > tanya:${jdl('Next step', 'Lanjutkan')} | gerak: gelombang | ukuran: kecil`,
      ...lb.langkah.slice(0, -1).map(x => `[Langkah] ${bersih(x)}`),
      `[Terbuka] ${tanya('One step is missing. What should come next? Write your step.', 'Masih ada satu langkah terakhir. Menurutmu, apa yang harus dilakukan? Tulis langkahmu.')}`,
      `[Slide] ${MOTS}${jdl('The Last Step', 'Langkah Terakhir')}${tag(lb.langkah.join(' '))}`,
      `[Ilustrasi] centang, trofi | gerak: lompat | ukuran: kecil`,
      `[Langkah] ${bersih(lb.langkah[lb.langkah.length - 1])}`,
      `[Info] ${tanya('Compare this step with your answers. A different idea is fine if the reason fits the earlier steps.', 'Bandingkan dengan jawaban kelasmu. Jawaban yang berbeda boleh saja, asalkan alasannya sesuai dengan langkah sebelumnya.')}`,
    ] : []),
    ...(cek ? [
      `[Slide] ${MOTS}${jdl('Quick Check', 'Cek Pemahaman')}${id}`,
      `[Tips] Pilih sendiri dulu. Siapkan satu alasan untuk dibagikan setelah hasil kelas tampil.${id}`,
      jajakPg(cek),
    ] : []),
    ...(isi.miskonsepsi.length ? [
      `[Slide] ${MOTS}Hindari Miskonsepsi`,
      '[Ilustrasi] silang:Keliru > centang:Benar | gerak: goyang',
      `[Info] Ingat dugaanmu di slide Tebak Dulu? Sekarang kita periksa.${id}`,
      ...isi.miskonsepsi.slice(0, 2).flatMap(x => [`[Penting] Keliru: ${bersih(x.keliru)}`, `[Tips] Yang benar: ${bersih(x.benar)}`]),
    ] : []),
    `[Slide] ${MOTS}${jdl('Practice: Quick Quiz', 'Latihan: Kuis Kilat')}${en}`,
    ...[soalPg(isi.soal[0]), soalPg(isi.soal[1]), bs?.baris || '', dengarSoal(b)].filter(Boolean),
    ...(ks ? [
      `[Slide] ${HOTS}${ksIng ? 'Case Study' : 'Studi Kasus'}${ksIng ? en : id}`,
      `[Ilustrasi] mikroskop:${ksIng ? 'Analyse' : 'Analisis'} > centang:${ksIng ? 'Evaluate' : 'Nilai'} > lampu:${ksIng ? 'Create' : 'Cipta'} | gerak: berdenyut`,
      `[Bacaan] ${bersih(ks.situasi)} | Judul: ${bersih(ks.judul)}`,
      `[Terbuka] ${bersih(ks.tanya)}`,
      `[Slide] ${HOTS}${ksIng ? 'Weigh the Opinions' : 'Adu Pendapat'}${ksIng ? en : id}`,
      `[Info] ${ksIng ? 'Two friends discuss the case. Check the reasons, not the person.' : 'Dua teman membahas kasus tadi. Nilailah alasannya, bukan orangnya.'}`,
      ...ks.pendapat.map(([n, x]) => `[Dialog] ${bersih(n)}: ${bersih(x)}`),
      `[Jajak] ${ksIng ? 'Whose reason is stronger?' : 'Pendapat siapa yang alasannya lebih kuat?'} | ${ks.pendapat.map(([n]) => bersih(n)).join(' | ')} | ${ksIng ? 'Both are partly right | Both need fixing' : 'Keduanya ada benarnya | Keduanya perlu diperbaiki'}`,
      `[Slide] ${HOTS}${ksIng ? 'Prove Your Reason' : 'Buktikan Alasanmu'}${ksIng ? en : id}`,
      `[Ilustrasi] mikroskop:${ksIng ? 'Evidence' : 'Bukti'} > otak:${ksIng ? 'Reason' : 'Alasan'} > centang:${ksIng ? 'Decision' : 'Keputusan'} | gerak: gelombang`,
      `[Tips] ${bersih(ks.petunjuk)}`,
      `[Terbuka] ${ksIng ? 'Write your decision and one piece of evidence from this lesson.' : `Tulis keputusanmu tentang kasus "${bersih(ks.judul)}" dan satu bukti dari materi hari ini.`}`,
    ] : []),
    ...(nalar ? [
      `[Slide] ${HOTS}${jdl('Think Deeper', 'Uji Nalar')}${id}`,
      '[Ilustrasi] otak, mikroskop, lampu | gerak: berdenyut | ukuran: kecil',
      `[Info] Jangan terburu-buru. Coret dulu pilihan yang pasti salah, lalu pilih yang alasannya paling kuat.${id}`,
      jajakPg(nalar),
    ] : []),
    ...(isi.tugas ? [
      `[Slide] ${HOTS}${jdl('Create Your Own', 'Tantangan Mencipta')}${tag(isi.tugas.q)}`,
      '[Ilustrasi] roket:Coba > centang:Periksa > trofi:Bagikan | gerak: lompat',
      `[Bacaan] ${bersih(isi.tugas.q)}`,
      `[Tips] Kriteria berhasil: ${bersih(isi.tugas.pedoman)}${tag(isi.tugas.pedoman)}`,
      `[Curah] ${tanya('Write one idea for this task. Choose the best ideas together.', 'Tulis satu ide untuk tugas ini. Setelah semua ide terkumpul, pilih yang paling menarik bersama-sama.')}`,
    ] : []),
    `[Slide] ${jdl('Reflection', 'Refleksi')}${id}`,
    '[Ilustrasi] otak:Paham, hati:Rasa, roket:Langkah | gerak: berdenyut',
    '[Jajak] Seberapa paham kamu dengan materi hari ini? | Jenis: paham',
    m ? `[Terbuka] Di awal ada pernyataan: "${bersih(m.keliru)}". Bagaimana kamu menjelaskannya sekarang, dan apa yang ingin kamu coba minggu ini?` : `[Terbuka] Jelaskan ${daftarNama(nama.slice(0, 2)) || bersih(t.topik)} dengan kata-katamu sendiri.`,
  ].join('\n');
}

export function slideBiasa(t: TplKur): string {
  const isi = isiDari(t);
  if (!isi || !isi.tujuan.length) return kerangka(t, 'biasa');
  const b = siapkan(t, isi), { ing, en, id, tag, no, bs, ks, ksIng, nama, jdl, tanya, ikm } = b;
  const lb = isi.terbimbing;
  const jw = jdl('Answer', 'Jawaban');
  const latihan = [
    { judul: jdl('Practice 1: Understand', 'Latihan 1: Memahami'), pg: [isi.soal[0]], tambah: [bs?.baris || '', dengarSoal(b)] },
    { judul: jdl('Practice 2: Apply', 'Latihan 2: Menerapkan'), pg: [isi.soal[1]], tambah: [jodohSoal(b), isianSoal(b)] },
    { judul: jdl('Practice 3: Reason', 'Latihan 3: Menalar'), pg: isi.soalSulit.slice(0, 2).filter(q => q.q !== bs?.asal), tambah: [] as string[] },
  ];
  const tampilLatihan = (x: typeof latihan[number], tingkat: string): string[] => [`[Slide] ${tingkat}${x.judul}${en}`, ...x.pg.map(soalPg), ...x.tambah.filter(Boolean)];
  const peta = nama.slice(0, 4);
  return [
    ...sampul(b, true),
    ...tujuan(b, 'periksa lagi dugaan awalmu dan tentukan langkah berikutnya.'),
    `[Slide] Apersepsi dan Pemantik${id}`,
    '[Ilustrasi] tanya, otak, pensil | gerak: goyang | ukuran: kecil',
    ...isi.pemantik.slice(0, 2).map(x => `[Info] Coba pikirkan: ${bersih(x)}`),
    `[Tips] Tulis dugaanmu di buku, walau belum yakin. Kamu akan memeriksanya lagi di slide ${jdl('Check Your First Guess', 'Periksa Dugaan Awal')}.${id}`,
    ...istilah(b),
    `[Slide] ${MOTS}${jdl('Overview', 'Gambaran Umum')}${en}`,
    ...(peta.length >= 2 ? [`[Ilustrasi] ${peta.map((x, i) => `${ikonDari(x) || ikm[i % ikm.length]}:${label(x) || 'Ide'}`).join(' > ')} | gerak: gelombang | teks: Alur materi hari ini`] : []),
    `[Bacaan] ${bersih(isi.ringkas)} | Suara: ya`,
    `[Penting] Mengapa penting? ${bersih(isi.mengapa)}${tag(isi.mengapa)}`,
    ...isi.kaya.flatMap((d, i) => {
      const s = d.interaksi, kunci = s.jenis === 'j' && s.kunci >= 0;
      return [
        `[Slide] ${MOTS}${bersih(d.judul)}${en}`,
        ikonKonsep(b, d, i),
        `[Bacaan] ${bersih(d.jelas)} | Suara: ya`,
        ...d.poin.map(x => `[Poin] ${bersih(x)}`),
        `[Slide] ${MOTS}${jdl('Example', 'Contoh')}: ${bersih(d.judul.split(':')[0])}${en}`,
        `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | ukuran: kecil`,
        `[Bacaan] ${bersih(d.contoh)} | Judul: ${jdl('Example', 'Contoh di sekitarmu')}`,
        kunci
          ? `[Tips] ${tanya('Find the part of this example that matches the points on the previous slide.', 'Cari bagian contoh ini yang cocok dengan poin di slide sebelumnya, lalu uji dirimu di slide berikutnya.')}`
          : `[Info] Coba kerjakan di buku: ${bersih(s.tanya)}${s.jenis === 'j' ? ` (${s.opsi.map(bersih).join(' / ')})` : ''}`,
        ...(kunci ? [
          `[Slide] ${MOTS}${jdl('Practice', 'Latihan')}: ${bersih(d.judul.split(':')[0])}${en}`,
          barisInteraksi(s, no + i).replace('[Jajak]', '[Soal]').split(' | ').map((x, n, a) => (n === 0 || n === a.length - 1 ? x : `${HURUF[n - 1]}. ${x}`)).join(' | '),
        ] : []),
      ];
    }),
    ...menyimak(b),
    ...(lb ? [
      `[Slide] ${MOTS}${jdl('Guided Example', 'Contoh Terbimbing')}: ${bersih(lb.judul)}${tag(lb.langkah.join(' '))}`,
      `[Ilustrasi] buku:${jdl('Read', 'Baca')} > pensil:${jdl('Work', 'Kerjakan')} > centang:${jdl('Check', 'Periksa')} | gerak: gelombang | ukuran: kecil`,
      ...lb.langkah.slice(0, 6).map(x => `[Langkah] ${bersih(x)}`),
      `[Tips] ${tanya('Cover the steps and try again on your own.', 'Tutup langkah-langkah ini, lalu coba kerjakan ulang sendiri di buku.')}`,
    ] : []),
    ...cocokkan(b),
    ...(isi.miskonsepsi.length ? [
      `[Slide] ${MOTS}Hindari Miskonsepsi`,
      '[Ilustrasi] silang:Keliru > centang:Benar | gerak: goyang',
      ...isi.miskonsepsi.slice(0, 2).flatMap(x => [`[Penting] Keliru: ${bersih(x.keliru)}`, `[Tips] Yang benar: ${bersih(x.benar)}`]),
    ] : []),
    ...latihan.slice(0, 2).flatMap(x => tampilLatihan(x, MOTS)),
    ...(ks ? [
      `[Slide] ${HOTS}${ksIng ? 'Case Study' : 'Studi Kasus'}${ksIng ? en : id}`,
      `[Ilustrasi] mikroskop:${ksIng ? 'Analyse' : 'Analisis'} > centang:${ksIng ? 'Evaluate' : 'Nilai'} > lampu:${ksIng ? 'Create' : 'Cipta'} | gerak: berdenyut`,
      `[Bacaan] ${bersih(ks.situasi)} | Judul: ${bersih(ks.judul)}`,
      `[Info] ${bersih(ks.tanya)}`,
      `[Slide] ${HOTS}${ksIng ? 'How to Analyse the Case' : 'Cara Menganalisis Kasus'}${ksIng ? en : id}`,
      ...(ksIng ? [
        `[Langkah] Write down two important facts from "${bersih(ks.judul)}".`,
        `[Langkah] Choose the idea that explains them: ${daftarNama(nama.slice(0, 3), 'or')}.`,
        `[Langkah] Use this hint: ${bersih(ks.petunjuk)}`,
        '[Langkah] Write your answer in three sentences: the fact, the idea, and your conclusion. You are done when your conclusion has a reason.',
      ] : [
        `[Langkah] Catat dua fakta terpenting dari kasus "${bersih(ks.judul)}".`,
        `[Langkah] Pilih konsep yang menjelaskannya: ${daftarNama(nama.slice(0, 3), 'atau')}.`,
        `[Langkah] Pakai petunjuk ini: ${bersih(ks.petunjuk)}`,
        '[Langkah] Tulis jawabanmu dalam tiga kalimat: fakta, konsep, lalu kesimpulan. Selesai bila kesimpulanmu punya alasan.',
      ]),
      `[Slide] ${HOTS}${ksIng ? 'Weigh the Opinions' : 'Menilai Dua Pendapat'}${ksIng ? en : id}`,
      ...ks.pendapat.map(([n, x]) => `[Dialog] ${bersih(n)}: ${bersih(x)}`),
      `[Langkah] ${ksIng ? 'Find one fact in the case that supports each opinion.' : 'Cari satu fakta dari kasus yang mendukung setiap pendapat.'}`,
      `[Langkah] ${ksIng ? 'Decide whose reason is stronger, then write one sentence to improve the weaker one.' : 'Tentukan alasan yang lebih kuat, lalu tulis satu kalimat untuk memperbaiki pendapat yang lebih lemah.'}`,
    ] : []),
    ...tampilLatihan(latihan[2], HOTS),
    ...(isi.miskonsepsi[0] ? [`[Slide] ${HOTS}${jdl('Practice 4: Evaluate', 'Latihan 4: Menilai Pendapat')}${id}`, nalarSoal(b)] : []),
    ...(isi.tugas ? [
      `[Slide] ${HOTS}${jdl('Create Your Own', 'Tantangan Mencipta')}${tag(isi.tugas.q)}`,
      '[Ilustrasi] roket:Coba > centang:Periksa > trofi:Selesai | gerak: lompat',
      `[Bacaan] ${bersih(isi.tugas.q)}`,
      `[Langkah] ${tanya('Plan: list what you need and set a finishing time.', 'Rencanakan: tulis bahan yang kamu perlukan dan waktu selesainya.')}`,
      `[Langkah] ${tanya('Do the task, then check it with the criteria below. Improve one part.', 'Kerjakan, cocokkan dengan kriteria di bawah, lalu perbaiki satu bagian.')}`,
      `[Tips] Kriteria berhasil: ${bersih(isi.tugas.pedoman)}${tag(isi.tugas.pedoman)}`,
    ] : []),
    ...denganGambar([
      `[Slide] ${jdl('Discussion', 'Pembahasan')}${en}`,
      ...latihan.flatMap((x, i) => {
        const l = x.judul.split(':')[0];
        return [
          ...x.pg.map((q, n) => `[Poin] ${l}, ${jdl('no.', 'soal')} ${n + 1}: ${jw} ${HURUF[q.benar]}. ${bersih(q.bahas)}`),
          ...(i === 0 && bs ? [`[Poin] ${l}, ${jdl('no.', 'soal')} 2: ${bs.benar ? jdl('True', 'Benar') : jdl('False', 'Salah')}. ${bersih(bs.bahas)}${tag(bs.bahas)}`] : []),
        ];
      }),
    ], '[Ilustrasi] centang, lampu, buku | gerak: berdenyut | ukuran: kecil'),
    `[Slide] ${jdl('Check Your First Guess', 'Periksa Dugaan Awal')}${id}`,
    '[Ilustrasi] otak:Paham, hati:Rasa, roket:Langkah | gerak: berdenyut',
    '[Langkah] Buka lagi dugaan awalmu di buku. Tandai yang sudah tepat, lalu perbaiki yang keliru.',
    `[Langkah] Jelaskan dengan kata-katamu sendiri: ${daftarNama(nama.slice(0, 2))}.`,
    '[Langkah] Tulis satu bagian yang masih sulit dan rencanamu minggu ini untuk menguasainya.',
    `[Slide] ${jdl('Summary', 'Rangkuman')}${en}`,
    `[Ilustrasi] ${ikm.join(', ')} | gerak: melayang | ukuran: kecil`,
    ...isi.kaya.map(d => `[Poin] ${bersih(d.judul)}: ${bersih(kalimat(d.jelas)[0])}`),
    ...(isi.miskonsepsi[0] ? [`[Penting] Ingat: ${bersih(isi.miskonsepsi[0].benar)}${tag(isi.miskonsepsi[0].benar)}`] : []),
  ].join('\n');
}
