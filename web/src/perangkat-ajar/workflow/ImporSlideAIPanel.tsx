import React, { useEffect, useMemo, useState } from 'react';
import { KARTU_BIRU } from './slideKartu';
import type { PetaKonsep } from '../materi/types';
import type { Bagian, Slide } from '../materi/utils/materiHtml';
import { laporanOtomatis } from '../materi/utils/qualityInspector';
import { rapikanSemua } from '../materi/utils/aturanSlide';
import { sarankanKonsep } from '../materi/utils/rancangan';
import { barisSlideVisualPrompt, parseKeluaranSlideAI } from '../materi/utils/slideModel';
import { parseTeksCepatSlide } from '../materi/utils/slideParserHtml';
import { CONTOH_JSON_SLIDE, terapkanImporSlide, type ModeImpor } from '../materi/utils/slideImpor';
import { buatPromptKaya, drafDariTeksKaya, kenaliFormatTeks, type DrafKaya } from '../materi/utils/slideKaya';
import { PanduanKaya } from './SlideKayaTools';
import { aiNotice } from '../../lib/aiNotice';
import { muatJalur, type JalurPrompt } from './jalurPrompt';
import { arahKonsep, catatanKonsep, CONTOH_BIASA_BAHASA, CONTOH_BIASA_UMUM, jenisUntukKonsep, NAMA_KONSEP, petunjukKonsep, terapkanKonsep, type KonsepSlide } from '../materi/utils/konsepSlide';
import { PilihKonsepSlide } from './PilihKonsepSlide';
import { JENIS_SOAL, type JenisSoal } from '../materi/utils/soalLatihan';
import { batasiJumlahSoal, hitungJenisSoal, MAKS_SOAL_AI, OPSI_SOAL_AWAL, petunjukSoalAI, pisahSoalAI, terapkanSoalKeSlide, type ModeSoal } from '../materi/utils/soalAI';

const URUTAN_BAGIAN: Bagian[] = ['tujuan', 'apersepsi', 'materi', 'soal'];
const bagianDari = (s: Slide): Bagian | undefined => s.bagian ?? (s.kind === 'soal' ? 'soal' : undefined);
const NAMA_JENIS: Record<string, string> = { ilustrasi: 'ilustrasi', bacaan: 'bacaan', kosakata: 'kosakata', dengar: 'listening', dialog: 'dialog', info: 'catatan', langkah: 'langkah', poin: 'poin', soal: 'soal', jajak: 'jajak pendapat', terbuka: 'jawaban terbuka', curah: 'curah pendapat' };

interface Props {
  slides: Slide[];
  peta?: PetaKonsep;
  onChange: (next: Slide[]) => void;
  /** Dipanggil tepat sebelum slide diganti, agar pemanggil dapat menyimpan titik revisi. */
  sebelumTerapkan?: (label: string) => void;
  /** Ringkasan unit (judul, mapel, kelas, tujuan) yang ikut ke perintah AI. */
  konteksUnit?: string;
  /** True = panel langsung terbuka (dipakai Learning Media Studio setelah guru memilih jalur AI). */
  bukaAwal?: boolean;
  /** Isi awal kolom konteks dari guru (mis. topik yang sudah diketik di layar awal). */
  permintaanAwal?: string;
  /** Dipanggil saat soal AI diterapkan, agar soal yang sama tersimpan ke RPP (Lampiran 1) di Lesson Planner. */
  onSimpanSoalRpp?: (baris: string[], mode: ModeSoal) => void;
  konsep?: KonsepSlide;
  onKonsep?: (k: KonsepSlide) => void;
}

function jadikanSlide(draf: DrafKaya[], bagian: 'apersepsi' | 'materi', awalan: string, peta?: PetaKonsep): Slide[] {
  let terakhir: string | undefined;
  return draf.map((d, i) => {
    const saran = peta?.konsep.length ? sarankanKonsep(d, peta) ?? terakhir ?? peta.konsep[0].id : undefined;
    terakhir = saran;
    return { id: `${awalan}${i}`, bagian, kind: d.kind ?? 'kartu', judul: d.judul, isi: d.isi, ...(saran ? { conceptId: saran } : {}) };
  });
}

