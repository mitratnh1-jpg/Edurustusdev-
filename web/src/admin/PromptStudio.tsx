import { useEffect, useMemo, useState } from 'react';
import { api, errMsg, type Meta, type Row } from './api';
import { parseMd } from './mdImport';
import { ATURAN_GAYA, periksaKlise } from '../../../shared/gayaTulis';

const TYPES: Record<string, { label: string; ent: string; marks: string[]; panduan?: string }> = {
  artikel: { label: 'Artikel', ent: 'articles', marks: ['Judul', 'Slug', 'Kutipan singkat', 'Isi', 'Judul SEO', 'Deskripsi SEO', 'Kategori', 'Tag', 'Aplikasi terkait', 'Teks alternatif sampul', 'Laporan verifikasi'], panduan: 'Struktur artikel: pembuka yang langsung memuat masalah atau temuan, 3 sampai 5 bagian ber-heading ##, contoh nyata dari kelas, dan batasan. Panjang 600 sampai 1.200 kata kecuali brief menyebut lain.' },
  tutorial: { label: 'Tutorial langkah demi langkah', ent: 'guides', marks: ['Judul', 'Slug', 'Ringkasan', 'Isi', 'Durasi menit', 'Judul SEO', 'Deskripsi SEO', 'Kategori', 'Aplikasi terkait', 'Laporan verifikasi'], panduan: 'Struktur tutorial: "Yang akan dikerjakan", "Sebelum mulai", daftar langkah bernomor (satu tindakan per langkah, sebut hasil yang terlihat), "Kesalahan yang sering terjadi", dan "Langkah berikutnya". Sebut nama tombol persis seperti di aplikasi.' },
  panduan: { label: 'Panduan referensi', ent: 'guides', marks: ['Judul', 'Slug', 'Ringkasan', 'Isi', 'Durasi menit', 'Judul SEO', 'Deskripsi SEO', 'Kategori', 'Aplikasi terkait', 'Laporan verifikasi'] },
  aplikasi: { label: 'Halaman aplikasi', ent: 'applications', marks: ['Judul', 'Slug', 'Tagline', 'Ringkasan', 'Deskripsi', 'Siapa yang terbantu', 'Fitur', 'Batasan', 'FAQ', 'Judul SEO', 'Deskripsi SEO', 'Pilar', 'Laporan verifikasi'] },
  'sumber-belajar': { label: 'Sumber belajar', ent: 'learning_resources', marks: ['Judul', 'Slug', 'Ringkasan', 'Laporan verifikasi'] },
};
const FIELDS: [string, string][] = [['topik', 'Topik'], ['jenjang', 'Jenjang'], ['mapel', 'Mata pelajaran'], ['audiens', 'Audiens'], ['tujuan', 'Tujuan'], ['sumber', 'Sumber/rujukan (opsional)'], ['batasan', 'Batasan (panjang, gaya, hal yang dihindari)']];
const RULES = `- Tulis dalam Bahasa Indonesia yang jelas dan hangat; hindari klaim berlebihan dan frasa pemasaran kosong.
- JANGAN mengarang fakta, angka, kutipan, nama, tautan, atau regulasi. Jika ragu, tulis [PERLU VERIFIKASI: alasan singkat].
- Jangan menyalin teks dari sumber lain; tulis ulang dengan kata sendiri.
- Gunakan Markdown dasar saja: ##, ###, daftar, tabel, **tebal**. Jangan gunakan HTML.
- Isi harus menjawab masalah guru secara utuh dan menyertakan langkah yang bisa langsung dicoba.
- Ikon dan emoji: DILARANG memakai ikon sparkles (✨ ⭐ 🌟 💫 dan sejenisnya) dan jangan menambah ikon atau emoji yang tidak perlu. Pakai hanya bila benar-benar membantu pemahaman, dan seperlunya. Judul, daftar, dan tabel ditulis tanpa ikon.`;
const DASAR = 'Anda adalah penulis editorial pendidikan untuk guru Indonesia.';

