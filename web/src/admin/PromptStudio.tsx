import { useEffect, useState } from 'react';
import { api, errMsg, type Meta, type Row } from './api';
import { parseMd } from './mdImport';

// Prompt Studio: menyusun instruksi untuk AI eksternal berdasarkan jenis konten + brief, dan mengimpor hasilnya ke formulir CMS (draft untuk ditinjau editor).
const TYPES: Record<string, { label: string; ent: string; marks: string[] }> = {
  artikel: { label: 'Artikel', ent: 'articles', marks: ['Judul', 'Slug', 'Kutipan singkat', 'Isi', 'Judul SEO', 'Deskripsi SEO', 'Kategori', 'Tag', 'Aplikasi terkait', 'Teks alternatif sampul', 'Laporan verifikasi'] },
  panduan: { label: 'Panduan', ent: 'guides', marks: ['Judul', 'Slug', 'Ringkasan', 'Isi', 'Durasi menit', 'Judul SEO', 'Deskripsi SEO', 'Kategori', 'Aplikasi terkait', 'Laporan verifikasi'] },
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

export default function PromptStudio({ meta, onOpen }: { meta: Meta; onOpen: (ent: string, fill: Row) => void }) {
  const [type, setType] = useState('artikel'), [brief, setBrief] = useState<Record<string, string>>({}), [presets, setPresets] = useState<{ id: string; label: string }[]>([]), [preset, setPreset] = useState(''), [base, setBase] = useState(''), [refs, setRefs] = useState<Record<string, { id: string; label: string }[]>>({}), [raw, setRaw] = useState(''), [err, setErr] = useState(''), [copied, setCopied] = useState(false);
  useEffect(() => { (async () => { const o: typeof refs = {}; for (const k of ['categories', 'tags', 'applications', 'application_categories']) o[k] = await api(`${k}?all=1`).catch(() => []); setRefs(o); setPresets(await api('prompts?all=1').catch(() => [])); })(); }, []);
  useEffect(() => { setBase(''); if (!preset) return; api<Row>(`prompts/${preset}`).then(r => setBase(r.content_md || '')).catch(e => setErr(errMsg(e))); }, [preset]);
  const T = TYPES[type];
  const lists = [`Daftar kategori yang tersedia: ${(refs.categories || []).map(x => x.label).join(', ') || '(belum ada)'}`, `Daftar tag yang tersedia: ${(refs.tags || []).map(x => x.label).join(', ') || '(belum ada)'}`, `Daftar aplikasi yang tersedia: ${(refs.applications || []).map(x => x.label).join(', ') || '(belum ada)'}`].filter(l => type !== 'sumber-belajar');
  const prompt = `${base || 'Anda adalah penulis editorial pendidikan untuk guru Indonesia.'}

## Brief
${FIELDS.map(([k, l]) => `- ${l}: ${brief[k]?.trim() || '-'}`).join('\n')}

## Aturan
${RULES}

## Rujukan CMS (pilih HANYA dari daftar; salin nama persis atau tulis "-")
${lists.join('\n') || '-'}

## Format keluaran
Keluarkan HANYA blok berikut. Setiap penanda di baris sendiri dan nilai di bawahnya. Kolom yang tidak relevan tulis "-".
${T.marks.map(m => `@@ ${m}\n(isi)`).join('\n')}
(Pada "Laporan verifikasi" daftarkan semua klaim yang perlu dicek editor.)`;
  const copy = async () => { try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setErr('Gagal menyalin; blok teks dapat dipilih manual.'); } };
  return (<>
    <div className="bar"><h1>Prompt Studio</h1></div>
    <p className="dim">Susun prompt, jalankan di alat AI pilihan Anda, tempel hasilnya di bawah. Hasil hanya mengisi formulir sebagai <b>draft</b>: editor wajib meninjau fakta, pedagogi, dan hak penggunaan.</p>
    <div className="form">
      <div className="fld"><label htmlFor="pt">Jenis konten</label><select id="pt" value={type} onChange={e => setType(e.target.value)}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select></div>
      <div className="fld"><label htmlFor="pp">Preset instruksi</label><select id="pp" value={preset} onChange={e => setPreset(e.target.value)}><option value="">Bawaan</option>{presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
      {FIELDS.map(([k, l]) => <div className={'fld' + (k === 'tujuan' || k === 'batasan' || k === 'sumber' ? ' wide' : '')} key={k}><label htmlFor={'b_' + k}>{l}</label>{k === 'tujuan' || k === 'batasan' || k === 'sumber' ? <textarea id={'b_' + k} rows={3} value={brief[k] || ''} onChange={e => setBrief({ ...brief, [k]: e.target.value })} /> : <input id={'b_' + k} value={brief[k] || ''} onChange={e => setBrief({ ...brief, [k]: e.target.value })} />}</div>)}
    </div>
    <h2>Prompt</h2><textarea className="mono" rows={14} readOnly value={prompt} aria-label="Prompt hasil" />
    <div className="foot"><button className="btn pri" onClick={() => void copy()}>{copied ? 'Tersalin ✓' : 'Salin prompt'}</button></div>
    <h2>Impor hasil AI</h2><textarea className="mono" rows={10} value={raw} onChange={e => setRaw(e.target.value)} placeholder="@@ Judul&#10;…" aria-label="Hasil AI" />
    {err && <p className="err">{err}</p>}
    <div className="foot"><button className="btn pri" disabled={!raw.trim() || !meta.entities.some(e => e.key === T.ent)} onClick={() => { const r = parseMd(T.ent, raw, refs); onOpen(T.ent, { ...r.fill, status: 'draft' }); }}>Buka sebagai draft di formulir {T.label.toLowerCase()}</button></div>
  </>);
}
