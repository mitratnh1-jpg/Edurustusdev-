import { mediaSoal, ringkasJudul } from './soalLatihan';
/**
 * Pembuat HTML materi otomatis (deck slide interaktif) dari data unit hasil parser Excel.
 * Slide disusun otomatis oleh buildSlides(), bisa disunting guru (judul, isi, urutan), lalu
 * buildMateriHtml() merender satu halaman HTML mandiri. Footer Rutusdev Edu ditambahkan halaman().
 * JavaScript di hasil HTML hanya memakai karakter ASCII (aman untuk Blogger).
 */
import type { WorkflowUnit } from '../../workflow/types';
import { halaman } from './bloggerWrap';
import { barisSoal, parseSoalBaris, urlGambar } from './soalLatihan';
import { jadikanPoin, kelompokPoin, pisahAudio, ukuranPoin, type BarisAudio, type OpsiPoin } from './poinSlide';
import { parseLkpd } from './lkpd';
import { parseRefleksi } from './rubrikRefleksi';
import { rapikanSlide } from './aturanSlide';
import { cssGayaTambahan, petaGaya, type GayaTambahan } from './gayaDeck';
import { adaJalurKirim, KIRIM_KOSONG, type KirimOpsi } from './kirimHasil';
import { apersepsiDariKegiatanAwal, parseApersepsi, parseMateriLampiran } from './apersepsiMateri';
import { getLangkahKegiatanAwal } from '../../rpp/utils/kegiatanAwal';
import { gambarUrl, videoEmbed } from './mediaLink';
import { adaRich, CSS_RICH, renderMediaPosisi, renderRich, type SlideMedia } from './slideRich';
import { loadStored, saveStored } from '../../rpp/utils/persistence';
import { CSS_VISUAL, renderVisual, visualMenggantikanIsi, type VisualInstruction } from './visualRegistry';
import { adalahPreset, CSS_LAYOUT, CSS_PRESET, KELAS_PRESET, type PresetDeck } from './slideStyles';
import type { ContentBlock, SlideLayout, SlideRole } from './slideModel';
import { adaPenandaKaya, CSS_KAYA, kayaAdaAudio, renderKaya, segmenKaya } from './slideKaya';
import { CSS_LIVE, JS_LIVE } from './interaksiKelasDeck';
import { idRefleksi, idSoal, kananJodoh } from './interaksiKelas';
import { CSS_ISTILAH, rapikanHtml } from './rapikanTeks';
import { CSS_IKON, cariIkon, htmlIkon } from './ikonIlustrasi';

export interface IdentitasMateri { schoolName?: string; mataPelajaran?: string; kelas?: string; fase?: string; logoSekolah?: string }
export interface UnitMateri { key: string; judul: string; jp?: string; elemen?: string; modul?: WorkflowUnit['modul'] }

/** Satu slide: isi berbaris; satu baris = satu kartu. Baris berformat "a | b" menjadi tabel. */
export type Bagian = 'tujuan' | 'apersepsi' | 'materi' | 'soal';

export interface Slide {
  id: string;
  /** Bagian materi yang diwakili slide ini. Kosong pada slide tambahan manual atau data lama. */
  bagian?: Bagian;
  judul: string;
  isi: string;
  /** 'soal' = latihan interaktif (format baris di soalLatihan.ts); lainnya = kartu biasa. */
  kind?: 'kartu' | 'soal';
  /** Nomor soal pertama pada slide soal (untuk penomoran berlanjut). */
  no?: number;
  /** Warna kartu: p, y, t, v, o, g, w (putih). Kosong = bergantian otomatis. */
  warna?: string;
  /** Tautan gambar (Google Drive, alamat gambar Google Foto, atau https biasa). */
  gambar?: string;
  /** Deskripsi alternatif untuk aksesibilitas gambar. */
  gambarAlt?: string;
  /** Tautan video (YouTube, Google Drive, Vimeo, atau tautan biasa). */
  video?: string;
  /** Teks kaya (tebal, miring, garis bawah, poin, rata teks) dari editor tulisan; HTML tersaring. Bila terisi, menggantikan isi/blok saat dirender. */
  rich?: string;
  ikonJudul?: string;
  /** Gembok untuk murid. Slide soal otomatis terkunci (kosong = terkunci): murid tidak bisa lanjut sebelum semua isian terisi. `false` = gembok dibuka guru. Slide lain hanya terkunci bila `true`. Guru di pratinjau tidak terkena kunci. */
  kunci?: boolean;
  /** Foto dan video bertautan dengan rata dan bingkai pilihan guru. */
  media?: SlideMedia[];
  /** Id konsep pada peta konsep yang diwakili slide ini. Kosong pada data lama atau slide yang belum dikaitkan. */
  conceptId?: string;
  /** Banyak konsep dapat dijelaskan dalam satu slide; conceptId dipertahankan untuk data lama. */
  conceptIds?: string[];

  // --- Model instruksional (Wave 6, schemaVersion 2). Semua opsional; `isi` tetap menjadi cadangan untuk data lama. ---
  schemaVersion?: 2;
  /** Fungsi instruksional slide (pemantik, konsep, proses, dst.). */
  role?: SlideRole;
  /** Pilihan tata letak; harus sah untuk role (lihat slideModel.LAYOUT_PER_ROLE). */
  layout?: SlideLayout;
  /** Satu pesan utama slide. */
  keyMessage?: string;
  /** Id tujuan pembelajaran (TujuanTerukur.id) yang dilayani slide ini. */
  objectiveIds?: string[];
  /** Blok konten terstruktur; `isi` adalah hasil perataannya. */
  content?: ContentBlock[];
  /** Instruksi visual terstruktur; dirender oleh visual registry, bukan HTML dari AI. */
  visualIntent?: VisualInstruction;
  /** Catatan guru. TIDAK diekspor ke HTML murid. */
  speakerNotes?: string;
  /** Sumber atau hal yang perlu diverifikasi guru. TIDAK diekspor ke HTML murid. */
  sourceNotes?: string[];
}

/** Gaya tampilan deck: 'saat-ini' (asli), 'minimalis' (modern minimalis), 'persegi' (persegi modern ala WordPress). */
export type GayaDeck = 'saat-ini' | 'minimalis' | 'persegi' | 'rutusdev-edu' | 'rutusdev' | GayaTambahan;

/** Efek perpindahan slide. */
export type EfekDeck = 'geser' | 'pudar' | 'zoom' | 'naik' | 'tanpa';

export const EFEK_DECK: { kode: EfekDeck; nama: string }[] = [
  { kode: 'geser', nama: 'Geser' },
  { kode: 'pudar', nama: 'Pudar' },
  { kode: 'zoom', nama: 'Zoom' },
  { kode: 'naik', nama: 'Naik' },
  { kode: 'tanpa', nama: 'Tanpa efek' },
];

/** Warna bawaan tiap gaya (untuk tampilan awal pemilih warna). */
export const WARNA_BAWAAN: Record<GayaDeck, { bg: string; huruf: string }> = {
  'saat-ini': { bg: '#fff1d0', huruf: '#1d1b2f' },
  minimalis: { bg: '#fafaf9', huruf: '#1f2937' },
  persegi: { bg: '#f6f7f7', huruf: '#1d2327' },
  'rutusdev-edu': { bg: '#F4F7FF', huruf: '#0A1F5C' },
  rutusdev: { bg: '#fcfbfa', huruf: '#0d0d0e' },
  ...petaGaya((g) => ({ bg: g.bg, huruf: g.huruf })),
};

export interface SampulOpsi {
  judul?: string;
  subjudul?: string;
  ikon?: string;
  sembunyikanLogo?: boolean;
  sembunyikanChip?: boolean;
  sembunyikanSekolah?: boolean;
}

export interface DeckOpsi {
  gaya: GayaDeck;
  sampulUnit?: Record<string, SampulOpsi>;
  tanpaIkonOtomatis?: boolean;
  /** Warna latar slide (#rrggbb). Kosong = bawaan gaya. */
  bg?: string;
  /** Warna huruf (#rrggbb). Kosong = bawaan gaya. */
  huruf?: string;
  /** Efek perpindahan slide. */
  efek?: EfekDeck;
  /** Logo tambahan (tautan). Dipakai hanya bila Identitas sekolah belum memiliki logo. */
  logo?: string;
  /** Preset desain opsional (Academic Clean, Expressive Learning, Technical/Vocational). Hanya mengubah design token. */
  preset?: PresetDeck;
  /** Slide Refleksi otomatis terkunci untuk murid sampai semua refleksi terisi (kosong = terkunci). `false` = gembok dibuka guru. */
  kunciRefleksi?: boolean;
  lihatLive?: boolean;
}

export const DECK_AWAL: DeckOpsi = { gaya: 'saat-ini', logo: '', efek: 'geser' };

/** Status gembok slide untuk murid. Slide soal otomatis terkunci kecuali guru membukanya (kunci === false). */
export const slideTerkunci = (s: Slide): boolean => (s.kind === 'soal' ? s.kunci !== false : !!s.kunci);

export const WARNA_KARTU: { kode: string; nama: string; hex: string }[] = [
  { kode: 'p', nama: 'Merah muda', hex: '#ff8fab' },
  { kode: 'y', nama: 'Kuning', hex: '#ffd23f' },
  { kode: 't', nama: 'Tosca', hex: '#4ecdc4' },
  { kode: 'v', nama: 'Ungu', hex: '#b69cff' },
  { kode: 'o', nama: 'Oranye', hex: '#ff9f5a' },
  { kode: 'g', nama: 'Hijau', hex: '#9be564' },
  { kode: 'w', nama: 'Putih', hex: '#ffffff' },
];

/** Kelas warna kartu ke-i pada sebuah slide: warna pilihan guru, atau bergantian otomatis. */
const kelasWarna = (s: Slide, i: number): string =>
  s.warna && WARNA_KARTU.some((w) => w.kode === s.warna) ? `c${s.warna}` : WARNA[i % 6];

/** Gambar dan video pada slide (tautan sudah dinormalkan, hanya https). */
function mediaSlide(s: Slide): string {
  let out = '';
  const g = gambarUrl(s.gambar).url;
  if (g) out += `<img class="im" src="${esc(g)}" alt="${esc(s.gambarAlt || '')}" loading="lazy" referrerpolicy="no-referrer">`;
  const v = videoEmbed(s.video);
  if (v.embed) {
    out += `<div class="vid"><iframe src="${esc(v.embed)}" title="Video" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  } else if (v.link) {
    out += `<p><a class="bt" href="${esc(v.link)}" target="_blank" rel="noopener">&#9654; Buka video</a></p>`;
  }
  return out;
}

const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ok = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.trim() !== '-';
const baris = (v: unknown): string[] => (ok(v) ? v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : []);
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter(ok).map((s) => s.trim()) : []);

const PER_SLIDE = 5;
const PER_SOAL = 3;
let seq = 0;
const nid = () => `s${Date.now().toString(36)}${(seq++).toString(36)}`;

/**
 * Susun slide otomatis dari data unit. HTML materi HANYA memuat empat bagian, berurutan:
 *   1. Tujuan Pembelajaran   (dari TP/ATP)
 *   2. Apersepsi dan Pemantik (kolom Excel "Apersepsi dan Pemantik"; cadangan: langkah Kegiatan Awal)
 *   3. Materi                 (kolom Excel "Materi Lampiran"; cadangan: bahan bacaan Lampiran 1)
 *   4. Quiz / Soal Latihan    (kolom Excel "Soal Latihan"; cadangan: pertanyaan uji bahan bacaan)
 * Bagian kosong dilewati; daftar panjang dipecah per 5 kartu (soal per 3).
 */
