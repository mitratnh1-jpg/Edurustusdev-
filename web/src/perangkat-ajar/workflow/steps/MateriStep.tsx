import React, { useMemo, useRef, useState } from 'react';
import { GulirPanah } from '../GulirPanah';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Code2, Copy, Download, ExternalLink, FileCode2, RotateCcw } from 'lucide-react';
import type { PromptFormData } from '../../materi/types';
import { generatePromptInduk } from '../../materi/utils/promptGenerator';
import { PresetSelector } from '../../materi/components/PresetSelector';
import { SectionIdentitas } from '../../materi/components/SectionIdentitas';
import { SectionKelasAlur } from '../../materi/components/SectionKelasAlur';
import { SectionPetaKonsep } from '../../materi/components/SectionPetaKonsep';
import { petaDari, sinkronSlideIds, validasiRancangan } from '../../materi/utils/rancangan';
import { SectionAktivitas } from '../../materi/components/SectionAktivitas';
import { SectionAsesmenOutput } from '../../materi/components/SectionAsesmenOutput';
import { SectionVisualCatatan } from '../../materi/components/SectionVisualCatatan';
import { PromptPreviewPanel } from '../../materi/components/PromptPreviewPanel';
import { UnitPicker } from '../UnitPicker';
import { BloggerGuide } from '../BloggerGuide';
import { BloggerRender } from '../BloggerRender';
import { modePro } from '../TautanMurid';
import { FloatingSheet } from '../FloatingSheet';
import { buildMateriHtml, buildSlides, DECK_AWAL, jumlahSlideHtml, slideTersimpanValid, type DeckOpsi, type Slide } from '../../materi/utils/materiHtml';
import { adaJalurKirim, kirimDariQuiz } from '../../materi/utils/kirimHasil';
import { KirimNilaiPanel } from '../KirimNilaiPanel';
import { SlideEditor } from '../SlideEditor';
import { migrasiDenganBackup } from '../../materi/utils/slideRiwayat';
import { Wave3Tools } from '../../materi/components/Wave3Tools';
import { ContextAlignmentPanel } from '../../materi/components/ContextAlignmentPanel';
import { buildMateriAppsScript, normalizeScriptUrl } from '../../materi/utils/appsScript';
import { blogger } from '../../materi/utils/bloggerWrap';
import { StepHero } from './StepHero';
import { StepNav } from '../StepNav';
import type { Workspace } from '../useWorkspace';
import type { WorkflowUnit } from '../types';
import { loadStored, saveStored } from '../../rpp/utils/persistence';
import { aiNotice } from '../../../lib/aiNotice';
import { barisSoal } from '../../materi/utils/soalLatihan';

/** Ringkasan ATP unit aktif. Tertutup: hanya keterangan yang tampak. */
const AtpSummary: React.FC<{ unit: WorkflowUnit; onReset: () => void }> = ({ unit, onReset }) => {
  const cp = unit.atpItems[0]?.capaianPembelajaran;
  return (
    <details className="rt-card no-print group">
      <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-3 min-h-12">
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-sm text-neutral-900">
            Dasar dari ATP — Unit {unit.nomor}: {unit.judul}
          </span>
          <span className="block text-xs text-neutral-600">
            {unit.jp || 'JP belum diisi'}
            {unit.elemen ? ` · ${unit.elemen}` : ''} · {unit.atpItems.length} tujuan pembelajaran
          </span>
        </span>
        <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-4 pb-4 space-y-3 text-xs text-neutral-800">
        {cp && (
          <p>
            <span className="font-black">Capaian Pembelajaran: </span>
            {cp}
          </p>
        )}
        {unit.atpItems.length > 0 ? (
          <ul className="space-y-2">
            {unit.atpItems.map((a) => (
              <li key={a.id} className="border border-[#e5e0da] rounded-lg p-2.5 bg-[#fcfbfa]">
                <span className="font-mono font-black bg-white border border-black rounded px-1.5 py-0.5 mr-2">{a.kodeTp}</span>
                {a.tujuanPembelajaran}
              </li>
            ))}
          </ul>
        ) : (
          <p className="italic text-neutral-500">Belum ada butir ATP untuk unit ini.</p>
        )}
        <button type="button" onClick={onReset} className="rt-btn rt-btn-sm rt-btn-danger">
          <RotateCcw className="w-3.5 h-3.5" />
          Isi ulang form AI dari ATP
        </button>
      </div>
    </details>
  );
};

