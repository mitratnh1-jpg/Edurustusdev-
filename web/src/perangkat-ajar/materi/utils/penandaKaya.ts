export type JenisKaya = 'slide' | 'bacaan' | 'kosakata' | 'dengar' | 'dialog' | 'ilustrasi' | 'info' | 'langkah' | 'poin' | 'bahasa' | 'soal' | 'jajak' | 'terbuka' | 'curah';
export type NadaInfo = 'info' | 'tips' | 'penting' | 'k3';

export interface BarisKaya { jenis: JenisKaya; nada: NadaInfo; isi: string }

const PETA: Record<string, [JenisKaya, NadaInfo?]> = {
  slide: ['slide'], judul: ['slide'], halaman: ['slide'],
  bacaan: ['bacaan'], baca: ['bacaan'], teks: ['bacaan'], paragraf: ['bacaan'], reading: ['bacaan'], text: ['bacaan'], narasi: ['bacaan'], wacana: ['bacaan'],
  kosakata: ['kosakata'], vocab: ['kosakata'], vocabulary: ['kosakata'], kata: ['kosakata'], istilah: ['kosakata'], vocabularies: ['kosakata'],
  dengar: ['dengar'], listening: ['dengar'], simak: ['dengar'], audio: ['dengar'], menyimak: ['dengar'],
  dialog: ['dialog'], percakapan: ['dialog'], conversation: ['dialog'], dialogue: ['dialog'],
  ilustrasi: ['ilustrasi'], ikon: ['ilustrasi'], visual: ['ilustrasi'], animasi: ['ilustrasi'], illustration: ['ilustrasi'],
  info: ['info', 'info'], catatan: ['info', 'info'], note: ['info', 'info'],
  tips: ['info', 'tips'], tip: ['info', 'tips'],
  penting: ['info', 'penting'], perhatian: ['info', 'penting'], warning: ['info', 'penting'], ingat: ['info', 'penting'],
  k3: ['info', 'k3'], keselamatan: ['info', 'k3'], safety: ['info', 'k3'],
  langkah: ['langkah'], urutan: ['langkah'], steps: ['langkah'], step: ['langkah'],
  poin: ['poin'], daftar: ['poin'], bullet: ['poin'], bullets: ['poin'],
  bahasa: ['bahasa'], lang: ['bahasa'], language: ['bahasa'],
  soal: ['soal'], kuis: ['soal'], question: ['soal'], quiz: ['soal'],
  jajak: ['jajak'], jajakpendapat: ['jajak'], polling: ['jajak'], poll: ['jajak'], voting: ['jajak'], survei: ['jajak'],
  terbuka: ['terbuka'], jawabanterbuka: ['terbuka'], pertanyaanterbuka: ['terbuka'], open: ['terbuka'], openended: ['terbuka'],
  curah: ['curah'], curahpendapat: ['curah'], brainstorm: ['curah'], brainstorming: ['curah'], awankata: ['curah'],
};

export const kunciNama = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const RE_PENANDA = /^\s*\[\s*([^\]:|]{2,20}?)\s*(?::\s*([^\]]*?))?\s*\]\s*[:\-–—]?\s*(.*)$/;

/** Rapikan awalan yang sering ditambahkan AI: "- [Slide]", "1. [Slide]", "**[Slide]**". */
export const bersihkanAwalan = (l: string): string =>
  String(l ?? '').trim()
    .replace(/^(?:[-•*–—▪●]|\d{1,2}[.)])\s+(?=\*{0,2}\[)/, '')
    .replace(/^\*\*(\[[^\]]+\])\*\*/, '$1')
    .replace(/^__(\[[^\]]+\])__/, '$1');

/** Baca satu baris berpenanda. null = baris biasa (atau penanda tidak dikenal). */
export function bacaBaris(baris: string): BarisKaya | null {
  const m = RE_PENANDA.exec(bersihkanAwalan(baris));
  if (!m) return null;
  const def = PETA[kunciNama(m[1])];
  if (!def) return null;
  const sisip = (m[2] || '').trim();
  const sisa = (m[3] || '').trim();
  // "[Slide: Judul]" memakai isi dalam kurung; selain itu isi = teks sesudah kurung.
  const isi = def[0] === 'slide' || def[0] === 'bahasa' ? (sisip || sisa) : sisa || sisip;
  return { jenis: def[0], nada: def[1] ?? 'info', isi };
}

export const barisDari = (isi: string): string[] => String(isi ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** True bila isi memuat minimal satu penanda render (selain [Slide] dan [Bahasa]). */
export const adaPenandaKaya = (isi: string): boolean =>
  barisDari(isi).some((l) => { const p = bacaBaris(l); return !!p && p.jenis !== 'slide' && p.jenis !== 'bahasa'; });

/** True bila daftar butir (kolom Excel) memuat penanda apa pun, termasuk [Slide]. */
export const adaPenandaDalamButir = (butir: string[]): boolean => butir.some((b) => !!bacaBaris(b));
