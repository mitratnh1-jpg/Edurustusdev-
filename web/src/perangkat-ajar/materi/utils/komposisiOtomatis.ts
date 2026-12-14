/**
 * Susun slide instruksional dari slide yang ada (opt-in, lewat tombol di editor).
 * Hanya menambah role, layout, pesan utama (kalimat pertama tulisan guru), dan diagram yang strukturnya tertulis eksplisit
 * (proses, perbandingan tabel, linimasa bertahun, sebab-akibat, peta konsep berpanah, contoh langkah|alasan). `judul` dan `isi` tidak diubah,
 * sehingga audio, editor lama, dan ekspor tetap sama. Slide soal dan slide yang sudah punya role dilewati.
 */
import { adaPenandaKaya } from './slideKaya';
import type { PetaKonsep } from '../types';
import type { Slide } from './materiHtml';
import { BATAS_SLIDE, pilihLayout, roleDariLegacy, SLIDE_SCHEMA_VERSION, type SlideRole } from './slideModel';
import { normalisasiVisual, parseRelasi, tandaIsi, type VisualInstruction } from './visualRegistry';

const JUDUL_PROSES = /\b(langkah|prosedur|proses|alur|tahap|tahapan|cara kerja)\b/i;

function roleSlide(s: Slide): SlideRole {
  // Judul pada bagian materi lebih spesifik daripada label bagiannya.
  if (s.bagian !== 'materi') return roleDariLegacy(s);
  const r = roleDariLegacy({ judul: s.judul });
  return r === 'explanation' ? 'concept' : r;
}