export function buildSlides(unit: WorkflowUnit): Slide[] {
  const r = unit.modul.rppFormat;
  const desain = r?.perencanaanMendalam?.desainPembelajaran;
  const lamp = r?.lampiran;
  const out: Slide[] = [];
  const add = (bagian: Bagian, judul: string, items: string[]) => {
    // Poin dikelompokkan per slide menurut jumlah poin dan panjang teks, agar tiap slide enak dibaca saat dipresentasikan.
    kelompokPoin(items, PER_SLIDE).forEach((grup, i) => {
      out.push({ id: nid(), bagian, judul: i === 0 ? judul : `${judul} (${i + 1})`, isi: grup.join('\n') });
    });
  };

  /** Satu butir RPP menjadi poin-poin; penanda "| Audio: ..." dipertahankan pada poin terakhir butir itu. */
  const poinButir = (butir: string, opsi?: OpsiPoin): string[] => {
    const x = pisahAudio(butir);
    const poin = x.teks ? jadikanPoin(x.teks, opsi) : [];
    if (x.audio) {
      const penanda = `Audio: ${x.audio}${x.bahasa ? ` | Bahasa: ${x.bahasa}` : ''}`;
      if (poin.length) poin[poin.length - 1] = `${poin[poin.length - 1]} | ${penanda}`;
      else poin.push(penanda);
    }
    return poin;
  };

  const addSoal = (judul: string, lines: string[]) => {
    for (let i = 0; i < lines.length; i += PER_SOAL) {
      out.push({
        id: nid(),
        bagian: 'soal',
        kind: 'soal',
        no: i + 1,
        judul: i === 0 ? judul : `${judul} (${i / PER_SOAL + 1})`,
        isi: lines.slice(i, i + PER_SOAL).join('\n'),
      });
    }
  };

  // 1. Tujuan pembelajaran
  const tp = unit.atpItems.length
    ? unit.atpItems.map((a) => `${a.kodeTp}: ${a.tujuanPembelajaran}`)
    : arr(desain?.tujuanPembelajaran);
  add('tujuan', 'Tujuan Pembelajaran', tp.flatMap((t) => poinButir(t, { pecahPanjang: false })));

  // 2. Apersepsi dan pemantik
  // Butir berpenanda ([Slide], [Bacaan], [Kosakata], [Dengar], [Dialog], [Ilustrasi], ...) menjadi slide kaya;
  // butir biasa tetap menjadi poin-poin seperti sebelumnya.
  segmenKaya(apersepsiUnit(unit), 'Apersepsi dan Pemantik').forEach((seg) => {
    if (seg.kaya) rapikanSlide({ judul: seg.judul, isi: seg.isi }).forEach((x) => out.push({ id: nid(), bagian: 'apersepsi', judul: x.judul, isi: x.isi }));
    else add('apersepsi', 'Apersepsi dan Pemantik', seg.butir.flatMap((b) => poinButir(b)));
  });

  // 3. Materi lampiran: butir biasa dipertahankan sebagai bacaan paragraf (bukan bullet); butir berpenanda menjadi slide kaya.
  const tambahBacaan = (daftar: string[]) => {
    const materi = daftar.map((butir) => String(butir || '').trim()).filter(Boolean);
    if (!materi.length) return;
    const paragraf: string[] = [];
    const audioBlok: ContentBlock[] = [];
    materi.forEach((butir) => {
      const x = pisahAudio(butir);
      const m = /^([^:]{3,60}):\s+(.+)$/.exec(x.teks);
      paragraf.push(m ? `${m[1]}: ${m[2]}` : x.teks);
      if (x.audio) audioBlok.push({ type: 'audio', label: m?.[1] || 'Audio materi', text: x.audio, language: x.bahasa || 'en-US', kind: 'vocabulary' });
    });
    const teksBacaan = paragraf.join('\n\n');
    out.push({ id: nid(), bagian: 'materi', judul: 'Materi Pembelajaran', isi: teksBacaan, schemaVersion: 2, role: 'explanation', layout: 'reading', keyMessage: 'Bacalah dan pahami uraian materi berikut.', objectiveIds: [], content: [{ type: 'reading' as const, heading: 'Bacaan Materi', paragraphs: paragraf }, ...audioBlok].slice(0, 8) });
  };
  segmenKaya(materiUnit(unit), 'Materi').forEach((seg) => {
    if (seg.kaya) rapikanSlide({ judul: seg.judul, isi: seg.isi }).forEach((x) => out.push({ id: nid(), bagian: 'materi', judul: x.judul, isi: x.isi }));
    else tambahBacaan(seg.butir);
  });

  // 4. Quiz / soal latihan: dari kolom Excel; bila kosong, memakai pertanyaan uji pada bahan bacaan
  const soalExcel = barisSoal(r?.soalLatihan);
  addSoal('Quiz: Soal Latihan', soalExcel.length ? soalExcel : arr(lamp?.bahanBacaan?.pertanyaanUji));

  return out;
}

const URUTAN_BAGIAN: Bagian[] = ['tujuan', 'apersepsi', 'materi', 'soal'];
const bagianSlide = (s: Slide): Bagian | undefined => s.bagian ?? (s.kind === 'soal' ? 'soal' : undefined);

/** Slide hasil suntingan lama (sebelum HTML materi dibatasi empat bagian) dibuang; tanpa penanda bagian = otomatis lagi. */
export function slideTersimpanValid(list?: Slide[]): Slide[] | undefined {
  if (!Array.isArray(list) || !list.some((s) => s.bagian)) return undefined;
  // Migrasi tampilan materi lama: slide materi tersimpan tanpa blok terstruktur menjadi bacaan paragraf.
  // Slide tujuan, apersepsi, soal, dan slide yang sudah disunting dengan blok eksplisit tidak disentuh.
  return list.map((s) => {
    if (s.bagian !== 'materi' || s.content?.length || adaRich(s) || !ok(s.isi) || adaPenandaKaya(s.isi)) return s;
    const paragraphs = s.isi.split(/\n{2,}|\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (!paragraphs.length) return s;
    return { ...s, schemaVersion: 2 as const, role: 'explanation' as const, layout: 'reading' as const, keyMessage: s.keyMessage || 'Bacalah dan pahami uraian materi berikut.', content: [{ type: 'reading' as const, heading: s.judul || 'Bacaan Materi', paragraphs }] };
  });
}

/**
 * Bila slide unit ini pernah disunting (tersimpan di peramban), ganti slide pada bagian tertentu agar HTML materi
 * ikut data RPP terbaru. Slide bagian lain dan slide tambahan manual tidak disentuh.
 */
export function samakanSlideTersimpan(unit: WorkflowUnit, bagian: Bagian[]): void {
  try {
    let semua = loadStored<Record<string, Slide[]>>('slides');
    if (!semua) {
      try { semua = JSON.parse(localStorage.getItem('rt_slides_v1') || '{}') || {}; const migrated = saveStored('slides', semua); if (migrated.ok) localStorage.removeItem('rt_slides_v1'); }
      catch { semua = {}; }
    }
    const tersimpan: Record<string, Slide[]> = semua ?? {};
    const lama = slideTersimpanValid(tersimpan[unit.key]);
    if (!lama) return;
    const baru = buildSlides(unit);
    let hasil = [...lama];
    for (const b of bagian) {
      const pengganti = baru.filter((s) => s.bagian === b);
      const pos = hasil.findIndex((s) => bagianSlide(s) === b);
      hasil = hasil.filter((s) => bagianSlide(s) !== b);
      let sisip = pos;
      if (sisip < 0) {
        const sebelum = URUTAN_BAGIAN.slice(0, URUTAN_BAGIAN.indexOf(b));
        sisip = 0;
        hasil.forEach((s, i) => {
          const x = bagianSlide(s);
          if (x && sebelum.includes(x)) sisip = i + 1;
        });
      }
      hasil.splice(sisip, 0, ...pengganti);
    }
    tersimpan[unit.key] = hasil;
    saveStored('slides', tersimpan);
  } catch {
    /* penyimpanan diblokir: slide otomatis tetap memakai data RPP */
  }
}

/** Butir apersepsi unit: kolom Excel; cadangan untuk data lama = langkah Kegiatan Awal yang memuat apersepsi/pemantik. */
export function apersepsiUnit(unit: WorkflowUnit): string[] {
  const r = unit.modul.rppFormat;
  const langsung = parseApersepsi(r?.apersepsiPemantik);
  if (langsung.length) return langsung;
  return apersepsiDariKegiatanAwal(getLangkahKegiatanAwal(r?.pengalamanBelajar, unit.judul));
}

/** Butir materi unit: kolom Excel "Materi Lampiran"; cadangan = bahan bacaan Lampiran 1. */
export function materiUnit(unit: WorkflowUnit): string[] {
  const r = unit.modul.rppFormat;
  const langsung = parseMateriLampiran(r?.materiLampiran);
  if (langsung.length) return langsung;
  const bb = r?.lampiran?.bahanBacaan;
  return [
    ...baris(bb?.pengantarFungsi),
    ...(ok(bb?.analogiIlustrasi) ? [`Analogi: ${bb?.analogiIlustrasi}`] : []),
    ...(bb?.pembahasan1 && ok(bb.pembahasan1.uraian) ? [`${bb.pembahasan1.judul || 'Pembahasan 1'}: ${bb.pembahasan1.uraian}`] : []),
    ...(bb?.pembahasan2 && ok(bb.pembahasan2.uraian) ? [`${bb.pembahasan2.judul || 'Pembahasan 2'}: ${bb.pembahasan2.uraian}`] : []),
  ];
}

const WARNA = ['cp', 'cy', 'ct', 'cv', 'co', 'cg'];
export const IKON_JUDUL_OTOMATIS = ['\u{1F3AF}', '\u{1F4A1}', '\u{1F4DA}', '\u{1F4AC}', '\u270D\uFE0F', '\u{1FA9F}'];

export const ikonJudulSlide = (s: Slide, i: number, opsi: DeckOpsi): string => {
  if (s.ikonJudul !== undefined) return s.ikonJudul;
  return opsi.tanpaIkonOtomatis ? '' : IKON_JUDUL_OTOMATIS[i % IKON_JUDUL_OTOMATIS.length];
};

const adaIkonSvg = (kode: string | undefined): boolean => !!kode && cariIkon(kode).jenis === 'svg';

const htmlIkonJudul = (kode: string): string => {
  const i = cariIkon(kode);
  if (i.jenis === 'emoji') return `<span class="ij" aria-hidden="true">${esc(i.emoji)}</span>`;
  if (i.jenis === 'svg') return `<span class="ij" aria-hidden="true">${htmlIkon(kode, 30)}</span>`;
  return '';
};

const CSS_IKON_JUDUL = '#ax h2 .ij{display:inline-block;margin-right:.35em;vertical-align:middle;line-height:1}#ax h2 .ij .kg-ik{display:inline-block;vertical-align:middle}#ax .em .kg-ik{margin:0 auto}';

/** Satu baris → isi kartu; teks sebelum ": " (maks 30 huruf) ditebalkan. */
function kartu(l: string): string {
  const m = /^(.{1,30}?):\s+(.+)$/.exec(l);
  return m ? `<b>${esc(m[1])}</b><br>${esc(m[2])}` : esc(l);
}

function isiSoal(s: Slide): string {
  const mulai = s.no ?? 1;
  const huruf = (j: number) => String.fromCharCode(65 + j);
  return baris(s.isi)
    .map((l, i) => {
      const q = parseSoalBaris(l);
      const no = mulai + i;
      const buka = (t: string) => `<div class="c ${kelasWarna(s, i)} qq" data-t="${t}" data-n="${no}" data-sq="${idSoal(q)}"><b>${no}. ${esc(q.q)}</b>${q.audio ? tombolAudio(q.audio, q.bahasa) : ''}${mediaSoal(q)}`;
      const cek = `<button type="button" class="cek">Periksa</button><span class="f"></span></div>`;
      if (q.tipe === 'pg' || q.tipe === 'bs') {
        const opsi = q.tipe === 'pg' ? q.opsi.map((o, j) => `${huruf(j)}. ${o}`) : ['Benar', 'Salah'];
        const kunci = q.tipe === 'pg' ? q.kunci : q.benar ? 0 : 1;
        return (
          buka('pg') +
          `<div class="q">` +
          opsi.map((o, j) => `<button type="button" class="o"${j === kunci ? ' data-c' : ''}>${esc(o)}</button>`).join('') +
          `<span class="f"></span></div></div>`
        );
      }
      if (q.tipe === 'pgk') {
        return (
          buka('pgk') +
          `<p>Pilih semua jawaban yang benar.</p>` +
          q.opsi
            .map((o, j) => `<button type="button" class="mo" aria-pressed="false"${q.kunci.includes(j) ? ' data-c' : ''}>${huruf(j)}. ${esc(o)}</button>`)
            .join('') +
          cek
        );
      }
      if (q.tipe === 'jodoh') {
        // Sisi kiri atau kanan yang hanya berisi tautan https:// ditampilkan sebagai gambar (bisa ditarik seperti teks).
        const gbr = (t: string) => /^https:\/\/\S+$/.test(t.trim());
        const isiSisi = (t: string) => (gbr(t) ? `<img src="${esc(urlGambar(t.trim()))}" alt="Gambar" loading="lazy" referrerpolicy="no-referrer">` : esc(t));
        const kanan = kananJodoh(q);
        const pilihan =
          `<option value="">Pilih pasangan</option>` +
          kanan.map((k) => `<option value="${k.j}"${gbr(k.b) ? ` data-img="${esc(urlGambar(k.b.trim()))}"` : ''}>${gbr(k.b) ? `Gambar ${k.j + 1}` : esc(k.b)}</option>`).join('');
        return (
          buka('jodoh') +
          q.pasangan.map(([a], j) => `<label class="jd"><span>${isiSisi(a)}</span><select class="in" data-k="${j}">${pilihan}</select></label>`).join('') +
          cek
        );
      }
      if (q.tipe === 'isian') {
        return buka('isian') + `<input class="in" type="text" data-a="${esc(q.jawab.join(';'))}" placeholder="Jawaban singkat">` + cek;
      }
      return (
        buka('u') +
        `<textarea class="ua" rows="2" maxlength="2000" placeholder="Tulis jawabanmu di sini (ikut dikirim ke guru)"></textarea>` +
        (q.jawab ? `<button type="button" class="rv">Lihat pedoman jawaban</button><div class="c cg ans">${esc(q.jawab)}</div>` : '') +
        `</div>`
      );
    })
    .join('');
}

/** Tombol suara untuk teks yang dibacakan (Web Speech API di peramban murid). Teks yang dibacakan tidak ditampilkan. */
function tombolAudio(teks: string, bahasa?: string): string {
  const l = bahasa ? ` data-l="${esc(bahasa)}"` : '';
  return (
    `<div class="al"><button type="button" class="au" data-say="${esc(teks)}"${l}>&#128266; Dengar</button>` +
    `<button type="button" class="au" data-say="${esc(teks)}" data-r=".5"${l}>Dengar sangat lambat</button></div>`
  );
}

/** Pengatur kecepatan suara; tampil di slide yang memuat audio. Bawaan: Lambat. */
const BAR_KECEPATAN =
  `<div class="ab"><span>Kecepatan suara</span>` +
  [['.5', 'Sangat lambat'], ['.7', 'Lambat'], ['.85', 'Sedang'], ['1', 'Normal']]
    .map(([v, n]) => `<button type="button" class="kc${v === '.7' ? ' on' : ''}" data-sp="${v}">${n}</button>`)
    .join('') +
  `<span class="as" role="status" aria-live="polite"></span></div>`;

/** Slide ini memuat audio (soal listening atau kartu dengan penanda Audio:)? */
export const slideAdaAudio = (s: Slide): boolean =>
  !!s.content?.some((b) => b.type === 'audio') ||
  (s.kind !== 'soal' && kayaAdaAudio(s.isi)) ||
  baris(s.isi).some((l) => (s.kind === 'soal' ? !!parseSoalBaris(l).audio : !!pisahAudio(l).audio));

/** Slide berupa tabel ("kolom A | kolom B" di semua baris, tanpa audio). */
const slideTabel = (s: Slide): boolean => {
  if (s.kind === 'soal' || adaPenandaKaya(s.isi)) return false;
  const ls = baris(s.isi);
  return ls.length > 0 && ls.every((l) => l.includes(' | ')) && !ls.some((l) => pisahAudio(l).audio);
};

/** Kenali bacaan lama/prosa yang belum memakai blok `reading`; daftar pendek tetap menjadi poin. */
const slideBacaan = (s: Slide): boolean => {
  if (s.kind === 'soal' || s.content?.length || adaRich(s) || slideTabel(s) || adaPenandaKaya(s.isi)) return false;
  if (s.layout === 'reading') return true;
  const isi = String(s.isi || '').trim();
  if (!isi) return false;
  const lines = baris(isi);
  const explicitList = lines.length > 1 && lines.every((l) => /^\s*(?:[-*•]|\d+[.)])\s+/.test(l));
  const konteksBacaan = s.bagian === 'materi' || s.role === 'concept' || s.role === 'explanation';
  const naratif = /\n\s*\n/.test(isi) || lines.some((l) => l.length >= AMBANG_PANJANG || /[.!?]\s+[A-ZÀ-ÖØ-Þ]/.test(l)) || (konteksBacaan && !explicitList);
  return naratif && konteksBacaan;
};