/** Kartu lipat generik: tertutup hanya menampilkan judul dan keterangan. */
const Lipat: React.FC<{ judul: string; ket: string; children: React.ReactNode }> = ({ judul, ket, children }) => (
  <details className="rt-card-sand no-print group">
    <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-3 min-h-12">
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-sm text-neutral-900">{judul}</span>
        <span className="block text-xs text-neutral-600">{ket}</span>
      </span>
      <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
    </summary>
    <div className="px-4 pb-4 text-[13px] text-neutral-800 leading-relaxed space-y-2">{children}</div>
  </details>
);

/** Urutan langkah kecil di dalam Langkah 3, dari kiri ke kanan; yang terakhir adalah prompt siap salin. */
const SUB_LANGKAH = [
  { judul: 'Identitas & Tujuan', bagian: 'Bagian 1–2' },
  { judul: 'Kelas & Alur', bagian: 'Bagian 3–4' },
  { judul: 'Peta Konsep', bagian: 'Rancangan & validasi' },
  { judul: 'Aktivitas & Media', bagian: 'Bagian 5' },
  { judul: 'Asesmen & Keluaran', bagian: 'Bagian 6–7' },
  { judul: 'Gaya & Catatan', bagian: 'Bagian 8–9' },
  { judul: 'Prompt untuk AI', bagian: 'Siap salin' },
  { judul: 'Render Blogger', bagian: 'Tempel hasil AI' },
] as const;