const baris = (isi: string): string[] => String(isi ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const PANAH = /->|→/g;
const jumlahPanah = (l: string) => (l.match(PANAH) || []).length;

interface Hasil { visual: VisualInstruction; role?: SlideRole; pesan: string }

const buat = (v: Partial<VisualInstruction> & Pick<VisualInstruction, 'type' | 'purpose' | 'subject' | 'altText'>, isi: string): VisualInstruction | undefined => {
  const h = normalisasiVisual({ keyElements: [], relationships: [], labels: [], visualEmphasis: '', context: '', layout: '', ...v, sumberIsi: tandaIsi(isi) }).instruksi;
  return h.type === 'none' ? undefined : h;
};

/** Diagram proses hanya bila judul menyatakan urutan dan butirnya 3–8 baris pendek (tidak dipotong, tidak dikarang). */
function visualProses(s: Slide): VisualInstruction | undefined {
  const butir = baris(s.isi);
  if (butir.length < 3 || butir.length > 8 || butir.some((b) => b.length > 80 || b.includes('|'))) return undefined;
  const v = normalisasiVisual({
    type: 'process', purpose: `Menunjukkan urutan: ${s.judul}`, subject: s.judul, keyElements: butir,
    relationships: [], labels: [], visualEmphasis: '', context: '', layout: '',
    altText: `Urutan ${s.judul}: ${butir.map((b, i) => `${i + 1}. ${b}`).join('; ')}`,
  }).instruksi;
  return v.type === 'none' ? undefined : v;
}

/** Tabel tertulis "Aspek | A | B" (baris pertama judul kolom). Semua sel wajib terisi; tidak ada nilai yang dikarang. */
function visualPerbandingan(s: Slide): Hasil | undefined {
  const b = baris(s.isi).map((l) => l.split('|').map((x) => x.trim()));
  if (b.length < 3 || b.length > 9) return undefined;
  const kolom = b[0].length;
  if (kolom < 3 || kolom > 5 || b.some((r) => r.length !== kolom || r.some((c) => !c || c.length > 80))) return undefined;
  const opsi = b[0].slice(1);
  const v = buat({
    type: 'comparison', purpose: `Membandingkan ${opsi.join(' dan ')}`, subject: s.judul, keyElements: opsi,
    relationships: b.slice(1).map((r) => r.join(' | ')),
    altText: `Perbandingan ${opsi.join(' dan ')} berdasarkan ${b.slice(1).map((r) => r[0]).join(', ')}`,
  }, s.isi);
  return v ? { visual: v, role: 'comparison', pesan: `Perbandingan ${opsi.join(' dan ')} berdasarkan ${b.length - 1} kriteria.` } : undefined;
}

const TGL = /^(\d{3,4}(?:\s?[–-]\s?\d{2,4})?|abad\s+[ivxlc\d]+)\s*[:–-]\s+(.+)$/i;
/** Linimasa: judul menyatakan urutan waktu dan SETIAP baris diawali tahun/abad. */
function visualLinimasa(s: Slide): Hasil | undefined {
  if (!/\b(sejarah|linimasa|kronologi|perkembangan|periode)\b/i.test(s.judul)) return undefined;
  const b = baris(s.isi); if (b.length < 3 || b.length > 8) return undefined;
  const m = b.map((l) => TGL.exec(l)); if (m.some((x) => !x || x[2].length > 80)) return undefined;
  const v = buat({
    type: 'timeline', purpose: `Urutan waktu: ${s.judul}`, subject: s.judul,
    keyElements: m.map((x) => x![2].trim()), labels: m.map((x) => x![1].trim()),
    altText: `Linimasa ${s.judul}: ${m.map((x) => `${x![1]} ${x![2]}`).join('; ')}`,
  }, s.isi);
  return v ? { visual: v, role: 'process', pesan: `Urutan waktu ${s.judul}: ${b.length} peristiwa.` } : undefined;
}

const LABEL_SEBAB = /^(sebab|penyebab|mekanisme|proses|akibat|dampak|hasil)\s*:\s*(.+)$/i;
/** Sebab-akibat: judul menyatakan hubungan sebab dan butir berupa rantai berpanah atau baris berlabel Sebab/Mekanisme/Akibat. */
function visualSebabAkibat(s: Slide): Hasil | undefined {
  if (!/\b(sebab|akibat|dampak|pengaruh|penyebab)\b/i.test(s.judul)) return undefined;
  const b = baris(s.isi);
  let el: string[] = [];
  if (b.length === 1 && jumlahPanah(b[0]) >= 2) el = b[0].split(/\s*(?:->|→)\s*/).map((x) => x.trim());
  else if (b.length >= 3 && b.length <= 6) {
    const m = b.map((l) => LABEL_SEBAB.exec(l));
    if (m.every(Boolean) && /^(sebab|penyebab)$/i.test(m[0]![1]) && /^(akibat|dampak|hasil)$/i.test(m[m.length - 1]![1])) el = m.map((x) => x![2].trim());
  }
  if (el.length < 3 || el.length > 6 || el.some((x) => !x || x.length > 80)) return undefined;
  const v = buat({
    type: 'cause-effect', purpose: `Hubungan sebab-akibat: ${s.judul}`, subject: s.judul, keyElements: el,
    altText: `Rantai sebab-akibat ${s.judul}: ${el.join(', lalu ')}`,
  }, s.isi);
  return v ? { visual: v, role: 'process', pesan: `Sebab-akibat ${s.judul}: ${el[0]} berujung pada ${el[el.length - 1]}.` } : undefined;
}

/** Peta konsep: SEMUA baris berbentuk "A -> B : keterangan" dengan satu panah. Elemen = ujung relasi; tidak ada relasi tambahan. */
function visualPetaKonsep(s: Slide): Hasil | undefined {
  const b = baris(s.isi); if (b.length < 2 || b.length > 12) return undefined;
  if (b.some((l) => jumlahPanah(l.split(':')[0]) !== 1)) return undefined;
  const ujung: string[] = [];
  for (const l of b) {
    const m = /^(.+?)\s*(?:->|→)\s*(.+?)(?:\s*:\s*(.+))?$/.exec(l); if (!m) return undefined;
    for (const e of [m[1].trim(), m[2].trim()]) if (!ujung.some((u) => u.toLowerCase() === e.toLowerCase())) ujung.push(e);
  }
  if (ujung.length < 2 || ujung.length > 6 || ujung.some((e) => e.length > 40)) return undefined;
  if (parseRelasi(b, ujung).tidakDikenal.length) return undefined;
  const v = buat({
    type: 'concept-map', purpose: `Hubungan antarkonsep: ${s.judul}`, subject: s.judul, keyElements: ujung, relationships: b,
    altText: `Peta konsep ${s.judul}: ${b.join('; ')}`,
  }, s.isi);
  return v ? { visual: v, role: 'explanation', pesan: `Hubungan antarkonsep ${s.judul}: ${ujung.join(', ')}.` } : undefined;
}

/** Contoh terselesaikan: judul memuat "contoh"; setiap baris "langkah | alasan" (dua kolom terisi). */
function visualContoh(s: Slide): Hasil | undefined {
  if (!/\b(contoh|soal terselesaikan|penyelesaian)\b/i.test(s.judul)) return undefined;
  const b = baris(s.isi).map((l) => l.split('|').map((x) => x.trim()));
  if (b.length < 2 || b.length > 8 || b.some((r) => r.length !== 2 || !r[0] || !r[1] || r[0].length > 80)) return undefined;
  const v = buat({
    type: 'worked-example', purpose: `Contoh terselesaikan: ${s.judul}`, subject: s.judul, keyElements: b.map((r) => r[0]), relationships: b.map((r) => r[1]),
    altText: `Contoh terselesaikan ${s.judul}: ${b.map((r, i) => `langkah ${i + 1} ${r[0]} karena ${r[1]}`).join('; ')}`,
  }, s.isi);
  return v ? { visual: v, role: 'worked-example', pesan: `Contoh ${s.judul} diselesaikan dalam ${b.length} langkah beralasan.` } : undefined;
}

/**
 * Pesan utama: kalimat pertama tulisan guru bila slide berupa prosa. Slide berbentuk daftar pendek tidak diberi pesan
 * dari butir pertamanya (itu langkah, bukan pesan); untuk slide berdiagram pesan disusun dari struktur yang tertulis.
 */
export function pesanUtamaDari(isi: string): string {
  const b = baris(isi);
  if (!b.length || b.some((l) => l.includes('|'))) return '';
  if (b.length >= 3 && b.every((l) => l.length < 60 && !/[.!?]$/.test(l))) return '';
  const l0 = b[0].replace(/^(?:[-•*]|\d+[.)])\s+/, '').replace(/^[^:]{1,30}:\s+/, '');
  const m = /^(.+?[.!?])(?:\s|$)/.exec(l0);
  let t = (m ? m[1] : l0).trim();
  if (t.length > BATAS_SLIDE.pesanUtama) {
    t = t.slice(0, BATAS_SLIDE.pesanUtama - 1);
    t = `${t.slice(0, Math.max(t.lastIndexOf(' '), 20)).trimEnd()}…`;
  }
  return t.length >= 12 ? t : '';
}

