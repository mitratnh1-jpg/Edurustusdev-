/**
 * Slide "kaya": bacaan paragraf, kosakata dengan suara, listening, dialog, dan ilustrasi ikon bergerak.
 *
 * Satu format teks sederhana untuk guru DAN AI. Satu baris = satu elemen, diawali penanda dalam kurung siku:
 *   [Slide] Judul slide                      memulai slide baru (dipakai di kolom Excel dan impor teks AI)
 *   [Bacaan] paragraf ...                    paragraf bacaan rapi (**tebal**, ==sorot==, __miring__)
 *   [Kosakata] kata | arti | contoh | /ucapan/ | Ikon: nama      kartu kata + tombol suara
 *   [Dengar] teks yang dibacakan | Judul: ... | Tugas: ... | Teks: sembunyi|tampil      kartu listening
 *   [Dialog] Nama: ucapan                    gelembung percakapan, tiap ujaran ada tombol suara
 *   [Ilustrasi] ikon:label > ikon:label | gerak: melayang | teks: keterangan      gambar ikon bergerak
 *   [Info] / [Tips] / [Penting] / [K3] ...   kotak catatan
 *   [Langkah] ...                            daftar langkah bernomor
 *   [Poin] ...                               poin biasa
 *   [Bahasa] id-ID                           bahasa suara bawaan untuk baris sesudahnya pada slide itu
 * Baris tanpa penanda tetap berfungsi seperti sebelumnya (poin, tabel "A | B", penanda "| Audio:").
 *
 * Semua teks di-escape; isi SVG berasal dari pustaka tetap (ikonIlustrasi.ts). Murni (tanpa DOM).
 */
import { aturanPemeriksa } from './aturanSlide';
import { rapikanHtml } from './rapikanTeks';
import { cariIkon, htmlIkon, NAMA_IKON_SVG } from './ikonIlustrasi';
import { parseSoalBaris } from './soalLatihan';
import { bacaLive, htmlLive, NAMA_LIVE, type JenisLive } from './interaksiKelas';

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

const KODE_LIVE: Record<string, JenisLive> = { jajak: 'j', terbuka: 'b', curah: 'c' };

const kunciNama = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const RE_PENANDA = /^\s*\[\s*([^\]:|]{2,20}?)\s*(?::\s*([^\]]*?))?\s*\]\s*[:\-–—]?\s*(.*)$/;

/** Rapikan awalan yang sering ditambahkan AI: "- [Slide]", "1. [Slide]", "**[Slide]**". */
const bersihkanAwalan = (l: string): string =>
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

const barisDari = (isi: string): string[] => String(isi ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** True bila isi memuat minimal satu penanda render (selain [Slide] dan [Bahasa]). */
export const adaPenandaKaya = (isi: string): boolean =>
  barisDari(isi).some((l) => { const p = bacaBaris(l); return !!p && p.jenis !== 'slide' && p.jenis !== 'bahasa'; });

/** True bila daftar butir (kolom Excel) memuat penanda apa pun, termasuk [Slide]. */
export const adaPenandaDalamButir = (butir: string[]): boolean => butir.some((b) => !!bacaBaris(b));

/** Isi memuat suara (kosakata, listening, dialog, atau bacaan bersuara). */
export function kayaAdaAudio(isi: string): boolean {
  return barisDari(isi).some((l) => {
    const p = bacaBaris(l);
    if (!p) return false;
    if (p.jenis === 'kosakata' || p.jenis === 'dengar' || p.jenis === 'dialog') return true;
    return p.jenis === 'bacaan' && /(?:^|\|)\s*suara\s*:\s*(?:ya|yes|true|1)\s*(?:\||$)/i.test(p.isi);
  });
}

// ---------------------------------------------------------------------------
// Pembantu teks
// ---------------------------------------------------------------------------

const esc = (v: unknown): string =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Teks aman dengan format ringan: **tebal**, ==sorot==, __miring__. */
const inline = (t: string): string =>
  esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/__(.+?)__/g, '<i>$1</i>');