/** Slide kartu poin (bukan soal dan bukan tabel): isi dirender sebagai poin-poin besar dan diratakan vertikal. */
const slidePoin = (s: Slide): boolean => s.kind !== 'soal' && !adaRich(s) && !adaPenandaKaya(s.isi) && !slideTabel(s) && !slideBacaan(s) && !s.content?.some((b) => b.type === 'reading' || b.type === 'text');

/** Baris panjang (mis. paragraf dari slide tersimpan lama) dipecah otomatis menjadi poin saat dirender. */
const AMBANG_PANJANG = 170;

function isiPoin(s: Slide): string {
  const poin: BarisAudio[] = baris(s.isi)
    .map(pisahAudio)
    .flatMap((it) =>
      !it.audio && it.teks.length > AMBANG_PANJANG && !it.teks.includes(' | ') ? jadikanPoin(it.teks).map((teks) => ({ teks })) : [it]
    );
  const u = ukuranPoin(poin.map((p) => p.teks || 'x'.repeat(40)));
  const li = poin
    .map((p, i) => {
      const isi = p.teks ? kartu(p.teks) : '<b>&#128266; Dengarkan</b>';
      return `<li class="c ${kelasWarna(s, i)}"><span class="bu" aria-hidden="true"></span><div class="pb">${isi}${p.audio ? tombolAudio(p.audio, p.bahasa) : ''}</div></li>`;
    })
    .join('');
  return `<ul class="bp u${u}">${li}</ul>`;
}

/** Escape lalu tampilkan **tebal**. */
const escTebal = (t: string): string => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

/** Teks mentah menjadi subjudul, langkah, poin, kartu istilah, dan paragraf pendek. */
function susunProsa(paragraf: string[], judul = '', sumber = ''): string {
  const html = rapikanHtml(paragraf, escTebal);
  if (!html) return '';
  // Hanya kartu istilah: tampil tanpa bingkai bacaan agar bisa di tengah layar.
  if (!judul && !sumber && html.startsWith('<ul class="tm">') && html.indexOf('</ul>') === html.length - 5) return html;
  return `<article class="rd">${judul ? `<h3>${esc(judul)}</h3>` : ''}${html}${sumber ? `<small class="rd-src">Sumber: ${esc(sumber)}</small>` : ''}</article>`;
}

function isiBacaan(s: Slide): string {
  const paragraf = String(s.isi || '').trim().split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  let teks: string[] = [];
  let html = '';
  const tulis = () => { html += susunProsa(teks); teks = []; };
  paragraf.forEach((p) => {
    const a = pisahAudio(p);
    if (a.teks) teks.push(a.teks);
    if (a.audio) { tulis(); html += `<div class="rd-audio">${tombolAudio(a.audio, a.bahasa)}</div>`; }
  });
  tulis();
  return html;
}

