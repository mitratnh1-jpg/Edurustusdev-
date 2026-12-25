import type { Slide } from './materiHtml';
import type { SlideRole } from './slideModel';

export const BATAS_INSPEKSI = { teksSlide: 700, baris: 8, elemenVisual: 8, judul: 80, labelPanjang: 40, perluVisual: 500 } as const;

type Dasar = Pick<Slide, 'judul' | 'isi'> & Partial<Slide>;

const TAG = /^\s*(?:[-•*]\s+)?\[([^\]]{2,20})\]\s*/;
const PENGATURAN = /^(?:bahasa|lang|suara|kunci|pilih|jenis|ikon|gerak|motion|ukuran|teks\s*:\s*(?:sembunyi|hide)|text\s*:\s*hide|audio)\b\s*:?/i;
const LABEL = /^(?:judul|tugas|teks|text|arti|title|task)\s*:\s*/i;

export const barisTampil = (isi: string): string[] =>
  String(isi || '').split(/\r?\n/).map((b) => {
    const m = TAG.exec(b);
    if (!m) return b.trim();
    const jenis = m[1].toLowerCase();
    if (jenis === 'bahasa') return '';
    const bagian = b.slice(m[0].length).split('|').map((x) => x.trim()).filter(Boolean);
    const sembunyi = bagian.some((x) => /^(?:teks|text)\s*:\s*(?:sembunyi|hide)$/i.test(x));
    return bagian
      .filter((x, i) => !PENGATURAN.test(x) && !(sembunyi && i === 0))
      .map((x) => (jenis === 'ilustrasi' && !LABEL.test(x) ? x.split(/[>,]/).map((y) => y.split(':')[1]?.trim() || '').filter(Boolean).join(' ') : x.replace(LABEL, '')))
      .filter(Boolean)
      .join(' ')
      .replace(/\*\*|==|__/g, '');
  }).filter(Boolean);

export const panjangTampil = (s: Dasar): number => [s.judul, ...barisTampil(s.isi), s.keyMessage || ''].filter(Boolean).join(' ').length;

export const adaVisualSlide = (s: Dasar): boolean =>
  !!s.gambar || !!s.video || (!!s.visualIntent && s.visualIntent.type !== 'none') || /^\s*\[ilustrasi\]|\|\s*ikon\s*:/im.test(String(s.isi || ''));

export const adaLatihanSlide = (s: Dasar): boolean =>
  s.kind === 'soal' || s.bagian === 'soal' || (/^\s*(?:latihan|practice)\b/i.test(String(s.judul || '')) && !!String(s.isi || '').trim()) || /^\s*\[(?:soal|jajak|terbuka)\]/im.test(String(s.isi || ''));

export function peranDariJudul(judul: string): SlideRole | null {
  const j = String(judul || '').toLowerCase();
  if (/\b(refleksi|reflection)\b/.test(j)) return 'reflection';
  if (/\b(rangkuman|kesimpulan|ringkasan|summary|conclusion)\b/.test(j)) return 'summary';
  if (/\b(tujuan pembelajaran|learning (?:goals?|objectives?))\b/.test(j)) return 'context';
  if (/\b(apersepsi|pemantik|warm[- ]?up)\b/.test(j)) return 'hook';
  if (/\b(studi kasus|case study)\b/.test(j)) return 'case-study';
  if (/\b(contoh|example)\b/.test(j)) return 'worked-example';
  return null;
}

const potongKalimat = (t: string, maks: number): string[] => {
  const kalimat = t.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) || [t];
  const out: string[] = [];
  let kini = '';
  for (const k of kalimat) {
    if (kini && (kini + k).trim().length > maks) { out.push(kini.trim()); kini = ''; }
    kini += k;
  }
  if (kini.trim()) out.push(kini.trim());
  return out;
};

function pecahBaris(b: string, maks: number): string[] {
  if (barisTampil(b).join(' ').length <= maks) return [b];
  const m = TAG.exec(b);
  if (!m) return b.includes('|') ? [b] : potongKalimat(b, maks);
  if (m[1].toLowerCase() !== 'bacaan') return [b];
  const [teks = '', ...opsi] = b.slice(m[0].length).split('|').map((x) => x.trim());
  const lanjut = opsi.filter((x) => !/^judul\s*:/i.test(x));
  return potongKalimat(teks, maks).map((t, i) => [`[Bacaan] ${t}`, ...(i ? lanjut : opsi)].join(' | '));
}

function kelompokkan(baris: string[], maks: number): string[][] {
  const out: string[][] = [];
  let kini: string[] = [];
  let n = 0;
  for (const b of baris) {
    const p = barisTampil(b).join(' ').length;
    const p1 = p ? p + 1 : 0;
    const tampil = kini.filter((x) => barisTampil(x).length).length;
    if (kini.length && (n + p1 > maks || (p > 0 && tampil >= BATAS_INSPEKSI.baris))) { out.push(kini); kini = []; n = 0; }
    kini.push(b);
    n += p1;
  }
  if (kini.length) out.push(kini);
  return out;
}