const polos = (t: string): string => String(t ?? '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/==(.+?)==/g, '$1').replace(/__(.+?)__/g, '$1');

const LABEL = new Set(['bahasa', 'lang', 'ikon', 'icon', 'gerak', 'motion', 'teks', 'text', 'judul', 'title', 'tugas', 'arti', 'suara', 'ukuran', 'alt', 'ucapan']);
const RE_LABEL = /^([A-Za-zÀ-ÿ]{2,10})\s*:\s*(.+)$/;

interface Uraian { pos: string[]; lab: Record<string, string> }

/** Pisahkan "a | b | Label: nilai" menjadi bagian posisi dan label dikenal. Label tidak dikenal tetap menjadi teks biasa. */
function urai(isi: string): Uraian {
  const pos: string[] = []; const lab: Record<string, string> = {};
  for (const t of String(isi ?? '').split('|').map((x) => x.trim()).filter(Boolean)) {
    const m = RE_LABEL.exec(t);
    const k = m ? kunciNama(m[1]) : '';
    if (m && LABEL.has(k) && !(k in lab)) lab[k] = m[2].trim();
    else pos.push(t);
  }
  return { pos, lab };
}

const ya = (v?: string): boolean => /^(ya|yes|true|1|tampil|tampilkan|show|on)$/i.test((v ?? '').trim());

const BHS = /^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/;
const bahasaSah = (v?: string): string => { const x = (v ?? '').trim().replace('_', '-'); return BHS.test(x) ? x : ''; };

const DENGAR_LAMBAT = (teks: string, l: string): string =>
  `<button type="button" class="au" data-say="${esc(polos(teks))}"${l}>&#128266; Dengar</button>` +
  `<button type="button" class="au" data-say="${esc(polos(teks))}" data-r=".5"${l}>Dengar sangat lambat</button>`;

const atributBahasa = (b: string): string => (b ? ` data-l="${esc(b)}"` : '');

/** Dua tombol suara standar (sama dengan tombol kartu Dengarkan di deck). */
export const tombolSuara = (teks: string, bahasa = ''): string => `<div class="al">${DENGAR_LAMBAT(teks, atributBahasa(bahasa))}</div>`;

const akhiri = (t: string): string => (/[.!?…]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

export interface OpsiRenderKaya {
  /** Kelas warna kartu ke-i (mis. "cp", "cy"). */
  warna: (i: number) => string;
  /** Render sekumpulan baris biasa (tanpa penanda) memakai renderer deck yang sudah ada. */
  renderBiasa: (isi: string) => string;
}

type Penyaji = (grup: BarisKaya[], o: OpsiRenderKaya, n: number, bhs: string) => string;

const sajiBacaan: Penyaji = (grup, o, n, bhs) => {
  let judul = ''; let suara = false; let bahasa = bhs;
  const paragraf: string[] = [];
  for (const g of grup) {
    const u = urai(g.isi);
    if (u.lab.judul && !judul) judul = u.lab.judul;
    if (ya(u.lab.suara)) suara = true;
    bahasa = bahasaSah(u.lab.bahasa) || bahasa;
    const t = u.pos.join(' | ').trim();
    if (t) paragraf.push(t);
  }
  if (!paragraf.length && !judul) return '';
  const audio = suara && paragraf.length ? tombolSuara(paragraf.map((p) => akhiri(polos(p))).join(' '), bahasa || 'en-US') : '';
  return `<article class="c cw kb"${bahasa ? ` lang="${esc(bahasa)}"` : ''}>${judul ? `<h3 class="rj">${inline(judul)}</h3>` : ''}${rapikanHtml(paragraf, inline)}${audio}</article>`;
};

const sajiKosakata: Penyaji = (grup, o, n, bhs) => {
  const kartu = grup.map((g, i) => {
    const u = urai(g.isi);
    const ipa = u.pos.findIndex((t, j) => j > 0 && /^[\/[].{1,60}[\/\]]$/.test(t));
    const ucapan = ipa >= 0 ? u.pos.splice(ipa, 1)[0] : '';
    const [kata = '', arti = '', ...contoh] = u.pos;
    if (!kata) return '';
    const bahasa = bahasaSah(u.lab.bahasa) || bhs;
    const l = atributBahasa(bahasa);
    const ct = contoh.join(' | ').trim();
    const ikon = u.lab.ikon || u.lab.icon;
    return (
      `<div class="c ${o.warna(n + i)} vc">` +
      (ikon ? htmlIkon(ikon, 52) : '') +
      `<div class="vw">${inline(kata)}</div>` +
      (u.lab.ucapan || ucapan ? `<div class="vi">${esc(u.lab.ucapan || ucapan)}</div>` : '') +
      (arti ? `<div class="va">${inline(arti)}</div>` : '') +
      (ct ? `<p class="ve">${inline(ct)}</p>` : '') +
      `<div class="al"><button type="button" class="au" data-say="${esc(polos(kata))}"${l}>&#128266; Kata</button>` +
      (ct ? `<button type="button" class="au" data-say="${esc(polos(ct))}"${l}>&#128266; Contoh</button>` : '') +
      `</div></div>`
    );
  }).filter(Boolean);
  return kartu.length ? `<div class="vk">${kartu.join('')}</div>` : '';
};

const EQ = '<svg class="lq" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false"><g fill="var(--k)"><rect x="2" y="9" width="3" height="6" rx="1.5"/><rect x="7" y="5" width="3" height="14" rx="1.5"/><rect x="12" y="2" width="3" height="20" rx="1.5"/><rect x="17" y="7" width="3" height="10" rx="1.5"/></g></svg>';

const sajiDengar: Penyaji = (grup, o, n, bhs) =>
  grup.map((g, i) => {
    const u = urai(g.isi);
    const teks = u.pos.join(' | ').trim();
    if (!teks) return '';
    const bahasa = bahasaSah(u.lab.bahasa) || bhs;
    const tampil = ya(u.lab.teks) || /^(tampil|tampilkan|show)/i.test(u.lab.teks ?? '');
    const transkrip = `<p class="lt">${inline(teks)}</p>${u.lab.arti ? `<p class="lt"><i>${inline(u.lab.arti)}</i></p>` : ''}`;
    return (
      `<div class="c ${o.warna(n + i)} ls"${bahasa ? ` lang="${esc(bahasa)}"` : ''}>` +
      `<div class="lh">${EQ}<b>${inline(u.lab.judul || u.lab.title || 'Listening')}</b></div>` +
      (u.lab.tugas ? `<p class="lg">${inline(u.lab.tugas)}</p>` : '') +
      tombolSuara(teks, bahasa) +
      (tampil
        ? `<div class="c cw lx">${transkrip}</div>`
        : `<button type="button" class="rv">Lihat teks audio</button><div class="c cw ans">${transkrip}</div>`) +
      `</div>`
    );
  }).join('');

const sajiDialog: Penyaji = (grup, o, n, bhs) => {
  const sisi = new Map<string, number>();
  const semua: string[] = [];
  const gelembung = grup.map((g, i) => {
    const u = urai(g.isi);
    const t = u.pos.join(' | ').trim();
    const m = /^([^:]{1,24}):\s*(.+)$/.exec(t);
    const nama = m ? m[1].trim() : '';
    const ujar = (m ? m[2] : t).trim();
    if (!ujar) return '';
    if (!sisi.has(nama)) sisi.set(nama, sisi.size);
    const urut = sisi.get(nama) ?? 0;
    const kanan = urut % 2 === 1;
    const bahasa = bahasaSah(u.lab.bahasa) || bhs;
    semua.push(akhiri(polos(ujar)));
    return (
      `<div class="db ${kanan ? 'dr' : 'dk'}">${nama ? `<span class="dn">${esc(nama)}</span>` : ''}` +
      `<div class="c ${o.warna(urut + n)} dt"${bahasa ? ` lang="${esc(bahasa)}"` : ''}><span>${inline(ujar)}</span>` +
      `<button type="button" class="au" data-say="${esc(polos(ujar))}"${atributBahasa(bahasa)} aria-label="Dengar ujaran ${esc(nama || String(i + 1))}">&#128266;</button>` +
      (u.lab.arti ? `<small class="da">${inline(u.lab.arti)}</small>` : '') +
      `</div></div>`
    );
  }).filter(Boolean);
  if (!gelembung.length) return '';
  const bahasaSemua = bahasaSah(urai(grup[0].isi).lab.bahasa) || bhs;
  const semuaBtn = gelembung.length > 1
    ? `<div class="al"><button type="button" class="au" data-say="${esc(semua.join(' '))}"${atributBahasa(bahasaSemua)}>&#128266; Dengar seluruh dialog</button><button type="button" class="au" data-say="${esc(semua.join(' '))}" data-r=".5"${atributBahasa(bahasaSemua)}>Dengar sangat lambat</button></div>`
    : '';
  return `<div class="dl">${gelembung.join('')}</div>${semuaBtn}`;
};

const GERAK: Record<string, string> = {
  melayang: 'melayang', float: 'melayang', terbang: 'melayang', mengambang: 'melayang', ambang: 'melayang',
  berdenyut: 'berdenyut', denyut: 'berdenyut', pulse: 'berdenyut',
  goyang: 'goyang', wiggle: 'goyang', bergoyang: 'goyang', ayun: 'goyang', mengayun: 'goyang', sway: 'goyang', getar: 'goyang',
  putar: 'putar', berputar: 'putar', spin: 'putar',
  lompat: 'lompat', bounce: 'lompat', melompat: 'lompat', loncat: 'lompat', meloncat: 'lompat', jump: 'lompat',
  gelombang: 'gelombang', wave: 'gelombang',
  tanpa: 'tanpa', diam: 'tanpa', none: 'tanpa', statis: 'tanpa',
};
export const DAFTAR_GERAK = ['melayang', 'berdenyut', 'goyang', 'putar', 'lompat', 'gelombang', 'tanpa'];

const UKURAN: Record<string, number> = { kecil: 56, small: 56, sedang: 88, medium: 88, besar: 120, large: 120 };

export interface ItemIlustrasi { nama: string; label: string }

/** Uraikan "ikon:label > ikon:label" (urutan, dengan panah) atau "ikon, ikon" (kelompok). */
export function uraiAdegan(adegan: string): { item: ItemIlustrasi[]; alur: boolean } {
  const potongan = String(adegan ?? '').split(/\s*(?:->|=>|→|➜|➡️|➡|>)\s*/).map((x) => x.trim()).filter(Boolean);
  const alur = potongan.length > 1;
  const bagian = alur ? potongan : String(adegan ?? '').split(/\s*[,+]\s*/).map((x) => x.trim()).filter(Boolean);
  const item = bagian.map((b) => {
    const m = /^([^:]{1,40}?)\s*:\s*(.+)$/.exec(b);
    return m ? { nama: m[1].trim(), label: m[2].trim() } : { nama: b, label: '' };
  }).slice(0, 8);
  return { item, alur };
}

const sajiIlustrasi: Penyaji = (grup) =>
  grup.map((g) => {
    const u = urai(g.isi);
    const adegan = u.pos.join(', ');
    const { item, alur } = uraiAdegan(adegan);
    if (!item.length) return '';
    const gerak = GERAK[kunciNama(u.lab.gerak || u.lab.motion || '')] || 'melayang';
    const px = UKURAN[kunciNama(u.lab.ukuran || '')] || (item.length > 4 ? 64 : item.length > 2 ? 80 : 104);
    const keterangan = u.lab.teks || u.lab.text || '';
    const alt = u.lab.alt || keterangan || item.map((x) => x.label || x.nama).join(', ');
    const baris = item.map((it, i) =>
      `${i > 0 && alur ? '<span class="kg-ar" aria-hidden="true">&rarr;</span>' : ''}` +
      `<div class="kg-it kg-m-${gerak}" style="--d:${(i * 0.18).toFixed(2)}s">${htmlIkon(it.nama, px)}${it.label ? `<span class="kg-lb">${esc(it.label)}</span>` : ''}</div>`
    ).join('');
    return `<figure class="c cw kg-sc" role="group" aria-label="${esc(alt)}"><div class="kg-row">${baris}</div>${keterangan ? `<figcaption>${inline(keterangan)}</figcaption>` : ''}</figure>`;
  }).join('');

const NADA: Record<NadaInfo, { kelas: string; label: string; ikon: string }> = {
  info: { kelas: 'ct', label: 'Catatan', ikon: '&#128204;' },
  tips: { kelas: 'cg', label: 'Tips', ikon: '&#128161;' },
  penting: { kelas: 'co', label: 'Penting', ikon: '&#10071;' },
  k3: { kelas: 'cp', label: 'K3', ikon: '&#9937;' },
};

const sajiInfo: Penyaji = (grup) =>
  grup.map((g) => {
    const t = urai(g.isi).pos.join(' | ').trim();
    if (!t) return '';
    const d = NADA[g.nada] ?? NADA.info;
    return `<div class="c ${d.kelas} kg-info"><span class="kg-ii" aria-hidden="true">${d.ikon}</span><div><b>${d.label}:</b> ${inline(t)}</div></div>`;
  }).join('');

const sajiLangkah: Penyaji = (grup) => {
  const li = grup.map((g) => urai(g.isi).pos.join(' | ').trim()).filter(Boolean)
    .map((t, i) => `<li class="c cw"><span class="kg-no" aria-hidden="true">${i + 1}</span><div>${inline(t)}</div></li>`);
  return li.length ? `<ol class="kg-ol">${li.join('')}</ol>` : '';
};

const SAJI: Record<Exclude<JenisKaya, 'slide' | 'poin' | 'bahasa' | 'soal' | 'jajak' | 'terbuka' | 'curah'>, Penyaji> = {
  bacaan: sajiBacaan, kosakata: sajiKosakata, dengar: sajiDengar, dialog: sajiDialog, ilustrasi: sajiIlustrasi, info: sajiInfo, langkah: sajiLangkah,
};

/** Render isi slide yang memuat penanda. Baris tanpa penanda diserahkan ke `renderBiasa` (poin/tabel bawaan deck). */
export function renderKaya(isi: string, o: OpsiRenderKaya): string {
  const bs = barisDari(isi);
  const out: string[] = [];
  let i = 0; let n = 0; let bhs = '';
  while (i < bs.length) {
    const p = bacaBaris(bs[i]);
    if (p && p.jenis === 'bahasa') { bhs = bahasaSah(p.isi) || bhs; i++; continue; }
    if (p && p.jenis === 'slide') { i++; continue; }
    if (!p) {
      const biasa: string[] = [];
      while (i < bs.length && !bacaBaris(bs[i])) { biasa.push(bs[i]); i++; }
      const h = o.renderBiasa(biasa.join('\n'));
      if (h) out.push(h);
      continue;
    }
    const grup: BarisKaya[] = [p]; i++;
    while (i < bs.length) {
      const q = bacaBaris(bs[i]);
      if (!q || q.jenis !== p.jenis || (p.jenis === 'info' && q.nada !== p.nada)) break;
      grup.push(q); i++;
    }
    if (p.jenis === 'poin') { const h = o.renderBiasa(grup.map((g) => g.isi).join('\n')); if (h) out.push(h); continue; }
    if (p.jenis === 'soal') { const h = o.renderBiasa(grup.map((g) => parseSoalBaris(g.isi).q).join('\n')); if (h) out.push(h); continue; }
    if (p.jenis in KODE_LIVE) { for (const g of grup) { const q = bacaLive(KODE_LIVE[p.jenis], g.isi); if (q) out.push(htmlLive(q)); } continue; }
    const h = SAJI[p.jenis as keyof typeof SAJI](grup, o, n, bhs);
    if (h) out.push(h);
    n += grup.length;
  }
  return out.join('');
}

// ---------------------------------------------------------------------------
// Pengelompokan butir menjadi slide (kolom Excel dan impor teks AI)
// ---------------------------------------------------------------------------

export interface SegmenKaya {
  /** true = slide berpenanda (judul + isi); false = kumpulan butir biasa (butir). */
  kaya: boolean;
  judul: string;
  isi: string;
  butir: string[];
}

/**
 * Bagi butir menjadi slide berpenanda dan kumpulan butir biasa.
 * - "[Slide] Judul" membuka slide baru; baris berikutnya (berpenanda maupun biasa) masuk ke slide itu.
 * - Baris berpenanda tanpa [Slide] membuka slide bernama `judulBawaan`.
 * - Butir biasa tanpa slide terbuka dikembalikan apa adanya agar alur lama tidak berubah.
 */
export function segmenKaya(butir: string[], judulBawaan: string): SegmenKaya[] {
  const segs: SegmenKaya[] = [];
  let cur: { judul: string; lines: string[] } | null = null;
  let run: string[] = [];
  const tutupRun = () => { if (run.length) { segs.push({ kaya: false, judul: '', isi: '', butir: run }); run = []; } };
  const tutupCur = () => { if (cur && cur.lines.length) segs.push({ kaya: true, judul: cur.judul, isi: cur.lines.join('\n'), butir: [] }); cur = null; };
  for (const b of butir) {
    const p = bacaBaris(b);
    if (p && p.jenis === 'slide') {
      tutupRun(); tutupCur();
      const bagian = p.isi.split('|').map((x) => x.trim()).filter(Boolean);
      let bhs = '';
      const judulBagian = bagian.filter((x) => {
        const m = /^(?:bahasa|lang)\s*:\s*(\S+)$/i.exec(x);
        if (m && !bhs) { bhs = bahasaSah(m[1]); return !bhs; }
        return true;
      });
      cur = { judul: (judulBagian.join(' | ').trim() || judulBawaan).slice(0, 120), lines: [] };
      if (bhs) cur.lines.push(`[Bahasa] ${bhs}`);
    } else if (p) {
      tutupRun();
      if (!cur) cur = { judul: judulBawaan, lines: [] };
      cur.lines.push(bersihkanAwalan(b));
    } else if (cur) {
      cur.lines.push(b);
    } else {
      run.push(b);
    }
  }
  tutupRun(); tutupCur();
  return segs;
}

const RE_SLIDE_AWAL = /^\s*(?:[-•*–—▪●]|\d{1,2}[.)])?\s*\*{0,2}\[\s*slide\s*(?::[^\]]*)?\]/i;
const RE_PENUTUP = /^\s*(?:semoga|demikian|selamat (?:mengajar|belajar)|(?:jika|kalau) (?:anda|kamu|bapak|ibu) (?:ingin|mau|butuh|perlu)|silakan (?:beri tahu|hubungi|tanya)|beri tahu saya|let me know|hope this|i hope|feel free|would you like)/i;

