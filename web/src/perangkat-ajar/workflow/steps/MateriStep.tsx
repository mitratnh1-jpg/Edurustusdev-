import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import type { PromptFormData } from '../../materi/types';
import { generatePromptInduk } from '../../materi/utils/promptGenerator';
import { PresetSelector } from '../../materi/components/PresetSelector';
import { SectionIdentitas } from '../../materi/components/SectionIdentitas';
import { SectionKelasAlur } from '../../materi/components/SectionKelasAlur';
import { SectionAktivitas } from '../../materi/components/SectionAktivitas';
import { SectionAsesmenOutput } from '../../materi/components/SectionAsesmenOutput';
import { SectionVisualCatatan } from '../../materi/components/SectionVisualCatatan';
import { PromptPreviewPanel } from '../../materi/components/PromptPreviewPanel';
import { UnitPicker, UnitStatusLegend } from '../UnitPicker';
import { LinkPanel } from '../LinkPanel';
import { BloggerGuide } from '../BloggerGuide';
import { BloggerRender } from '../BloggerRender';
import { StepHero } from './StepHero';
import { StepNav } from '../StepNav';
import { readLinks } from '../bridge';
import type { Workspace } from '../useWorkspace';
import type { WorkflowUnit } from '../types';

/** Ringkasan ATP unit aktif: sumber isian otomatis form di bawahnya. */
const AtpSummary: React.FC<{ unit: WorkflowUnit; onReset: () => void }> = ({ unit, onReset }) => {
  const cp = unit.atpItems[0]?.capaianPembelajaran;
  return (
    <section className="rt-card no-print">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-sm text-neutral-900">
          Dasar dari ATP — Unit {unit.nomor}: {unit.judul}
        </span>
        <span className="text-[11px] font-mono font-bold bg-amber-100 border border-black rounded px-2 py-0.5">
          {unit.jp || 'JP belum diisi'}
          {unit.elemen ? ` · ${unit.elemen}` : ''}
        </span>
      </div>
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
                <span className="font-mono font-black bg-white border border-black rounded px-1.5 py-0.5 mr-2">
                  {a.kodeTp}
                </span>
                {a.tujuanPembelajaran}
                {a.alurTujuanPembelajaran && (
                  <p className="mt-1 text-neutral-600">
                    <span className="font-bold">Alur: </span>
                    {a.alurTujuanPembelajaran}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="italic text-neutral-500">Belum ada butir ATP untuk unit ini.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <p className="text-[11px] text-neutral-600 flex-1 min-w-[12rem]">
            Form di bawah terisi otomatis dari data ini. Anda bebas mengubahnya; perubahan tersimpan per unit.
          </p>
          <button
            type="button"
            onClick={onReset}
            className="rt-btn rt-btn-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Isi ulang dari ATP
          </button>
        </div>
      </div>
    </section>
  );
};

/** Urutan langkah kecil di dalam Langkah 3, dari kiri ke kanan; yang terakhir adalah prompt siap salin. */
const SUB_LANGKAH = [
  { judul: 'Identitas & Tujuan', bagian: 'Bagian 1–2' },
  { judul: 'Kelas & Alur', bagian: 'Bagian 3–4' },
  { judul: 'Aktivitas & Media', bagian: 'Bagian 5' },
  { judul: 'Asesmen & Keluaran', bagian: 'Bagian 6–7' },
  { judul: 'Gaya & Catatan', bagian: 'Bagian 8–9' },
  { judul: 'Prompt untuk Claude ai', bagian: 'Siap salin' },
] as const;

const SubStepper: React.FC<{ aktif: number; onPilih: (i: number) => void }> = ({ aktif, onPilih }) => (
  <nav aria-label="Langkah pengisian materi" className="no-print">
    <ol className="flex items-stretch gap-2 overflow-x-auto pb-1">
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
    </ol>
  </nav>
);

export const MateriStep: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const { activeUnit, materiForm } = ws;

  const [sub, setSub] = useState(0);
  const wizardTop = useRef<HTMLDivElement>(null);
  const terakhir = SUB_LANGKAH.length - 1;

  const [copied, setCopied] = useState(false);
  const [includeSectionsBCD, setIncludeSectionsBCD] = useState(true);
  const [cleanUnusedLines, setCleanUnusedLines] = useState(false);

  const generatedPrompt = useMemo(
    () => (materiForm ? generatePromptInduk(materiForm, { includeSectionsBCD, cleanUnusedLines }) : ''),
    [materiForm, includeSectionsBCD, cleanUnusedLines]
  );

  if (!activeUnit || !materiForm) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="rt-card p-6 text-center space-y-3">
          <h2 className="font-display font-black text-xl">Belum ada unit materi</h2>
          <p className="text-sm text-neutral-700">
            Isi data di Langkah 1 agar unit materi tersedia. Langkah ini opsional dan boleh dilewati.
          </p>
          <button
            type="button"
            onClick={() => ws.goToStep('atp')}
            className="rt-btn rt-btn-primary"
          >
            <ArrowLeft className="w-4 h-4" />
            Ke Langkah 1: ATP
          </button>
        </div>
      </main>
    );
  }

  const handleFieldChange = <K extends keyof PromptFormData>(field: K, value: PromptFormData[K]) => {
    ws.updateMateriForm({ [field]: value } as Partial<PromptFormData>);
  };

  const goSub = (i: number) => {
    setSub(Math.min(Math.max(i, 0), terakhir));
    window.requestAnimationFrame(() => wizardTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      ws.showNotification('Prompt Induk berhasil disalin ke clipboard!');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      ws.showNotification('⚠️ Gagal menyalin otomatis. Pilih teks di panel prompt lalu salin manual.');
    }
  };

  const handleDownloadPrompt = () => {
    const mapel = (materiForm.mataPelajaran || 'MATERI').replace(/[^\p{L}\p{N}]+/gu, '-');
    const filename = `PROMPT-SLIDE-U${activeUnit.nomor}-${mapel}-${Date.now()}.md`;
    const blob = new Blob([generatedPrompt], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    ws.showNotification(`File ${filename} berhasil diunduh!`);
  };

  // Tautan tersimpan ikut menjadi bagian kunci agar panel tautan selalu sinkron dengan RPP
  const links = readLinks(activeUnit.modul);
  const linkPanelKey = [
    activeUnit.key,
    links.tautanMateri,
    links.embedMateri,
    links.tautanLkpd,
    links.embedLkpd,
  ].join('|');

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-6 w-full space-y-5">
        <StepHero langkah="Langkah 3 dari 4 · Materi (opsional)" judul="Buat prompt slide materi untuk setiap unit">
          Langkah ini opsional, untuk guru yang ingin bereksperimen memakai blog sebagai media pembelajaran. Pilih unit,
          isi lima bagian dengan tombol Berikutnya, salin prompt ke Claude ai (claude.ai), lalu tempel tautan hasilnya di panel “Hubungkan hasil materi ke RPP”. Tanpa langkah ini,
          RPP tetap lengkap dan bisa dicetak.
        </StepHero>

        <BloggerGuide />
        <BloggerRender />

        {/* Pemilih unit */}
        <section className="space-y-2 no-print" aria-label="Pilih unit">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm text-neutral-900">Pilih unit materi</h3>
            <UnitStatusLegend />
          </div>
          <UnitPicker
            units={ws.units}
            materi={ws.materi}
            activeIndex={activeUnit.index}
            onSelect={(i) => ws.openUnit(i)}
          />
        </section>

        <AtpSummary unit={activeUnit} onReset={ws.resetMateriUnit} />

        {/* Wizard: satu bagian per layar, dari kiri ke kanan, diakhiri prompt siap salin ke Claude ai */}
        <div ref={wizardTop} className="scroll-mt-20 space-y-4 max-w-4xl mx-auto w-full">
          <SubStepper aktif={sub} onPilih={goSub} />

          {sub === 0 && (
            <>
              <PresetSelector
                currentData={materiForm}
                onSelectPreset={ws.applyMateriPreset}
              />
              <SectionIdentitas
                data={materiForm}
                onChange={handleFieldChange}
              />
            </>
          )}
          {sub === 1 && <SectionKelasAlur data={materiForm} onChange={handleFieldChange} />}
          {sub === 2 && <SectionAktivitas data={materiForm} onChange={handleFieldChange} />}
          {sub === 3 && <SectionAsesmenOutput data={materiForm} onChange={handleFieldChange} />}
          {sub === 4 && <SectionVisualCatatan data={materiForm} onChange={handleFieldChange} />}

          {sub === terakhir && (
            <>
              <section className="rt-card-sand p-4 space-y-2 no-print">
                <h3 className="font-semibold text-sm text-neutral-900">Prompt siap salin ke Claude ai</h3>
                <ol className="list-decimal pl-5 space-y-1 text-xs text-neutral-800 leading-relaxed">
                  <li>Klik <b>Salin Prompt</b> di bawah.</li>
                  <li>
                    Buka <b>Claude ai</b> (claude.ai), tempel prompt di kolom chat, lalu kirim.
                  </li>
                  <li>
                    Salin blok hasilnya, terbitkan di Blogger (panduan di atas), lalu tempel tautannya di panel
                    “Hubungkan hasil materi ke RPP”.
                  </li>
                </ol>
              </section>

              <PromptPreviewPanel
                promptText={generatedPrompt}
                onCopy={handleCopyPrompt}
                copied={copied}
                onDownload={handleDownloadPrompt}
                includeSectionsBCD={includeSectionsBCD}
                onToggleBCD={setIncludeSectionsBCD}
                cleanUnusedLines={cleanUnusedLines}
                onToggleCleanLines={setCleanUnusedLines}
              />

              {/* Keluaran langkah ini → RPP */}
              <LinkPanel
                key={linkPanelKey}
                unit={activeUnit}
                onSave={ws.saveMateriLinks}
              />
            </>
          )}

          {/* Navigasi kiri → kanan untuk tiap bagian */}
          <div className="flex flex-wrap items-center gap-2 pt-1 no-print">
            {sub > 0 ? (
              <button type="button" onClick={() => goSub(sub - 1)} className="rt-btn">
                <ArrowLeft className="w-4 h-4" />
                Sebelumnya
              </button>
            ) : (
              <span />
            )}
            <span className="flex-1 text-center text-[11px] text-neutral-600 min-w-[6rem]">
              {sub + 1} dari {SUB_LANGKAH.length} · {SUB_LANGKAH[sub].judul}
            </span>
            {sub < terakhir ? (
              <button type="button" onClick={() => goSub(sub + 1)} className="rt-btn rt-btn-primary">
                Berikutnya: {SUB_LANGKAH[sub + 1].judul}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleCopyPrompt} className="rt-btn rt-btn-primary">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Prompt tersalin' : 'Salin Prompt'}
                </button>
                <a
                  href="https://claude.ai/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rt-btn"
                >
                  Buka Claude ai
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </div>
      </main>

      <StepNav
        hint="Opsional: isi bagian demi bagian, salin prompt ke Claude ai, terbitkan hasilnya, lalu tempel tautannya. Anda bisa lanjut kapan saja."
        backLabel="Kembali ke RPP"
        onBack={() => ws.goToStep('rpp')}
        nextLabel="Lanjut ke Preview & Cetak"
        onNext={() => ws.goToStep('cetak')}
      />

    </div>
  );
};
