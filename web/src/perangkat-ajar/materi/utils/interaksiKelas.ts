export type JenisLive = 'j' | 'b' | 'c';
export interface PertanyaanLive { id: string; t: JenisLive; x: string; o: string[]; m: 0 | 1; k: number[]; g: 'b' | 'l' }

export const NAMA_LIVE: Record<JenisLive, string> = { j: 'Jajak Pendapat', b: 'Jawaban Terbuka', c: 'Curah Pendapat' };
export const IKON_LIVE: Record<JenisLive, string> = { j: '&#128202;', b: '&#128172;', c: '&#128161;' };
export const MAKS_LIVE = 20;

export const CONTOH_LIVE: Record<JenisLive, { judul: string; isi: string }> = {
  j: { judul: 'Jajak Pendapat', isi: '[Jajak] Menurutmu, cara belajar mana yang paling membantu? | Membaca ringkasan | Menonton video | Diskusi kelompok | Mencoba langsung' },
  b: { judul: 'Jawaban Terbuka', isi: '[Terbuka] Apa satu hal baru yang kamu pelajari hari ini, dan mengapa itu penting?' },
  c: { judul: 'Curah Pendapat', isi: '[Curah] Tulis satu kata yang muncul di pikiranmu tentang materi hari ini.' },
};

const PILIHAN_JENIS: Record<string, string[]> = {
  setuju: ['Sangat setuju', 'Setuju', 'Ragu-ragu', 'Tidak setuju', 'Sangat tidak setuju'],
  benarsalah: ['Benar', 'Salah'],
  yatidak: ['Ya', 'Tidak'],
  skala: ['1', '2', '3', '4', '5'],
  paham: ['Sudah paham', 'Cukup paham', 'Belum paham'],
};

const kunciKata = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const bersih = (s: string, n: number) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const RE_LAB = /^(pilih|kunci|grafik|jenis|tipe|chart|key|answer|jawaban)\s*:\s*(.*)$/i;
const RE_HURUF = /^([A-Ha-h])[.)]\s+/;

function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

export function idLive(t: JenisLive, x: string, o: string[]): string {
  return 'q' + fnv(`${t}|${x}|${o.join('|')}`);
}

export function bacaLive(t: JenisLive, isi: string): PertanyaanLive | null {
  const bagian = String(isi ?? '').split('|').map((s) => s.trim()).filter(Boolean);
  const lab: Record<string, string> = {};
  const pos: string[] = [];
  for (const b of bagian) {
    const m = RE_LAB.exec(b);
    if (m) { const k = kunciKata(m[1]); lab[k === 'tipe' ? 'jenis' : k === 'chart' ? 'grafik' : k === 'key' || k === 'answer' || k === 'jawaban' ? 'kunci' : k] = m[2].trim(); }
    else pos.push(b);
  }
  const x = bersih(pos[0] || '', 300);
  if (!x) return null;
  if (t !== 'j') return { id: idLive(t, x, []), t, x, o: [], m: 0, k: [], g: 'b' };
  let o = pos.slice(1).map((s) => bersih(s.replace(RE_HURUF, ''), 100)).filter(Boolean).slice(0, 8);
  if (o.length < 2) o = PILIHAN_JENIS[kunciKata(lab.jenis || '')] || ['Setuju', 'Ragu-ragu', 'Tidak setuju'];
  const m: 0 | 1 = /^(banyak|beberapa|multi|lebih|ganda\s*banyak|semua)/i.test(lab.pilih || '') ? 1 : 0;
  const k: number[] = [];
  for (const s of (lab.kunci || '').split(/[,;/]/).map((v) => v.trim()).filter(Boolean)) {
    const i = /^[A-Ha-h]$/.test(s) ? s.toUpperCase().charCodeAt(0) - 65 : o.findIndex((v) => kunciKata(v) === kunciKata(s));
    if (i >= 0 && i < o.length && !k.includes(i)) k.push(i);
  }
  const g = /^(lingkaran|pie|donat|bulat)/i.test(lab.grafik || '') ? 'l' : 'b';
  return { id: idLive('j', x, o), t: 'j', x, o, m: m || (k.length > 1 ? 1 : 0), k, g };
}

const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function htmlLive(q: PertanyaanLive): string {
  const isi = q.t === 'j'
    ? `<ol class="lv-o">${q.o.map((s, i) => `<li data-i="${i}"><span class="lv-l">${String.fromCharCode(65 + i)}</span><span class="lv-t">${esc(s)}</span><span class="lv-br" aria-hidden="true"><i></i></span><b class="lv-n"></b></li>`).join('')}</ol>`
    : '<div class="lv-aw"></div>';
  const cat = q.t === 'j' ? (q.m ? 'Murid boleh memilih lebih dari satu.' : 'Murid memilih satu jawaban.') : q.t === 'c' ? 'Murid mengirim ide singkat, boleh beberapa.' : 'Murid menulis jawaban singkat.';
  return `<article class="c lv lv-${q.t}" data-lq="${q.id}" data-lt="${q.t}" data-lg="${q.g}" data-lk="${q.k.join(',')}" data-lm="${q.m}">` +
    `<div class="lv-hd"><span class="lv-tag"><span aria-hidden="true">${IKON_LIVE[q.t]}</span> ${NAMA_LIVE[q.t]}</span><span class="lv-gab"></span></div>` +
    `<h3 class="lv-q">${esc(q.x)}</h3>${isi}` +
    `<p class="lv-cat">${cat}</p><div class="lv-k"></div></article>`;
}

const RE_TAG = /^\s*(?:[-•*–—▪●]|\d{1,2}[.)])?\s*\*{0,2}\[\s*(jajak(?:\s*pendapat)?|polling|poll|voting|survei|terbuka|jawaban\s*terbuka|pertanyaan\s*terbuka|open(?:[\s-]*ended)?|curah(?:\s*pendapat)?|brainstorm(?:ing)?|awan\s*kata)\s*\]\*{0,2}\s*[:\-–—]?\s*(.*)$/i;

export function jenisTag(nama: string): JenisLive | null {
  const k = kunciKata(nama);
  if (/^(jajak|jajakpendapat|polling|poll|voting|survei)$/.test(k)) return 'j';
  if (/^(terbuka|jawabanterbuka|pertanyaanterbuka|open|openended)$/.test(k)) return 'b';
  if (/^(curah|curahpendapat|brainstorm|brainstorming|awankata)$/.test(k)) return 'c';
  return null;
}

export function ambilLive(slides: { isi?: string; kind?: string }[]): PertanyaanLive[] {
  const out: PertanyaanLive[] = [], ada = new Set<string>();
  for (const s of slides) {
    if (s.kind === 'soal') continue;
    for (const l of String(s.isi ?? '').split(/\r?\n/)) {
      const m = RE_TAG.exec(l);
      if (!m) continue;
      const t = jenisTag(m[1]);
      const q = t && bacaLive(t, m[2]);
      if (!q || ada.has(q.id)) continue;
      ada.add(q.id); out.push(q);
      if (out.length >= MAKS_LIVE) return out;
    }
  }
  return out;
}