/**
 * AI sering membuka dengan "Tentu, ini slidenya:" dan menutup dengan "Semoga membantu!". Bila teks memuat baris [Slide],
 * buang semua yang ada sebelum [Slide] pertama dan sesudah pagar penutup atau kalimat penutup yang umum. Tanpa [Slide], teks tidak diubah.
 */
export function buangObrolanAI(teks: string): string {
  const t = String(teks ?? '').replace(/\r\n?/g, '\n');
  const baris = t.split('\n');
  const awal = baris.findIndex((l) => RE_SLIDE_AWAL.test(l));
  if (awal < 0) return t;
  let akhir = baris.length;
  for (let i = awal + 1; i < baris.length; i++) if (/^\s*```/.test(baris[i]) || RE_PENUTUP.test(baris[i])) { akhir = i; break; }
  return baris.slice(awal, akhir).join('\n').trim();
}

/** Bersihkan teks hasil AI: buang pagar kode dan baris kosong, kembalikan daftar baris. */
export function barisDariTeksAI(teks: string): string[] {
  return String(teks ?? '').replace(/\r\n?/g, '\n').split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^```/.test(l));
}

/** Versi teks biasa untuk dokumen cetak (RPP): penanda diganti kalimat yang mudah dibaca. [Slide] jadi judul butir. */
export function untukCetak(butir: string[]): string[] {
  const out: string[] = [];
  let judul = '';
  let item: string[] = [];
  const tutup = () => {
    if (item.length) out.push(judul ? `${judul}: ${item[0]}` : item[0], ...item.slice(1));
    item = []; judul = '';
  };
  for (const b of butir) {
    const p = bacaBaris(b);
    if (!p) { item.push(b); continue; }
    const u = urai(p.isi);
    const t = u.pos.join(' | ').trim();
    switch (p.jenis) {
      case 'slide': tutup(); judul = p.isi.split('|')[0].trim(); break;
      case 'bahasa': break;
      case 'bacaan': if (t) item.push(polos(t)); break;
      case 'kosakata': {
        const [k = '', a = '', ...c] = u.pos.filter((x) => !/^[\/[].{1,60}[\/\]]$/.test(x));
        if (k) item.push(`${polos(k)}${a ? ` = ${polos(a)}` : ''}${c.length ? ` (contoh: ${polos(c.join(' | '))})` : ''}`);
        break;
      }
      case 'dengar': if (t) item.push(`Listening${u.lab.judul ? ` (${u.lab.judul})` : ''}: ${polos(t)}`); break;
      case 'dialog': if (t) item.push(polos(t)); break;
      case 'ilustrasi': { const k = u.lab.teks || u.lab.text; if (k) item.push(`Ilustrasi: ${polos(k)}`); break; }
      case 'info': if (t) item.push(`${NADA[p.nada]?.label ?? 'Catatan'}: ${polos(t)}`); break;
      case 'langkah': case 'poin': if (t) item.push(polos(t)); break;
      case 'soal': { const q = parseSoalBaris(p.isi).q; if (q) item.push(`Soal: ${polos(q)}`); break; }
      case 'jajak': case 'terbuka': case 'curah': { const q = bacaLive(KODE_LIVE[p.jenis], p.isi); if (q) item.push(`${NAMA_LIVE[q.t]}: ${polos(q.x)}${q.o.length ? ` (${q.o.join(' / ')})` : ''}`); break; }
    }
  }
  tutup();
  return out;
}

