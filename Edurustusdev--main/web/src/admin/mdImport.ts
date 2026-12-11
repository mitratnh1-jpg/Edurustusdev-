// Mengurai keluaran AI berpenanda "@@ Nama Kolom" menjadi nilai formulir (pola dari Rutusmaps/mdImport.ts). Murni sisi-klien: hanya MENGISI formulir, tidak menyimpan.
// Label harus sama dengan keluaran Prompt Studio. Relasi dicocokkan lewat NAMA yang sudah ada di CMS, bukan ID buatan AI.
type Spec = Record<string, [key: string, max: number]>;
const SEO: Spec = { 'judul seo': ['seo_title', 120], 'deskripsi seo': ['seo_description', 300], 'teks alternatif sampul': ['cover_alt', 300] };
export const MD_IMPORT: Record<string, Spec> = {
  articles: { ...SEO, judul: ['title', 200], slug: ['slug', 80], 'kutipan singkat': ['excerpt', 300], isi: ['body_md', 100000], penulis: ['author_name', 160] },
  guides: { ...SEO, judul: ['title', 200], slug: ['slug', 80], ringkasan: ['summary', 400], isi: ['body_md', 100000], 'durasi menit': ['duration_min', 4] },
  applications: { ...SEO, judul: ['title', 120], slug: ['slug', 80], tagline: ['tagline', 160], ringkasan: ['summary', 400], deskripsi: ['description_md', 60000], 'siapa yang terbantu': ['audience', 300], fitur: ['features_text', 3000], batasan: ['limitations_md', 3000], faq: ['faq_text', 6000] },
  learning_resources: { judul: ['title', 200], slug: ['slug', 80], ringkasan: ['summary', 400] },
};
const REL: Record<string, Record<string, { key: string; source: string; many: boolean }>> = {
  articles: { kategori: { key: 'category_id', source: 'categories', many: false }, tag: { key: 'tag_ids', source: 'tags', many: true }, 'aplikasi terkait': { key: 'related_application_id', source: 'applications', many: false } },
  guides: { kategori: { key: 'category_id', source: 'categories', many: false }, 'aplikasi terkait': { key: 'related_application_id', source: 'applications', many: false } },
  applications: { pilar: { key: 'category_id', source: 'application_categories', many: false } },
};
export type Imported = { fill: Record<string, any>; unknown: string[]; over: string[]; review: string[]; report: string };
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function parseMd(tab: string, raw: string, refs: Record<string, { id: string; label: string }[]> = {}): Imported {
  const spec = MD_IMPORT[tab] || {}, rel = REL[tab] || {}, out: Imported = { fill: {}, unknown: [], over: [], review: [], report: '' };
  let lines = raw.replace(/\r/g, '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (lines.length > 1 && /^```/.test(lines[0].trim()) && /^```\s*$/.test(lines[lines.length - 1])) lines = lines.slice(1, -1);
  let label: string | null = null, buf: string[] = [];
  const flush = () => {
    if (label === null) return;
    const val = buf.join('\n').trim(), n = norm(label), r = rel[n], hit = spec[n];
    if (n === 'laporan verifikasi') { if (val && val !== '-') out.report = val; return; }
    if (!val || val === '-') return;
    if (r) {
      const rows = refs[r.source] || [], names = val.split(/[,;\n]/).map(x => x.trim()).filter(Boolean), ids: string[] = [], missing: string[] = [];
      for (const nm of names) { const row = rows.find(x => norm(x.label) === norm(nm)); if (row) { if (!ids.includes(row.id)) ids.push(row.id); } else missing.push(nm); }
      if (ids.length) out.fill[r.key] = r.many ? ids : ids[0];
      if (missing.length) out.unknown.push(`${label}: ${missing.join(', ')} (nama tidak ditemukan di CMS)`);
      return;
    }
    if (!hit) { out.unknown.push(label); return; }
    out.fill[hit[0]] = val; if (val.length > hit[1]) out.over.push(`${label} (${val.length}/${hit[1]})`);
    if (/\[PERLU VERIFIKASI/i.test(val)) out.review.push(label);
  };
  for (const l of lines) { const m = /^@@\s*(.+?)\s*$/.exec(l); if (m) { flush(); label = m[1]; buf = []; } else if (label !== null) buf.push(l); }
  flush();
  return out;
}
