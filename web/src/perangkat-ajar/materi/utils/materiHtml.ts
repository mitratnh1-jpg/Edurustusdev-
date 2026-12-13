/**
 * Pembuat HTML materi otomatis (deck slide interaktif) dari data unit hasil parser Excel.
 * Slide disusun otomatis oleh buildSlides(), bisa disunting guru (judul, isi, urutan), lalu
 * buildMateriHtml() merender satu halaman HTML mandiri. Footer Rutusdev Edu ditambahkan halaman().
 * JavaScript di hasil HTML hanya memakai karakter ASCII (aman untuk Blogger).
 */
import type { SchoolIdentity } from '../../rpp/types';
import type { WorkflowUnit } from '../../workflow/types';
import { halaman } from './bloggerWrap';
import { barisSoal, parseJenis, parseSoalBaris } from './soalLatihan';

/** Satu slide: isi berbaris; satu baris = satu kartu. Baris berformat "a | b" menjadi tabel. */
export interface Slide {
  id: string;
  judul: string;
  isi: string;
  /** 'soal' = latihan interaktif (format baris di soalLatihan.ts); lainnya = kartu biasa. */
  kind?: 'kartu' | 'soal';
  /** Nomor soal pertama pada slide soal (untuk penomoran berlanjut). */
  no?: number;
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

/** Susun slide otomatis dari data unit. Bagian kosong dilewati; daftar panjang dipecah per 5 kartu. */
export function buildSlides(unit: WorkflowUnit): Slide[] {
  const r = unit.modul.rppFormat;
  const desain = r?.perencanaanMendalam?.desainPembelajaran;
  const belajar = r?.pengalamanBelajar;
  const lamp = r?.lampiran;
  const out: Slide[] = [];
  const add = (judul: string, items: string[]) => {
    for (let i = 0; i < items.length; i += PER_SLIDE) {
      out.push({ id: nid(), judul: i === 0 ? judul : `${judul} (${i / PER_SLIDE + 1})`, isi: items.slice(i, i + PER_SLIDE).join('\n') });
    }
  };

  const addSoal = (judul: string, lines: string[]) => {
    for (let i = 0; i < lines.length; i += PER_SOAL) {
      out.push({
        id: nid(),
        kind: 'soal',
        no: i + 1,
        judul: i === 0 ? judul : `${judul} (${i / PER_SOAL + 1})`,
        isi: lines.slice(i, i + PER_SOAL).join('\n'),
      });
    }
  };

  const cp = unit.atpItems[0]?.capaianPembelajaran || desain?.capaianPembelajaran;
  const tp = unit.atpItems.length
    ? unit.atpItems.map((a) => `${a.kodeTp}: ${a.tujuanPembelajaran}`)
    : arr(desain?.tujuanPembelajaran);
  add('Tujuan Pembelajaran', [...(ok(cp) ? [`CP: ${cp.replace(/\s+/g, ' ').trim()}`] : []), ...tp]);

  add(
    'Alur Belajar',
    unit.atpItems.filter((a) => ok(a.alurTujuanPembelajaran)).map((a) => `${a.kodeTp}: ${a.alurTujuanPembelajaran}`)
  );
  add('Kegiatan Awal', arr(belajar?.kegiatanAwal?.langkah));

  // Jenis kegiatan: dari kolom Excel; bila kosong, diturunkan dari metode dan sintaks RPP
  const kerangka = desain?.kerangkaPembelajaran;
  const jenis = parseJenis(r?.jenisKegiatan);
  add(
    'Jenis Kegiatan',
    jenis.length
      ? jenis
      : [
          ok(kerangka?.praktikPedagogik?.pbl) && `Model: ${kerangka?.praktikPedagogik?.pbl}`,
          'Kegiatan awal: pembukaan dan pemantik berkesadaran',
          'Kegiatan inti 1: memahami dan eksplorasi',
          'Kegiatan inti 2: mengaplikasi dan merefleksi',
          'Kegiatan penutup: refleksi 3-2-1',
        ].filter((x): x is string => !!x)
  );

  const inti = belajar?.kegiatanInti;
  add('Kegiatan Inti', baris(inti?.memahamiBermaknaMenggembirakan?.instruksiGuru));
  const tabel = inti?.memahamiBermaknaMenggembirakan?.tabelEksplorasi;
  if (tabel && Array.isArray(tabel.data) && tabel.data.length) {
    add(tabel.judul || 'Tabel Eksplorasi', [`${tabel.kolom?.[0] ?? ''} | ${tabel.kolom?.[1] ?? ''}`, ...tabel.data.map((d) => `${d[0]} | ${d[1]}`)]);
  }
  add('Temuan Penting', arr(inti?.memahamiBermaknaMenggembirakan?.rangkumanTemuan));
  add('Aplikasi dan Refleksi', [
    ...baris(inti?.merefleksiBerkesadaranBermakna?.instruksiAplikasi),
    ...baris(inti?.merefleksiBerkesadaranBermakna?.penguatanKonsep),
  ]);

  const bb = lamp?.bahanBacaan;
  add('Bahan Bacaan', [
    ...baris(bb?.pengantarFungsi),
    ...(ok(bb?.analogiIlustrasi) ? [`Analogi: ${bb?.analogiIlustrasi}`] : []),
    ...(bb?.pembahasan1 && ok(bb.pembahasan1.uraian) ? [`${bb.pembahasan1.judul || 'Pembahasan 1'}: ${bb.pembahasan1.uraian}`] : []),
    ...(bb?.pembahasan2 && ok(bb.pembahasan2.uraian) ? [`${bb.pembahasan2.judul || 'Pembahasan 2'}: ${bb.pembahasan2.uraian}`] : []),
  ]);
  // Soal latihan: dari kolom Excel; bila kosong, memakai pertanyaan uji pada bahan bacaan
  const soalExcel = barisSoal(r?.soalLatihan);
  addSoal('Soal Latihan', soalExcel.length ? soalExcel : arr(bb?.pertanyaanUji));

  const lk = lamp?.lkpd;
  add('LKPD', [
    ...(lk?.pertanyaanDiskusi || []).map((p) => p.pertanyaan).filter(ok).map((q, i) => `${i + 1}. ${q}`),
    ...arr(lk?.soalAnalisisKontekstual),
  ]);

  const tutup = belajar?.kegiatanPenutup;
  const r321 = tutup?.refleksiIndividu321;
  add('Refleksi dan Penutup', [
    ...(r321
      ? [
          ok(r321.tigaHalPenting) && `3 hal penting: ${r321.tigaHalPenting}`,
          ok(r321.duaPertanyaan) && `2 pertanyaan: ${r321.duaPertanyaan}`,
          ok(r321.satuHalMenarik) && `1 hal menarik: ${r321.satuHalMenarik}`,
        ].filter((x): x is string => !!x)
      : []),
    ...baris(tutup?.kesimpulanDanPenguatan),
    ...baris(tutup?.tindakLanjut),
  ]);

  const rs = r?.asesmen?.ringkasan;
  add('Asesmen', [
    ok(rs?.asesmenAwal) && `Awal: ${rs?.asesmenAwal}`,
    ok(rs?.asesmenProses) && `Proses: ${rs?.asesmenProses}`,
    ok(rs?.asesmenAkhir) && `Akhir: ${rs?.asesmenAkhir}`,
  ].filter((x): x is string => !!x));

  return out;
}

const WARNA = ['cp', 'cy', 'ct', 'cv', 'co', 'cg'];
const EMO = ['&#127919;', '&#128161;', '&#128218;', '&#128172;', '&#9997;&#65039;', '&#129695;'];

/** Satu baris → isi kartu; teks sebelum ": " (maks 30 huruf) ditebalkan. */
function kartu(l: string): string {
  const m = /^(.{1,30}?):\s+(.+)$/.exec(l);
  return m ? `<b>${esc(m[1])}</b><br>${esc(m[2])}` : esc(l);
}

function isiSoal(s: Slide): string {
  const mulai = s.no ?? 1;
  return baris(s.isi)
    .map((l, i) => {
      const q = parseSoalBaris(l);
      const no = mulai + i;
      const warna = WARNA[i % 6];
      if (q.tipe === 'pg') {
        const huruf = (j: number) => String.fromCharCode(65 + j);
        return (
          `<div class="c ${warna}"><b>${no}. ${esc(q.q)}</b><div class="q">` +
          q.opsi.map((o, j) => `<button class="o"${j === q.kunci ? ' data-c' : ''}>${huruf(j)}. ${esc(o)}</button>`).join('') +
          `<span class="f"></span></div></div>`
        );
      }
      return (
        `<div class="c ${warna}"><b>${no}. ${esc(q.q)}</b>` +
        (q.jawab ? `<br><button class="rv">Lihat pedoman jawaban</button><div class="c cg ans">${esc(q.jawab)}</div>` : '') +
        `</div>`
      );
    })
    .join('');
}

function isiSlide(s: Slide): string {
  if (s.kind === 'soal') return isiSoal(s);
  const ls = baris(s.isi);
  if (ls.length && ls.every((l) => l.includes(' | '))) {
    const rows = ls.map((l, i) => {
      const [a, ...b] = l.split(' | ');
      const t = i === 0 ? 'th' : 'td';
      return `<tr><${t}>${esc(a)}</${t}><${t}>${esc(b.join(' | '))}</${t}></tr>`;
    });
    return `<div class="c" style="overflow-x:auto"><table>${rows.join('')}</table></div>`;
  }
  return `<div class="g">${ls.map((l, i) => `<div class="c ${WARNA[i % 6]}">${kartu(l)}</div>`).join('')}</div>`;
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
#ax .cp{background:var(--p)}#ax .cy{background:var(--y)}#ax .ct{background:var(--t)}#ax .cv{background:var(--v)}#ax .co{background:var(--o)}#ax .cg{background:var(--g)}
#ax .em{font-size:2.3rem;line-height:1}
#ax .tag{display:inline-block;border:2px solid var(--k);border-radius:999px;padding:1px 10px;font-weight:800;font-size:.9rem;background:var(--y);margin:2px 2px 2px 0}
#ax table{border-collapse:collapse;width:100%;font-size:.9em}
#ax th,#ax td{border:2px solid var(--k);padding:6px 8px;text-align:left;vertical-align:top}
#ax th{background:var(--y)}
#ax .o{display:block;width:100%;text-align:left;background:#fff}#ax .o.ok{background:var(--g)}#ax .o.no{background:#ff6b6b;animation:axs .3s}@keyframes axs{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}#ax .f{display:block;font-weight:800;margin:2px 0 0 4px}#ax .ans{display:none;margin:8px 0 0}#ax .ans.show{display:block}
#ax button{font:inherit;font-weight:800;color:var(--k);background:var(--p);border:3px solid var(--k);border-radius:999px;padding:8px 16px;margin:4px 4px 4px 0;box-shadow:3px 3px 0 var(--k);cursor:pointer;transition:transform .1s}
#ax button:active{transform:translate(3px,3px);box-shadow:none}
#ax .n{position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:var(--k);color:#fff;z-index:5;font-weight:800}
#ax .n button{margin:0;width:48px;height:44px;padding:0;font-size:1.2rem;background:var(--y)}
#ax .pr{position:absolute;top:0;left:0;height:7px;width:8%;background:var(--p);z-index:6;transition:width .4s}
@media(min-width:700px){#ax{font-size:calc(22px*var(--z));max-width:1100px;min-height:560px}#ax.fs{font-size:calc(24px*var(--z))}#ax .s{padding:22px 26px 16px}#ax h2{font-size:1.5em;padding:8px 18px;margin-bottom:16px}#ax .big{font-size:2.8em}#ax .c{padding:16px 20px;margin:14px 0}#ax .g{grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}#ax button{padding:10px 20px}#ax .n button{width:56px}}
@media(min-width:1000px){#ax{font-size:calc(24px*var(--z))}#ax.fs{font-size:calc(28px*var(--z))}#ax.fs .s{padding-left:max(26px,calc((100% - 1100px)/2));padding-right:max(26px,calc((100% - 1100px)/2))}}
@media(prefers-reduced-motion:reduce){#ax *{animation:none!important;transition:none!important}}
`;

const JS = String.raw`
(function(){
var R=document.getElementById('ax'),S=R.querySelectorAll('.s'),n=S.length,i=0,sx=0,sy=0;
function go(k){k=Math.max(0,Math.min(n-1,k));
S.forEach(function(s,j){s.className='s'+(j===k?' on':j<k?' l':'')});
i=k;document.getElementById('axc').textContent=(k+1)+' / '+n;
document.getElementById('axp').style.width=((k+1)/n*100)+'%';S[k].scrollTop=0}
function fs(){var f=R.classList.toggle('fs');document.body.style.overflow=f?'hidden':'';
if(f){if(R.requestFullscreen)R.requestFullscreen().catch(function(){})}else if(document.fullscreenElement){document.exitFullscreen()}}
document.addEventListener('fullscreenchange',function(){if(!document.fullscreenElement){R.classList.remove('fs');document.body.style.overflow=''}});
R.addEventListener('click',function(e){
var o=e.target.closest('.o');
if(o){var f=o.parentNode.querySelector('.f');
if(o.hasAttribute('data-c')){o.classList.add('ok');f.textContent='\u2705 Tepat!'}
else{o.classList.add('no');f.textContent='\u274C Coba lagi';setTimeout(function(){o.classList.remove('no')},600)}}
var v=e.target.closest('.rv');if(v){v.nextElementSibling.classList.toggle('show')}});
document.getElementById('axb').onclick=function(){go(i-1)};
document.getElementById('axn').onclick=function(){go(i+1)};
document.getElementById('axf').onclick=fs;
document.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
R.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
R.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<60)go(i+(dx<0?1:-1))},{passive:true});
go(0)})();
`;

export function buildMateriHtml(unit: WorkflowUnit, identity: SchoolIdentity, slides?: Slide[]): string {
  const daftar = slides ?? buildSlides(unit);
  const kelas = [identity.kelas && `Kelas ${identity.kelas}`, identity.fase && `Fase ${identity.fase}`].filter(Boolean).join(' · ');
  const chips = [identity.mataPelajaran, kelas, unit.jp, unit.elemen]
    .filter(ok)
    .map((c, i) => `<span class="tag" style="background:var(--${['y', 'p', 't', 'v'][i % 4]})">${esc(c)}</span>`)
    .join('');

  const cover =
    `<section class="s on" style="text-align:center"><div class="em">&#127891;</div><div class="big">${esc(unit.judul)}</div>` +
    `<div>${chips}</div>${identity.schoolName ? `<p><b>${esc(identity.schoolName)}</b></p>` : ''}` +
    `<p>Geser atau tekan &#9654; untuk mulai. Tombol &#9974; untuk layar penuh.</p></section>`;

  const isi = daftar
    .map((s, i) => `<section class="s"><h2>${EMO[i % 6]} ${esc(s.judul)}</h2>${isiSlide(s)}</section>`)
    .join('');

  const body =
    `<noscript><style>#ax{height:auto}#ax .s{position:static;opacity:1;visibility:visible;transform:none}#ax .n{display:none}</style></noscript>` +
    `<div id="ax"><div class="pr" id="axp"></div>` +
    `<span class="bl" style="width:90px;height:90px;background:var(--p);right:-20px;top:70px"></span>` +
    `<span class="bl" style="width:60px;height:60px;background:var(--t);left:-14px;bottom:110px;animation-delay:-3s"></span>` +
    `${cover}${isi}` +
    `<div class="n"><button id="axb" aria-label="Sebelumnya">&#9664;</button><span id="axc">1 / 1</span><button id="axf" aria-label="Layar penuh">&#9974;</button><button id="axn" aria-label="Berikutnya">&#9654;</button></div></div>`;

  return halaman(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>${esc(unit.judul)}</title><style>${CSS}</style></head><body>${body}<script>${JS}</script></body></html>`
  );
}