function visualOtomatis(s: Slide, role: SlideRole): Hasil | undefined {
  if (!['concept', 'explanation', 'comparison', 'process', 'worked-example'].includes(role)) return undefined;
  const proses = role === 'process' && JUDUL_PROSES.test(s.judul) ? visualProses(s) : undefined;
  if (proses) return { visual: proses, pesan: `Urutan ${s.judul}: ${proses.keyElements.length} tahap.` };
  return visualPerbandingan(s) ?? visualLinimasa(s) ?? visualSebabAkibat(s) ?? visualPetaKonsep(s) ?? visualContoh(s);
}

export interface RingkasanSusun { slides: Slide[]; diubah: number; visual: number; pesan: number; jenis: Record<string, number> }

export function susunInstruksional(slides: Slide[], peta?: PetaKonsep): RingkasanSusun {
  let diubah = 0; let visual = 0; let pesanBaru = 0; const jenis: Record<string, number> = {};
  const hasil = slides.map((s) => {
    if (s.kind === 'soal' || s.role || adaPenandaKaya(s.isi)) return s;
    let role = roleSlide(s);
    const otomatis = s.visualIntent ? undefined : visualOtomatis(s, role);
    if (otomatis?.role) role = otomatis.role;
    const v = s.visualIntent ?? otomatis?.visual;
    // Tujuan diturunkan dari konsep yang sudah dikaitkan guru, tidak ditebak dari teks.
    const idKonsep = [...(s.conceptIds ?? []), ...(s.conceptId ? [s.conceptId] : [])];
    const tujuan = Array.from(new Set((peta?.konsep ?? []).filter((k) => idKonsep.includes(k.id)).flatMap((k) => k.tujuanIds ?? [])));
    const pesan = s.keyMessage ? '' : (otomatis?.pesan ?? pesanUtamaDari(s.isi));
    diubah++; if (pesan) pesanBaru++;
    if (v && !s.visualIntent) { visual++; jenis[v.type] = (jenis[v.type] ?? 0) + 1; }
    return { ...s, schemaVersion: SLIDE_SCHEMA_VERSION, role, layout: pilihLayout(role, v), ...(pesan ? { keyMessage: pesan } : {}), ...(tujuan.length && !s.objectiveIds?.length ? { objectiveIds: tujuan } : {}), ...(v ? { visualIntent: v } : {}) };
  });
  return { slides: hasil, diubah, visual, pesan: pesanBaru, jenis };
}

/** Baca baris "Label ; angka" (koma desimal diterima). Baris yang tidak terbaca dikembalikan agar guru memperbaikinya. */
export function bacaDataGrafik(teks: string): { data: { label: string; value: number }[]; salah: string[] } {
  const data: { label: string; value: number }[] = []; const salah: string[] = [];
  for (const l of teks.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(.+?)\s*[;|\t]\s*(-?\d+(?:[.,]\d+)?)$/.exec(l);
    if (m) data.push({ label: m[1].trim(), value: Number(m[2].replace(',', '.')) });
    else salah.push(l);
  }
  return { data, salah };
}
