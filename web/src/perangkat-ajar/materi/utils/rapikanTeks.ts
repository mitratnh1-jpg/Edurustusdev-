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

/** Satu baris berisi banyak "Label: ...." dipisah per label (hanya bila ada minimal tiga). */
function pecahSebaris(baris: string): string[] {
  const potong = baris.split(/(?<=[.!?])\s+(?=[A-Z][A-Za-z' -]{2,40}:\s)/);
  return potong.length >= 3 && potong.every((p) => RE_ISTILAH.test(p)) ? potong : [baris];
}

export type Segmen = { jenis: 'prosa'; paragraf: string[][] } | { jenis: 'istilah'; daftar: Istilah[] };

export function segmenTeks(paragraf: string[]): Segmen[] {
  const baris = paragraf.flatMap((p, i) =>
    String(p).split(/\r?\n/).map((t) => t.trim()).filter(Boolean).flatMap(pecahSebaris).map((t) => ({ t, i, x: uraiIstilah(t) }))
  );
  const hasil: Segmen[] = [];
  let terakhir = -1;
  for (let a = 0; a < baris.length; ) {
    let b = a;
    while (b < baris.length && baris[b].x) b++;
    const daftar = baris.slice(a, b).map((r) => r.x as Istilah);
    // Minimal dua istilah berbeda; nama berulang biasanya dialog ("Andi: ...") sehingga tetap prosa.
    if (daftar.length >= 2 && new Set(daftar.map((d) => d.nama.toLowerCase())).size === daftar.length) {
      hasil.push({ jenis: 'istilah', daftar });
      a = b;
      terakhir = -1;
      continue;
    }
    const r = baris[a++];
    let s = hasil[hasil.length - 1];
    if (!s || s.jenis !== 'prosa') { s = { jenis: 'prosa', paragraf: [] }; hasil.push(s); terakhir = -1; }
    if (r.i === terakhir) s.paragraf[s.paragraf.length - 1].push(r.t);
    else s.paragraf.push([r.t]);
    terakhir = r.i;
  }
  return hasil;
}

export function daftarIstilahHtml(daftar: Istilah[], isi: (t: string) => string): string {
  return `<ul class="tm">${daftar
    .map((d) => `<li><b>${isi(d.nama)}</b><span>${isi(d.arti.charAt(0).toUpperCase() + d.arti.slice(1))}</span>${d.contoh.length ? `<div class="cn">${d.contoh.map((c) => `<em>${isi(c)}</em>`).join('')}</div>` : ''}</li>`)
    .join('')}</ul>`;
}

export const CSS_ISTILAH = String.raw`
#ax .tm{list-style:none;padding:0;margin:auto;width:100%;max-width:var(--bw);display:grid;grid-template-columns:1fr;gap:14px;text-align:left}
#ax .tm li{background:#fff;color:#14142b;border:1px solid rgba(20,20,43,.16);border-top:6px solid #3858e9;border-radius:14px;padding:14px 18px;line-height:1.5}
#ax .tm li:nth-child(4n+2){border-top-color:#0f9d8a}#ax .tm li:nth-child(4n+3){border-top-color:#e0a100}#ax .tm li:nth-child(4n+4){border-top-color:#d6456b}
#ax .tm b{display:block;font-size:1.1em;margin-bottom:4px}#ax .tm span{display:block;font-size:.9em}
#ax .tm .cn{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#ax .tm em{font-style:normal;font-weight:700;font-size:.85em;background:#eef1f8;border-radius:999px;padding:3px 12px}
#ax .s.sk>.rd{width:100%;flex:none}
@media(min-width:760px){#ax .tm{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