function judulRapi(judul: string): { judul: string; sisa: string } {
  const j = String(judul || '').trim();
  if (j.length <= BATAS_INSPEKSI.judul) return { judul: j, sisa: '' };
  const m = /^(.{8,76}?)\s*(?:[:;]| [-–—] )\s*(.+)$/.exec(j);
  if (m) return { judul: m[1].trim(), sisa: m[2].trim() };
  const t = j.slice(0, BATAS_INSPEKSI.judul - 2);
  return { judul: `${t.slice(0, Math.max(t.lastIndexOf(' '), 20)).trimEnd()}…`, sisa: j };
}

export function rapikanSlide<T extends Dasar>(s: T): T[] {
  if (s.kind === 'soal' || s.content?.length) return [s];
  const { judul, sisa } = judulRapi(s.judul);
  const kaya = /^\s*\[[^\]]{2,20}\]/m.test(s.isi || '');
  const mentah = String(s.isi || '').split(/\r?\n/).filter((b) => b.trim());
  const bahasa = mentah.filter((b) => /^\s*\[bahasa\]/i.test(b));
  const isi = [...(sisa ? [kaya ? `[Bacaan] ${sisa}` : sisa] : []), ...mentah.filter((b) => !bahasa.includes(b))];
  const rapi = { ...s, judul, isi: [...bahasa, ...isi].join('\n') };
  const muat = panjangTampil(rapi) <= (adaVisualSlide(s) ? BATAS_INSPEKSI.teksSlide : BATAS_INSPEKSI.perluVisual) && barisTampil(rapi.isi).length <= BATAS_INSPEKSI.baris;
  if (muat) return [sisa || judul !== s.judul ? rapi : s];
  const ruang = BATAS_INSPEKSI.perluVisual - judul.length - 8 - (s.keyMessage || '').length;
  const baris = isi.flatMap((b) => pecahBaris(b, ruang));
  let potongan = kelompokkan(baris, ruang);
  if (potongan.length < 2) return [rapi];
  for (let maks = ruang - 40; maks > 120; maks -= 40) {
    const coba = kelompokkan(baris, maks);
    if (coba.length > potongan.length) break;
    potongan = coba;
  }
  return potongan.map((p, i) => ({ ...s, judul: i ? `${judul} (${i + 1})` : judul, isi: [...bahasa, ...p].join('\n') }));
}

export const rapikanSemua = <T extends Dasar>(slides: T[]): T[] => slides.flatMap((s) => rapikanSlide(s));

const B = BATAS_INSPEKSI;

export function aturanPemeriksa(bentuk: 'teks' | 'json'): string[] {
  const umum = [
    `- Judul slide paling panjang ${B.judul} karakter dan menyatakan isi slide, bukan "Slide 1" atau "Lanjutan".`,
    `- Teks yang terbaca murid paling banyak ${B.teksSlide} karakter per slide (judul ikut dihitung) dan paling banyak ${B.baris} baris. Bila lebih, pecah menjadi dua slide dengan judul berbeda.`,
  ];
  return bentuk === 'teks' ? [
    ...umum,
    `- Slide dengan teks lebih dari ${B.perluVisual} karakter wajib memuat satu [Ilustrasi] yang menjelaskan isinya.`,
    '- Tidak ada slide kosong: setiap [Slide] diikuti minimal dua baris isi.',
    '- Rangkaian wajib memuat minimal satu slide contoh, minimal satu slide latihan atau pertanyaan, dan ditutup slide berjudul "Refleksi" atau "Rangkuman".',
    '- Situasi atau tokoh pembuka dipakai lagi pada contoh dan latihan, bukan hanya di slide pertama.',
  ] : [
    ...umum,
    '- Setiap slide memuat keyMessage (satu kalimat) serta objectiveIds atau conceptIds dari daftar ID yang tersedia. Jangan membuat ID baru.',
    '- layout harus sesuai role. Bila ragu, kosongkan layout; aplikasi memilihkannya.',
    `- visualIntent selain "none" wajib berisi purpose, altText, dan keyElements (paling banyak ${B.elemenVisual}). Elemen dan label paling panjang ${B.labelPanjang} karakter; nama pada relationships sama persis dengan keyElements.`,
    '- Diagram teknis wajib memuat accuracyNotes yang menyebut batasannya.',
    '- Rangkaian wajib memuat role worked-example atau case-study, practice atau assessment, dan reflection atau summary.',
    '- Situasi pembuka dipakai lagi pada contoh dan latihan, bukan hanya di slide pertama.',
  ];
}
