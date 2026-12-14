import React, { useMemo, useState } from 'react';
import type { PetaKonsep } from '../materi/types';
import type { Slide } from '../materi/utils/materiHtml';
import { barisSlideVisualPrompt, parseKeluaranSlideAI } from '../materi/utils/slideModel';
import { parseTeksCepatSlide } from '../materi/utils/slideParserHtml';
import { CONTOH_JSON_SLIDE, terapkanImporSlide, type ModeImpor } from '../materi/utils/slideImpor';

interface Props {
  slides: Slide[];
  peta?: PetaKonsep;
  onChange: (next: Slide[]) => void;
  /** Dipanggil tepat sebelum slide diganti, agar pemanggil dapat menyimpan titik revisi. */
  sebelumTerapkan?: (label: string) => void;
}

/** Impor keluaran AI: periksa dan normalisasi dahulu; kode mentah tidak pernah dijalankan atau ditempel ke HTML. */
export const ImporSlideAIPanel: React.FC<Props> = ({ slides, peta, onChange, sebelumTerapkan }) => {
  const [buka, setBuka] = useState(true);
  const [teks, setTeks] = useState('');
  const [konteksGuru, setKonteksGuru] = useState('');
  const [promptSiap, setPromptSiap] = useState('');
  const [mode, setMode] = useState<ModeImpor>('tambah');
  const [diperiksa, setDiperiksa] = useState<ReturnType<typeof parseKeluaranSlideAI> | null>(null);
  const [pesan, setPesan] = useState('');
  const ctx = useMemo(() => ({ objectiveIds: peta?.tujuan.map((t) => t.id) ?? [], conceptIds: peta?.konsep.map((k) => k.id) ?? [] }), [peta]);

  const periksa = () => { setPesan(''); setDiperiksa(parseTeksCepatSlide(teks, ctx)); };
  const buatPrompt = async () => {
    const prompt = [
      'Buat bahan slide pembelajaran yang langsung siap dibaca dan dikerjakan murid berdasarkan konteks di bawah. Sesuaikan bahasa, contoh, tingkat kesulitan, dan jumlah materi dengan kelas serta waktu yang diberikan.',
      'Jika fitur pencarian web tersedia, cari dan verifikasi fakta dari sumber tepercaya/primer. Cantumkan atribusi ringkas yang benar-benar diperiksa pada source bacaan. Jangan mengarang fakta, kutipan, URL, atau mengaku telah mencari jika pencarian tidak tersedia; tulis hal yang perlu diverifikasi guru pada sourceNotes.',
      'Jangan jadikan semua slide sebagai poin. Bacaan naratif harus berupa paragraf utuh; vocabulary dapat berisi kata, pelafalan dan arti dengan tombol audio; listening berisi latihan menyimak dengan transkrip yang dapat dibuka; gunakan ilustrasi ikon/motion sederhana bila membantu pemahaman. Tulis kepada murid, bukan panduan mengajar guru. Jangan tampilkan frasa seperti "guru menjelaskan", catatan produksi, atau placeholder pada materi murid.',
      ...barisSlideVisualPrompt(),
      'Keluarkan HANYA JSON valid berbentuk {"slides":[...]}. Setiap slide minimal memiliki id, role, title, content. Gunakan content type reading (heading, paragraphs, source), audio (label, text, kind: vocabulary|listening, language, phonetic, meaning), term, bullets/steps seperlunya, question, dan callout. Untuk ilustrasi gunakan visualIntent terstruktur (type, purpose, subject, keyElements, relationships, labels, context, altText). Jangan hasilkan HTML, CSS, JavaScript, URL gambar, atau SVG mentah; aplikasi akan membuat HTML aman setelah JSON diperiksa. Catatan guru hanya boleh berada pada speakerNotes/sourceNotes, bukan isi murid.',
      `KONTEKS GURU:\n${konteksGuru.trim()}`,
      `ID tujuan/konsep yang tersedia (gunakan hanya jika relevan): ${JSON.stringify(ctx)}`,
    ].join('\n\n');
    setPromptSiap(prompt);
    try {
      await navigator.clipboard.writeText(prompt);
      setPesan('Prompt berhasil disalin. Tempelkan ke AI pilihan Anda, lalu tempel hasilnya pada langkah 3.');
    } catch {
      setPesan('Penyalinan otomatis tidak tersedia. Salin prompt yang tampil di bawah secara manual.');
    }
  };
  const salinUlang = async () => {
    try { await navigator.clipboard.writeText(promptSiap); setPesan('Prompt berhasil disalin.'); }
    catch { setPesan('Salin prompt secara manual dari kotak prompt.'); }
  };
  const terapkan = () => {
    if (!diperiksa?.ok) return;
    const jumlah = diperiksa.hasil.slides.length;
    if (jumlah === 0) { setPesan('Belum ada slide yang dapat dimuat.'); return; }
    if (mode === 'ganti' && !window.confirm(`Ganti seluruh ${slides.length} slide dengan ${jumlah} slide dari AI? Titik revisi disimpan lebih dulu.`)) return;
    sebelumTerapkan?.('Sebelum impor JSON AI');
    const r = terapkanImporSlide(slides, diperiksa.hasil.slides, mode);
    onChange(r.slides);
    setPesan(`Selesai: ${r.baru} slide baru, ${r.diperbarui} diperbarui. Periksa pratinjau HTML murid sebelum membagikan.`);
    setDiperiksa(null); setTeks('');
  };

  return (
    <section className="rt-card p-3 space-y-2" aria-label="Buat slide dengan AI dan parser HTML">
      <div className="flex items-center justify-between gap-2">
        <div><h3 className="font-semibold text-sm text-neutral-900">Buat slide dengan AI</h3><p className="text-[11px] text-neutral-600">Konteks → prompt AI → parser aman → HTML siap pratinjau</p></div>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Tutup' : 'Buka'}</button>
      </div>
      {buka && (
        <div className="space-y-3">
          <p className="text-xs text-neutral-700">Tidak perlu menulis format kode. Ceritakan kebutuhan kelas dengan bahasa biasa. Aplikasi menyiapkan prompt; setelah AI membalas, parser memeriksa isi dan menyusun HTML. HTML/skrip mentah dari AI tidak dijalankan.</p>
          <label className="block space-y-1"><span className="text-xs font-semibold">1. Konteks dari guru</span><textarea className="rt-input" style={{ fontSize: 16 }} rows={4} maxLength={4000} value={konteksGuru} onChange={(e) => setKonteksGuru(e.target.value)} placeholder="Contoh: Bahasa Inggris kelas VII, topik perkenalan diri. Siswa pemula. Buat bacaan dialog singkat, 5 vocabulary dengan audio, latihan listening pendek, dan ilustrasi dua siswa berkenalan." /></label>
          <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" disabled={!konteksGuru.trim()} onClick={buatPrompt}>2. Siapkan & salin prompt AI</button>
          {promptSiap && <div className="space-y-1"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">Prompt siap ditempel ke AI</span><button type="button" className="rt-btn rt-btn-sm" onClick={salinUlang}>Salin ulang</button></div><textarea className="rt-input font-mono text-[11px]" style={{ fontSize: 13 }} rows={5} readOnly value={promptSiap} aria-label="Prompt AI siap salin" /></div>}
          <details className="text-xs"><summary className="cursor-pointer font-semibold">Contoh format teks sederhana (tanpa JSON)</summary><pre className="whitespace-pre-wrap bg-stone-100 p-2 rounded text-[11px]">{'[SLIDE] Sapaan sederhana | role: explanation\n[BACAAN] judul: Baca dialog\nHi, I am Rani. I am a new student.\n\nI live near the school.\n[VOCAB] kata: new | arti: baru | audio: new | bahasa: en-US\n[LISTENING] judul: Dengarkan | audio: Hello, I am Rani.\n[ILUSTRASI] scene: dialog | subjek: Dua murid berkenalan | elemen: Rani, teman'}</pre></details>
          <details className="text-xs"><summary className="cursor-pointer font-semibold">Contoh bentuk JSON yang diterima</summary><pre className="whitespace-pre-wrap break-words bg-stone-100 p-2 rounded text-[11px] max-h-60 overflow-auto">{CONTOH_JSON_SLIDE}</pre></details>
          <label className="block space-y-1"><span className="text-xs font-semibold">3. Tempel hasil AI, lalu periksa</span><textarea className="rt-input font-mono" style={{ fontSize: 16 }} rows={7} maxLength={400000} value={teks} onChange={(e) => { setTeks(e.target.value); setDiperiksa(null); }} aria-label="Keluaran JSON atau teks slide dari AI" placeholder={'Tempel JSON {"slides":[...]} atau teks dengan tag [SLIDE], [BACAAN], [VOCAB], [LISTENING], [ILUSTRASI].'} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" disabled={!teks.trim()} onClick={periksa}>Periksa isi</button>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'tambah'} onChange={() => setMode('tambah')} /> Tambahkan / perbarui slide ber-ID sama</label>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'ganti'} onChange={() => setMode('ganti')} /> Ganti semua slide</label>
          </div>
          <p className="text-[11px] text-neutral-600">Parser menerima JSON atau format teks bertag, bukan HTML mentah. Setelah diterapkan, hasilnya menjadi slide HTML yang aman dan bisa dilihat pada pratinjau.</p>
          {diperiksa && !diperiksa.ok && <p className="text-xs font-bold text-red-700" role="alert">{diperiksa.alasan}</p>}
          {diperiksa?.ok && (
            <div className="space-y-1" role="status">
              <p className="text-xs font-semibold">{diperiksa.hasil.slides.length} slide siap dimuat. {diperiksa.hasil.temuan.length + diperiksa.hasil.visual.reduce((n, v) => n + v.temuan.length, 0)} catatan perlu ditinjau.</p>
              {(diperiksa.hasil.temuan.length > 0 || diperiksa.hasil.visual.length > 0) && (
                <ul className="text-[11px] list-disc pl-4 space-y-0.5 max-h-40 overflow-auto">
                  {diperiksa.hasil.temuan.map((t, i) => <li key={`t${i}`}>{t.slideId ? `${t.slideId}: ` : ''}{t.pesan}</li>)}
                  {diperiksa.hasil.visual.flatMap((v) => v.temuan.map((t, i) => <li key={`${v.slideId}${i}`}>{v.slideId} (visual): {t.pesan}</li>))}
                </ul>
              )}
              <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={terapkan}>4. Terapkan ke slide</button>
            </div>
          )}
          {pesan && <p className="text-xs font-semibold text-emerald-800" role="status">{pesan}</p>}
        </div>
      )}
    </section>
  );
};