const HasilPemeriksa: React.FC<{ temuan: string[] }> = ({ temuan }) => (
  <div data-pemeriksa-impor="1">
    <p className={`text-xs font-semibold ${temuan.length ? 'text-amber-900' : 'text-green-800'}`}>{temuan.length ? `Pemeriksaan otomatis: ${temuan.length} hal perlu ditinjau.` : 'Pemeriksaan otomatis: lolos.'}</p>
    {temuan.length > 0 && <ul className="text-[11px] list-disc pl-5 space-y-0.5 max-h-40 overflow-auto text-amber-900">{temuan.map((t, i) => <li key={i}>{t}</li>)}</ul>}
  </div>
);

/** Impor keluaran AI: periksa dan normalisasi dahulu; kode mentah tidak pernah dijalankan atau ditempel ke HTML. */
export const ImporSlideAIPanel: React.FC<Props> = ({ slides, peta, onChange, sebelumTerapkan, konteksUnit, bukaAwal, permintaanAwal, onSimpanSoalRpp, konsep: konsepTersimpan, onKonsep }) => {
  const konsep = onKonsep ? konsepTersimpan : undefined;
  const [buka, setBuka] = useState(!!bukaAwal); // tertutup bawaan; dibuka editor bila perlu
  const [teks, setTeks] = useState('');
  const [konteksGuru, setKonteksGuru] = useState(permintaanAwal ?? '');
  const [promptSiap, setPromptSiap] = useState('');
  const [mode, setMode] = useState<ModeImpor>('tambah');
  const [diperiksa, setDiperiksa] = useState<ReturnType<typeof parseKeluaranSlideAI> | null>(null);
  const [pesan, setPesan] = useState('');
  const [bentuk, setBentuk] = useState<'sederhana' | 'json'>('sederhana');
  const [kaya, setKaya] = useState<ReturnType<typeof drafDariTeksKaya> | null>(null);
  const [bagianKaya, setBagianKaya] = useState<'apersepsi' | 'materi'>('materi');
  const [modeKaya, setModeKaya] = useState<'tambah' | 'ganti'>('tambah');
  const [soalAktif, setSoalAktif] = useState(true);
  const [jenisSoal, setJenisSoal] = useState<JenisSoal[]>(OPSI_SOAL_AWAL.jenis);
  const [jumlahSoal, setJumlahSoal] = useState(String(OPSI_SOAL_AWAL.jumlah));
  const [soalAI, setSoalAI] = useState<string[]>([]);
  const [temuanSoal, setTemuanSoal] = useState<string[]>([]);
  const [modeSoal, setModeSoal] = useState<ModeSoal>('tambah');
  const ctx = useMemo(() => ({ objectiveIds: peta?.tujuan.map((t) => t.id) ?? [], conceptIds: peta?.konsep.map((k) => k.id) ?? [] }), [peta]);

  const [jalur, setJalur] = useState<JalurPrompt | null>(null);
  useEffect(() => {
    if (!buka || jalur) return;
    let hidup = true;
    void muatJalur().then((j) => { if (hidup && j) setJalur(() => j); });
    return () => { hidup = false; };
  }, [buka, jalur]);
  const terbaca = useMemo(() => (jalur && konteksGuru.trim() ? [...(konsep ? [NAMA_KONSEP[konsep]] : []), ...jalur.ringkas(terapkanKonsep(jalur.baca({ teks: konteksGuru, unit: konteksUnit }), konsep), 'slide')] : []), [jalur, konteksGuru, konteksUnit, konsep]);
  const bentukPakai = konsep === 'kelas' ? 'sederhana' : bentuk;

  const periksa = () => {
    setPesan('');
    const pisah = pisahSoalAI(teks, jenisSoal);
    const temuan = [...pisah.temuan];
    const diminta = batasiJumlahSoal(jumlahSoal);
    if (soalAktif && pisah.sisa.trim() && pisah.soal.length === 0) {
      temuan.unshift('Jawaban AI belum memuat baris [Soal]. Minta AI melengkapi latihan soal, atau matikan pilihan latihan soal.');
    } else if (soalAktif && pisah.soal.length > 0 && pisah.soal.length !== diminta) {
      temuan.push(`AI membuat ${pisah.soal.length} soal, Anda meminta ${diminta} soal.`);
    }
    setSoalAI(pisah.soal);
    setTemuanSoal(temuan);
    if (!pisah.sisa.trim()) {
      setDiperiksa(null); setKaya(null);
      if (pisah.soal.length === 0) setPesan('Belum ada isi yang dapat dibaca. Tempel jawaban lengkap dari AI.');
      return;
    }
    // Tiga bentuk diterima: JSON, teks bertag cepat ([SLIDE] [BACAAN] [VOCAB] ...), dan format teks sederhana ([Kosakata] [Dengar] [Dialog] ...).
    if (kenaliFormatTeks(pisah.sisa) === 'kaya') { setDiperiksa(null); const d = drafDariTeksKaya(pisah.sisa); setKaya({ ...d, draf: rapikanSemua(d.draf), temuan: [...catatanKonsep(konsep, d.jenis), ...d.temuan] }); return; }
    setKaya(null); setDiperiksa(parseTeksCepatSlide(pisah.sisa, ctx));
  };
  const pemeriksa = useMemo(() => {
    const ada = soalAI.length > 0 ? [{ id: 'soal-ai', kind: 'soal' as const, bagian: 'soal' as const, judul: 'Latihan soal', isi: soalAI.join('\n') }] : [];
    if (kaya?.draf.length) return laporanOtomatis([...jadikanSlide(kaya.draf, bagianKaya, 'cek', peta), ...ada], { objectiveIds: ctx.objectiveIds, refleksiOtomatis: true });
    if (diperiksa?.ok && diperiksa.hasil.slides.length) return laporanOtomatis([...terapkanImporSlide([], diperiksa.hasil.slides, 'ganti').slides, ...ada], { objectiveIds: ctx.objectiveIds, refleksiOtomatis: true });
    return null;
  }, [kaya, diperiksa, soalAI, bagianKaya, peta, ctx]);
  const adaSoalLama = slides.some((s) => s.kind === 'soal' || s.bagian === 'soal');
  const konfirmasiSoal = (mode: ModeSoal): boolean =>
    mode !== 'ganti' || !adaSoalLama || soalAI.length === 0 || window.confirm(`Ganti soal latihan yang ada dengan ${soalAI.length} soal dari AI? Titik revisi disimpan lebih dulu.`);
  const sisipSoal = (daftar: Slide[], mode: ModeSoal): { slides: Slide[]; jumlah: number } => {
    if (soalAI.length === 0) return { slides: daftar, jumlah: 0 };
    const r = terapkanSoalKeSlide(daftar, soalAI, mode);
    onSimpanSoalRpp?.(soalAI, mode);
    return r;
  };
  const bersihkanSoal = () => { setSoalAI([]); setTemuanSoal([]); };
  const terapkanSoalSaja = () => {
    if (soalAI.length === 0 || !konfirmasiSoal(modeSoal)) return;
    sebelumTerapkan?.('Sebelum impor soal AI');
    const r = sisipSoal(slides, modeSoal);
    onChange(r.slides);
    setPesan(`Selesai: ${r.jumlah} soal latihan dimuat ke slide Quiz. Buka Pratinjau untuk mencobanya.`);
    bersihkanSoal(); setKaya(null); setDiperiksa(null); setTeks('');
  };
  const terapkanKaya = () => {
    if (kaya && kaya.draf.length === 0 && soalAI.length > 0) { terapkanSoalSaja(); return; }
    if (!kaya || kaya.draf.length === 0) { setPesan('Belum ada slide yang dapat dimuat. Pastikan jawaban AI memuat baris [Slide].'); return; }
    const sama = slides.filter((s) => bagianDari(s) === bagianKaya && s.kind !== 'soal');
    if (modeKaya === 'ganti' && sama.length && !window.confirm(`Ganti ${sama.length} slide bagian ${bagianKaya} dengan ${kaya.draf.length} slide dari AI? Titik revisi disimpan lebih dulu.`)) return;
    if (!konfirmasiSoal(modeSoal)) return;
    sebelumTerapkan?.('Sebelum impor teks sederhana AI');
    const stamp = Date.now().toString(36);
    const baru = jadikanSlide(kaya.draf, bagianKaya, `k${stamp}`, peta);
    let sisa = slides; let pos = 0;
    if (modeKaya === 'ganti' && sama.length) {
      pos = slides.findIndex((s) => bagianDari(s) === bagianKaya && s.kind !== 'soal');
      sisa = slides.filter((s) => !(bagianDari(s) === bagianKaya && s.kind !== 'soal'));
    } else {
      slides.forEach((s, i) => { const b = bagianDari(s); if (b && URUTAN_BAGIAN.indexOf(b) <= URUTAN_BAGIAN.indexOf(bagianKaya)) pos = i + 1; });
    }
    const hasilSoal = sisipSoal([...sisa.slice(0, pos), ...baru, ...sisa.slice(pos)], modeSoal);
    onChange(hasilSoal.slides);
    setPesan(`Selesai: ${baru.length} slide dimuat${hasilSoal.jumlah ? ` dan ${hasilSoal.jumlah} soal latihan` : ''}. Buka Pratinjau untuk melihat dan mencoba tombol suaranya.`);
    bersihkanSoal(); setKaya(null); setTeks('');
  };
  const buatPrompt = async () => {
    const pintar = jalur ?? (await muatJalur());
    const mentah = pintar?.baca({ teks: konteksGuru, unit: konteksUnit });
    const hasil = mentah && terapkanKonsep(mentah, konsep);
    const interaktif = hasil ? hasil.interaktif : konsep !== 'biasa';
    const suara = hasil?.bahasa?.kode ?? 'id-ID';
    const arah = pintar && hasil ? arahKonsep(pintar.arah(hasil, bentukPakai === 'json' ? 'json' : 'slide'), konsep) : '';
    const petunjuk = petunjukKonsep(konsep, interaktif, bentukPakai === 'json');
    const contoh = konsep === 'biasa' && !interaktif ? (suara.startsWith('id') ? CONTOH_BIASA_UMUM : CONTOH_BIASA_BAHASA) : undefined;
    const dasar = bentukPakai === 'sederhana'
      ? buatPromptKaya({ konteksUnit, permintaan: konteksGuru, jenis: jenisUntukKonsep(interaktif, konsep), arah, bahasa: suara, konsep: petunjuk || undefined, contoh })
      : [
      'Buat bahan slide pembelajaran yang langsung siap dibaca dan dikerjakan murid berdasarkan konteks di bawah. Sesuaikan bahasa, contoh, tingkat kesulitan, dan jumlah materi dengan kelas serta waktu yang diberikan.',
      'Jika fitur pencarian web tersedia, cari dan verifikasi fakta dari sumber tepercaya/primer. Cantumkan atribusi ringkas yang benar-benar diperiksa pada source bacaan. Jangan mengarang fakta, kutipan, URL, atau mengaku telah mencari jika pencarian tidak tersedia; tulis hal yang perlu diverifikasi guru pada sourceNotes.',
      'Jangan jadikan semua slide sebagai poin. Bacaan naratif harus berupa paragraf utuh; vocabulary dapat berisi kata, pelafalan dan arti dengan tombol audio; listening berisi latihan menyimak dengan transkrip yang dapat dibuka; gunakan ilustrasi ikon/motion sederhana bila membantu pemahaman. Tulis kepada murid, bukan panduan mengajar guru. Jangan tampilkan frasa seperti "guru menjelaskan", catatan produksi, atau placeholder pada materi murid.',
      ...barisSlideVisualPrompt(),
      'Keluarkan HANYA JSON valid berbentuk {"slides":[...]}. Setiap slide minimal memiliki id, role, title, content. Gunakan content type reading (heading, paragraphs, source), audio (label, text, kind: vocabulary|listening, language, phonetic, meaning), term, bullets/steps seperlunya, question, dan callout. Untuk ilustrasi gunakan visualIntent terstruktur (type, purpose, subject, keyElements, relationships, labels, context, altText). Jangan hasilkan HTML, CSS, JavaScript, URL gambar, atau SVG mentah; aplikasi akan membuat HTML aman setelah JSON diperiksa. Catatan guru hanya boleh berada pada speakerNotes/sourceNotes, bukan isi murid.',
      `KONTEKS GURU:\n${konteksGuru.trim()}`,
      arah,
      petunjuk,
      `ID tujuan/konsep yang tersedia (gunakan hanya jika relevan): ${JSON.stringify(ctx)}`,
    ].filter(Boolean).join('\n\n');
    const blokSoal = soalAktif ? petunjukSoalAI({ jenis: jenisSoal, jumlah: batasiJumlahSoal(jumlahSoal), dengar: hasil?.dengar ? suara : undefined }, bentukPakai === 'json') : '';
    const prompt = [dasar, blokSoal].filter(Boolean).join('\n\n');
    if (!(await aiNotice())) return;
    setPromptSiap(prompt);
    try {
      await navigator.clipboard.writeText(prompt);
      setPesan('Prompt berhasil disalin. Tempelkan ke AI pilihan Anda, lalu tempel hasilnya pada langkah 3.');
    } catch {
      setPesan('Penyalinan otomatis tidak tersedia. Salin prompt yang tampil di bawah secara manual.');
    }
  };
  const salinUlang = async () => {
    if (!(await aiNotice())) return;
    try { await navigator.clipboard.writeText(promptSiap); setPesan('Prompt berhasil disalin.'); }
    catch { setPesan('Salin prompt secara manual dari kotak prompt.'); }
  };
  const terapkan = () => {
    if (!diperiksa?.ok) return;
    const jumlah = diperiksa.hasil.slides.length;
    if (jumlah === 0) { setPesan('Belum ada slide yang dapat dimuat.'); return; }
    if (mode === 'ganti' && !window.confirm(`Ganti seluruh ${slides.length} slide dengan ${jumlah} slide dari AI? Titik revisi disimpan lebih dulu.`)) return;
    const modeSoalPakai: ModeSoal = mode === 'ganti' ? 'ganti' : modeSoal;
    if (!konfirmasiSoal(modeSoalPakai)) return;
    sebelumTerapkan?.('Sebelum impor JSON AI');
    const r = terapkanImporSlide(slides, diperiksa.hasil.slides, mode);
    const hasilSoal = sisipSoal(r.slides, modeSoalPakai);
    onChange(hasilSoal.slides);
    setPesan(`Selesai: ${r.baru} slide baru, ${r.diperbarui} diperbarui${hasilSoal.jumlah ? `, ${hasilSoal.jumlah} soal latihan dimuat` : ''}. Periksa pratinjau HTML murid sebelum membagikan.`);
    bersihkanSoal(); setDiperiksa(null); setTeks('');
  };

  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Buat slide dengan AI dan parser HTML">
      <div className="flex items-center justify-between gap-2">
        <div><h3 className="font-semibold text-sm text-neutral-900">Buat slide dengan AI</h3><p className="text-[11px] text-neutral-600">Konteks → prompt AI → parser aman → HTML siap pratinjau</p></div>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Tutup' : 'Buka'}</button>
      </div>
      {buka && (
        <div className="space-y-3">
          <p className="text-xs text-neutral-700">Cukup ceritakan kegiatan dan cara belajar yang Anda mau. Aplikasi memilih alur, listening, ilustrasi bergerak, dan interaksi yang cocok, lalu menyusun prompt lengkap. HTML atau skrip mentah dari AI tidak dijalankan.</p>
          {onKonsep && <PilihKonsepSlide konsep={konsep} ringkas onPilih={(k) => { onKonsep(k); setPromptSiap(''); }} />}
          <label className="block space-y-1"><span className="text-xs font-semibold">1. Ceritakan kegiatan dan cara belajarnya</span><textarea className="rt-input" style={{ fontSize: 16 }} rows={4} maxLength={4000} value={konteksGuru} onChange={(e) => { const teks = e.target.value; setKonteksGuru(teks); setPromptSiap(''); const n = jalur?.baca({ teks }).nSoal; if (n) setJumlahSoal(String(n)); }} placeholder="Contoh: Bahasa Inggris kelas VII, topik perkenalan diri. Murid masih pemula, belajar berpasangan, 40 menit." /></label>
          {terbaca.length > 0 && <p className="text-xs text-neutral-800 break-words" role="status"><b>Yang akan disusun:</b> {terbaca.join(' · ')}. Kurang cocok? Sebutkan di cerita, misalnya "tanpa listening" atau "pakai problem based learning".</p>}
          <fieldset className="space-y-2 border border-stone-300 rounded-lg p-2.5 bg-white/60 min-w-0">
            <legend className="text-xs font-semibold px-1">Latihan soal di slide (sama dengan Lesson Planner)</legend>
            <label className="text-xs flex items-center gap-1.5"><input type="checkbox" className="w-4 h-4" checked={soalAktif} onChange={(e) => { setSoalAktif(e.target.checked); setPromptSiap(''); }} /> Minta AI membuat latihan soal</label>
            {soalAktif && (
              <>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jenis soal latihan">
                  {JENIS_SOAL.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      aria-pressed={jenisSoal.includes(j.id)}
                      onClick={() => {
                        setJenisSoal((cur) => (cur.includes(j.id) ? (cur.length > 1 ? cur.filter((x) => x !== j.id) : cur) : JENIS_SOAL.map((x) => x.id).filter((id) => id === j.id || cur.includes(id))));
                        setPromptSiap('');
                      }}
                      className={`rt-btn rt-btn-sm ${jenisSoal.includes(j.id) ? 'rt-btn-primary' : ''}`}
                    >
                      {j.label}
                    </button>
                  ))}
                </div>
                <label className="text-xs flex flex-wrap items-center gap-2">
                  <span className="font-semibold">Jumlah soal</span>
                  <input type="number" min={1} max={MAKS_SOAL_AI} inputMode="numeric" className="rt-input" style={{ fontSize: 16, width: '6rem' }} value={jumlahSoal} onChange={(e) => { setJumlahSoal(e.target.value); setPromptSiap(''); }} onBlur={() => setJumlahSoal(String(batasiJumlahSoal(jumlahSoal)))} aria-label="Jumlah soal latihan" />
                </label>
                <p className="text-[11px] text-neutral-600">Pilih satu jenis atau lebih. Soal dari AI masuk ke slide Quiz{onSimpanSoalRpp ? ' dan ke Lampiran 1 RPP' : ''}, dengan format yang sama seperti soal latihan di Lesson Planner.</p>
              </>
            )}
          </fieldset>
          <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label="Bentuk jawaban AI">
            <span className="text-xs font-semibold">Bentuk jawaban AI</span>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="bentuk-ai" checked={bentukPakai === 'sederhana'} onChange={() => { setBentuk('sederhana'); setPromptSiap(''); }} /> Teks sederhana (disarankan)</label>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="bentuk-ai" disabled={konsep === 'kelas'} checked={bentukPakai === 'json'} onChange={() => { setBentuk('json'); setPromptSiap(''); }} /> JSON (lanjutan)</label>
            {konsep === 'kelas' && <span className="text-[11px] text-neutral-600">Interaksi Kelas memakai teks sederhana.</span>}
          </div>
          <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" disabled={!konteksGuru.trim()} onClick={buatPrompt}>2. Siapkan & salin prompt AI</button>
          {promptSiap && <div className="space-y-1"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">Prompt siap ditempel ke AI</span><button type="button" className="rt-btn rt-btn-sm" onClick={salinUlang}>Salin ulang</button></div><textarea className="rt-input font-mono text-[11px]" style={{ fontSize: 13 }} rows={5} readOnly value={promptSiap} aria-label="Prompt AI siap salin" /></div>}
          <PanduanKaya />
          <details className="text-xs"><summary className="cursor-pointer font-semibold">Contoh format teks bertag (parser cepat)</summary><pre className="whitespace-pre-wrap bg-stone-100 p-2 rounded text-[11px]">{'[SLIDE] Sapaan sederhana | role: explanation\n[BACAAN] judul: Baca dialog\nHi, I am Rani. I am a new student.\n\nI live near the school.\n[VOCAB] kata: new | arti: baru | audio: new | bahasa: en-US\n[LISTENING] judul: Dengarkan | audio: Hello, I am Rani.\n[ILUSTRASI] scene: dialog | subjek: Dua murid berkenalan | elemen: Rani, teman'}</pre></details>
          <details className="text-xs"><summary className="cursor-pointer font-semibold">Contoh bentuk JSON yang diterima</summary><pre className="whitespace-pre-wrap break-words bg-stone-100 p-2 rounded text-[11px] max-h-60 overflow-auto">{CONTOH_JSON_SLIDE}</pre></details>
          <label className="block space-y-1"><span className="text-xs font-semibold">3. Tempel hasil AI, lalu periksa</span><textarea className="rt-input font-mono" style={{ fontSize: 16 }} rows={7} maxLength={400000} value={teks} onChange={(e) => { setTeks(e.target.value); setDiperiksa(null); setKaya(null); bersihkanSoal(); }} aria-label="Keluaran JSON atau teks slide dari AI" placeholder={'Tempel jawaban AI: teks sederhana ([Slide], [Kosakata], [Dengar], [Dialog], [Ilustrasi], ...), teks bertag [SLIDE]/[BACAAN]/[VOCAB], atau JSON {"slides":[...]}.'} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" disabled={!teks.trim()} onClick={periksa}>Periksa isi</button>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'tambah'} onChange={() => setMode('tambah')} /> Tambahkan / perbarui slide ber-ID sama</label>
            <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-impor" checked={mode === 'ganti'} onChange={() => setMode('ganti')} /> Ganti semua slide</label>
          </div>
          <p className="text-[11px] text-neutral-600">Parser menerima JSON atau format teks bertag, bukan HTML mentah. Setelah diterapkan, hasilnya menjadi slide HTML yang aman dan bisa dilihat pada pratinjau.</p>
          {kaya && (
            <div className="space-y-1" role="status">
              <p className="text-xs font-semibold">{kaya.draf.length} slide siap dimuat{Object.keys(kaya.jenis).filter((k) => k !== 'slide').length ? ` (${Object.entries(kaya.jenis).filter(([k]) => k !== 'slide').map(([k, n]) => `${n} ${NAMA_JENIS[k] ?? k}`).join(', ')})` : ''}. {kaya.temuan.length} catatan.</p>
              {kaya.draf.length > 0 && <ol className="text-[11px] list-decimal pl-5 max-h-32 overflow-auto">{kaya.draf.map((d, i) => <li key={i}>{d.judul} <span className="text-neutral-500">· {d.isi.split('\n').length} baris</span></li>)}</ol>}
              {kaya.temuan.length > 0 && <ul className="text-[11px] list-disc pl-5 space-y-0.5 max-h-40 overflow-auto text-amber-900">{kaya.temuan.map((t, i) => <li key={i}>{t}</li>)}</ul>}
              {pemeriksa && <HasilPemeriksa temuan={pemeriksa} />}
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs flex items-center gap-1">Masuk ke bagian
                  <select className="rt-input" style={{ fontSize: 14, width: 'auto' }} value={bagianKaya} onChange={(e) => setBagianKaya(e.target.value as 'apersepsi' | 'materi')}><option value="materi">Materi</option><option value="apersepsi">Apersepsi</option></select>
                </label>
                <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-kaya" checked={modeKaya === 'tambah'} onChange={() => setModeKaya('tambah')} /> Tambahkan</label>
                <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-kaya" checked={modeKaya === 'ganti'} onChange={() => setModeKaya('ganti')} /> Ganti slide bagian itu</label>
                <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={terapkanKaya}>4. Terapkan ke slide</button>
              </div>
            </div>
          )}
          {diperiksa && diperiksa.ok === false && <p className="text-xs font-bold text-red-700" role="alert">{diperiksa.alasan}</p>}
          {diperiksa?.ok && (
            <div className="space-y-1" role="status">
              <p className="text-xs font-semibold">{diperiksa.hasil.slides.length} slide siap dimuat. {diperiksa.hasil.temuan.length + diperiksa.hasil.visual.reduce((n, v) => n + v.temuan.length, 0)} catatan perlu ditinjau.</p>
              {(diperiksa.hasil.temuan.length > 0 || diperiksa.hasil.visual.length > 0) && (
                <ul className="text-[11px] list-disc pl-4 space-y-0.5 max-h-40 overflow-auto">
                  {diperiksa.hasil.temuan.map((t, i) => <li key={`t${i}`}>{t.slideId ? `${t.slideId}: ` : ''}{t.pesan}</li>)}
                  {diperiksa.hasil.visual.flatMap((v) => v.temuan.map((t, i) => <li key={`${v.slideId}${i}`}>{v.slideId} (visual): {t.pesan}</li>))}
                </ul>
              )}
              {pemeriksa && <HasilPemeriksa temuan={pemeriksa} />}
              <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={terapkan}>4. Terapkan ke slide</button>
            </div>
          )}
          {(soalAI.length > 0 || temuanSoal.length > 0) && (
            <div className="space-y-1" role="status">
              {soalAI.length > 0 && (
                <p className="text-xs font-semibold">{soalAI.length} soal latihan siap dimuat ({hitungJenisSoal(soalAI).map((j) => `${j.label} ${j.jumlah}`).join(', ')}).</p>
              )}
              {temuanSoal.length > 0 && <ul className="text-[11px] list-disc pl-5 space-y-0.5 max-h-40 overflow-auto text-amber-900">{temuanSoal.map((t, i) => <li key={i}>{t}</li>)}</ul>}
              {soalAI.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-soal" checked={modeSoal === 'tambah'} onChange={() => setModeSoal('tambah')} /> Tambahkan ke soal yang ada</label>
                  <label className="text-xs flex items-center gap-1"><input type="radio" name="mode-soal" checked={modeSoal === 'ganti'} onChange={() => setModeSoal('ganti')} /> Ganti soal yang ada</label>
                  {!kaya && !diperiksa?.ok && <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={terapkanSoalSaja}>4. Terapkan soal ke slide</button>}
                </div>
              )}
              {soalAI.length > 0 && (kaya || diperiksa?.ok) && <p className="text-[11px] text-neutral-600">Soal ikut dimuat saat Anda menekan 4. Terapkan ke slide.</p>}
            </div>
          )}
          {pesan && <p className="text-xs font-semibold text-emerald-800" role="status">{pesan}</p>}
        </div>
      )}
    </section>
  );
};
