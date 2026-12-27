import { esc } from './util';

const V = 3;
const JADWAL: [number, string, string][] = [
  [0, '06.45', 'Selamat pagi, Guru!'],
  [3.4, '07.00', 'Presensi beres'],
  [6.8, '08.30', 'Kuis dari HP'],
  [10.2, '10.00', 'Belajar lewat game'],
  [13.6, '12.30', 'Rekap sudah jadi'],
  [16.8, '13.00', 'Sampai jumpa besok!'],
];
const CERITA = 'Film animasi satu hari mengajar bersama Pak Bakri: murid SD, SMP, dan SMA datang ke sekolah, presensi, kuis dari HP, belajar lewat game, rekap kelas, lalu pulang.';

export const film = (total: number, tujuan: string): string => `<article class="hslide hslide-post hslide-film" aria-roledescription="slide" aria-label="2 dari ${total}"><div class="hf-v" data-film="/hero/sehari.mp4?v=${V}" data-film-tegak="/hero/sehari-tegak.mp4?v=${V}"><picture><source media="(max-aspect-ratio:1/1)" srcset="/hero/sehari-tegak.webp?v=${V}" width="960" height="1200"><img src="/hero/sehari.webp?v=${V}" alt="${esc(CERITA)}" width="1600" height="900" loading="lazy" decoding="async"></picture></div><div class="hf-s"></div>
<div class="hf-c"><h2 class="hf-h">Dari bel masuk sampai bel pulang</h2><ul class="hf-j">${JADWAL.map(([t, jam, isi], i) => `<li data-t="${t}"${i ? '' : ' class="on"'}><b>${jam}</b><span>${esc(isi)}</span></li>`).join('')}</ul><p class="hf-b">${tujuan ? `<a class="btn btn-sky btn-lg" href="${esc(tujuan)}">Lihat cara kerjanya</a>` : ''}</p></div></article>`;
