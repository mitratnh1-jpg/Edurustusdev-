import { type Row, esc } from './util';

const S = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
export const PAMER: Record<string, { warna: string; kalimat: string; cuplikan: string; video?: number }> = {
  hadir: { warna: 'sand', kalimat: 'Absen selesai sebelum kelas ramai. Nilai, jurnal, dan kas kelas ikut tercatat.', cuplikan: 'Pak Bakri mengabsen di layar kelas. Rutu yang tertidur kaget lalu mengangkat tangan, dan rekap kelas tampil.', video: 1 },
  'quiz-studio': { warna: 'rose', kalimat: 'Tulis soal, bagikan tautannya, lalu lihat hasil murid.', cuplikan: 'Guru menulis soal di layar, murid menjawab dari HP, lalu hasil kuis muncul di depan kelas.', video: 2 },
  'worksheet-studio': { warna: 'mint', kalimat: 'LKPD yang dikerjakan murid dari HP, bukan kertas yang tercecer.', cuplikan: 'Tumpukan LKPD kertas Pak Bakri roboh. Murid lalu mengerjakan LKPD dari HP dan jawabannya masuk ke layar.', video: 1 },
  'lesson-planner': { warna: 'sky', kalimat: 'ATP, RPP, dan slide materi tersusun dalam satu alur.', cuplikan: 'Pak Bakri mengantuk menyusun RPP tengah malam. Setelah ATP, RPP, dan slide tersusun, ia tidur dan mengajar esok harinya.', video: 1 },
  'assessment-studio': { warna: 'lilac', kalimat: 'Isi data soal sekali. Naskah, kartu soal, dan kisi-kisi siap cetak.', cuplikan: 'Pak Bakri mengisi data soal, lalu naskah, kartu soal, dan kisi-kisi keluar dari layar. Murid SMA mengerjakan ujian.', video: 1 },
  'game-studio': { warna: 'sand', kalimat: 'Soal Anda berubah menjadi game yang dimainkan murid.', cuplikan: 'Soal berubah menjadi game di HP murid SD. Bel pulang berbunyi, tetapi semua masih bermain, termasuk Pak Bakri.', video: 1 },
  sadira: { warna: 'mint', kalimat: 'Ambil rapor sesuai nomor antrean, tanpa berdesakan.', cuplikan: 'Murid berdesakan mengambil rapor, lalu duduk santai menunggu nomor antrean dan menerima rapor satu per satu.', video: 1 },
  'learning-media-studio': { warna: 'rose', kalimat: 'Slide materi interaktif dengan bacaan, kosakata bersuara, dan listening.', cuplikan: 'Guru membuka bacaan dan kosakata di layar. Murid SMA menirukan kata, lalu mengerjakan listening dari HP.', video: 1 },
};
const URUT = Object.keys(PAMER);
const BENTUK = [
  'M38 92C120 20 300 62 470 48S820 -8 960 30s70 130 62 260 28 214-74 240-300-6-470 6S150 566 62 520 12 380 16 270 0 124 38 92Z',
  'M70 40C210 -4 360 58 540 44S900 6 978 74s40 170 34 266-10 178-116 200-280-26-440-12S160 574 60 498 26 330 12 236-14 66 70 40Z',
  'M52 70C170 6 330 30 500 26S868 34 968 60s56 150 48 244 18 200-90 226-262 6-430 10S136 560 48 512 22 360 18 262 -2 100 52 70Z',
];

export function pamer(apps: Row[]): string {
  const isi = URUT.map(k => apps.find(a => a.slug === k)).filter((a): a is Row => !!a);
  if (!isi.length) return '';
  const orang = (k: string, lapis: string, kelas: string) => `<img class="pm-o ${kelas}" src="/pamer/${k}-${lapis}.webp" alt="" width="1500" height="1000" loading="lazy" decoding="async">`;
  const slide = (a: Row, i: number) => {
    const k = String(a.slug), p = PAMER[k], nama = esc(a.title), siap = a.availability === 'available' && a.launch_url, detail = `/apps/${esc(k)}/`;
    return `<article class="pm-s" id="pamer-${esc(k)}" aria-label="${nama}"><div class="pm-isi"><svg class="pm-l pm-${p.warna}" viewBox="0 0 1030 560" preserveAspectRatio="none" aria-hidden="true"><path d="${BENTUK[i % 3]}"/><path class="pm-kilau" d="${BENTUK[i % 3]}"/></svg>
<div class="pm-t"><h3><a href="${detail}" data-ev="app_card_view" data-ref="${esc(k)}">${nama}</a></h3><p>${esc(p.kalimat)}</p>${siap ? `<a class="btn pm-buka" href="${esc(a.launch_url)}" data-ev="app_launch" data-ref="${esc(k)}">Buka ${nama}</a>` : '<span class="chip">Segera hadir</span>'}</div>
<div class="pm-p${i % 2 ? ' pm-kiri' : ''}"><span class="pm-m"></span>${orang(k, 'b', 'pm-blk')}<div class="pm-v"${p.video ? ` data-video="/pamer/${esc(k)}.mp4?v=${p.video}"` : ''}><img src="/pamer/${esc(k)}.webp${p.video ? `?v=${p.video}` : ''}" alt="${esc(p.cuplikan)}" width="960" height="540" loading="lazy" decoding="async"></div>${orang(k, 'd', 'pm-dpn')}${orang(k, 's', 'pm-sisi')}</div></div></article>`;
  };
  return `<section class="sec sec-powder pm" aria-labelledby="pm-judul"><svg class="pm-def" width="0" height="0" aria-hidden="true"><defs><radialGradient id="pm-kilau" cx=".12" cy=".1" r=".75"><stop stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs></svg>
<div class="wrap pm-at"><h2 class="h2" id="pm-judul">Lihat cara kerjanya</h2><a class="btn btn-line" href="/apps/">Lihat semua aplikasi</a></div>
<div class="wrap pm-bar"><nav class="pm-tab" aria-label="Pilih aplikasi">${isi.map((a, i) => `<a href="#pamer-${esc(a.slug)}"${i ? '' : ' aria-current="true"'}>${esc(a.title)}</a>`).join('')}</nav><div class="hero-btns pm-n" hidden><button type="button" aria-label="Aplikasi sebelumnya"><svg viewBox="0 0 24 24" ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" aria-label="Aplikasi berikutnya"><svg viewBox="0 0 24 24" ${S}><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<div class="pm-rel" tabindex="0" role="region" aria-label="Cuplikan aplikasi, geser ke kiri atau kanan">${isi.map(slide).join('')}</div></section>`;
}
