/**
 * Merapikan teks mentah "Istilah: penjelasan seperti a, b, dan c." menjadi kartu istilah
 * (judul, penjelasan singkat, contoh sebagai label). Prosa biasa tetap menjadi paragraf.
 */
interface Istilah { nama: string; arti: string; contoh: string[] }

const RE_ISTILAH = /^\s*(?:(?:[-*\u2022]|\d+[.)])\s+)?([^:.!?|]{2,48}?)\s*:\s+(.{4,})$/;
const RE_CONTOH = /^(.*?)[\s,(]+(?:seperti|misalnya|contohnya|contoh|yaitu|such as|e\.g\.,?)\s*:?\s+(.+?)\)?\s*\.?$/i;

export function uraiIstilah(baris: string): Istilah | null {
  const m = RE_ISTILAH.exec(baris);
  if (!m || m[1].trim().split(/\s+/).length > 6) return null;
  const nama = m[1].trim();
  let arti = m[2].trim();
  let contoh: string[] = [];
  const c = RE_CONTOH.exec(arti);
  if (c) {
    const butir = c[2].split(/\s*[,;]\s*(?:(?:dan|and|atau|or)\s+)?|\s+(?:dan|and|atau|or)\s+/).map((x) => x.trim()).filter(Boolean);
    if (butir.length >= 2 && butir.length <= 10 && butir.every((x) => x.length <= 30)) {
      arti = c[1].trim();
      contoh = butir;
    }
  }
  return { nama, arti, contoh };
}

// ---------------------------------------------------------------------------
// Perapih teks: subjudul, langkah bernomor, daftar poin, kartu istilah, paragraf pendek
// ---------------------------------------------------------------------------

/** Label bagian yang dikenali walau berada di tengah paragraf. */
const BAGIAN = 'Goal|Aim|Purpose|Tools and Materials|Materials and Tools|Tools|Materials|Equipment|Ingredients|Steps|Procedures?|Method|Safety|Warning|Notes?|Tips|Conclusion|Definition|Examples?|Generic Structure|Language Features|Social Function|Orientation|Complication|Resolution|Tujuan|Alat dan Bahan|Alat|Bahan|Langkah-langkah|Langkah kerja|Langkah|Prosedur|Keselamatan(?: kerja)?|Peringatan|Catatan|Kesimpulan|Pengertian|Definisi|Fungsi|Ciri-ciri|Struktur|Contoh';
const RE_BAGIAN = new RegExp(`^(${BAGIAN})\\s*:\\s*(.*)$`, 'i');
const RE_POTONG = new RegExp(`(^|[.!?:;]\\s+)(?=(?:${BAGIAN})\\s*:)`, 'gi');
const RE_LANGKAH = /^(steps?|procedures?|method|langkah|prosedur)/i;
const RE_DAFTAR = /tool|material|equipment|ingredient|alat|bahan|feature|struktur|structure|ciri/i;
const RE_URUTAN = /^\**(first(?:ly)?|second(?:ly)?|third(?:ly)?|next|then|after that|afterwards|finally|lastly|pertama|kedua|ketiga|selanjutnya|lalu|kemudian|setelah itu|terakhir)\b/i;
const RE_BUTIR = /^(?:[-*\u2022]\s+|(\d{1,2})[.)]\s+)/;

