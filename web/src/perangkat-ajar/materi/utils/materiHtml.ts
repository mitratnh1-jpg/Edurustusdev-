/**
 * Pembuat HTML materi otomatis dari data unit (hasil parser Excel → ATP + RPP).
 * Hasilnya satu halaman HTML mandiri, tanpa JavaScript, mobile-first.
 * Footer Rutusdev Edu ditambahkan oleh halaman() di bloggerWrap.ts saat disalin/diunduh.
 */
import type { SchoolIdentity } from '../../rpp/types';
import type { WorkflowUnit } from '../../workflow/types';
import { halaman } from './bloggerWrap';

const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ok = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.trim() !== '-';

/** Teks berbaris → paragraf. */
const paras = (v: unknown): string =>
  ok(v)
    ? v
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `<p>${esc(l)}</p>`)
        .join('')
    : '';

const list = (items: unknown, tag: 'ul' | 'ol' = 'ul'): string => {
  const arr = Array.isArray(items) ? items.filter(ok) : [];
  return arr.length ? `<${tag}>${arr.map((i) => `<li>${esc(i)}</li>`).join('')}</${tag}>` : '';
};

const sub = (judul: string, isi: string): string => (isi ? `<h3>${esc(judul)}</h3>${isi}` : '');

/** Satu bagian lipat: saat tertutup hanya judul + keterangan singkat yang tampak. */
const bagian = (judul: string, ket: string, isi: string, terbuka = false): string =>
  isi
    ? `<details class="mt-sec"${terbuka ? ' open' : ''}><summary><b>${esc(judul)}</b><small>${esc(ket)}</small></summary><div class="mt-body">${isi}</div></details>`
    : '';

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#fcfbfa;color:#0d0d0e;font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
.mt-wrap{max-width:46rem;margin:0 auto;padding:1rem .9rem 0}
.mt-head{background:#080B14;color:#fff;border-radius:14px;padding:1.1rem 1rem}
.mt-head small{display:block;color:#38BDF8;font:600 .72rem ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase}
.mt-head h1{margin:.35rem 0 .6rem;font-size:1.35rem;line-height:1.25}
.mt-chips{display:flex;flex-wrap:wrap;gap:.4rem}
.mt-chips span{background:#FEF08A;color:#0d0d0e;border-radius:999px;padding:.2rem .65rem;font-size:.78rem;font-weight:600}
.mt-sec{background:#fff;border:1px solid #e5e0da;border-radius:12px;margin:.7rem 0}
.mt-sec summary{list-style:none;cursor:pointer;padding:.85rem 1rem;display:flex;flex-direction:column;gap:.1rem;min-height:48px}
.mt-sec summary::-webkit-details-marker{display:none}
.mt-sec summary b{font-size:1rem}
.mt-sec summary small{color:#6f6b66;font-size:.8rem}
.mt-sec[open] summary{border-bottom:1px solid #e5e0da;background:#f4f1ee;border-radius:12px 12px 0 0}
.mt-body{padding:.4rem 1rem 1rem;overflow-wrap:anywhere}
.mt-body h3{margin:1rem 0 .3rem;font-size:.95rem;color:#0369A1}
.mt-body p{margin:.4rem 0}
.mt-body ul,.mt-body ol{margin:.4rem 0;padding-left:1.3rem}
.mt-body li{margin:.25rem 0}
.mt-tp{border:1px solid #e5e0da;background:#fcfbfa;border-radius:10px;padding:.6rem .75rem;margin:.5rem 0}
.mt-tp code{background:#fff;border:1px solid #0d0d0e;border-radius:6px;padding:0 .4rem;font:700 .78rem ui-monospace,monospace;margin-right:.4rem}
.mt-tp em{display:block;color:#6f6b66;font-style:normal;font-size:.88rem;margin-top:.25rem}
.mt-scroll{overflow-x:auto}
.mt-body table{border-collapse:collapse;width:100%;font-size:.9rem}
.mt-body th,.mt-body td{border:1px solid #d3cdc5;padding:.45rem .55rem;text-align:left;vertical-align:top}
.mt-body th{background:#f4f1ee}
@media(min-width:48rem){.mt-wrap{padding-top:1.5rem}.mt-head{padding:1.4rem 1.5rem}.mt-head h1{font-size:1.7rem}}
@media print{.mt-sec:not([open]) .mt-body{display:block}}
`;

export function buildMateriHtml(unit: WorkflowUnit, identity: SchoolIdentity): string {
  const r = unit.modul.rppFormat;
  const desain = r?.perencanaanMendalam?.desainPembelajaran;
  const belajar = r?.pengalamanBelajar;
  const asesmen = r?.asesmen;
  const lamp = r?.lampiran;
  const kelas = [identity.kelas && `Kelas ${identity.kelas}`, identity.fase && `Fase ${identity.fase}`].filter(Boolean).join(' · ');

  const chips = [identity.mataPelajaran, kelas, unit.jp && `${unit.jp}`, unit.elemen]
    .filter(ok)
    .map((c) => `<span>${esc(c)}</span>`)
    .join('');

  // Tujuan
  const cp = unit.atpItems[0]?.capaianPembelajaran || desain?.capaianPembelajaran;
  const tp = unit.atpItems.length
    ? unit.atpItems
        .map(
          (a) =>
            `<div class="mt-tp"><code>${esc(a.kodeTp)}</code>${esc(a.tujuanPembelajaran)}${
              ok(a.alurTujuanPembelajaran) ? `<em>Alur: ${esc(a.alurTujuanPembelajaran)}</em>` : ''
            }</div>`
        )
        .join('')
    : list(desain?.tujuanPembelajaran, 'ol');
  const tujuan = sub('Capaian Pembelajaran', paras(cp)) + sub('Tujuan Pembelajaran', tp);

  // Kegiatan
  const awal = list(belajar?.kegiatanAwal?.langkah, 'ol');
  const inti = belajar?.kegiatanInti;
  const tabel = inti?.memahamiBermaknaMenggembirakan?.tabelEksplorasi;
  const tabelHtml =
    tabel && Array.isArray(tabel.data) && tabel.data.length
      ? `<div class="mt-scroll"><table><thead><tr><th>${esc(tabel.kolom?.[0])}</th><th>${esc(tabel.kolom?.[1])}</th></tr></thead><tbody>${tabel.data
          .map((d) => `<tr><td>${esc(d[0])}</td><td>${esc(d[1])}</td></tr>`)
          .join('')}</tbody></table></div>`
      : '';
  const kegiatanInti =
    sub('Memahami dan Eksplorasi', paras(inti?.memahamiBermaknaMenggembirakan?.instruksiGuru)) +
    (tabelHtml ? sub(tabel?.judul || 'Tabel Eksplorasi', tabelHtml) : '') +
    sub('Temuan Penting', list(inti?.memahamiBermaknaMenggembirakan?.rangkumanTemuan)) +
    sub('Aplikasi dan Refleksi', paras(inti?.merefleksiBerkesadaranBermakna?.instruksiAplikasi)) +
    sub('Penguatan Konsep', paras(inti?.merefleksiBerkesadaranBermakna?.penguatanKonsep));

  const tutup = belajar?.kegiatanPenutup;
  const r321 = tutup?.refleksiIndividu321;
  const penutup =
    (r321
      ? sub(
          'Refleksi 3-2-1',
          list([
            ok(r321.tigaHalPenting) && `3 hal penting: ${r321.tigaHalPenting}`,
            ok(r321.duaPertanyaan) && `2 pertanyaan: ${r321.duaPertanyaan}`,
            ok(r321.satuHalMenarik) && `1 hal menarik: ${r321.satuHalMenarik}`,
          ].filter(Boolean))
        )
      : '') +
    sub('Kesimpulan', paras(tutup?.kesimpulanDanPenguatan)) +
    sub('Tindak Lanjut', paras(tutup?.tindakLanjut));

  // Bahan bacaan
  const bb = lamp?.bahanBacaan;
  const bacaan =
    paras(bb?.pengantarFungsi) +
    sub('Analogi', paras(bb?.analogiIlustrasi)) +
    (bb?.pembahasan1 ? sub(bb.pembahasan1.judul || 'Pembahasan 1', paras(bb.pembahasan1.uraian)) : '') +
    (bb?.pembahasan2 ? sub(bb.pembahasan2.judul || 'Pembahasan 2', paras(bb.pembahasan2.uraian)) : '') +
    sub('Pertanyaan Uji Pemahaman', list(bb?.pertanyaanUji, 'ol'));

  // LKPD
  const lk = lamp?.lkpd;
  const lkpd =
    sub('Pertanyaan Diskusi', list((lk?.pertanyaanDiskusi || []).map((p) => p.pertanyaan), 'ol')) +
    sub('Analisis Kontekstual', list(lk?.soalAnalisisKontekstual, 'ol'));

  // Asesmen
  const rs = asesmen?.ringkasan;
  const asesmenHtml =
    sub('Asesmen Awal', paras(rs?.asesmenAwal)) +
    sub('Asesmen Proses', paras(rs?.asesmenProses)) +
    sub('Asesmen Akhir', paras(rs?.asesmenAkhir)) +
    sub('Pertanyaan Diagnostik', list((asesmen?.asesmenAwalInstrumen?.daftarPertanyaan || []).map((p) => p.pertanyaan), 'ol'));

  const tautanLkpd = ok(lk?.tautan) && !/1sample-lkpd/.test(lk?.tautan || '') ? lk?.tautan : '';

  const isi = [
    bagian('Tujuan Pembelajaran', 'Capaian dan tujuan yang akan dicapai', tujuan, true),
    bagian('Kegiatan Awal', 'Langkah pembuka sebelum materi', awal),
    bagian('Kegiatan Inti', 'Eksplorasi, aplikasi, dan penguatan konsep', kegiatanInti),
    bagian('Bahan Bacaan', 'Uraian materi dan pertanyaan uji', bacaan),
    bagian(
      'LKPD',
      'Lembar kerja untuk dikerjakan murid',
      lkpd + (tautanLkpd ? `<p><a href="${esc(tautanLkpd)}" target="_blank" rel="noopener">Buka LKPD</a></p>` : '')
    ),
    bagian('Kegiatan Penutup', 'Refleksi dan kesimpulan', penutup),
    bagian('Asesmen', 'Cara guru menilai ketercapaian', asesmenHtml),
  ].join('');

  const body =
    `<div class="mt-wrap"><header class="mt-head"><small>Unit ${unit.nomor}${identity.schoolName ? ` · ${esc(identity.schoolName)}` : ''}</small>` +
    `<h1>${esc(unit.judul)}</h1><div class="mt-chips">${chips}</div></header>${isi}</div>`;

  return halaman(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>${esc(unit.judul)}</title><style>${CSS}</style></head><body>${body}</body></html>`
  );
}