function isiBlokTerstruktur(s: Slide): string {
  const blok = s.content || [];
  if (!blok.length) return isiPoin(s);
  return blok.map((b, i) => {
    if (b.type === 'text') return susunProsa([b.text]);
    if (b.type === 'reading') return susunProsa(b.paragraphs, b.heading === 'Bacaan Materi' || b.heading === s.judul ? '' : b.heading, b.source);
    if (b.type === 'audio') return `<article class="c audio-card"><div class="au-head"><b>${esc(b.label || (b.kind === 'vocabulary' ? 'Vocabulary' : 'Listening'))}</b><span class="au-badge">${b.kind === 'vocabulary' ? 'VOCABULARY' : 'LISTENING'}</span></div>${b.phonetic ? `<p class="au-meta">${esc(b.phonetic)}</p>` : ''}${b.meaning ? `<p><b>Arti:</b> ${esc(b.meaning)}</p>` : ''}${tombolAudio(b.text, b.language)}${b.kind === 'listening' ? `<details class="au-transcript"><summary>Tampilkan transkrip</summary><p>${esc(b.text)}</p></details>` : ''}</article>`;
    if (b.type === 'bullets' || b.type === 'steps') return `<article class="c"><${b.type === 'steps' ? 'ol' : 'ul'}>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</${b.type === 'steps' ? 'ol' : 'ul'}></article>`;
    if (b.type === 'term') return `<article class="c term-card"><b>${esc(b.term)}</b><p>${esc(b.definition)}</p></article>`;
    if (b.type === 'question') return `<article class="c"><b>${esc(b.prompt)}</b>${b.options?.length ? `<ul>${b.options.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</article>`;
    return `<article class="c"><b>${b.tone === 'warning' ? 'Perhatian' : b.tone === 'safety' ? 'Keselamatan' : 'Catatan'}</b><p>${esc(b.text)}</p></article>`;
  }).join('');
}

function isiSlide(s: Slide): string {
  if (s.kind === 'soal') return isiSoal(s);
  if (adaRich(s)) return renderRich(s.rich, kelasWarna(s, 0));
  // Slide kaya: bacaan, kosakata, listening, dialog, ilustrasi bergerak. Baris tanpa penanda memakai tampilan bawaan.
  if (adaPenandaKaya(s.isi)) {
    return renderKaya(s.isi, {
      warna: (i) => kelasWarna(s, i),
      renderBiasa: (t) => (t.trim() ? isiSlide({ ...s, isi: t, kind: 'kartu' }) : ''),
    });
  }
  if (s.content?.length) return isiBlokTerstruktur(s);
  if (slideTabel(s)) {
    const rows = baris(s.isi).map((l, i) => {
      const [a, ...b] = l.split(' | ');
      const t = i === 0 ? 'th' : 'td';
      return `<tr><${t}>${esc(a)}</${t}><${t}>${esc(b.join(' | '))}</${t}></tr>`;
    });
    return `<div class="c" style="overflow-x:auto"><table>${rows.join('')}</table></div>`;
  }
  if (slideBacaan(s)) return isiBacaan(s);
  return isiPoin(s);
}

const CSS = String.raw`
#ax,#ax *{box-sizing:border-box}
#ax{--k:#1d1b2f;--p:#ff8fab;--y:#ffd23f;--t:#4ecdc4;--v:#b69cff;--o:#ff9f5a;--g:#9be564;--z:1;position:relative;width:100%;max-width:980px;margin:12px auto;height:88vh;height:88dvh;min-height:520px;background:#fff1d0 radial-gradient(circle,rgba(29,27,47,.12) 1.5px,transparent 2px) 0 0/18px 18px;border:4px solid var(--k);border-radius:28px;box-shadow:8px 8px 0 var(--k);overflow:hidden;font:18px/1.5 "Trebuchet MS",Verdana,sans-serif;color:var(--k);text-align:left}
#ax.fs{position:fixed;inset:0;max-width:none;width:100%;height:100vh;height:100dvh;margin:0;border-radius:0;border:0;box-shadow:none;z-index:99999}
body{margin:0;background:#fcfbfa}
#ax .bl{position:absolute;border:3px solid var(--k);border-radius:50%;opacity:.5;animation:axf 7s ease-in-out infinite;pointer-events:none}
@keyframes axf{50%{transform:translateY(-18px) rotate(14deg)}}
#ax .s{position:absolute;left:0;right:0;top:0;bottom:64px;padding:18px 16px 12px;overflow-y:auto;opacity:0;visibility:hidden;transform:translateX(50px) rotate(1deg);transition:opacity .4s,transform .4s,visibility .4s;z-index:1}
#ax .s.l{transform:translateX(-50px) rotate(-1deg)}
#ax .s.on{opacity:1;visibility:visible;transform:none}
#ax .s.on>*{animation:axp .5s both}
#ax .s.on>*:nth-child(2){animation-delay:.1s}#ax .s.on>*:nth-child(n+3){animation-delay:.2s}
@keyframes axp{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:none}}
#ax h2{font:900 1.6rem/1.15 Georgia,serif;margin:0 0 12px;display:inline-block;background:var(--y);border:3px solid var(--k);border-radius:16px;padding:6px 14px;box-shadow:4px 4px 0 var(--k);transform:rotate(-1deg)}
#ax .big{font:900 2.2rem/1.15 Georgia,serif;margin:10px 0;overflow-wrap:anywhere}
#ax .c{background:#fff;border:3px solid var(--k);border-radius:20px;box-shadow:4px 4px 0 var(--k);padding:12px 14px;margin:10px 0;overflow-wrap:anywhere}
#ax .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:10px 0}
#ax .g .c{margin:0}
#ax .cw{background:#fff}#ax .cp{background:var(--p)}#ax .cy{background:var(--y)}#ax .ct{background:var(--t)}#ax .cv{background:var(--v)}#ax .co{background:var(--o)}#ax .cg{background:var(--g)}
#ax .em{font-size:2.3rem;line-height:1}
#ax .tag{display:inline-block;border:2px solid var(--k);border-radius:999px;padding:1px 10px;font-weight:800;font-size:.9rem;background:var(--y);margin:2px 2px 2px 0}
#ax table{border-collapse:collapse;width:100%;font-size:.9em}
#ax th,#ax td{border:2px solid var(--k);padding:6px 8px;text-align:left;vertical-align:top}
#ax th{background:var(--y)}
#ax .o,#ax .mo{display:block;width:100%;text-align:left;background:#fff}#ax .mo[aria-pressed=true]{background:var(--y)}#ax .jd{display:block;margin:8px 0;font-weight:800}#ax .jd select{margin:4px 0 0}#ax .ov{position:absolute;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:#fff1d0;font-weight:800}#ax .ov.show{display:flex}#ax .o.ok{background:var(--g)}#ax .o.no{background:#ff6b6b;animation:axs .3s}@keyframes axs{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}#ax .f{display:block;font-weight:800;margin:2px 0 0 4px}#ax .ans{display:none;margin:8px 0 0}#ax .ans.show{display:block}
#ax .paragraf{display:block;text-align:left;line-height:1.75;font-size:clamp(16px,2vw,21px);padding:clamp(16px,3vw,28px);max-width:78ch;margin:12px auto}#ax .paragraf p{margin:0}#ax .audio-card{display:block;text-align:left;padding:18px}#ax .audio-card .al{margin-top:12px}#ax .term-card{display:block;text-align:left;padding:18px}#ax .term-card p{margin:.5em 0 0}
#ax .ua,#ax .in{display:block;width:100%;font:inherit;font-size:.9em;color:var(--k);background:#fff;border:3px solid var(--k);border-radius:14px;padding:8px 12px;margin:8px 0}#ax .ua{resize:vertical;min-height:64px}
#ax .bt{display:inline-block;font-weight:800;color:var(--k);background:var(--p);border:3px solid var(--k);border-radius:999px;padding:8px 16px;margin:4px 4px 4px 0;box-shadow:3px 3px 0 var(--k);cursor:pointer;text-decoration:none;text-align:center}#ax .bt.w{background:var(--g)}#ax .bt:active{transform:translate(3px,3px);box-shadow:none}#ax .sc{font:900 2.4rem/1.1 Georgia,serif;margin:6px 0}#ax .pv{font-weight:700;margin:4px 0 10px}#ax .hz{text-align:center;padding:8px 4px}#ax .hz-e{font-size:3.6rem;line-height:1}#ax .hz-t{font:900 1.6rem/1.2 Georgia,serif;margin:10px 0 4px}#ax .hz-n{margin:4px 0}#ax .hz-n b{font:900 2.8rem/1 Georgia,serif}#ax .hz-s{margin:4px 0;opacity:.85}#ax .hz-k{margin:12px 0 0;font-weight:800}#ax .ms{font-weight:800;min-height:1.4em;margin:6px 0 0}#ax .rp{white-space:pre-wrap;font-size:.8em;background:#fff;border:2px dashed var(--k);border-radius:12px;padding:8px 10px;margin:8px 0;max-height:9em;overflow:auto}
#ax button{font:inherit;font-weight:800;color:var(--k);background:var(--p);border:3px solid var(--k);border-radius:999px;padding:8px 16px;margin:4px 4px 4px 0;box-shadow:3px 3px 0 var(--k);cursor:pointer;transition:transform .1s}
#ax button:active{transform:translate(3px,3px);box-shadow:none}
#ax .n{position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:var(--k);color:#fff;z-index:5;font-weight:800}
#ax .n button{margin:0;width:48px;height:44px;padding:0;font-size:1.2rem;background:var(--y)}
#ax .pr{position:absolute;top:0;left:0;height:7px;width:8%;background:var(--p);z-index:6;transition:width .4s}
@media(min-width:700px){#ax{font-size:calc(22px*var(--z));max-width:1100px;min-height:560px}#ax.fs{font-size:calc(24px*var(--z))}#ax .s{padding:22px 26px 16px}#ax h2{font-size:1.5em;padding:8px 18px;margin-bottom:16px}#ax .big{font-size:2.8em}#ax .c{padding:16px 20px;margin:14px 0}#ax .g{grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}#ax button{padding:10px 20px}#ax .n button{width:56px}}
@media(min-width:1000px){#ax{font-size:calc(24px*var(--z))}#ax.fs{font-size:calc(28px*var(--z))}#ax.fs .s{padding-left:max(26px,calc((100% - 1100px)/2));padding-right:max(26px,calc((100% - 1100px)/2))}}
#ax .s{line-height:1.65;overflow-wrap:anywhere}#ax .s>*{max-width:820px;margin-left:auto;margin-right:auto}#ax .g{grid-template-columns:1fr}
@media(min-width:900px){#ax .g{grid-template-columns:repeat(2,minmax(0,1fr))}}
#ax .im{display:block;max-width:100%;max-height:46vh;margin:10px auto;border:3px solid var(--k);border-radius:20px;box-shadow:4px 4px 0 var(--k);background:#fff;object-fit:contain}
#ax .vid{position:relative;padding-top:56.25%;margin:10px auto;border:3px solid var(--k);border-radius:20px;overflow:hidden;box-shadow:4px 4px 0 var(--k);background:#000}
#ax .vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
@media(prefers-reduced-motion:reduce){#ax *{animation:none!important;transition:none!important}}
#ax .dn{font-size:.85em;margin:6px 0}#ax .jd img{display:block;max-width:100%;max-height:90px;margin:4px 0}
#ax .dk{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;min-height:56px;padding:10px;border:3px dashed var(--k);border-radius:14px;background:rgba(255,255,255,.6)}#ax .dg{display:grid;gap:8px;margin:8px 0}
#ax .dr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:stretch}#ax .dl{display:flex;align-items:center;justify-content:center;padding:8px 12px;font-weight:800;background:#fff;border:3px solid var(--k);border-radius:14px;overflow-wrap:anywhere;text-align:center}
#ax .dz{display:flex;align-items:center;justify-content:center;min-height:60px;padding:6px;border:3px dashed var(--k);border-radius:14px;background:#fff}#ax .dz .dc{width:100%}
#ax .dl img,#ax .dz img,#ax .dk img{display:block;max-width:100%;max-height:110px;object-fit:contain;margin:0 auto;pointer-events:none;-webkit-user-drag:none}
#ax .dk.dh,#ax .dz.dh{outline:4px solid var(--y);outline-offset:2px}#ax .dz.ok{border-style:solid;background:#d9f7be}#ax .dz.no{border-style:solid;background:#ffd6d6}
#ax .dc{margin:0;padding:8px 14px;background:var(--y);touch-action:none;-webkit-user-select:none;user-select:none;cursor:grab;transition:none}#ax .dc.sl{outline:4px solid var(--k);outline-offset:2px}#ax .dc.dg2{position:relative;z-index:50;cursor:grabbing;box-shadow:5px 5px 0 var(--k)}
`;

/** Gaya "modern minimalis": latar terang, garis tipis, bayangan lembut, warna pastel, tanpa hiasan. */
const CSS_MINIMALIS = String.raw`
#ax.gm{--k:#1f2937;--p:#fde4ea;--y:#fdf3c8;--t:#d9f2ef;--v:#e8e2fb;--o:#fde8d6;--g:#e2f4d2;background:#fafaf9;border:1px solid #e7e5e4;border-radius:16px;box-shadow:0 12px 32px rgba(15,23,42,.08);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#ax.gm.fs{border:0;border-radius:0;box-shadow:none}
#ax.gm .bl{display:none}
#ax.gm .s{transform:translateX(30px)}#ax.gm .s.l{transform:translateX(-30px)}#ax.gm .s.on{transform:none}
#ax.gm h2{font:700 1.45rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:block;background:none;border:0;border-bottom:2px solid var(--k);border-radius:0;box-shadow:none;transform:none;padding:0 0 8px}
#ax.gm .big{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:800;letter-spacing:-.02em}
#ax.gm .c,#ax.gm .im,#ax.gm .vid{border:1px solid #e7e5e4;border-radius:14px;box-shadow:0 1px 2px rgba(15,23,42,.06)}
#ax.gm .tag{border:1px solid #d6d3d1;font-weight:600}
#ax.gm th,#ax.gm td{border:1px solid #d6d3d1}#ax.gm th{background:#f5f5f4}
#ax.gm button,#ax.gm .bt{background:#fff;border:1px solid #1f2937;border-radius:10px;box-shadow:none;font-weight:600}
#ax.gm button:active,#ax.gm .bt:active{transform:none}
#ax.gm .bt.w{background:#e2f4d2}
#ax.gm .o,#ax.gm .mo{border-radius:10px}#ax.gm .mo[aria-pressed=true]{background:#fdf3c8}
#ax.gm .o.ok{background:#d1fae5}#ax.gm .o.no{background:#fecaca}
#ax.gm .in,#ax.gm .ua{border:1px solid #a8a29e;border-radius:10px}
#ax.gm .rp{border:1px dashed #a8a29e}
#ax.gm .ov{background:#fafaf9}
#ax.gm .n{background:#fff;color:var(--k);border-top:1px solid #e7e5e4}
#ax.gm .n button{background:#f5f5f4;border:1px solid #d6d3d1}
#ax.gm .pr{height:3px;background:var(--k)}
`;

/** Gaya "persegi modern ala WordPress": sudut siku, datar, biru #3858e9, kartu putih dengan garis aksen di kiri. */
const CSS_PERSEGI = String.raw`
#ax.gp{--k:#1d2327;--p:#d63638;--y:#dba617;--t:#007cba;--v:#7e57c2;--o:#e65100;--g:#2e7d32;background:#f6f7f7;border:1px solid #dcdcde;border-radius:0;box-shadow:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#ax.gp.fs{border:0}
#ax.gp .bl{display:none}
#ax.gp .s{transform:translateX(24px)}#ax.gp .s.l{transform:translateX(-24px)}#ax.gp .s.on{transform:none}
#ax.gp h2{font:700 1.4rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:block;background:#fff;border:0;border-left:8px solid #3858e9;border-radius:0;box-shadow:none;transform:none;padding:8px 16px}
#ax.gp .big{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:800;letter-spacing:-.02em}
#ax.gp .c,#ax.gp .cp,#ax.gp .cy,#ax.gp .ct,#ax.gp .cv,#ax.gp .co,#ax.gp .cg,#ax.gp .cw{background:#fff;border:1px solid #dcdcde;border-left:6px solid #3858e9;border-radius:0;box-shadow:none}
#ax.gp .cp{border-left-color:var(--p)}#ax.gp .cy{border-left-color:var(--y)}#ax.gp .ct{border-left-color:var(--t)}#ax.gp .cv{border-left-color:var(--v)}#ax.gp .co{border-left-color:var(--o)}#ax.gp .cg{border-left-color:var(--g)}#ax.gp .cw{border-left-color:#1d2327}
#ax.gp .im,#ax.gp .vid{border:1px solid #dcdcde;border-radius:0;box-shadow:none}
#ax.gp .tag{border:1px solid #1d2327;border-radius:0;background:#fff;font-weight:600}
#ax.gp table{border:1px solid #dcdcde}#ax.gp th,#ax.gp td{border:1px solid #dcdcde}#ax.gp th{background:#1d2327;color:#fff}
#ax.gp button,#ax.gp .bt{background:#3858e9;color:#fff;border:1px solid #3858e9;border-radius:0;box-shadow:none;font-weight:600}
#ax.gp button:active,#ax.gp .bt:active{transform:none}
#ax.gp .bt.w{background:#2e7d32;border-color:#2e7d32}
#ax.gp .o,#ax.gp .mo{background:#fff;color:#1d2327;border:1px solid #8c8f94}
#ax.gp .mo[aria-pressed=true]{background:#dbe4ff;border-color:#3858e9}
#ax.gp .o.ok{background:#d6f5dc}#ax.gp .o.no{background:#fbd5d5}
#ax.gp .in,#ax.gp .ua{border:1px solid #8c8f94;border-radius:0}
#ax.gp .rp{border:1px dashed #8c8f94;border-radius:0}
#ax.gp .ov{background:#f6f7f7}
#ax.gp .n{background:#1d2327}
#ax.gp .n button{background:#3858e9;color:#fff;border:0;border-radius:0}
#ax.gp .pr{height:4px;background:#3858e9}
`;

const KELAS_GAYA: Record<GayaDeck, string> = { 'saat-ini': '', minimalis: 'gm', persegi: 'gp', 'rutusdev-edu': 'ge', rutusdev: 'gr', ...petaGaya((g) => `gx ${g.kelas}`) };

/** Huruf web untuk gaya merek; bila gagal dimuat, tampil dengan huruf sistem. */
const FONT_GAYA: Partial<Record<GayaDeck, string>> = {
  'rutusdev-edu': 'family=Plus+Jakarta+Sans:wght@500;700;800',
  rutusdev: 'family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500',
  ...petaGaya((g) => g.font),
};

/** Gaya "Rutusdev Edu": mengikuti situs edu.rutusdev.com. Navy #0A1F5C, biru #1D4ED8, kuning #FFC400, kartu pastel membulat. */
const CSS_EDU = String.raw`
#ax.ge{--k:#0A1F5C;--p:#F5BEF4;--y:#FFE48A;--t:#A8F0D2;--v:#C4BBFA;--o:#FFC7A6;--g:#C5DDFB;background:#F4F7FF;border:0;border-radius:32px;box-shadow:0 30px 60px -30px rgba(10,31,92,.35);font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#ax.ge.fs{border-radius:0;box-shadow:none}
#ax.ge .bl{display:none}
#ax.ge .s{transform:translateX(30px)}#ax.ge .s.l{transform:translateX(-30px)}#ax.ge .s.on{transform:none}
#ax.ge h2{font:800 1.5rem/1.2 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.04em;display:inline-block;background:linear-gradient(transparent 62%,#FFC400 62%);border:0;border-radius:0;box-shadow:none;transform:none;padding:0 4px}
#ax.ge .big{font-family:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:800;letter-spacing:-.045em;line-height:1.05}
#ax.ge .c,#ax.ge .cp,#ax.ge .cy,#ax.ge .ct,#ax.ge .cv,#ax.ge .co,#ax.ge .cg{border:0;border-radius:28px;box-shadow:none}
#ax.ge .cw{background:#fff;border:1px solid #dfe6f7;border-radius:28px;box-shadow:none}
#ax.ge .im,#ax.ge .vid{border:0;border-radius:28px;box-shadow:0 20px 40px -20px rgba(10,31,92,.35)}
#ax.ge .tag{background:#EAF0FF;color:#1D4ED8;border:0;font-weight:700;letter-spacing:.02em}
#ax.ge table{border-radius:18px;overflow:hidden}#ax.ge th,#ax.ge td{border:1px solid #dfe6f7}#ax.ge th{background:#EAF0FF}
#ax.ge button,#ax.ge .bt{background:#FFC400;color:#0A1F5C;border:1.5px solid transparent;border-radius:999px;box-shadow:none;font-weight:700}
#ax.ge button:active,#ax.ge .bt:active{transform:none}
#ax.ge .bt.w{background:#A8F0D2}
#ax.ge .o,#ax.ge .mo{background:#fff;color:#0A1F5C;border:1.5px solid #cfd8f3;border-radius:18px}
#ax.ge .mo[aria-pressed=true]{background:#FFE48A;border-color:#FFC400}
#ax.ge .o.ok{background:#A8F0D2}#ax.ge .o.no{background:#ffc9c9}
#ax.ge .in,#ax.ge .ua{border:1.5px solid #cfd8f3;border-radius:18px}
#ax.ge .rp{border:1px dashed #9db2e8;border-radius:18px}
#ax.ge .ov{background:#F4F7FF}
#ax.ge .n{background:#0A1F5C}
#ax.ge .n button{background:#FFC400;color:#0A1F5C;border:0;border-radius:999px}
#ax.ge .pr{height:5px;background:#FFC400}
`;

/** Gaya "Rutusdev": mengikuti tampilan Lesson Planner. Latar krem, garis tipis, obsidian #080B14, biru #0369A1, langit #38BDF8, label mono. */
const CSS_RUTUSDEV = String.raw`
#ax.gr{--k:#0d0d0e;--p:#ffe3d6;--y:#FEF08A;--t:#d3effb;--v:#e6e0f5;--o:#ffd9c4;--g:#dcf1e0;background:#fcfbfa;border:1px solid #e5e0da;border-radius:18px;box-shadow:none;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#ax.gr.fs{border:0;border-radius:0}
#ax.gr .bl{display:none}
#ax.gr .s{transform:translateX(30px)}#ax.gr .s.l{transform:translateX(-30px)}#ax.gr .s.on{transform:none}
#ax.gr h2{font:700 1.45rem/1.25 "Space Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.02em;display:block;background:none;border:0;border-bottom:1px solid #d3cdc5;border-radius:0;box-shadow:none;transform:none;padding:0 0 8px}
#ax.gr .big{font-family:"Space Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:700;letter-spacing:-.02em}
#ax.gr .c,#ax.gr .cw,#ax.gr .im,#ax.gr .vid{border:1px solid #e5e0da;border-radius:12px;box-shadow:none}
#ax.gr .tag{font:500 .7rem/1.2 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;background:#fff;border:1px solid #cfc9c1;border-radius:5px;padding:4px 8px}
#ax.gr table{font-size:.88em}#ax.gr th,#ax.gr td{border:1px solid #e5e0da}#ax.gr th{background:#f4f1ee}
#ax.gr button,#ax.gr .bt{background:#0369A1;color:#fff;border:1px solid #0369A1;border-radius:7px;box-shadow:none;font-weight:500}
#ax.gr button:active,#ax.gr .bt:active{transform:none}
#ax.gr .bt.w{background:#080B14;border-color:#080B14}
#ax.gr .o,#ax.gr .mo{background:#fff;color:#0d0d0e;border:1px solid #d3cdc5;border-radius:7px}
#ax.gr .mo[aria-pressed=true]{background:#FEF08A;border-color:#0d0d0e}
#ax.gr .o.ok{background:#dcf5e4}#ax.gr .o.no{background:#fdecea}
#ax.gr .in,#ax.gr .ua{border:1px solid #d3cdc5;border-radius:7px}
#ax.gr .rp{border:1px dashed #cfc9c1;border-radius:7px}
#ax.gr .ov{background:#fcfbfa}
#ax.gr .n{background:#080B14;font-family:"JetBrains Mono",ui-monospace,monospace;font-weight:500}
#ax.gr .n button{background:#10141F;color:#fff;border:1px solid #34343a;border-radius:7px}
#ax.gr .pr{height:3px;background:#38BDF8}
`;

/** Efek perpindahan slide; ditaruh setelah CSS gaya agar menang. Efek 'geser' = bawaan gaya. */
const CSS_EFEK = String.raw`
#ax.fx-pudar .s,#ax.fx-pudar .s.l,#ax.fx-pudar .s.on{transform:none}
#ax.fx-zoom .s,#ax.fx-zoom .s.l{transform:scale(.9)}#ax.fx-zoom .s.on{transform:none}
#ax.fx-naik .s{transform:translateY(40px)}#ax.fx-naik .s.l{transform:translateY(-40px)}#ax.fx-naik .s.on{transform:none}
#ax.fx-tanpa .s{transition:none;transform:none}#ax.fx-tanpa .s.on>*{animation:none}
`;

/** Slide poin: daftar poin besar, diratakan vertikal di ruang yang tersedia agar tidak banyak ruang kosong. */
const CSS_POIN = String.raw`
#ax{--bw:820px}
@media(min-width:1000px){#ax{--bw:940px}}
#ax .s.sk{display:flex;flex-direction:column}
#ax .s.sk>h2{align-self:flex-start;flex:none;margin-left:max(0px,calc((100% - var(--bw))/2));margin-right:0}
#ax .s.sk>.kn,#ax .s.sk>.ab,#ax .s.sk>.vid{width:100%;flex:none}
#ax .s.sk>.im{flex:none}
#ax .bp{list-style:none;padding:0;margin:auto;display:flex;flex-direction:column;gap:12px;width:100%;max-width:var(--bw)}
#ax .bp li{display:flex;align-items:flex-start;gap:14px;margin:0;padding:14px 18px;line-height:1.5}
#ax .bp .bu{flex:none;width:.62em;height:.62em;margin-top:.55em;border:3px solid var(--k);border-radius:50%;background:var(--k)}
#ax .bp .pb{flex:1;min-width:0}
#ax .bp.u1 li{font-size:1.3em;padding:20px 22px}
#ax .bp.u2 li{font-size:1.14em;padding:16px 20px}
`;

/** Audio: kecepatan suara dan tombol Dengar (hanya dimuat bila ada audio). */
/** Gaya slide instruksional: pesan utama dan tata letak teks + visual. Hanya disertakan bila ada slide terstruktur. */
const CSS_STRUKTUR = String.raw`
#ax .km{font-weight:800;margin:4px 0 10px;padding-left:10px;border-left:6px solid var(--y);overflow-wrap:anywhere}
@media (min-width:760px){#ax .s.sv[data-layout=split].on{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 16px;align-items:start;align-content:start}#ax .s.sv[data-layout=split]>h2,#ax .s.sv[data-layout=split]>.km,#ax .s.sv[data-layout=split]>.kn{grid-column:1/-1}}
`;

const CSS_AUDIO = String.raw`
#ax .ab{display:flex;flex-wrap:wrap;align-items:center;gap:6px;position:sticky;top:0;z-index:3;padding:8px 10px;margin:0 auto 12px;background:var(--y);border:3px solid var(--k);border-radius:18px}
#ax .ab span{font-weight:800;font-size:.8em;margin-right:2px}
#ax .ab button{margin:0;padding:4px 12px;font-size:.8em;background:#fff;color:var(--k);box-shadow:none}
#ax .ab .kc.on{background:var(--k);color:#fff}
#ax .ab .as{min-height:1.2em}
#ax .al{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}
#ax .al button{margin:0;padding:6px 14px;font-size:.85em}
`;

const CSS_READING = String.raw`
#ax .rd{max-width:66ch;margin:12px auto;padding:clamp(16px,3vw,26px);background:rgba(255,255,255,.96);border:1px solid rgba(13,13,14,.14);border-radius:16px;line-height:1.8;font-size:clamp(17px,1.8vw,21px);text-align:left;overflow-wrap:anywhere}
#ax .rd p{margin:0 0 1em}#ax .rd p:last-child{margin-bottom:0}#ax .rd-audio{margin:8px 0 0}
`;

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Warna pilihan guru. Hanya #rrggbb yang diterima agar aman disisipkan ke CSS. */
function cssWarna(opsi: DeckOpsi): string {
  let out = '';
  if (opsi.bg && HEX.test(opsi.bg)) out += `#ax{background:${opsi.bg}!important}#ax .ov{background:${opsi.bg}}`;
  if (opsi.huruf && HEX.test(opsi.huruf)) {
    out += `#ax,#ax .s,#ax .s .c,#ax .s h2,#ax .s .big,#ax .s .tag,#ax .s p{color:${opsi.huruf}}`;
  }
  return out;
}

/** Literal JS aman (ASCII murni, tanpa "</script>") untuk disisipkan ke blok script. */
const jsLit = (v: unknown): string =>
  JSON.stringify(v).replace(/[<>&\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

const JS = String.raw`
(function(){
var R=document.getElementById('ax'),S=R.querySelectorAll('.s'),n=S.length,i=0,sx=0,sy=0,ST=function(){};
function ed(t){var g=t&&t.tagName;return g==='INPUT'||g==='TEXTAREA'}
var siap=!!CFG.p,asli=false,ov=document.getElementById('axo');
function terisi(s){var Q=s.querySelectorAll('.qq'),F=s.querySelectorAll('.rf'),j,t;for(j=0;j<Q.length;j++){if(Q[j].getAttribute('data-t')==='u'){t=Q[j].querySelector('.ua');if(!t||!t.value.trim())return false}else if(!Q[j].hasAttribute('data-f'))return false}for(j=0;j<F.length;j++)if(!F[j].value.trim())return false;return true}
function toast(t){var e=document.getElementById('axlk');if(!e){e=document.createElement('div');e.id='axlk';e.setAttribute('role','status');R.appendChild(e)}e.textContent=t;e.className='show';clearTimeout(e._t);e._t=setTimeout(function(){e.className=''},3200)}
function go(k){ST();if(window.AXB)k=window.AXB(k);if(!siap&&k>0)document.getElementById('axgm').textContent='Isi nama dan kelas, lalu tekan Mulai.';
k=siap?Math.max(0,Math.min(n-1,k)):0;
if(siap&&!CFG.p&&k>i){for(var m=i;m<k;m++)if(S[m].hasAttribute('data-kunci')&&!terisi(S[m])){k=m;toast('Slide ini dikunci. Jawab semua soal di slide ini dulu (tekan Periksa bila ada), lalu lanjut.');break}}
S.forEach(function(s,j){s.classList.remove('on','l');if(j===k)s.classList.add('on');else if(j<k)s.classList.add('l')});if(window.AXL)window.AXL();
i=k;document.getElementById('axc').textContent=(k+1)+' / '+n;
document.getElementById('axp').style.width=((k+1)/n*100)+'%';S[k].scrollTop=0;if(CFG.p){try{parent.postMessage({rutusPos:k},'*')}catch(x){}}}
function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement}
function fs(){R.classList.add('fs');document.body.style.overflow='hidden';ov.classList.remove('show');
var f=R.requestFullscreen||R.webkitRequestFullscreen;if(!f||fsEl())return;
try{var p=f.call(R);if(p&&p.catch)p.catch(function(){asli=false})}catch(x){asli=false}}
function ubah(){if(fsEl()){asli=true;ov.classList.remove('show')}else if(asli&&siap){ov.classList.add('show')}}
document.addEventListener('fullscreenchange',ubah);document.addEventListener('webkitfullscreenchange',ubah);
function val(id){var e=document.getElementById(id);return e?e.value.trim():''}
var KD='rutu.materi.'+String(window.AX_REF||CFG.t||'materi').slice(0,120),bisaDraf=!CFG.p&&!window.AX_LIVE,jam=0;
function kunciAlat(){var k='rutu.kunci.'+String(window.AX_REF||CFG.t||'materi').slice(0,120),v='';if(window.AXkc)return window.AXkc;try{v=localStorage.getItem(k)||''}catch(e){}if(!/^[a-z0-9]{32}$/.test(v)){var b=new Uint8Array(16);crypto.getRandomValues(b);v=[].map.call(b,function(x){return('0'+x.toString(16)).slice(-2)}).join('');try{localStorage.setItem(k,v)}catch(e){}}return window.AXkc=v}
function kunciNama(a,b){return rapi(a)+'|'+rapi(b)}
function semuaDraf(){try{var x=JSON.parse(localStorage.getItem(KD));return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch(e){return {}}}
function tulisDraf(x){try{localStorage.setItem(KD,JSON.stringify(x))}catch(e){}}
function ambilDraf(a,b){if(!bisaDraf)return null;var x=semuaDraf()[kunciNama(a,b)];return x&&x.q?x:null}
function buangDraf(a,b){if(!bisaDraf)return;clearTimeout(jam);var x=semuaDraf();delete x[kunciNama(a,b)];tulisDraf(x)}
function catatDraf(){var a=val('axgn'),b=val('axgk');if(!a)return;var x=semuaDraf(),q=[],ada=false;
R.querySelectorAll('.qq').forEach(function(e){var o={f:e.getAttribute('data-f')||'',m:[],o:[],s:[],v:''},u=e.querySelector('.ua,input');
e.querySelectorAll('.mo').forEach(function(z,k){if(z.getAttribute('aria-pressed')==='true')o.m.push(k)});
e.querySelectorAll('.o').forEach(function(z,k){if(z.classList.contains('ok'))o.o.push(k)});
e.querySelectorAll('select').forEach(function(z){o.s.push(z.value)});if(u)o.v=u.value;
if(o.f||o.m.length||o.v||o.s.some(Boolean))ada=true;q.push(o)});
var f=[].map.call(R.querySelectorAll('.rf'),function(z){return z.value}),l=window.AXlvd?window.AXlvd():[];
if(!ada&&!l.length&&!f.some(Boolean))return;
x[kunciNama(a,b)]={n:a,k:b,i:i,q:q,r:f,l:l,at:Date.now()};
Object.keys(x).sort(function(p,z){return(x[z].at||0)-(x[p].at||0)}).slice(8).forEach(function(k){delete x[k]});tulisDraf(x)}
function nantiDraf(){if(!bisaDraf||!siap||window.AXbs)return;clearTimeout(jam);jam=setTimeout(catatDraf,400)}
function pasangDraf(x){var Q=R.querySelectorAll('.qq');
if(x.q.length===Q.length)Q.forEach(function(e,j){var o=x.q[j]||{},u=e.querySelector('.ua,input'),fb=e.querySelector('.f');
if(o.f)e.setAttribute('data-f',o.f==='b'?'b':'s');
e.querySelectorAll('.mo').forEach(function(z,k){z.setAttribute('aria-pressed',(o.m||[]).indexOf(k)>=0?'true':'false')});
e.querySelectorAll('.o').forEach(function(z,k){if((o.o||[]).indexOf(k)>=0)z.classList.add('ok')});
if(u&&o.v)u.value=o.v;
var z=e.querySelectorAll('.dz'),t=e.querySelectorAll('.dk .dc');if(z.length)(o.s||[]).forEach(function(v,k){if(v==='')return;for(var m=0;m<t.length;m++)if(t[m].getAttribute('data-j')===v&&t[m].parentNode.classList.contains('dk')&&z[k]){z[k].appendChild(t[m]);var w=e.querySelectorAll('select')[k];if(w)w.value=v;break}});
if(fb&&o.f)fb.textContent='Sudah dijawab'});
R.querySelectorAll('.rf').forEach(function(z,k){if(x.r&&x.r[k])z.value=x.r[k]});
if(window.AXlvp)window.AXlvp(x.l);if(window.AXupd)window.AXupd();return Math.max(1,Math.min(n-1,x.i|0))}
R.addEventListener('input',nantiDraf);R.addEventListener('click',function(){setTimeout(nantiDraf,0)});
document.addEventListener('visibilitychange',function(){if(document.hidden&&bisaDraf&&siap&&!window.AXbs)catatDraf()});
function tawarDraf(){if(!bisaDraf)return;var x=semuaDraf(),k=Object.keys(x).filter(function(z){return x[z]&&x[z].q}).sort(function(p,z){return(x[z].at||0)-(x[p].at||0)})[0],g=document.getElementById('axgo');if(!k||!g)return;var b=document.createElement('button');b.type='button';b.id='axld';b.textContent='Lanjutkan sebagai '+x[k].n+(x[k].k?' ('+x[k].k+')':'');b.onclick=function(){document.getElementById('axgn').value=x[k].n;document.getElementById('axgk').value=x[k].k;mulai()};g.parentNode.insertBefore(b,g)}
function mulai(yakin){yakin=yakin===true;var a=val('axgn'),b=val('axgk');
if(!CFG.p&&(!a||!b)){document.getElementById('axgm').textContent='Isi nama lengkap dan kelas dahulu.';return}
var gm=document.getElementById('axgm'),ep=window.AX_EXEC;
function lanjut(){var x=document.getElementById('axnm'),y=document.getElementById('axkl');if(x){x.value=a;x.readOnly=true}if(y){y.value=b;y.readOnly=true}gm.textContent='';siap=true;var dr=ambilDraf(a,b);go(dr?Math.max(1,pasangDraf(dr)):1);if(dr)toast('Jawabanmu yang tersimpan sudah dimuat kembali.')}
function keluar(t){if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(function(){});gm.textContent=t}
fs();if(!ep||CFG.p)return lanjut();gm.textContent='Memeriksa...';
fetch(ep,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({format:'rutus-materi-check',ref:window.AX_REF||'',app:window.AX_APP||'',nama:a,kelas:b,kunci:kunciAlat()})}).then(function(r){return r.json()}).then(function(d){if(d&&d.already)return keluar('Materi ini sudah pernah dikirim atas nama dan kelas ini. Bila bukan kamu yang mengirim, beri tahu gurumu.');if(d&&d.ok===false&&(d.code==='inactive'||d.code==='disabled'))return keluar(d.message||'Pengumpulan belum bisa menerima jawaban.');if(d&&d.ada&&!yakin&&!ambilDraf(a,b)){keluar('Sudah ada kiriman atas nama dan kelas ini dari perangkat lain. Bila kamu sudah pernah mengirim, tidak perlu mengerjakan lagi. Bila belum, kamu boleh mengerjakan dan gurumu akan memeriksa kedua kiriman. ');var yb=document.createElement('button');yb.type='button';yb.textContent='Saya belum mengirim, mulai';yb.onclick=function(){mulai(true)};gm.appendChild(yb);return}lanjut()},function(){lanjut()})}
function nil(q,ok){if(!q.hasAttribute('data-f'))q.setAttribute('data-f',ok?'b':'s');
q.querySelector('.f').textContent=ok?'\u2705 Tepat!':'\u274C Belum tepat, coba lagi'}
function rapi(t){return String(t).toLowerCase().replace(/\s+/g,' ').trim()}
function periksa(q){var t=q.getAttribute('data-t'),ok=true,e,j;
if(t==='pgk'){e=q.querySelectorAll('.mo');for(j=0;j<e.length;j++)if((e[j].getAttribute('aria-pressed')==='true')!==e[j].hasAttribute('data-c'))ok=false}
else if(t==='jodoh'){e=q.querySelectorAll('select');for(j=0;j<e.length;j++){if(e[j].value===''){q.querySelector('.f').textContent='Tempatkan semua kartu ke kotak jawaban dulu';return}if(e[j].value!==e[j].getAttribute('data-k'))ok=false}}
else{e=q.querySelector('input');if(!rapi(e.value))return;var a=e.getAttribute('data-a').split(';');ok=false;for(j=0;j<a.length;j++)if(rapi(a[j])===rapi(e.value))ok=true}
if(t==='jodoh')tandai(q);nil(q,ok)}
function msg(t){var m=document.getElementById('axm');if(m)m.textContent=t}
function laporan(){
var nm=val('axgn'),kl=val('axgk');
var Q=R.querySelectorAll('.qq'),pg=0,bn=0,ur=[],bs=[],j,q,t;function pd(x){return x.length>250?x.slice(0,247)+'...':x}
for(j=0;j<Q.length;j++){q=Q[j];
if(q.getAttribute('data-t')!=='u'){pg++;if(q.getAttribute('data-f')==='b')bn++}
else{t=q.querySelector('.ua');t=t?t.value.trim():'';var qt=q.querySelector('b');bs.push({j:'u',n:q.getAttribute('data-n'),q:qt?qt.textContent.replace(/^\d+\.\s*/,'').slice(0,300):'Uraian',a:t||'(belum dijawab)'});ur.push(q.getAttribute('data-n')+'. '+(t||'(belum dijawab)'))}}
var sk=pg?Math.round(bn/pg*100):null;
var L=['HASIL LATIHAN MATERI','Materi: '+CFG.t,'Nama: '+(nm||'-'),'Kelas: '+(kl||'-'),
'Nilai: '+(sk===null?'menunggu guru':sk+'/100'),
'Soal otomatis benar pada percobaan pertama: '+bn+' dari '+pg];
if(ur.length){L.push('Jawaban uraian (dinilai guru):');L=L.concat(ur)}
var F=R.querySelectorAll('.rf'),rf=[];for(j=0;j<F.length;j++)rf.push((j+1)+'. '+F[j].getAttribute('data-q').slice(0,90)+' - '+(F[j].value.trim()||'(belum diisi)'));for(j=0;j<F.length;j++)bs.push({j:'r',n:String(j+1),q:F[j].getAttribute('data-q').slice(0,300),a:F[j].value.trim()||'(belum diisi)'});if(window.AXlvd)window.AXlvd().forEach(function(x){bs.push({j:'k',n:'',q:x.q.slice(0,300),a:x.a})});
if(rf.length){L.push('Refleksi murid:');L=L.concat(rf)}
var lv=window.AXlv?window.AXlv():[];if(lv.length){L.push('Interaksi Kelas:');L=L.concat(lv)}
L.push('Dihitung di peramban murid.');
return{nama:nm,kelas:kl,skor:sk,benar:bn,pg:pg,uraian:ur.join('\n'),refleksi:rf.join('\n'),teks:L.join('\n'),ringkas:L.map(function(x){return x.split('\n').map(pd).join('\n')}).join('\n'),baris:bs}}
function tampil(){var r=laporan();
document.getElementById('axs').textContent=r.skor===null?'Menunggu guru':r.skor+' / 100';
document.getElementById('axt').textContent=r.teks;return r}
function kirim(e){var a=e.currentTarget,r=laporan();
if(!r.nama){e.preventDefault();msg('Isi nama dahulu, lalu tekan tombol kirim lagi.');return}
tampil();var k=a.getAttribute('data-k'),b=encodeURIComponent(r.ringkas);
if(k==='g')a.href='https://wa.me/?text='+b;
else if(k==='w')a.href='https://wa.me/'+CFG.w+'?text='+b;
else if(k==='e')a.href='mailto:'+CFG.e+'?subject='+encodeURIComponent('[MATERI] ['+(r.kelas||'-').toUpperCase()+'] ['+CFG.t.slice(0,60).toUpperCase()+'] '+r.nama)+'&body='+encodeURIComponent('Yth. Bapak/Ibu Guru,\n\nBerikut hasil latihan materi saya:\n\n'+r.ringkas);
msg(k==='g'?'WhatsApp dibuka. Pilih grup kelas, lalu tekan kirim.':'Aplikasi dibuka. Selesaikan pengiriman di sana. Jika tidak terbuka, pakai Salin ringkasan.')}
function tandai(q){var z=q.querySelectorAll('.dz'),m,c;for(m=0;m<z.length;m++){c=z[m].querySelector('.dc');z[m].className='dz'+(c?(c.getAttribute('data-j')===z[m].getAttribute('data-k')?' ok':' no'):'')}}
function dnd(q){
var ls=q.querySelectorAll('label.jd'),sl=[],j,k,b,w,s,cur=null,d=null,op,tray,grid,nt,ck,r,l,x,m;
if(!ls.length||q.getAttribute('data-d'))return;
q.setAttribute('data-d','1');
for(j=0;j<ls.length;j++){sl[j]=ls[j].querySelector('select');ls[j].style.display='none'}
op=sl[0].options;ck=q.querySelector('.cek');
nt=document.createElement('p');nt.className='dn';nt.textContent='Tarik jawaban ke kotak kosong di samping soal yang cocok. Di HP bisa juga ketuk jawaban, lalu ketuk kotaknya.';
tray=document.createElement('div');tray.className='dk';grid=document.createElement('div');grid.className='dg';
for(k=1;k<op.length;k++){b=document.createElement('button');b.type='button';b.className='dc';b.setAttribute('data-j',op[k].value);
if(op[k].getAttribute('data-img')){x=document.createElement('img');x.src=op[k].getAttribute('data-img');x.alt=op[k].text;x.draggable=false;x.referrerPolicy='no-referrer';b.appendChild(x)}else b.textContent=op[k].text;
tray.appendChild(b)}
for(j=0;j<ls.length;j++){r=document.createElement('div');r.className='dr';l=document.createElement('div');l.className='dl';x=ls[j].querySelector('span').childNodes;for(m=0;m<x.length;m++)l.appendChild(x[m].cloneNode(true));
w=document.createElement('div');w.className='dz';w.setAttribute('data-k',String(j));w.setAttribute('aria-label','Kotak jawaban '+(j+1));r.appendChild(l);r.appendChild(w);grid.appendChild(r)}
q.insertBefore(nt,ck);q.insertBefore(tray,ck);q.insertBefore(grid,ck);
function bersih(){var h=q.querySelectorAll('.dh'),m;for(m=0;m<h.length;m++)h[m].classList.remove('dh')}
function sinkron(){var z=grid.querySelectorAll('.dz'),m,c,f=q.querySelector('.f');
for(m=0;m<sl.length;m++)sl[m].value='';
for(m=0;m<z.length;m++){z[m].className='dz';c=z[m].querySelector('.dc');if(c)sl[+z[m].getAttribute('data-k')].value=c.getAttribute('data-j')}
if(f)f.textContent=''}
function taruh(c,t){var x;
if(t.classList.contains('dz')){x=t.querySelector('.dc');if(x&&x!==c)tray.appendChild(x);t.appendChild(c)}else tray.appendChild(c);
c.classList.remove('sl');cur=null;sinkron()}
function pilih(c){var p;
if(cur&&cur!==c){p=c.parentNode;if(p.classList.contains('dz')){taruh(cur,p);return}}
if(cur===c){c.classList.remove('sl');cur=null}else{if(cur)cur.classList.remove('sl');cur=c;c.classList.add('sl')}}
function sasaran(x,y){var a=document.elementsFromPoint(x,y),m;
for(m=0;m<a.length;m++)if(a[m].classList&&(a[m].classList.contains('dz')||a[m].classList.contains('dk'))&&q.contains(a[m]))return a[m];
return null}
q.addEventListener('pointerdown',function(e){var c=e.target.closest('.dc');if(!c||e.button>0)return;
d={c:c,x:e.clientX,y:e.clientY,g:false,id:e.pointerId};try{c.setPointerCapture(e.pointerId)}catch(x){}});
q.addEventListener('pointermove',function(e){if(!d||e.pointerId!==d.id)return;
var dx=e.clientX-d.x,dy=e.clientY-d.y,t;
if(!d.g&&Math.abs(dx)+Math.abs(dy)<8)return;
d.g=true;d.c.classList.add('dg2');d.c.style.transform='translate('+dx+'px,'+dy+'px)';
bersih();t=sasaran(e.clientX,e.clientY);if(t)t.classList.add('dh')});
function akhir(e,jatuh){if(!d||e.pointerId!==d.id)return;
var c=d.c,g=d.g,t;
c.classList.remove('dg2');c.style.transform='';bersih();d=null;
if(g){if(jatuh){t=sasaran(e.clientX,e.clientY);if(t)taruh(c,t)}}else if(jatuh)pilih(c)}
q.addEventListener('pointerup',function(e){akhir(e,true)});
q.addEventListener('pointercancel',function(e){akhir(e,false)});
q.addEventListener('click',function(e){var c=e.target.closest('.dc'),z;
if(c){if(e.detail===0)pilih(c);return}
z=e.target.closest('.dz,.dk');if(z&&cur)taruh(cur,z)});
['touchstart','touchend'].forEach(function(n){q.addEventListener(n,function(e){if(e.target.closest('.dc'))e.stopPropagation()},{passive:true})})}
{var Dq=R.querySelectorAll('.qq'),Dn;for(Dn=0;Dn<Dq.length;Dn++)if(Dq[Dn].getAttribute('data-t')==='jodoh')dnd(Dq[Dn])}
R.addEventListener('click',function(e){
var m=e.target.closest('.mo');if(m)m.setAttribute('aria-pressed',m.getAttribute('aria-pressed')==='true'?'false':'true');
var c=e.target.closest('.cek');if(c)periksa(c.closest('.qq'));
var o=e.target.closest('.o');
if(o){var f=o.parentNode.querySelector('.f'),qq=o.closest('.qq');
if(qq&&!qq.hasAttribute('data-f'))qq.setAttribute('data-f',o.hasAttribute('data-c')?'b':'s');
if(o.hasAttribute('data-c')){o.classList.add('ok');f.textContent='\u2705 Tepat!'}
else{o.classList.add('no');f.textContent='\u274C Coba lagi';setTimeout(function(){o.classList.remove('no')},600)}}
var v=e.target.closest('.rv');if(v){v.nextElementSibling.classList.toggle('show')}});
var bs=R.querySelectorAll('.bt[data-k]'),z;for(z=0;z<bs.length;z++)bs[z].addEventListener('click',kirim);
var hb=document.getElementById('axh');if(hb)hb.onclick=function(){tampil();msg('Nilai dihitung. Periksa ringkasan di bawah.')};
var cb=document.getElementById('axy');if(cb)cb.onclick=function(){var r=tampil(),ta=document.createElement('textarea');
function ok(){msg('Ringkasan tersalin. Tempel ke WhatsApp atau email.')}
function cad(){ta.value=r.teks;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(x){msg('Gagal menyalin. Salin teks ringkasan secara manual.')}document.body.removeChild(ta)}
if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(r.teks).then(ok,cad);else cad()};
var sp=document.getElementById('axsp'),ep=window.AX_EXEC||CFG.s,auto=!!(ep||CFG.p);
if(sp&&auto){sp.style.display='';var ai=document.getElementById('axinfo');if(ai)ai.style.display='none';
if(auto){var jl=document.getElementById('axjl');if(jl)jl.style.display='none';for(z=0;z<bs.length;z++)bs[z].style.display='none'}
if(auto&&hb){sp.style.display='none';hb.textContent='Kirim nilai';hb.onclick=function(){sp.onclick()};
['axnm','axkl','axs','axt','axy'].forEach(function(id){var e=document.getElementById(id);if(e)e.style.display='none'});
var pv=document.createElement('div');pv.id='axpv';pv.className='pv';hb.parentNode.insertBefore(pv,hb);
var ke=document.createElement('button');ke.type='button';ke.id='axke';ke.textContent='Ke soal yang belum dijawab';hb.parentNode.insertBefore(ke,hb.nextSibling);
var beres=false;
window.AXupd=function(){if(beres)return;var Q=R.querySelectorAll('.qq'),sisa=[],j,q,t;
for(j=0;j<Q.length;j++){q=Q[j];if(q.getAttribute('data-t')==='u'){t=q.querySelector('.ua');if(!t||!t.value.trim())sisa.push(q)}else if(!q.hasAttribute('data-f'))sisa.push(q)}
window.AXsisa=sisa;
if(!Q.length){pv.textContent='Tekan Kirim nilai untuk menyelesaikan materi ini.';hb.style.display='';ke.style.display='none';return}
if(sisa.length){pv.textContent='Kamu sudah menjawab '+(Q.length-sisa.length)+' dari '+Q.length+' soal. Selesaikan '+sisa.length+' soal lagi agar tombol Kirim nilai muncul.';hb.style.display='none';ke.style.display=''}
else{pv.textContent='Semua '+Q.length+' soal sudah dijawab. Tekan Kirim nilai untuk melihat hasilmu.';hb.style.display='';ke.style.display='none'}};
ke.onclick=function(){var q=(window.AXsisa||[])[0];if(!q)return;var sl=q.closest('.s');for(var j=0;j<S.length;j++)if(S[j]===sl){go(j);q.scrollIntoView({block:'center'});return}};
window.AXdone=function(sc,ul,old,bn,pg,pend,lok){if(!lok)beres=true;if(!lok)window.AXbs=true;var c=hb.parentNode;if(old){c.textContent='';var pk=document.createElement('p');pk.className='hz-k';pk.setAttribute('role','status');pk.textContent='Materi ini sudah pernah dikirim atas nama dan kelas ini, jadi kiriman ini tidak dicatat. Bila bukan kamu yang mengirim, beri tahu gurumu.';c.appendChild(pk);return}
var e=sc==null?['\ud83d\udcdd','Jawabanmu sudah diterima','Nilai akhir menunggu penilaian guru.']:pend?['\ud83d\udcdd','Jawabanmu sudah diterima','Nilai ini masih sementara. '+pend+' jawaban uraian belum dinilai guru.']:sc>=90?['\ud83c\udfc6','Luar biasa!','Pertahankan semangat belajarmu.']:sc>=75?['\ud83c\udf89','Hebat!','Kamu sudah memahami sebagian besar materi.']:sc>=60?['\ud83d\udc4d','Bagus!','Sedikit lagi menuju sempurna.']:['\ud83d\udcaa','Tetap semangat!','Pelajari lagi materinya. Kamu pasti bisa.'];
if(lok){var ol=document.getElementById('axhz');if(ol)ol.parentNode.removeChild(ol)}else c.textContent='';var h=function(tg,cl,tx){var x=document.createElement(tg);if(cl)x.className=cl;if(tx!=null)x.textContent=tx;c.appendChild(x);return x};
var w=h('div','hz');var a=function(tg,cl,tx){var x=document.createElement(tg);if(cl)x.className=cl;x.textContent=tx;w.appendChild(x);return x};
a('div','hz-e',e[0]);a('p','hz-t',e[1]);if(sc!=null){var nn=a('p','hz-n','');var bb=document.createElement('b');bb.textContent=String(sc);nn.appendChild(bb);nn.appendChild(document.createTextNode(' / 100'))}
a('p','hz-s',e[2]);if(pg)a('p','hz-s','Benar '+bn+' dari '+pg+' soal pilihan'+(pend?' \u00b7 '+pend+' uraian dinilai guru':''));
a('p','hz-k',lok?'Pratinjau guru: nilai ini tidak dikirim ke siapa pun dan jawaban masih bisa diubah.':(old?'Kamu sudah mengirim materi ini sebelumnya. ':'Nilai sudah diterima guru. ')+'Jawaban tidak bisa diubah lagi.');
if(lok){w.id='axhz';c.insertBefore(w,pv);return}var q=R.querySelectorAll('input,textarea,select,button:not(#axb):not(#axn):not(#axf):not(.rv)'),j;for(j=0;j<q.length;j++)q[j].disabled=true;R.scrollLeft=0;setTimeout(function(){R.scrollLeft=0},50)};
R.addEventListener('input',function(){window.AXupd()});R.addEventListener('click',function(){setTimeout(window.AXupd,0)});window.AXupd()}
sp.onclick=function(){var r=tampil();if(!CFG.p&&(!r.nama||!r.kelas)){msg('Isi nama dan kelas dahulu, lalu tekan Kirim nilai lagi.');return}
if(CFG.p||!ep){if(window.AXdone)window.AXdone(r.skor,0,false,r.benar,r.pg,R.querySelectorAll('.qq[data-t=u]').length,true);return}
sp.disabled=true;if(hb)hb.disabled=true;msg('Mengirim...');
fetch(ep,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({format:'rutus-materi-submit',ref:window.AX_REF||'',app:window.AX_APP||'',materi:CFG.t,nama:r.nama,kelas:r.kelas,nilai:r.skor,benar:r.benar,soal:r.pg,uraian:r.uraian,refleksi:r.refleksi,baris:r.baris,kunci:kunciAlat()})})
.then(function(x){return x.json()}).then(function(x){if(!x.ok)throw x;buangDraf(r.nama,r.kelas);window.AXbs=true;var v=x.already&&x.result?x.result.score:r.skor;var sc=v==null||v===''?null:Number(v),e=sc==null?'\ud83d\udcdd Jawabanmu sudah diterima guru.':sc>=90?'\ud83c\udfc6 Luar biasa!':sc>=75?'\ud83c\udf89 Hebat!':sc>=60?'\ud83d\udc4d Bagus!':'\ud83d\udcaa Tetap semangat!';if(window.AXdone){var xr=x.already&&x.result;window.AXdone(sc,0,!!x.already,xr?x.result.correct:r.benar,xr?(Number(x.result.correct)||0)+(Number(x.result.wrong)||0):r.pg,xr?x.result.pending:R.querySelectorAll('.qq[data-t=u]').length);return}var sb=document.getElementById('axs');if(sb&&sc!=null)sb.textContent=String(sc);msg(e+' '+(x.already?'Kamu sudah mengirim sebelumnya. Nilai yang tercatat '+(sc==null?'menunggu guru':sc)+'. ':sc==null?'':'Nilai sudah diterima guru. ')+'Jawaban tidak bisa diubah lagi.');var q=R.querySelectorAll('input,textarea,select,button:not(#axb):not(#axn):not(#axf):not(.rv)'),j;for(j=0;j<q.length;j++){q[j].disabled=true}if(hb)hb.style.display='none';if(cb)cb.style.display='none'})
.catch(function(x){sp.disabled=false;if(hb)hb.disabled=false;msg((x&&x.message&&x.code?x.message+' ':'Pengiriman belum terkonfirmasi. ')+'Jawabanmu tersimpan. Periksa internet lalu tekan Kirim nilai lagi.');if(!document.getElementById('axud')&&hb){var ub=document.createElement('button');ub.type='button';ub.id='axud';ub.textContent='Unduh jawaban saya';ub.onclick=function(){var l=document.createElement('a'),u=URL.createObjectURL(new Blob([laporan().teks],{type:'text/plain;charset=utf-8'}));l.href=u;l.download='jawaban-materi.txt';document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},3000)};hb.parentNode.insertBefore(ub,hb.nextSibling)}})}}
document.getElementById('axb').onclick=function(){go(i-1)};
document.getElementById('axn').onclick=function(){go(i+1)};
document.getElementById('axf').onclick=fs;
document.getElementById('axob').onclick=fs;
document.getElementById('axgo').onclick=mulai;tawarDraf();
['axgn','axgk'].forEach(function(id){document.getElementById(id).addEventListener('keydown',function(e){if(e.key==='Enter')mulai()})});
document.addEventListener('keydown',function(e){if(ed(e.target))return;if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
R.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
R.addEventListener('touchend',function(e){if(ed(e.target))return;var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<60)go(i+(dx<0?1:-1))},{passive:true});
window.AXG=go;
go(CFG.p&&CFG.m?CFG.m:0)})();
`;


const JS_AUDIO = String.raw`
var SPD=.7,RUN=0;
if(window.speechSynthesis)speechSynthesis.getVoices();
function pickV(l){var v=window.speechSynthesis?speechSynthesis.getVoices():[],k=String(l||'en-US').replace('_','-'),j;
for(j=0;j<v.length;j++)if(String(v[j].lang).replace('_','-')===k&&/female|samantha|aria|jenny|zira|google us english|serena|kate|libby|sonia|hazel|martha|google uk english female/i.test(v[j].name))return v[j];
for(j=0;j<v.length;j++)if(String(v[j].lang).replace('_','-')===k)return v[j];
for(j=0;j<v.length;j++)if(String(v[j].lang).slice(0,2)===k.slice(0,2))return v[j];
return null}
function stat(t){var e=R.querySelectorAll('.as'),j;for(j=0;j<e.length;j++)e[j].textContent=t}
function say(t,r,l){
if(!window.speechSynthesis){stat('Browser ini belum mendukung suara. Pakai Chrome atau Safari terbaru.');return}
speechSynthesis.cancel();var id=++RUN,rate=r||SPD,lang=l||'en-US',vc=pickV(lang),p=t.match(/[^.?!,;:]+[.?!,;:]*\s*/g)||[t],q=0,gap=rate<.8?(rate<.6?450:250):0;
stat('Sedang diputar...');
(function nx(){if(id!==RUN)return;if(q>=p.length){stat('');return}
var u=new SpeechSynthesisUtterance(p[q++]);u.lang=lang;if(vc)u.voice=vc;u.rate=rate;u.pitch=1;u.volume=1;
var d=function(){if(id!==RUN)return;if(gap)setTimeout(nx,gap);else nx()};u.onend=d;u.onerror=d;speechSynthesis.speak(u)})()}
ST=function(){RUN++;if(window.speechSynthesis)speechSynthesis.cancel();stat('')};
R.addEventListener('click',function(e){var t=e.target.closest('.au'),b,j;
if(t){say(t.getAttribute('data-say'),parseFloat(t.getAttribute('data-r'))||0,t.getAttribute('data-l')||'');return}
t=e.target.closest('.kc');if(t){SPD=parseFloat(t.getAttribute('data-sp'));b=R.querySelectorAll('.kc');for(j=0;j<b.length;j++)b[j].classList.toggle('on',b[j]===t)}});
document.addEventListener('visibilitychange',function(){if(document.hidden)ST()});
`;

/** Jumlah slide pada HTML akhir: sampul + isi + slide "Kirim Hasil" (hanya bila ada soal). */
export const adaSoal = (slides: Slide[]): boolean => slides.some((x) => x.kind === 'soal');
export const jumlahSlideHtml = (slides: Slide[]): number => slides.length + (slides.some(refleksiSendiri) ? 2 : 3);

const REFLEKSI_BAWAAN = [
  'Apa konsep terpenting yang kamu pahami hari ini? Jelaskan dengan bahasamu sendiri dan beri satu contoh.',
  'Bagian mana yang masih sulit atau membingungkan? Mengapa?',
  'Bagaimana kamu akan menerapkan materi ini, dan apa yang akan kamu perbaiki pada pertemuan berikutnya?',
];

/** Refleksi murid dari data unit: kolom "LKPD Refleksi", lalu pertanyaan jurnal RPP, lalu cadangan. "Bentuk Refleksi" jadi petunjuk. */
export function refleksiUnit(unit: UnitMateri): { pertanyaan: string[]; petunjuk: string[] } {
  const r = unit.modul?.rppFormat;
  const lkpd = parseLkpd(r?.lkpdIsi).refleksi.filter(ok);
  const jurnal = arr(r?.refleksiGuruDanPesertaDidik?.refleksiPesertaDidik?.pertanyaanJurnal);
  const pertanyaan = (lkpd.length ? lkpd : jurnal.length ? jurnal : REFLEKSI_BAWAAN).slice(0, 5);
  const petunjuk = parseRefleksi(r?.bentukRefleksi)
    .filter((x) => !/guru/i.test(x.nama))
    .map((x) => (x.cara ? `${x.nama}: ${x.cara}` : x.nama));
  return { pertanyaan, petunjuk };
}

export const refleksiSendiri = (s: Slide): boolean => s.kind !== 'soal' && /^\s*(refleksi|reflection)\b/i.test(s.judul) && /^\s*\[(terbuka|jawaban terbuka)\]/im.test(s.isi);

function slideRefleksi(unit: UnitMateri, kunci = false): string {
  const { pertanyaan, petunjuk } = refleksiUnit(unit);
  return (
    `<section class="s"${kunci ? ' data-kunci="1"' : ''}><h2>&#129694; Refleksi Belajar</h2>` +
    petunjuk.map((p) => `<div class="c cy">${esc(p)}</div>`).join('') +
    pertanyaan
      .map((q, i) => `<div class="c cg"><p><b>${i + 1}. ${esc(q)}</b></p><textarea class="ua rf" rows="3" maxlength="500" data-q="${esc(q)}" data-sq="${idRefleksi(q)}" aria-label="${esc(q)}" placeholder="Tulis refleksimu (ikut dikirim ke guru)"></textarea></div>`)
      .join('') +
    `</section>`
  );
}

/** Slide terakhir: nama terisi dari slide awal, nilai dihitung di peramban, lalu dikirim lewat WhatsApp grup/guru atau email. */
function slideKirim(kirim: KirimOpsi): string {
  const tombol = [
    kirim.grup && `<a class="bt w" data-k="g" href="#" target="_blank" rel="noopener">Kirim ke Grup WhatsApp</a>`,
    kirim.wa && `<a class="bt w" data-k="w" href="#" target="_blank" rel="noopener">WhatsApp Guru</a>`,
    kirim.email && `<a class="bt" data-k="e" href="#" target="_blank" rel="noopener">Email Guru</a>`,
  ].filter(Boolean).join('');
  const info = adaJalurKirim(kirim)
    ? `<p id="axjl">${kirim.namaGuru ? `Laporan untuk <b>${esc(kirim.namaGuru)}</b>. ` : ''}Pilih salah satu jalur kirim. ${kirim.grup ? `Grup tujuan: <a href="${esc(kirim.grup)}" target="_blank" rel="noopener">${esc(kirim.grup)}</a>. Anggota grup dapat membaca nilaimu. ` : ''}</p>`
    : `<p id="axinfo">Guru belum mengisi jalur kirim. Tekan <b>Salin ringkasan</b>, lalu kirim sendiri ke guru.</p>`;
  return (
    `<section class="s"><h2>&#128236; Kirim Hasil</h2><div class="c cy">` +
    `<input id="axnm" class="in" type="text" maxlength="60" autocomplete="name" placeholder="Nama lengkap">` +
    `<input id="axkl" class="in" type="text" maxlength="30" placeholder="Kelas">` +
    `<button id="axh" type="button">Hitung nilai</button><div class="sc" id="axs">-</div>` +
    `<div class="rp" id="axt">Tekan Hitung nilai untuk melihat ringkasan hasilmu.</div>` +
    info +
    `<div><button id="axsp" type="button" style="display:none">&#128228; Kirim ke Spreadsheet Guru</button>${tombol}<button id="axy" type="button">Salin ringkasan</button></div><p class="ms" id="axm" role="status"></p></div></section>`
  );
}

/** Penanda kunci slide (hanya terlihat di pratinjau guru) dan pesan singkat saat murid mencoba lanjut. */
const CSS_GURU = String.raw`#ax #axlk{position:absolute;left:50%;bottom:84px;transform:translateX(-50%);max-width:88%;z-index:70;background:var(--k,#111);color:#fff;border-radius:999px;padding:8px 16px;font-weight:800;font-size:.9rem;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s}#ax #axlk.show{opacity:1}
#ax.gu .s[data-kunci]:before{content:"\1F512 Dikunci untuk murid";position:absolute;top:8px;right:10px;z-index:5;background:#fff;color:var(--k,#111);border:2px solid var(--k,#111);border-radius:999px;padding:2px 10px;font-weight:800;font-size:.75rem}
#ax.gu .s[data-buka]:before{content:"\1F513 Gembok dibuka guru";position:absolute;top:8px;right:10px;z-index:5;background:#fff;color:var(--k,#111);border:2px dashed var(--k,#111);border-radius:999px;padding:2px 10px;font-weight:800;font-size:.75rem}
@media(max-width:699px){#ax.gu .s[data-kunci]:before,#ax.gu .s[data-buka]:before{position:static;display:table;margin:0 0 8px auto}}`;

const CSS_KONSEP = '#ax .kn{margin:0 0 8px;font-size:12px;font-weight:700;opacity:.75;letter-spacing:.02em}';

export function buildMateriHtml(
  unit: UnitMateri,
  identity: IdentitasMateri,
  slides?: Slide[],
  kirim: KirimOpsi = KIRIM_KOSONG,
  opsi: DeckOpsi = DECK_AWAL,
  /** Peta id konsep ke judul konsep. Bila diisi, slide yang terkait konsep menampilkan label konsep kecil. */
  konsep: Record<string, string> = {},
  /** True = pratinjau satu halaman: hanya slide pertama pada `slides` yang tampil (tanpa sampul, Refleksi, dan Kirim Hasil). */
  halamanTunggal = false,
  /** True = pratinjau untuk guru: navigasi tidak dikunci, kunci slide hanya diberi tanda, nilai tidak dikirim ke siapa pun. */
  pratinjauGuru = false
): string {
  const daftar = slides ?? buildSlides(unit as WorkflowUnit);
  const kelas = [identity.kelas && `Kelas ${identity.kelas}`, identity.fase && `Fase ${identity.fase}`].filter(Boolean).join(' · ');
  const chips = [identity.mataPelajaran, kelas, unit.jp, unit.elemen]
    .filter(ok)
    .map((c, i) => `<span class="tag" style="background:var(--${['y', 'p', 't', 'v'][i % 4]})">${esc(c)}</span>`)
    .join('');

  // Logo: dari Identitas sekolah; bila kosong, memakai logo tambahan di Atur slide
  // Berkas unggahan (data:) sengaja tidak ikut slide: tanpa server ia hanya untuk RPP/dokumen cetak.
  const logo = gambarUrl(identity.logoSekolah).url || gambarUrl(opsi.logo).url || '';
  const sampul = opsi.sampulUnit?.[unit.key] ?? {};
  const judulSampul = (sampul.judul || '').trim().slice(0, 160) || ringkasJudul(unit.judul);
  const subjudulSampul = (sampul.subjudul || '').trim().slice(0, 200);
  const ikonSampul = sampul.ikon !== undefined && (sampul.ikon === '' || cariIkon(sampul.ikon).jenis !== 'teks') ? sampul.ikon.slice(0, 24) : undefined;
  const logoSampul = sampul.sembunyikanLogo ? '' : logo;
  let atasSampul = '';
  if (ikonSampul) {
    const k = cariIkon(ikonSampul);
    atasSampul = k.jenis === 'emoji' ? `<div class="em">${esc(k.emoji)}</div>` : `<div class="em">${htmlIkon(ikonSampul, 72)}</div>`;
  } else if (logoSampul) {
    atasSampul = `<img src="${esc(logoSampul)}" alt="Logo sekolah" referrerpolicy="no-referrer" style="height:90px;max-width:80%;object-fit:contain">`;
  } else if (ikonSampul === undefined) {
    atasSampul = '<div class="em">&#127891;</div>';
  }
  const cover =
    `<section class="s${halamanTunggal ? '' : ' on'}" style="text-align:center">${atasSampul}<h1 class="big">${esc(judulSampul)}</h1>` +
    `${subjudulSampul ? `<p>${esc(subjudulSampul)}</p>` : ''}<div>${sampul.sembunyikanChip ? '' : chips}</div>${identity.schoolName && !sampul.sembunyikanSekolah ? `<p><b>${esc(identity.schoolName)}</b></p>` : ''}` +
    `<div class="c cy" style="max-width:520px;margin-left:auto;margin-right:auto">` +
    `<input id="axgn" class="in" type="text" maxlength="60" autocomplete="name" aria-label="Nama lengkap" placeholder="Nama lengkap (wajib)">` +
    `<input id="axgk" class="in" type="text" maxlength="30" aria-label="Kelas" placeholder="Kelas (wajib)${identity.kelas ? `, mis. ${esc(identity.kelas)}` : ''}">` +
    `<button id="axgo" type="button">Mulai layar penuh</button><p class="ms" id="axgm" role="alert"></p></div></section>`;

  const isi = daftar
    .map((s, i) => {
      const idsKonsep = Array.from(new Set([...(s.conceptIds || []), ...(s.conceptId ? [s.conceptId] : [])])).filter((id) => Object.prototype.hasOwnProperty.call(konsep, id));
      const namaKonsep = idsKonsep.map((id) => konsep[id]).filter(Boolean);
      const label = namaKonsep.length ? `<p class="kn">Konsep: ${namaKonsep.map(esc).join(' · ')}</p>` : '';
      const atribut = idsKonsep.length ? ` data-concepts="${esc(idsKonsep.join(','))}"` : '';
      // Slide instruksional (opsional): role/layout menjadi atribut, pesan utama dan visual terstruktur dirender aman.
      const vis = s.visualIntent ? renderVisual(s.visualIntent).html : '';
      const struktur = !!(s.role || s.layout || s.keyMessage || vis);
      const atributStruktur = (s.role ? ` data-role="${esc(s.role)}"` : '') + (s.layout ? ` data-layout="${esc(s.layout)}"` : '');
      const pesan = s.keyMessage && struktur ? `<p class="km">${esc(s.keyMessage)}</p>` : '';
      // Diagram proses yang memuat persis semua butir menggantikan kartu, agar tidak tampil dua kali.
      const kembar = !!vis && visualMenggantikanIsi(s.isi, s.visualIntent);
      const badan = kembar ? '' : isiSlide(s);
      return `<section class="s${slidePoin(s) || badan.startsWith('<ul class="tm"') ? ' sk' : ''}${vis ? ' sv' : ''}"${atribut}${atributStruktur}${slideTerkunci(s) ? ' data-kunci="1"' : s.kind === 'soal' ? ' data-buka="1"' : ''}><h2>${htmlIkonJudul(ikonJudulSlide(s, i, opsi))}${esc(s.judul)}</h2>${slideAdaAudio(s) ? BAR_KECEPATAN : ''}${label}${pesan}${mediaSlide(s)}${renderMediaPosisi(s.media, 'atas')}${vis}${badan}${renderMediaPosisi(s.media, 'bawah')}</section>`;
    })
    .join('');

  // Halaman tunggal: tandai slide yang diedit; skrip deck hanya memakai slide bertanda ini (sampul dan penutup tetap ada di DOM tetapi tersembunyi).
  const isiTampil = halamanTunggal ? isi.replace('<section class="s', '<section class="s pt') : isi;
  const tunggal = (j: string): string => (halamanTunggal ? j.replace("R.querySelectorAll('.s')", "R.querySelectorAll('.s.pt')") : j);
  const akhir = (daftar.some(refleksiSendiri) ? '' : slideRefleksi(unit, opsi.kunciRefleksi !== false)) + slideKirim(kirim);
  const adaAudio = daftar.some(slideAdaAudio);
  const adaKaya = daftar.some((x) => x.kind !== 'soal' && adaPenandaKaya(x.isi));
  const adaBacaan = daftar.some((s) => slideBacaan(s) || s.content?.some((b) => b.type === 'reading' || b.type === 'text'));
  const adaRichCss = daftar.some((x) => adaRich(x) || !!x.media?.length);
  const adaVisual = daftar.some((x) => !!x.visualIntent && renderVisual(x.visualIntent).html !== '');
  const adaIkonSvgDeck = daftar.some((x, i) => adaIkonSvg(ikonJudulSlide(x, i, opsi))) || adaIkonSvg(sampul.ikon);
  const adaStruktur = adaVisual || daftar.some((x) => !!(x.role || x.layout || x.keyMessage));
  const preset = adalahPreset(opsi.preset) ? opsi.preset : undefined;
  const adaLive = isiTampil.includes(' data-lq="');
  const kelasDeck = [KELAS_GAYA[opsi.gaya], preset ? KELAS_PRESET[preset] : '', opsi.efek && opsi.efek !== 'geser' && EFEK_DECK.some((e) => e.kode === opsi.efek) ? `fx-${opsi.efek}` : '', pratinjauGuru ? 'gu' : ''].filter(Boolean).join(' ');
  const cfg = jsLit({ t: unit.judul, w: kirim.wa, e: kirim.email, s: kirim.skrip || '', p: pratinjauGuru ? 1 : 0, lv: opsi.lihatLive ? 1 : 0 });

  const body =
    `<noscript><style>#ax{height:auto}#ax .s{position:static;opacity:1;visibility:visible;transform:none}#ax .n{display:none}</style></noscript>` +
    `<div id="ax"${kelasDeck ? ` class="${kelasDeck}"` : ''}><div class="pr" id="axp"></div>` +
    `<span class="bl" style="width:90px;height:90px;background:var(--p);right:-20px;top:70px"></span>` +
    `<span class="bl" style="width:60px;height:60px;background:var(--t);left:-14px;bottom:110px;animation-delay:-3s"></span>` +
    `${cover}${isiTampil}${akhir}` +
    `<div class="ov" id="axo" role="alertdialog" aria-label="Layar penuh wajib"><p>Kamu keluar dari layar penuh.</p><button type="button" id="axob">Kembali ke layar penuh</button></div>` +
    `<div class="n"><button id="axb" aria-label="Sebelumnya">&#9664;</button><span id="axc">1 / 1</span><button id="axf" aria-label="Layar penuh">&#9974;</button><button id="axn" aria-label="Berikutnya">&#9654;</button></div></div>`;

  return halaman(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>${esc(unit.judul)}</title>${FONT_GAYA[opsi.gaya] ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FONT_GAYA[opsi.gaya]}&display=swap">` : ''}<style>${CSS}${CSS_MINIMALIS}${CSS_PERSEGI}${CSS_EDU}${CSS_RUTUSDEV}${CSS_EFEK}${CSS_KONSEP}${CSS_GURU}${CSS_POIN}${CSS_ISTILAH}${adaAudio ? CSS_AUDIO : ''}${adaBacaan ? CSS_READING : ''}${adaKaya || adaVisual || adaIkonSvgDeck ? CSS_IKON : ''}${CSS_IKON_JUDUL}${adaKaya ? CSS_KAYA : ''}${adaRichCss ? CSS_RICH : ''}${adaStruktur ? CSS_STRUKTUR + CSS_LAYOUT : ''}${adaVisual ? CSS_VISUAL : ''}${cssGayaTambahan(opsi.gaya)}${preset ? CSS_PRESET[preset] : ''}${cssWarna(opsi)}${adaLive ? CSS_LIVE : ''}</style></head><body>${body}<script>var CFG=${cfg};${tunggal(adaAudio ? JS.replace(/go\(CFG\.p&&CFG\.m\?CFG\.m:0\)\}\)\(\);\s*$/, `${JS_AUDIO}go(CFG.p&&CFG.m?CFG.m:0)})();`) : JS)}${adaLive ? JS_LIVE : ''}</script></body></html>`
  );
}