const SubStepper: React.FC<{ aktif: number; onPilih: (i: number) => void }> = ({ aktif, onPilih }) => (
  <nav aria-label="Langkah pengisian materi" className="no-print">
    <GulirPanah tag="ol" label="langkah" className="flex items-stretch gap-2 pb-1">
      {SUB_LANGKAH.map((item, i) => {
        const selesai = i < aktif;
        const sekarang = i === aktif;
        return (
          <li key={item.judul} className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPilih(i)}
              aria-current={sekarang ? 'step' : undefined}
              className={`flex items-center gap-2 text-left px-3 py-2 rounded-lg border-2 transition-colors ${
                sekarang
                  ? 'bg-[#FEF08A] border-stone-900 shadow-[2px_2px_0px_#000]'
                  : selesai
                    ? 'bg-emerald-50 border-emerald-700 hover:bg-emerald-100'
                    : 'bg-white border-stone-300 hover:bg-stone-50'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[11px] font-black shrink-0 ${
                  selesai ? 'bg-emerald-600 border-emerald-800 text-white' : 'bg-white border-stone-900 text-stone-900'
                }`}
              >
                {selesai ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </span>
              <span className="leading-tight">
                <span className="block text-xs font-bold text-stone-900">{item.judul}</span>
                <span className="block text-[10px] text-stone-600">{item.bagian}</span>
              </span>
            </button>
            {i < SUB_LANGKAH.length - 1 && <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" aria-hidden />}
          </li>
        );
      })}
    </GulirPanah>
  </nav>
);

export const MateriStep: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const { activeUnit, materiForm } = ws;

  // Lembar AI mengambang (opsi manual)
  const [aiOpen, setAiOpen] = useState(false);
  const [sub, setSub] = useState(0);
  const [modeStudio, setModeStudio] = useState<'cepat' | 'mendalam'>(() => loadStored<'cepat' | 'mendalam'>('materi-mode') || 'cepat');
  const sheetTop = useRef<HTMLDivElement>(null);
  const terakhir = SUB_LANGKAH.length - 1;

  const [copied, setCopied] = useState(false);
  const [includeSectionsBCD, setIncludeSectionsBCD] = useState(true);
  const [cleanUnusedLines, setCleanUnusedLines] = useState(false);

  // HTML otomatis

  const generatedPrompt = useMemo(
    () => (materiForm ? generatePromptInduk(materiForm, { includeSectionsBCD, cleanUnusedLines }) : ''),
    [materiForm, includeSectionsBCD, cleanUnusedLines]
  );

  // Slide yang disunting guru, per unit (tersimpan di peramban). Tanpa suntingan = slide otomatis dari Excel.
  const [slideEdit, setSlideEdit] = useState<Record<string, Slide[]>>(() => {
    try {
      const saved = loadStored<Record<string, Slide[]>>('slides');
      if (saved) return migrasiDenganBackup(saved);
      try { const legacy = JSON.parse(localStorage.getItem('rt_slides_v1') || '{}') || {}; const savedLegacy = saveStored('slides', legacy); if (savedLegacy.ok) localStorage.removeItem('rt_slides_v1'); return legacy; } catch { return {}; }
    } catch {
      return {};
    }
  });
  const pro = modePro();
  const [slideOpen, setSlideOpen] = useState(false);

  // Gaya tampilan dan logo tambahan: satu pengaturan untuk semua unit (tersimpan di peramban)
  const [deckOpsi, setDeckOpsi] = useState<DeckOpsi>(() => {
    try {
      const saved = loadStored<Partial<DeckOpsi>>('deck');
      if (saved) return { ...DECK_AWAL, ...saved };
      try { const legacy = JSON.parse(localStorage.getItem('rt_deck_v1') || '{}') || {}; const savedLegacy = saveStored('deck', legacy); if (savedLegacy.ok) localStorage.removeItem('rt_deck_v1'); return { ...DECK_AWAL, ...legacy }; } catch { return DECK_AWAL; }
    } catch {
      return DECK_AWAL;
    }
  });
  const simpanDeckOpsi = (next: DeckOpsi) => {
    setDeckOpsi(next);
    try {
      saveStored('deck', next);
    } catch {
      /* penyimpanan diblokir: pengaturan berlaku selama halaman terbuka */
    }
  };
  const simpanSlide = (key: string, next: Slide[] | null) =>
    setSlideEdit((prev) => {
      const out = { ...prev };
      if (next) out[key] = next;
      else delete out[key];
      try {
        saveStored('slides', out);
      } catch {
        /* penyimpanan penuh/diblokir: suntingan tetap berlaku selama halaman terbuka */
      }
      return out;
    });

  const slidesOf = (u: WorkflowUnit): Slide[] => slideTersimpanValid(slideEdit[u.key]) ?? buildSlides(u);
  const slidesAktif = useMemo(
    () => (activeUnit ? slideTersimpanValid(slideEdit[activeUnit.key]) ?? buildSlides(activeUnit) : []),
    [activeUnit, slideEdit]
  );
  // Peta konsep unit aktif: dasar keterkaitan slide, label konsep di HTML, dan validasi kualitas
  const petaAktif = useMemo(() => (materiForm ? petaDari(materiForm) : undefined), [materiForm]);
  const judulKonsep = useMemo(() => {
    const out: Record<string, string> = {};
    petaAktif?.konsep.forEach((k) => {
      if (k.judul.trim()) out[k.id] = k.judul.trim();
    });
    return out;
  }, [petaAktif]);
  const mutuRancangan = useMemo(
    () => (materiForm && petaAktif && petaAktif.konsep.length > 0 ? validasiRancangan(materiForm, slidesAktif) : null),
    [materiForm, petaAktif, slidesAktif]
  );

  // Jalur kumpul nilai (WhatsApp grup/guru, email) dari pengaturan kuis; berlaku untuk semua unit
  const kirim = useMemo(() => kirimDariQuiz(materiForm?.quizSettings, ws.identity.namaGuru), [materiForm?.quizSettings, ws.identity.namaGuru]);
  const htmlUnit = useMemo(
    () => (activeUnit ? buildMateriHtml(activeUnit, ws.identity, slidesAktif, kirim, deckOpsi, judulKonsep) : ''),
    [activeUnit, ws.identity, slidesAktif, kirim, deckOpsi, judulKonsep]
  );

  // Pratinjau guru: navigasi bebas (tanpa kunci), nilai tidak dikirim; hanya dibangun saat panel slide terbuka.
  const htmlGuru = useMemo(
    () => (activeUnit && slideOpen ? buildMateriHtml(activeUnit, ws.identity, slidesAktif, kirim, deckOpsi, judulKonsep, false, true) : ''),
    [activeUnit, slideOpen, ws.identity, slidesAktif, kirim, deckOpsi, judulKonsep]
  );

  if (!activeUnit || !materiForm) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="rt-card p-6 text-center space-y-3">
          <h2 className="font-display font-black text-xl">Belum ada unit materi</h2>
          <p className="text-sm text-neutral-700">
            Isi data di Langkah 1 (unggah Excel) agar HTML materi tersedia. Langkah ini opsional dan boleh dilewati.
          </p>
          <button type="button" onClick={() => ws.goToStep('atp')} className="rt-btn rt-btn-primary">
            <ArrowLeft className="w-4 h-4" />
            Ke Langkah 1: ATP
          </button>
        </div>
      </main>
    );
  }

  const ubahModeStudio = (mode: 'cepat' | 'mendalam') => { setModeStudio(mode); saveStored('materi-mode', mode); };

  const handleFieldChange = <K extends keyof PromptFormData>(field: K, value: PromptFormData[K]) => {
    ws.updateMateriForm({ [field]: value } as Partial<PromptFormData>);
  };

  const goSub = (i: number) => {
    setSub(Math.min(Math.max(i, 0), terakhir));
    window.requestAnimationFrame(() => sheetTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const salin = async (teks: string, pesan: string) => {
    try {
      await navigator.clipboard.writeText(teks);
      ws.showNotification(pesan);
      return true;
    } catch {
      ws.showNotification('⚠️ Gagal menyalin otomatis. Izinkan akses papan klip lalu coba lagi.');
      return false;
    }
  };

  const unduh = (nama: string, mime: string, isi: string) => {
    const url = URL.createObjectURL(new Blob([isi], { type: `${mime};charset=utf-8` }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nama;
    a.click();
    URL.revokeObjectURL(url);
    ws.showNotification(`File ${nama} berhasil diunduh!`);
  };

  const namaBerkas = (activeUnit.judul || 'materi').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40);

  /** Peta id konsep ke judul untuk unit mana pun, diambil dari isian tersimpan unit itu. */
  const judulKonsepUnit = (u: WorkflowUnit): Record<string, string> => {
    if (u.key === activeUnit.key) return judulKonsep;
    const out: Record<string, string> = {};
    petaDari({ petaKonsep: ws.materi.units[u.key]?.form?.petaKonsep }).konsep.forEach((k) => {
      if (k.judul.trim()) out[k.id] = k.judul.trim();
    });
    return out;
  };

  const skripSemuaUnit = () =>
    buildMateriAppsScript(
      ws.units.map((u) => ({ nomor: u.nomor, judul: u.judul, html: buildMateriHtml(u, ws.identity, slidesOf(u), kirim, deckOpsi, judulKonsepUnit(u)) }))
    );

  const handleCopyPrompt = async () => {
    if (!(await aiNotice())) return;
    if (await salin(generatedPrompt, 'Prompt Induk berhasil disalin ke clipboard!')) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadPrompt = () => {
    const mapel = (materiForm.mataPelajaran || 'MATERI').replace(/[^\p{L}\p{N}]+/gu, '-');
    unduh(`PROMPT-SLIDE-U${activeUnit.nomor}-${mapel}-${Date.now()}.md`, 'text/markdown', generatedPrompt);
  };

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-6 w-full space-y-4">
        <StepHero langkah="Langkah 3 dari 4 · Materi (opsional)" judul={pro ? 'Slide materi siap dibagikan untuk setiap unit' : 'HTML materi siap salin untuk setiap unit'}>
          {pro
            ? 'Setelah Excel diunggah, deck slide materi tiap unit sudah tersedia. Buka editor slide untuk mengatur isi, lalu bagikan tautan murid. Murid wajib mengisi nama dan kelas, lalu materi tampil layar penuh.'
            : 'Setelah Excel diunggah, deck slide materi tiap unit sudah tersedia. Pilih Instan untuk langsung menyalin ke Blogger, atau Manual untuk merancang sendiri lewat prompt AI. Murid wajib mengisi nama dan kelas, lalu materi tampil layar penuh.'}
        </StepHero>

        {/* Pemilih unit */}
        <section className="space-y-2 no-print" aria-label="Pilih unit">
          <h3 className="font-semibold text-sm text-neutral-900">Pilih unit materi</h3>
          <UnitPicker units={ws.units} activeIndex={activeUnit.index} onSelect={(i) => ws.openUnit(i)} />
        </section>

        <AtpSummary unit={activeUnit} onReset={ws.resetMateriUnit} />

        {/* Utama: HTML otomatis */}
        <section className="rt-card overflow-hidden no-print" aria-labelledby={pro ? undefined : 'html-otomatis'} aria-label={pro ? `Slide materi Unit ${activeUnit.nomor}` : undefined}>
          {!pro && <div className="bg-[#080B14] text-white px-4 py-3 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5 text-[#38BDF8]" />
            </span>
            <div className="min-w-0">
              <h3 id="html-otomatis" className="font-semibold text-base leading-tight">
                HTML materi — Unit {activeUnit.nomor}
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">{activeUnit.judul} · sudah termasuk footer Rutusdev Edu</p>
            </div>
          </div>}
          <div className="p-4 space-y-3">
            {/* Dua pilihan utama: editor ekspor dan prompt AI manual */}
            <div className={`grid grid-cols-1 gap-2${pro ? '' : ' lg:grid-cols-2'}`}>
              <button
                type="button"
                className="rt-btn rt-btn-primary justify-start text-left !items-start min-w-0 whitespace-normal"
                onClick={() => setSlideOpen(true)}
              >
                <span className="min-w-0 break-words leading-snug">
                  <span className="block font-bold">{pro ? 'Buka editor slide' : 'Atur slide & ekspor HTML'}</span>
                  <span className="block text-[11px] font-normal opacity-90">{pro ? 'Atur isi, pratinjau, lalu buat tautan murid dengan QR.' : 'Atur isi, pratinjau, salin otomatis ke Blogger, atau unduh HTML.'}</span>
                </span>
              </button>
              {!pro && <button
                type="button"
                className="rt-btn rt-btn-dark justify-start text-left !items-start min-w-0 whitespace-normal"
                onClick={() => setAiOpen(true)}
              >
                <span className="min-w-0 break-words leading-snug">
                  <span className="block font-bold">Manual: AI prompt</span>
                  <span className="block text-[11px] font-normal opacity-90">Rancang dan revisi HTML materi secara manual dengan prompt AI.</span>
                </span>
              </button>}
            </div>
            <div className="rounded-lg border border-[#b9d8ec] bg-[#f3f9fd] px-3 py-2 text-[11px] text-neutral-700 leading-relaxed">
              {pro ? (
                <>
                  <strong className="text-neutral-900">Cara membagikan ke murid:</strong>
                  <ol className="list-decimal pl-4 mt-1 space-y-0.5">
                    <li>Buka editor slide, atur isi, dan periksa pratinjau.</li>
                    <li>Tekan <b>Bagikan</b>, lalu pilih <b>Interaksi Kelas</b> (murid mengikuti guru dengan kode) atau <b>Slide biasa</b> (murid membuka tautan sendiri; nilainya masuk ke Ruang pengumpulan).</li>
                  </ol>
                </>
              ) : (
                <>
                  <strong className="text-neutral-900">Dua jalur menerbitkan ke Blogger:</strong>
                  <ol className="list-decimal pl-4 mt-1 space-y-0.5">
                    <li><b>Instan:</b> buka Atur slide & ekspor HTML, periksa pratinjau, lalu salin otomatis ke Blogger.</li>
                    <li><b>Manual:</b> buka Manual: AI prompt, salin prompt, minta AI membuat HTML, lalu tempel hasilnya ke Blogger.</li>
                  </ol>
                </>
              )}
            </div>
            <p className="text-[11px] text-neutral-600">
              Isi {pro ? 'slide' : 'HTML'} materi: tujuan pembelajaran, apersepsi/pemantik, materi lampiran, quiz/soal, dan refleksi sebelum Kirim Hasil ({jumlahSlideHtml(slidesAktif)} slide, termasuk{' '}
              {slidesAktif.filter((x) => x.kind === 'soal').reduce((n, x) => n + x.isi.split('\n').filter(Boolean).length, 0)} soal). Isi kolom Apersepsi dan Pemantik, Materi Lampiran, dan Soal Latihan di Excel, atau sunting di Langkah 2.
            </p>
            {mutuRancangan ? (
              <p className="text-[11px] text-neutral-700 border border-[#e5e0da] rounded-lg px-2.5 py-2 bg-[#fcfbfa]">
                <b>Kualitas rancangan: {mutuRancangan.skor}/100.</b>{' '}
                {mutuRancangan.rekomendasi.length > 0
                  ? (pro ? `${mutuRancangan.rekomendasi.length} saran perbaikan tersedia.` : `${mutuRancangan.rekomendasi.length} saran perbaikan tersedia. Buka Manual, langkah Peta Konsep, untuk melihat rinciannya.`)
                  : 'Semua indikator terpenuhi.'}
              </p>
            ) : pro ? null : (
              <p className="text-[11px] text-neutral-600">
                Untuk materi yang lebih spesifik dan terukur, susun peta konsep di jalur Manual (langkah Peta Konsep). Slide lalu dapat dikaitkan ke tiap konsep lewat Atur slide.
              </p>
            )}
          </div>
        </section>

        {!pro && <BloggerGuide />}
      </main>

      <StepNav
        hint={pro ? 'Opsional: bagikan slide materi ke murid. Anda bisa lanjut kapan saja.' : 'Opsional: salin HTML materi lalu terbitkan. Anda bisa lanjut kapan saja.'}
        backLabel="Kembali ke RPP"
        onBack={() => ws.goToStep('rpp')}
        nextLabel="Lanjut ke Preview & Cetak"
        onNext={() => ws.goToStep('cetak')}
      />

      {/* Lembar mengambang: atur slide manual */}
      <FloatingSheet
        open={slideOpen}
        onClose={() => setSlideOpen(false)}
        title="Atur slide materi"
        subtitle={`Unit ${activeUnit.nomor}: ${activeUnit.judul} · ${jumlahSlideHtml(slidesAktif)} slide`}
        fullscreen
        footer={
          <div className="flex justify-end">
            <button type="button" className="rt-btn rt-btn-primary" onClick={() => setSlideOpen(false)}>
              Selesai
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="edu-pro text-xs rounded-lg border border-[#b9d8ec] bg-[#f3f9fd] px-3 py-2"><b>PRO:</b> murid menekan <b>Kirim ke guru</b> di slide terakhir, lalu nilainya masuk ke rekap cloud. Rekap ada di Atur slide → Bagikan → Slide biasa, dan di Akun → Ruang pengumpulan. WhatsApp dan email di bawah opsional.</p>
          <div className="edu-free">
          <Lipat
            judul="Kumpulkan nilai lewat WhatsApp atau email"
            ket={
              adaJalurKirim(kirim)
                ? `Aktif: ${[kirim.grup && 'grup WhatsApp', kirim.wa && 'WhatsApp guru', kirim.email && 'email guru'].filter(Boolean).join(', ')}. Muncul di slide Kirim Hasil.`
                : 'Tanpa Apps Script. Isi grup WhatsApp, nomor, atau email agar murid bisa mengirim hasil latihan.'
            }
          >
            <KirimNilaiPanel q={materiForm.quizSettings} onChange={(patch) => ws.updateMateriForm({ quizSettings: { ...materiForm.quizSettings, ...patch } })} />
          </Lipat>
          </div>
          <div className="edu-free">
          <Lipat
            judul="Otomatis lewat Google Apps Script"
            ket={kirim.skrip ? 'Tautan aktif: nilai murid masuk ke Google Spreadsheet Anda.' : 'Nilai masuk otomatis ke Google Spreadsheet, dan tiap unit punya halaman sendiri.'}
          >
            <ol className="list-decimal pl-5 space-y-1 text-xs">
              <li>Tekan <b>Salin skrip</b> (memuat {ws.units.length} unit).</li>
              <li>Buka script.google.com → <b>Proyek baru</b>. Hapus isinya, tempel, lalu <b>Simpan</b>.</li>
              <li>Pilih fungsi <b>siapkan</b> → <b>Jalankan</b> → izinkan akses. Tautan spreadsheet muncul di log.</li>
              <li><b>Terapkan → Deployment baru → Aplikasi web</b>. Jalankan sebagai <b>Saya</b>, akses <b>Siapa saja</b>.</li>
              <li>Salin URL berakhiran <b>/exec</b>, tempel di kolom di bawah.</li>
              <li>Bila memakai Blogger, salin ulang HTML materi setelah tautan ditempel.</li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rt-btn rt-btn-primary" onClick={() => salin(skripSemuaUnit(), 'Skrip Apps Script tersalin. Tempel di editor Apps Script.')}>
                <Code2 className="w-4 h-4" />
                Salin skrip
              </button>
              <button type="button" className="rt-btn" onClick={() => unduh('Code.gs', 'text/plain', skripSemuaUnit())}>
                <Download className="w-4 h-4" />
                Unduh Code.gs
              </button>
            </div>
            <label className="block text-xs font-semibold">
              Tautan aplikasi web (/exec)
              <input
                type="url"
                inputMode="url"
                placeholder="https://script.google.com/macros/s/…/exec"
                value={materiForm.quizSettings.appScriptUrl || ''}
                onChange={(e) => ws.updateMateriForm({ quizSettings: { ...materiForm.quizSettings, appScriptUrl: e.target.value } })}
                className="mt-1 w-full border border-stone-300 rounded-lg px-3 py-2 bg-white font-normal"
              />
            </label>
            {!!materiForm.quizSettings.appScriptUrl?.trim() && (
              <p className={`text-xs ${kirim.skrip ? 'text-emerald-800' : 'text-red-700'}`} role="status">
                {kirim.skrip
                  ? '✓ Tautan sudah masuk ke HTML slide semua unit.'
                  : normalizeScriptUrl(materiForm.quizSettings.appScriptUrl)
                    ? 'Itu tautan uji (/dev). Pakai URL deployment yang berakhiran /exec.'
                    : 'Tautan belum benar. Salin URL aplikasi web yang berakhiran /exec.'}
              </p>
            )}
            {kirim.skrip && (
              <button type="button" className="rt-btn" onClick={() => salin(`${kirim.skrip}?u=${activeUnit.nomor}`, `Tautan halaman Unit ${activeUnit.nomor} tersalin.`)}>
                Salin tautan halaman Unit {activeUnit.nomor}
              </button>
            )}
          </Lipat>
          </div>
        </div>
        <SlideEditor
          slides={slidesAktif}
          peta={petaAktif}
          onChange={(next) => {
            simpanSlide(activeUnit.key, next);
            if (petaAktif && petaAktif.konsep.length > 0) {
              const sinkron = sinkronSlideIds(petaAktif, next);
              if (sinkron !== petaAktif) ws.updateMateriForm({ petaKonsep: sinkron });
            }
          }}
          onReset={() => simpanSlide(activeUnit.key, null)}
          opsi={deckOpsi}
          onOpsi={simpanDeckOpsi}
          logoIdentitas={/^https:\/\//.test(ws.identity.logoSekolah || '')}
          htmlPratinjau={slideOpen ? htmlGuru : undefined}
          bangunHtmlSlide={(s) => buildMateriHtml(activeUnit, ws.identity, [s], kirim, deckOpsi, judulKonsep, true)}
          onCopyBlogger={() => salin(blogger(htmlUnit, activeUnit.judul), 'HTML untuk Blogger tersalin. Tempel di Tampilan HTML, lalu Terbitkan.')}
          onDownloadHtml={() => unduh(`materi-u${activeUnit.nomor}-${namaBerkas}.html`, 'text/html', htmlUnit)}
          htmlBagikan={() => htmlUnit}
          appBagikan="lesson-planner"
          kunciUnit={activeUnit.key}
          judulUnit={activeUnit.judul}
          onSimpanSoalRpp={(baris, mode) =>
            ws.saveSoalLatihan(activeUnit.index, (mode === 'ganti' ? baris : [...barisSoal(activeUnit.modul.rppFormat.soalLatihan), ...baris]).join('\n'))
          }
          konteksAI={[
            `Topik/unit: ${activeUnit.judul}`,
            ws.identity.mataPelajaran && `Mata pelajaran: ${ws.identity.mataPelajaran}`,
            (ws.identity.kelas || ws.identity.fase) && `Kelas/fase: ${[ws.identity.kelas, ws.identity.fase && `Fase ${ws.identity.fase}`].filter(Boolean).join(', ')}`,
            activeUnit.atpItems.length > 0 && `Tujuan pembelajaran:\n${activeUnit.atpItems.slice(0, 4).map((a) => `- ${a.tujuanPembelajaran}`).join('\n')}`,
          ].filter(Boolean).join('\n')}
        />
        {/* Studio Praktik & Tindak Lanjut: diletakkan paling bawah, setelah pengaturan slide */}
        <div className="mt-3">
          <Wave3Tools key={activeUnit.key} unitKey={activeUnit.key} unitJudul={activeUnit.judul} tpRpp={activeUnit.atpItems.map((a) => a.tujuanPembelajaran)} data={materiForm} slides={slidesAktif} jenjang={materiForm.jenjangKelasFase} onRestore={(snapshot) => ws.updateMateriForm(snapshot)} />
        </div>
      </FloatingSheet>

      {/* Lembar mengambang: formulir AI manual */}
      <FloatingSheet
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="Buat materi manual dengan AI"
        subtitle={`Unit ${activeUnit.nomor}: ${activeUnit.judul}`}
        fullscreen
        footer={
          modeStudio === 'cepat' ? (
            <div className="flex justify-end">
              <button type="button" onClick={handleCopyPrompt} className="rt-btn rt-btn-primary">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Tersalin' : 'Salin prompt'}
              </button>
            </div>
          ) : (
          <div className="flex items-center gap-2">
            {sub > 0 ? (
              <button type="button" onClick={() => goSub(sub - 1)} className="rt-btn" aria-label="Sebelumnya">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>
            ) : (
              <span />
            )}
            <span className="flex-1 text-center text-[11px] text-neutral-600 min-w-0 truncate">
              {sub + 1} dari {SUB_LANGKAH.length} · {SUB_LANGKAH[sub].judul}
            </span>
            {sub === terakhir - 1 ? (
              <>
                <button type="button" onClick={handleCopyPrompt} className="rt-btn rt-btn-primary">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Tersalin' : 'Salin'}
                </button>
                <button type="button" onClick={() => goSub(sub + 1)} className="rt-btn" aria-label="Berikutnya">
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : sub < terakhir ? (
              <button type="button" onClick={() => goSub(sub + 1)} className="rt-btn rt-btn-primary">
                <span className="hidden sm:inline">Berikutnya</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={() => setAiOpen(false)} className="rt-btn rt-btn-primary">
                Selesai
              </button>
            )}
          </div>
          )
        }
      >
        <div ref={sheetTop} className="scroll-mt-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-stone-900 bg-[#FAF7F2] p-3">
            <div>
              <p className="text-sm font-black text-stone-900">Cara merancang materi</p>
              <p className="text-xs text-stone-600">Pilihan ini hanya mengubah tampilan kerja, bukan menghapus data.</p>
            </div>
            <div className="flex gap-2" role="group" aria-label="Mode perancangan">
              <button type="button" onClick={() => ubahModeStudio('cepat')} aria-pressed={modeStudio === 'cepat'}
                className={`rounded-lg border-2 border-stone-900 px-3 py-2 text-xs font-bold ${modeStudio === 'cepat' ? 'bg-[#FEF08A] shadow-[2px_2px_0px_#000]' : 'bg-white'}`}>Mode Cepat</button>
              <button type="button" onClick={() => ubahModeStudio('mendalam')} aria-pressed={modeStudio === 'mendalam'}
                className={`rounded-lg border-2 border-stone-900 px-3 py-2 text-xs font-bold ${modeStudio === 'mendalam' ? 'bg-[#FEF08A] shadow-[2px_2px_0px_#000]' : 'bg-white'}`}>Mode Mendalam</button>
            </div>
          </div>

          {modeStudio === 'cepat' ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-stone-300 bg-white p-3">
                <p className="text-xs text-stone-600">Mulai dari data inti. Isian ATP/Excel tetap menjadi dasar dan dapat disempurnakan kapan saja.</p>
              </div>
              <PresetSelector currentData={materiForm} onSelectPreset={ws.applyMateriPreset} />
              <SectionIdentitas data={materiForm} onChange={handleFieldChange} />
              <ContextAlignmentPanel data={materiForm} onChange={handleFieldChange} />
              <PromptPreviewPanel
                embedded
                promptText={generatedPrompt}
                onCopy={handleCopyPrompt}
                copied={copied}
                onDownload={handleDownloadPrompt}
                includeSectionsBCD={includeSectionsBCD}
                onToggleBCD={setIncludeSectionsBCD}
                cleanUnusedLines={cleanUnusedLines}
                onToggleCleanLines={setCleanUnusedLines}
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rt-btn rt-btn-primary" onClick={() => ubahModeStudio('mendalam')}>Atur lebih detail <ArrowRight className="w-4 h-4" /></button>
                <button type="button" className="rt-btn" onClick={() => setAiOpen(false)}>Selesai</button>
              </div>
            </div>
          ) : (
          <>
          <SubStepper aktif={sub} onPilih={goSub} />

          <div className="overflow-hidden rounded-xl" aria-live="polite">
            <div
              className="flex items-start transition-transform duration-300 ease-out"
              style={{ width: `${SUB_LANGKAH.length * 100}%`, transform: `translateX(-${sub * (100 / SUB_LANGKAH.length)}%)` }}
            >
              {SUB_LANGKAH.map((_, i) => (
                <section key={i} className="w-full shrink-0 space-y-4" style={{ width: `${100 / SUB_LANGKAH.length}%` }} aria-hidden={sub !== i}>
                  {i === 0 && (
                    <>
                      <PresetSelector currentData={materiForm} onSelectPreset={ws.applyMateriPreset} />
                      <SectionIdentitas data={materiForm} onChange={handleFieldChange} />
                    </>
                  )}
                  {i === 1 && <><SectionKelasAlur data={materiForm} onChange={handleFieldChange} /><ContextAlignmentPanel data={materiForm} onChange={handleFieldChange} /></>}
                  {i === 2 && <SectionPetaKonsep data={materiForm} onChange={handleFieldChange} slides={slidesAktif} />}
                  {i === 3 && <SectionAktivitas data={materiForm} onChange={handleFieldChange} />}
                  {i === 4 && <SectionAsesmenOutput data={materiForm} onChange={handleFieldChange} />}
                  {i === 5 && <SectionVisualCatatan data={materiForm} onChange={handleFieldChange} />}
                  {i === terakhir - 1 && (
                    <>
                      <p className="text-xs text-neutral-700 leading-relaxed">
                        Salin prompt, tempel ke AI pilihan Anda (mis. Claude ai), lalu lanjut ke langkah terakhir untuk merender hasilnya.
                      </p>
                      <PromptPreviewPanel
                        embedded
                        promptText={generatedPrompt}
                        onCopy={handleCopyPrompt}
                        copied={copied}
                        onDownload={handleDownloadPrompt}
                        includeSectionsBCD={includeSectionsBCD}
                        onToggleBCD={setIncludeSectionsBCD}
                        cleanUnusedLines={cleanUnusedLines}
                        onToggleCleanLines={setCleanUnusedLines}
                      />
                      <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" className="rt-btn">
                        Buka Claude ai
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </>
                  )}
                  {i === terakhir && <BloggerRender kunci={activeUnit.key} judul={activeUnit.judul} />}
                </section>
              ))}
            </div>
          </div>
          </>
          )}
        </div>
      </FloatingSheet>
    </div>
  );
};