/** Pecah menjadi kalimat tanpa terkecoh singkatan umum dan nomor urut. */
function kalimat(t: string): string[] {
  const hasil: string[] = [];
  for (const k of t.split(/(?<=[.!?])\s+(?=["'\u201c(*]*[A-Z\u00c0-\u00de0-9])/)) {
    const lalu = hasil[hasil.length - 1];
    if (lalu && /(?:\b(?:e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|No|dll|dsb)|(?:^|\s)\d{1,2})\.$/i.test(lalu)) hasil[hasil.length - 1] = `${lalu} ${k}`;
    else hasil.push(k);
  }
  return hasil;
}

/** "a, b, c, and d." menjadi butir; kosong bila bukan deretan benda yang pendek. */
function deret(t: string): string[] {
  if (kalimat(t).length > 1) return [];
  const b = t.replace(/\.$/, '').split(/\s*[,;]\s*(?:(?:and|dan|or|atau)\s+)?/).map((x) => x.trim()).filter(Boolean);
  if (b.length === 2) return [];
  return b.length >= 3 && b.every((x) => x.length <= 45 && x.split(/\s+/).length <= 6) ? b : [];
}

const daftarHtml = (tag: 'ul' | 'ol', butir: string[], isi: (t: string) => string): string =>
  `<${tag} class="dp">${butir.map((x) => `<li>${isi(x.charAt(0).toUpperCase() + x.slice(1))}</li>`).join('')}</${tag}>`;

/** Isi satu bagian/paragraf: langkah bernomor, daftar, atau paragraf yang tidak terlalu panjang. */
function badan(teks: string, label: string, isi: (t: string) => string): string {
  const k = kalimat(teks);
  const awal = k.findIndex((x) => RE_URUTAN.test(x));
  if (awal >= 0 && k.filter((x) => RE_URUTAN.test(x)).length >= (RE_LANGKAH.test(label) ? 1 : 3)) {
    return (awal ? `<p>${isi(k.slice(0, awal).join(' '))}</p>` : '') + daftarHtml('ol', k.slice(awal), isi);
  }
  if (RE_LANGKAH.test(label) && k.length > 1) return daftarHtml('ol', k, isi);
  const d = RE_DAFTAR.test(label) ? deret(teks) : [];
  if (d.length) return daftarHtml('ul', d, isi);
  if (teks.length <= 340 || k.length <= 3) return `<p>${isi(teks)}</p>`;
  let out = '';
  for (let a = 0; a < k.length; ) {
    const n = k.length - a === 4 ? 2 : 3;
    out += `<p>${isi(k.slice(a, a + n).join(' '))}</p>`;
    a += n;
  }
  return out;
}

const daftarIstilahHtml = (daftar: Istilah[], isi: (t: string) => string): string => {
  return `<ul class="tm">${daftar
    .map((d) => `<li><b>${isi(d.nama)}</b><span>${isi(d.arti.charAt(0).toUpperCase() + d.arti.slice(1))}</span>${d.contoh.length ? `<div class="cn">${d.contoh.map((c) => `<em>${isi(c)}</em>`).join('')}</div>` : ''}</li>`)
    .join('')}</ul>`;
};

/** Baris pendek tanpa tanda baca akhir yang diikuti uraian dianggap subjudul. */
const miripJudul = (t: string, berikut?: string): boolean =>
  !!berikut && t.length <= 60 && t.split(/\s+/).length <= 8 && /^[A-Z\u00c0-\u00de]/.test(t) && !/[.!?,;"\u201d]$/.test(t) && berikut.length > t.length + 20;

/**
 * Menyusun paragraf mentah menjadi HTML terstruktur. `isi` wajib meng-escape teks
 * (boleh sekaligus mengubah **tebal** menjadi <b>).
 */
export function rapikanHtml(paragraf: string[], isi: (t: string) => string): string {
  const baris = paragraf.flatMap((p) =>
    String(p)
      // "**Label:** isi" diseragamkan menjadi "Label: isi" agar dikenali
      .replace(new RegExp(`\\*\\*\\s*(${BAGIAN})\\s*(?::\\s*\\*\\*|\\*\\*\\s*:)`, 'gi'), '$1:')
      .replace(RE_POTONG, '$1\n')
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .flatMap((t) => {
        const potong = t.split(/(?<=[.!?])\s+(?=[A-Z][A-Za-z' -]{2,40}:\s)/);
        return potong.length >= 3 && potong.every((x) => RE_ISTILAH.test(x)) ? potong : [t];
      })
  );
  let out = '';
  for (let a = 0; a < baris.length; ) {
    const t = baris[a];
    const bagian = RE_BAGIAN.exec(t);
    const md = /^#{1,4}\s+(.+)$/.exec(t) || /^\*\*([^*]{2,70})\*\*:?$/.exec(t) || /^([^.!?]{2,60}):$/.exec(t);
    if (bagian) {
      const [, label, sisa] = bagian;
      out += `<h4 class="sj">${isi(label)}</h4>`;
      if (sisa) out += badan(sisa, label, isi);
      a++;
      continue;
    }
    if (md) { out += `<h4 class="sj">${isi(md[1])}</h4>`; a++; continue; }

    const butir = RE_BUTIR.exec(t);
    if (butir) {
      const kumpul: string[] = [];
      while (a < baris.length && RE_BUTIR.test(baris[a])) kumpul.push(baris[a++].replace(RE_BUTIR, ''));
      out += daftarHtml(butir[1] ? 'ol' : 'ul', kumpul, isi);
      continue;
    }

    const istilah: Istilah[] = [];
    let b = a;
    while (b < baris.length && !RE_BAGIAN.test(baris[b])) {
      const x = uraiIstilah(baris[b]);
      if (!x) break;
      istilah.push(x);
      b++;
    }
    // Minimal dua istilah berbeda; nama berulang biasanya dialog ("Andi: ...") sehingga tetap prosa.
    if (istilah.length >= 2 && new Set(istilah.map((d) => d.nama.toLowerCase())).size === istilah.length) {
      out += daftarIstilahHtml(istilah, isi);
      a = b;
      continue;
    }

    out += miripJudul(t, baris[a + 1]) ? `<h4 class="sj">${isi(t)}</h4>` : badan(t, '', isi);
    a++;
  }
  return out;
}

export const CSS_ISTILAH = String.raw`
#ax .tm{list-style:none;padding:0;margin:auto;width:100%;max-width:var(--bw);display:grid;grid-template-columns:1fr;gap:14px;text-align:left}
#ax .tm li{background:#fff;color:#14142b;border:1px solid rgba(20,20,43,.16);border-top:6px solid #3858e9;border-radius:14px;padding:14px 18px;line-height:1.5}
#ax .tm li:nth-child(4n+2){border-top-color:#0f9d8a}#ax .tm li:nth-child(4n+3){border-top-color:#e0a100}#ax .tm li:nth-child(4n+4){border-top-color:#d6456b}
#ax .tm b{display:block;font-size:1.1em;margin-bottom:4px}#ax .tm span{display:block;font-size:.9em}
#ax .tm .cn{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#ax .tm em{font-style:normal;font-weight:700;font-size:.85em;background:#eef1f8;border-radius:999px;padding:3px 12px}
#ax .s.sk>.rd{width:100%;flex:none}
#ax .rd .sj,#ax .kb .sj{margin:1.1em 0 .4em;padding-left:10px;border-left:5px solid #3858e9;font-size:1.05em;line-height:1.35;text-align:left}
#ax .rd>.sj:first-child,#ax .kb>.sj:first-child{margin-top:0}
#ax .dp{margin:0 0 1em;padding-left:1.5em;line-height:1.65;text-align:left}#ax .dp li{margin:0 0 .45em;padding-left:.25em}#ax .dp li::marker{font-weight:800}
#ax .rd>:last-child,#ax .kb>.dp:last-child{margin-bottom:0}#ax .rd .tm{margin:0 0 1em}
@media(min-width:760px){#ax .tm{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