export default function PromptStudio({ meta, onOpen }: { meta: Meta; onOpen: (ent: string, fill: Row) => void }) {
  const [type, setType] = useState('artikel'), [brief, setBrief] = useState<Record<string, string>>({}), [presets, setPresets] = useState<{ id: string; label: string }[]>([]), [preset, setPreset] = useState(''), [base, setBase] = useState(''), [refs, setRefs] = useState<Record<string, { id: string; label: string }[]>>({}), [raw, setRaw] = useState(''), [err, setErr] = useState(''), [copied, setCopied] = useState(false);
  useEffect(() => { (async () => { const o: typeof refs = {}; for (const k of ['categories', 'tags', 'applications', 'application_categories']) o[k] = await api(`${k}?all=1`).catch(() => []); setRefs(o); setPresets(await api('prompts?all=1').catch(() => [])); })(); }, []);
  useEffect(() => { setBase(''); if (!preset) return; api<Row>(`prompts/${preset}`).then(r => setBase(r.content_md || '')).catch(e => setErr(errMsg(e))); }, [preset]);
  const T = TYPES[type];
  const lists = [`Daftar kategori yang tersedia: ${(refs.categories || []).map(x => x.label).join(', ') || '(belum ada)'}`, `Daftar tag yang tersedia: ${(refs.tags || []).map(x => x.label).join(', ') || '(belum ada)'}`, `Daftar aplikasi yang tersedia: ${(refs.applications || []).map(x => x.label).join(', ') || '(belum ada)'}`].filter(() => type !== 'sumber-belajar');
  const prompt = `${base || DASAR}\n\n## Brief\n${FIELDS.map(([k, l]) => `- ${l}: ${brief[k]?.trim() || '-'}`).join('\n')}\n\n## Aturan\n${RULES}\n${T.panduan ? `\n## Struktur\n${T.panduan}\n` : ''}\n${ATURAN_GAYA}\n\n## Rujukan CMS (pilih HANYA dari daftar; salin nama persis atau tulis "-")\n${lists.join('\n') || '-'}\n\n## Format keluaran\nKeluarkan HANYA blok berikut. Setiap penanda di baris sendiri dan nilai di bawahnya. Kolom yang tidak relevan tulis "-".\n${T.marks.map(m => `@@ ${m}\n(isi)`).join('\n')}\n(Pada "Laporan verifikasi" daftarkan semua klaim yang perlu dicek editor.)`;
  const temuan = useMemo(() => periksaKlise(raw), [raw]);
  const copy = async () => { try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setErr('Gagal menyalin; blok teks dapat dipilih manual.'); } };
  return (<>
    <div className="bar"><h1>Prompt Studio</h1></div>
    <p className="dim">Susun prompt, jalankan di alat AI pilihan Anda, tempel hasilnya di bawah. Hasil hanya mengisi formulir sebagai <b>draft</b>: editor wajib meninjau fakta, pedagogi, dan hak penggunaan. Prompt sudah memuat aturan gaya bahasa agar tulisan tidak terdengar seperti keluaran AI generik.</p>
    <div className="form">
      <div className="fld"><label htmlFor="pt">Jenis konten</label><select id="pt" value={type} onChange={e => setType(e.target.value)}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select></div>
      <div className="fld"><label htmlFor="pp">Preset instruksi</label><select id="pp" value={preset} onChange={e => setPreset(e.target.value)}><option value="">Bawaan</option>{presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
      {FIELDS.map(([k, l]) => <div className={'fld' + (k === 'tujuan' || k === 'batasan' || k === 'sumber' ? ' wide' : '')} key={k}><label htmlFor={'b_' + k}>{l}</label>{k === 'tujuan' || k === 'batasan' || k === 'sumber' ? <textarea id={'b_' + k} rows={3} value={brief[k] || ''} onChange={e => setBrief({ ...brief, [k]: e.target.value })} /> : <input id={'b_' + k} value={brief[k] || ''} onChange={e => setBrief({ ...brief, [k]: e.target.value })} />}</div>)}
    </div>
    <h2>Prompt</h2><textarea className="mono" rows={14} readOnly value={prompt} aria-label="Prompt hasil" />
    <div className="foot"><button className="btn pri" onClick={() => void copy()}>{copied ? 'Tersalin ✓' : 'Salin prompt'}</button></div>
    <h2>Impor hasil AI</h2><textarea className="mono" rows={10} value={raw} onChange={e => setRaw(e.target.value)} placeholder={'@@ Judul\n…'} aria-label="Hasil AI" />
    {raw.trim() && (temuan.length ? <div className="imp" role="status"><b>{temuan.reduce((n, t) => n + t.jumlah, 0)} frasa klise terdeteksi.</b> Minta AI menulis ulang, atau perbaiki di editor setelah dibuka.<ul className="rep">{temuan.map(t => <li key={t.label}><b>{t.label}</b> × {t.jumlah}. {t.saran}</li>)}</ul></div> : <p className="ok" role="status">Tidak ada frasa klise yang terdeteksi.</p>)}
    {err && <p className="err">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={!raw.trim() || !meta.entities.some(e => e.key === T.ent)} onClick={() => { const r = parseMd(T.ent, raw, refs); onOpen(T.ent, { ...r.fill, status: 'draft' }); }}>Buka sebagai draft di formulir {T.label.toLowerCase()}</button></div>
  </>);
}