/** Kenali bentuk teks tempelan dari AI: JSON, format teks cepat (parser slideParserHtml), atau format kaya (file ini). */
export function kenaliFormatTeks(teks: string): 'json' | 'cepat' | 'kaya' {
  let raw = buangObrolanAI(String(teks ?? '')).trim();
  if (/"slides"\s*:/.test(raw) && /[{[]/.test(raw)) return 'json';
  const pagar = /^```(\w*)\s*\n([\s\S]*?)\n?```\s*$/.exec(raw);
  if (pagar) { if (pagar[1].toLowerCase() === 'json') return 'json'; raw = pagar[2].trim(); }
  if (/^[\[{]\s*["{\[]/.test(raw)) return 'json';
  const b = barisDariTeksAI(raw);
  if (b.some((l) => /^\s*\[(?:VOCAB|LISTENING|MOTION|PARAGRAF)\]/i.test(l))) return 'cepat';
  if (b.some((l) => /^\s*\[ILUSTRASI\][^\n]*\b(?:scene|subjek|elemen)\s*:/i.test(l))) return 'cepat';
  for (let i = 0; i + 1 < b.length; i++) {
    if (/^\s*\[BACAAN\]/i.test(b[i]) && !/^\s*[\[*\-\d]/.test(b[i + 1]) && !bacaBaris(b[i + 1])) return 'cepat';
  }
  return b.some((l) => { const p = bacaBaris(l); return !!p && p.jenis !== 'slide'; }) ? 'kaya' : 'cepat';
}

export interface DrafKaya { judul: string; isi: string; kind?: 'soal' }

/** Teks berformat kaya -> draf slide (judul + isi baris), beserta catatan pemeriksaan untuk guru. */
export function drafDariTeksKaya(teks: string): { draf: DrafKaya[]; temuan: string[]; jenis: Record<string, number> } {
  const baris = barisDariTeksAI(buangObrolanAI(teks));
  const draf = segmenKaya(baris, 'Slide baru').flatMap((s): DrafKaya[] => {
    if (!s.kaya) return [{ judul: 'Slide baru', isi: s.butir.join('\n') }];
    const ls = barisDari(s.isi), jenis = ls.map((l) => bacaBaris(l)?.jenis);
    const soal = ls.filter((_, i) => jenis[i] === 'soal').map((l) => (bacaBaris(l) as BarisKaya).isi).filter(Boolean);
    if (!soal.length) return [{ judul: s.judul, isi: s.isi }];
    const lain = ls.filter((_, i) => jenis[i] !== 'soal');
    const kartu = lain.some((l) => bacaBaris(l)?.jenis !== 'bahasa') ? [{ judul: s.judul, isi: lain.join('\n') }] : [];
    return [...kartu, { judul: s.judul, isi: soal.join('\n'), kind: 'soal' }];
  });
  return { draf, temuan: periksaKaya(baris), jenis: hitungJenis(baris) };
}

// ---------------------------------------------------------------------------
// Pemeriksa untuk guru (tidak mengubah apa pun)
// ---------------------------------------------------------------------------

export function periksaKaya(baris: string[]): string[] {
  const t: string[] = [];
  baris.forEach((l, i) => {
    const no = `Baris ${i + 1}`;
    const p = bacaBaris(l);
    if (!p) {
      const m = /^\s*\*{0,2}\[\s*([^\]:|]{2,20}?)\s*(?::[^\]]*)?\]/.exec(bersihkanAwalan(l));
      if (m) t.push(`${no}: penanda [${m[1]}] tidak dikenal, baris tampil sebagai poin biasa. Penanda yang dikenal: Slide, Bacaan, Kosakata, Dengar, Dialog, Ilustrasi, Info, Tips, Penting, K3, Langkah, Poin, Bahasa, Soal, Jajak, Terbuka, Curah.`);
      return;
    }
    const u = urai(p.isi);
    switch (p.jenis) {
      case 'kosakata': if (u.pos.length < 2) t.push(`${no}: [Kosakata] sebaiknya berisi "kata | arti | contoh kalimat".`); break;
      case 'dengar': if (!u.pos.length) t.push(`${no}: [Dengar] belum berisi teks yang dibacakan.`); break;
      case 'dialog': if (!/^[^:]{1,24}:\s*\S/.test(u.pos.join(' | '))) t.push(`${no}: [Dialog] sebaiknya berbentuk "Nama: ucapan".`); break;
      case 'bacaan': if (!u.pos.length) t.push(`${no}: [Bacaan] kosong.`); break;
      case 'soal': {
        const q = parseSoalBaris(p.isi);
        if (!q.q) t.push(`${no}: [Soal] belum berisi pertanyaan.`);
        else if (q.tipe === 'uraian' && /\|\s*(?:kunci|isian)\s*[:=]/i.test(p.isi)) t.push(`${no}: [Soal] tidak terbaca sebagai pilihan ganda, benar/salah, menjodohkan, atau isian; tampil sebagai uraian. Periksa "Kunci:" atau "Isian:".`);
        break;
      }
      case 'jajak': case 'terbuka': case 'curah': {
        const q = bacaLive(KODE_LIVE[p.jenis], p.isi);
        if (!q) t.push(`${no}: [${NAMA_LIVE[KODE_LIVE[p.jenis]]}] belum berisi pertanyaan.`);
        else if (q.t === 'j' && p.isi.split('|').slice(1).map((x) => x.trim()).filter((x) => x && !/^(pilih|kunci|grafik|jenis|tipe|chart|key|answer|jawaban)\s*:/i.test(x)).length === 1) t.push(`${no}: [Jajak] hanya punya satu pilihan; dipakai pilihan bawaan Setuju / Ragu-ragu / Tidak setuju. Tulis minimal dua pilihan dipisah "|".`);
        break;
      }
      case 'ilustrasi': {
        const { item } = uraiAdegan(u.pos.join(', '));
        if (!item.length) t.push(`${no}: [Ilustrasi] belum berisi nama ikon.`);
        item.filter((x) => cariIkon(x.nama).jenis === 'teks').forEach((x) => t.push(`${no}: ikon "${x.nama}" belum dikenal, tampil sebagai kotak teks. Pakai nama dari daftar ikon atau tulis emoji.`));
        const g = u.lab.gerak || u.lab.motion;
        if (g && !GERAK[kunciNama(g)]) t.push(`${no}: gerak "${g}" tidak dikenal; dipakai "melayang". Pilihan: ${DAFTAR_GERAK.join(', ')}.`);
        break;
      }
    }
    const b = u.lab.bahasa;
    if (b && !bahasaSah(b)) t.push(`${no}: kode bahasa "${b}" tidak sah. Contoh: en-US, id-ID.`);
  });
  return t.slice(0, 40);
}

/** Hitung elemen per jenis (ringkasan sebelum diterapkan). */
export function hitungJenis(baris: string[]): Record<string, number> {
  const r: Record<string, number> = {};
  for (const l of baris) { const p = bacaBaris(l); if (p && p.jenis !== 'bahasa') r[p.jenis] = (r[p.jenis] ?? 0) + 1; }
  return r;
}

// ---------------------------------------------------------------------------
// CSS (hanya disertakan bila ada slide berpenanda)
// ---------------------------------------------------------------------------

export const CSS_KAYA = String.raw`
#ax mark{background:var(--y);color:inherit;padding:0 .2em;border-radius:.25em}
#ax .kb{max-width:66ch;margin:12px auto;padding:clamp(16px,3vw,26px);line-height:1.7;font-size:clamp(17px,2.6vw,1em);text-align:left;overflow-wrap:anywhere}
#ax .kb .rj{font-weight:800;font-size:1.1em;line-height:1.3;margin:0 0 .6em}
#ax .kb p{margin:0 0 .85em}
#ax .kb p:last-of-type{margin-bottom:0}
#ax .kb .al{margin-top:12px}
#ax .vk{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:10px auto}
@media(min-width:700px){#ax .vk{grid-template-columns:repeat(2,minmax(0,1fr))}}
#ax .vk .c{margin:0;display:flex;flex-direction:column;gap:2px}
#ax .vc .kg-ik{align-self:flex-start;margin-bottom:4px}
#ax .vw{font-weight:900;font-size:1.35em;line-height:1.2;overflow-wrap:anywhere}
#ax .vi{font-size:.85em;opacity:.75}
#ax .va{font-weight:700}
#ax .ve{margin:4px 0 0;font-style:italic;opacity:.9}
#ax .ls .lh{display:flex;align-items:center;gap:10px;font-size:1.1em}
#ax .ls .lg{margin:8px 0 0;font-weight:700}
#ax .ls .lt{margin:0 0 6px}
#ax .ls .lx{margin:10px 0 0}
#ax .dl{display:flex;flex-direction:column;margin:10px auto}
#ax .db{display:flex;flex-direction:column;max-width:88%;margin:6px 0}
#ax .db.dk{align-self:flex-start;align-items:flex-start}
#ax .db.dr{align-self:flex-end;align-items:flex-end}
#ax .dn{font-size:.75em;font-weight:800;margin:0 6px 2px;opacity:.8}
#ax .dt{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px}
#ax .dk .dt{border-top-left-radius:6px}
#ax .dr .dt{border-top-right-radius:6px}
#ax .dt button{margin:0;padding:2px 10px;font-size:.8em}
#ax .dt .da{flex-basis:100%;opacity:.75}
#ax .kg-sc{text-align:center;padding:20px 12px 14px}
#ax .kg-row{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:10px 14px}
#ax .kg-it{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:150px}
#ax .kg-lb{font-weight:800;font-size:.8em;line-height:1.25;overflow-wrap:anywhere}
#ax .kg-ar{font-size:1.8em;font-weight:900;align-self:center;padding-bottom:1.2em}
#ax .kg-sc figcaption{margin-top:12px;font-weight:700;font-size:.92em}
#ax .kg-info{display:flex;align-items:flex-start;gap:12px}
#ax .kg-ii{font-size:1.5em;line-height:1.2}
#ax .kg-ol{list-style:none;padding:0;margin:10px auto;display:flex;flex-direction:column;gap:10px}
#ax .kg-ol li{display:flex;align-items:flex-start;gap:12px;margin:0}
#ax .kg-no{flex:none;width:2em;height:2em;display:inline-flex;align-items:center;justify-content:center;border:3px solid var(--k);border-radius:50%;background:var(--y);font-weight:900}
#ax .s.on .kg-it{animation:kg-in .6s both;animation-delay:var(--d,0s)}
#ax .s.on .kg-ar{animation:kg-arrow 1.6s ease-in-out infinite}
#ax .s.on .kg-m-melayang .kg-ik{animation:kg-float 3.2s ease-in-out infinite}
#ax .s.on .kg-m-berdenyut .kg-ik{animation:kg-pulse 1.8s ease-in-out infinite}
#ax .s.on .kg-m-goyang .kg-ik{animation:kg-wiggle 1.6s ease-in-out infinite}
#ax .s.on .kg-m-putar .kg-ik{animation:kg-spin 6s linear infinite}
#ax .s.on .kg-m-lompat .kg-ik{animation:kg-bounce 1.6s ease-in-out infinite}
#ax .s.on .kg-m-gelombang .kg-ik{animation:kg-wave 2.4s ease-in-out infinite}
@keyframes kg-in{from{opacity:0;transform:translateY(18px) scale(.7)}to{opacity:1;transform:none}}
@keyframes kg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
@keyframes kg-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
@keyframes kg-wiggle{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
@keyframes kg-bounce{0%,100%{transform:translateY(0)}40%{transform:translateY(-16px)}55%{transform:translateY(0)}70%{transform:translateY(-6px)}}
@keyframes kg-wave{0%,100%{transform:translateX(-6px)}50%{transform:translateX(6px)}}
@keyframes kg-arrow{0%,100%{transform:translateX(0);opacity:.6}50%{transform:translateX(6px);opacity:1}}
#ax.gp .kg-no{border-radius:0}
`;

// ---------------------------------------------------------------------------
// Bantuan untuk guru dan AI
// ---------------------------------------------------------------------------

export interface TemplatSisip { kode: string; nama: string; ket: string; baris: string[] }

/** Template untuk tombol "Sisipkan" di editor slide. */
export const TEMPLAT_SISIP: TemplatSisip[] = [
  { kode: 'bacaan', nama: 'Bacaan', ket: 'Paragraf rapi', baris: ['[Bacaan] Tulis satu paragraf bacaan di sini. Gunakan **tebal** atau ==sorot== untuk kata penting.'] },
  { kode: 'kosakata', nama: 'Kosakata', ket: 'Kartu kata + suara', baris: ['[Kosakata] apple | apel | I eat an apple every day. | /ˈæp.əl/ | Ikon: apel'] },
  { kode: 'dengar', nama: 'Listening', ket: 'Audio + teks tersembunyi', baris: ['[Dengar] Good morning, class. Today we will learn about daily routines. | Judul: Listening 1 | Tugas: Apa topik pelajaran hari ini? | Teks: sembunyi'] },
  { kode: 'dialog', nama: 'Dialog', ket: 'Percakapan bersuara', baris: ['[Dialog] Ana: Good morning, Budi!', '[Dialog] Budi: Good morning, Ana. How are you?'] },
  { kode: 'ilustrasi', nama: 'Ilustrasi', ket: 'Ikon bergerak', baris: ['[Ilustrasi] matahari:Cahaya > tumbuhan:Fotosintesis > apel:Hasil | gerak: melayang | teks: Alur sederhana fotosintesis'] },
  { kode: 'info', nama: 'Catatan', ket: 'Kotak info/tips', baris: ['[Tips] Tulis catatan atau tips untuk murid di sini.'] },
  { kode: 'langkah', nama: 'Langkah', ket: 'Daftar bernomor', baris: ['[Langkah] Langkah pertama', '[Langkah] Langkah kedua'] },
  { kode: 'jajak', nama: 'Jajak Pendapat', ket: 'Interaksi Kelas: murid memilih lewat ponsel', baris: ['[Jajak] Tulis pertanyaanmu di sini? | Pilihan A | Pilihan B | Pilihan C'] },
  { kode: 'terbuka', nama: 'Jawaban Terbuka', ket: 'Interaksi Kelas: murid menulis jawaban singkat', baris: ['[Terbuka] Tulis pertanyaan pemantik diskusi di sini?'] },
  { kode: 'curah', nama: 'Curah Pendapat', ket: 'Interaksi Kelas: ide murid menjadi awan kata', baris: ['[Curah] Tulis satu kata tentang materi hari ini.'] },
];

export const CONTOH_KAYA = [
  '[Slide] Daily Routines: Vocabulary | Bahasa: en-US',
  '[Ilustrasi] matahari:Morning > komputer:Work > bulan:Night | gerak: melayang | teks: Satu hari dalam kehidupan Ana',
  '[Kosakata] wake up | bangun tidur | I wake up at six. | /weɪk ʌp/ | Ikon: jam',
  '[Kosakata] have breakfast | sarapan | She has breakfast with her family.',
  '[Slide] Reading: Ana\'s Day',
  '[Bacaan] Ana **wakes up** at six o\'clock every morning. She takes a bath and ==has breakfast== with her family. | Suara: ya',
  '[Slide] Listening Practice',
  '[Dengar] Hello, my name is Ana. I wake up at six and go to school at seven. | Judul: Listening 1 | Tugas: Jam berapa Ana bangun? | Teks: sembunyi',
  '[Dialog] Ana: What time do you wake up?',
  '[Dialog] Budi: I wake up at five thirty.',
  '[Penting] Dengarkan dua kali sebelum menjawab.',
].join('\n');

export const CONTOH_PROMPT_BAHASA = [
  '[Slide] Meet Ana | Bahasa: en-GB',
  '[Ilustrasi] matahari:Morning > buku:School > bulan:Night | gerak: lompat | teks: Satu hari bersama Ana',
  '[Jajak] Jam berapa kamu biasanya bangun? | Sebelum jam 5 | Jam 5 sampai 6 | Setelah jam 6',
  '[Slide] Words for the Morning | Bahasa: en-GB',
  '[Kosakata] wake up | bangun tidur | I wake up at five. | /weɪk ʌp/ | Ikon: jam',
  '[Kosakata] have breakfast | sarapan | She has breakfast with her family. | /hæv ˈbrekfəst/ | Ikon: apel',
  '[Slide] Listen to Ana | Bahasa: en-GB',
  '[Dengar] Hello, my name is Ana. I wake up at five and I go to school at half past six. | Judul: Listening 1 | Tugas: Jam berapa Ana berangkat ke sekolah? | Teks: sembunyi',
  '[Dialog] Budi: What time do you wake up, Ana? | Arti: Jam berapa kamu bangun, Ana?',
  '[Dialog] Ana: I wake up at five. | Arti: Aku bangun jam lima.',
  '[Slide] Your Turn | Bahasa: en-GB',
  '[Terbuka] Write one sentence about your morning.',
  '[Penting] Gunakan **I wake up at** untuk menyebut jam bangunmu. | Bahasa: id-ID',
  '[Slide] Reflection | Bahasa: id-ID',
  '[Jajak] Seberapa paham kamu menyebutkan kegiatan pagimu seperti Ana? | Jenis: paham',
  '[Terbuka] Kata mana yang masih sulit kamu ucapkan, dan bagaimana kamu akan melatihnya?',
].join('\n');

export const CONTOH_PROMPT_UMUM = [
  '[Slide] Ke Mana Air Hujan Pergi? | Bahasa: id-ID',
  '[Ilustrasi] awan:Awan > hujan:Hujan > air:Sungai | gerak: gelombang | teks: Perjalanan air di sekitar kita',
  '[Jajak] Menurutmu, ke mana air hujan paling banyak mengalir? | Meresap ke tanah | Mengalir ke sungai | Menguap kembali',
  '[Slide] Tiga Tahap Penting | Bahasa: id-ID',
  '[Bacaan] Panas matahari membuat air laut ==menguap==. Uap air naik, mendingin, lalu membentuk awan. | Suara: ya',
  '[Kosakata] penguapan | perubahan air menjadi uap | Baju basah kering karena penguapan. | Ikon: matahari',
  '[Langkah] Amati baju basah yang dijemur pagi hari.',
  '[Langkah] Catat berapa lama baju itu menjadi kering.',
  '[Slide] Contoh: Air di Halaman Rumah | Bahasa: id-ID',
  '[Bacaan] Sepulang sekolah, Rutu melihat genangan air di halaman. Sore harinya genangan itu mengecil karena sebagian air meresap dan sebagian menguap.',
  '[Jajak] Mengapa genangan air itu mengecil? | Meresap dan menguap | Berubah menjadi tanah | Diminum tumbuhan semuanya | Kunci: A',
  '[Slide] Apa yang Kamu Temukan? | Bahasa: id-ID',
  '[Terbuka] Apa yang terjadi bila matahari tertutup awan seharian?',
  '[Penting] Jumlah air di bumi tetap, hanya bentuk dan tempatnya yang berubah.',
  '[Slide] Refleksi | Bahasa: id-ID',
  '[Jajak] Seberapa paham kamu dengan perjalanan air hujan? | Jenis: paham',
  '[Terbuka] Jelaskan perjalanan air hujan di sekitar rumahmu dengan kata-katamu sendiri.',
].join('\n');

const kumpulIkon = (): string => NAMA_IKON_SVG.join(', ');

export interface OpsiPromptKaya {
  /** Konteks dari sistem: unit, mapel, kelas, tujuan. */
  konteksUnit?: string;
  /** Permintaan guru dalam kata-kata sendiri. */
  permintaan: string;
  /** Jenis elemen yang boleh dipakai AI. */
  jenis: JenisKaya[];
  arah?: string;
  bahasa?: string;
}

/** Prompt siap tempel ke AI mana pun. AI menjawab dengan format teks di atas, yang kemudian dibaca parser di aplikasi. */
export function buatPromptKaya(o: OpsiPromptKaya): string {
  const pakai = new Set(o.jenis);
  const kamus: [JenisKaya, string][] = [
    ['bacaan', '[Bacaan] satu paragraf bacaan per baris (2-4 kalimat). Boleh **tebal**, ==sorot==, __miring__. Tambah "| Suara: ya" agar bacaan bisa didengarkan.'],
    ['kosakata', '[Kosakata] kata | arti | contoh kalimat | /pelafalan/ | Ikon: nama-ikon   (satu kata per baris, 4-8 kata per slide; bagian setelah "arti" boleh dihilangkan)'],
    ['dengar', '[Dengar] teks yang dibacakan suara | Judul: Listening 1 | Tugas: pertanyaan untuk murid | Teks: sembunyi   (teks yang dibacakan tidak tampil sampai murid menekan "Lihat teks audio")'],
    ['dialog', '[Dialog] Nama: ucapan   (satu ujaran per baris, 4-8 ujaran; tambah "| Arti: terjemahan" bila perlu)'],
    ['ilustrasi', '[Ilustrasi] ikon:label > ikon:label > ikon:label | gerak: melayang | ukuran: sedang | teks: keterangan gambar   (tanda > = urutan/alur dengan panah; koma = kumpulan tanpa panah; maks. 6 ikon; ukuran: kecil, sedang, besar)'],
    ['info', '[Info] isi catatan   (ganti penandanya dengan [Tips], [Penting], atau [K3] sesuai isinya)'],
    ['langkah', '[Langkah] langkah singkat   (satu langkah per baris, otomatis bernomor)'],
    ['jajak', '[Jajak] pertanyaan | pilihan 1 | pilihan 2 | pilihan 3   (2-6 pilihan; tambah "| Kunci: B" bila ada jawaban benar, "| Pilih: banyak" bila boleh lebih dari satu; tanpa pilihan, pakai "| Jenis: setuju", "ya-tidak", "skala", atau "paham")'],
    ['terbuka', '[Terbuka] pertanyaan yang dijawab murid dengan 1-2 kalimat'],
    ['curah', '[Curah] ajakan menulis satu kata atau ide singkat (menjadi awan kata)'],
  ];
  const baris = kamus.filter(([j]) => pakai.has(j)).map(([, t]) => t);
  return [
    'Kamu adalah asisten guru yang menyusun isi slide pembelajaran. Kerjakan langsung tanpa bertanya balik; bila data kurang, buat asumsi yang wajar. Hasilnya hanya teks slide dalam FORMAT di bawah (bukan JSON, bukan tabel, bukan HTML), siap dipakai murid tanpa disunting.',
    '',
    o.konteksUnit ? `KONTEKS PEMBELAJARAN:\n${o.konteksUnit.trim()}` : '',
    `PERMINTAAN GURU:\n${o.permintaan.trim() || '(guru belum menulis permintaan; susun slide yang sesuai konteks di atas)'}`,
    '',
    o.arah ?? '',
    '',
    'FORMAT (satu baris = satu elemen; setiap slide diawali baris [Slide]):',
    '[Slide] Judul slide singkat | Bahasa: id-ID',
    ...baris,
    '',
    'ATURAN:',
    '- Satu slide = satu pesan utama; 3-6 elemen per slide. Urutkan dari pengantar sampai latihan.',
    ...aturanPemeriksa('teks'),
    `- Kode bahasa suara WAJIB ditulis di setiap baris [Slide] ("| Bahasa: ${o.bahasa && !o.bahasa.startsWith('id') ? o.bahasa : 'en-GB'}" untuk teks ${o.bahasa && !o.bahasa.startsWith('id') && !o.bahasa.startsWith('en') ? 'bahasa asing yang dipelajari' : 'bahasa Inggris'}, "| Bahasa: id-ID" untuk Indonesia). Bila satu baris berbeda bahasa, tambahkan "| Bahasa: kode" di baris itu.`,
    '- Cari sendiri kosakata, teks bacaan, dan skrip listening yang sesuai jenjang, kelas, dan tujuan di atas. Jangan mengarang fakta, angka, atau istilah teknis; bila ragu, pakai penjelasan umum.',
    '- Untuk [Ilustrasi], pakai nama ikon dari daftar ini: ' + kumpulIkon() + '. Di luar daftar, tulis satu emoji yang cocok (mis. 🚲) atau nama benda umum (sepeda, kucing, nasi, mikroskop, ...).',
    '- Pilihan gerak ilustrasi: ' + DAFTAR_GERAK.join(', ') + '.',
    '- Garis tegak "|" hanya pemisah bagian; jangan dipakai di dalam kalimat. Setiap elemen harus muat dalam SATU baris (tanpa enter di tengah).',
    '',
    'ATURAN KELUARAN (WAJIB, GURU AKAN MENYALIN JAWABANMU APA ADANYA):',
    '- Balas dengan SATU blok kode saja: baris pertama ```markdown, isi slide sesuai FORMAT, baris terakhir ```. Seluruh jawabanmu adalah blok kode itu.',
    '- Jangan menulis apa pun sebelum atau sesudah blok kode: tanpa salam, pengantar, penutup, catatan, saran, atau pertanyaan balik.',
    '- Di dalam blok kode dilarang ada komentar, catatan untuk guru, alasan pilihanmu, atau teks isian seperti "[isi di sini]", "(opsional)", dan "dan seterusnya". Keterangan dalam tanda kurung pada FORMAT adalah petunjuk untukmu, jangan ikut disalin.',
    '- Selesaikan sampai baris terakhir. Bila terlalu panjang, pendekkan kalimat, bukan mengurangi jumlah atau berhenti di tengah.',
    '- Baris pertama di dalam blok kode harus [Slide]. Jangan memakai tabel, HTML, atau emoji di luar elemen [Ilustrasi].',
    '',
    'PERIKSA SEBELUM MEMBALAS (jangan tulis hasil pemeriksaan): hanya satu blok kode tanpa teks di luarnya; setiap slide diawali [Slide]; setiap elemen satu baris; setiap [Slide] punya kode Bahasa; nama ikon [Ilustrasi] dari daftar; judul, panjang teks, dan jumlah baris tidak melewati batas; ada slide contoh, latihan, dan refleksi; semua tahap pada ARAH PEMBELAJARAN sudah ada.',
    '',
    'CONTOH KELUARAN (salin strukturnya, ganti isinya):',
    '```markdown',
    o.bahasa && !o.bahasa.startsWith('id') ? CONTOH_PROMPT_BAHASA : CONTOH_PROMPT_UMUM,
    '```',
  ].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
}

export type UkuranIlustrasi = '' | 'kecil' | 'sedang' | 'besar';

export interface DataIlustrasi { item: ItemIlustrasi[]; alur: boolean; gerak: string; ukuran: UkuranIlustrasi; teks: string; alt: string }

export const MAKS_IKON_ILUSTRASI = 6;

const NAMA_UKURAN: Record<number, UkuranIlustrasi> = { 56: 'kecil', 88: 'sedang', 120: 'besar' };

export function uraiBarisIlustrasi(baris: string): DataIlustrasi | null {
  const p = bacaBaris(baris);
  if (!p || p.jenis !== 'ilustrasi') return null;
  if (/\b(?:scene|subjek|elemen)\s*:/i.test(p.isi)) return null;
  const u = urai(p.isi);
  const { item, alur } = uraiAdegan(u.pos.join(', '));
  return {
    item: item.slice(0, MAKS_IKON_ILUSTRASI),
    alur,
    gerak: GERAK[kunciNama(u.lab.gerak || u.lab.motion || '')] || 'melayang',
    ukuran: NAMA_UKURAN[UKURAN[kunciNama(u.lab.ukuran || '')] ?? 0] ?? '',
    teks: u.lab.teks || u.lab.text || '',
    alt: u.lab.alt || '',
  };
}

const bersihIlustrasi = (t: string, ikon = false): string =>
  String(t ?? '').replace(/[\r\n|]+/g, ' ').replace(/->|=>|[>→➜➡,+]/g, ' ').replace(ikon ? /:/g : /$^/, ' ').replace(/\s+/g, ' ').trim().slice(0, ikon ? 40 : 80);

export function susunBarisIlustrasi(d: DataIlustrasi): string {
  const item = d.item
    .map((it) => ({ nama: bersihIlustrasi(it.nama, true), label: bersihIlustrasi(it.label) }))
    .filter((it) => it.nama || it.label)
    .slice(0, MAKS_IKON_ILUSTRASI)
    .map((it) => (it.nama && it.label ? `${it.nama}:${it.label}` : it.nama || it.label));
  const bagian = [item.join(d.alur ? ' > ' : ', ') || 'bintang:Ide utama', `gerak: ${GERAK[kunciNama(d.gerak)] || 'melayang'}`];
  if (d.ukuran) bagian.push(`ukuran: ${d.ukuran}`);
  const teks = String(d.teks ?? '').replace(/[\r\n|]+/g, ' ').trim().slice(0, 200);
  if (teks) bagian.push(`teks: ${teks}`);
  const alt = String(d.alt ?? '').replace(/[\r\n|]+/g, ' ').trim().slice(0, 200);
  if (alt) bagian.push(`alt: ${alt}`);
  return `[Ilustrasi] ${bagian.join(' | ')}`;
}
