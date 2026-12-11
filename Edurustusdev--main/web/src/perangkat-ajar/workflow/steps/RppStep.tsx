import React from 'react';
import { ExternalLink, Link2, PencilLine, Sparkles } from 'lucide-react';
import { UnitPicker, UnitStatusLegend } from '../UnitPicker';
import { MediaLampiranPanel } from '../MediaLampiranPanel';
import { StepNav } from '../StepNav';
import { StepHero } from './StepHero';
import { isMateriLinked, readLinks } from '../bridge';
import type { Workspace } from '../useWorkspace';

/** Langkah 2: lengkapi RPP dan lampiran unit terpilih. Pratinjau dan cetak ada di Langkah 4. */
export const RppStep: React.FC<{ ws: Workspace }> = ({ ws }) => {
  const unit = ws.activeUnit;

  if (!unit) {
    return (
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="rt-card p-6 text-center space-y-3">
          <h2 className="font-semibold text-xl">Belum ada unit RPP</h2>
          <p className="text-sm text-neutral-600">Isi identitas dan unggah Excel ATP dan RPP di Langkah 1 terlebih dahulu.</p>
          <button type="button" onClick={() => ws.goToStep('atp')} className="rt-btn rt-btn-primary">
            Ke Langkah 1: ATP
          </button>
        </div>
      </main>
    );
  }

  const linked = isMateriLinked(unit.modul);
  const links = readLinks(unit.modul);

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-5 space-y-5">
        <StepHero langkah="Langkah 2 dari 4 · RPP" judul="Lengkapi RPP dan lampiran">
          Pilih unit, sunting isi RPP, lalu tambahkan gambar atau thumbnail video untuk lampiran. Materi (Langkah 3)
          bersifat opsional; dokumen akhir diperiksa dan dicetak di Langkah 4.
        </StepHero>

        <section className="space-y-2 no-print" aria-label="Pilih unit">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm text-neutral-900">Pilih unit</h3>
            <UnitStatusLegend />
          </div>
          <UnitPicker units={ws.units} materi={ws.materi} activeIndex={ws.safeModulIndex} onSelect={(i) => ws.openUnit(i)} />
        </section>

        <div className="grid gap-4 md:grid-cols-2 no-print">
          {/* Isi RPP */}
          <section className="rt-card p-4 flex flex-col gap-3" aria-labelledby="isi-rpp">
            <div>
              <span className="rt-label">Unit {unit.nomor}</span>
              <h3 id="isi-rpp" className="font-semibold text-lg text-neutral-900 leading-tight">{unit.judul}</h3>
              <p className="text-sm text-neutral-600 mt-1">
                Sunting desain pembelajaran, sintaks, eksplorasi, dan asesmen RPP unit ini.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 mt-auto">
              <button type="button" onClick={() => ws.handleOpenRppEditor('sintaks')} className="rt-btn rt-btn-dark">
                <PencilLine className="w-4 h-4 text-[#38BDF8]" />
                Buka editor RPP
              </button>
              <button type="button" onClick={() => ws.setIsAiRefineModalOpen(true)} className="rt-btn">
                <Sparkles className="w-4 h-4 text-[#0369A1]" />
                Perkaya dengan AI
              </button>
            </div>
          </section>

          {/* Status materi (Lampiran 1-2) */}
          <section className="rt-card-sand p-4 flex flex-col gap-3" aria-labelledby="status-materi">
            <div>
              <span className="rt-label">Lampiran 1 &amp; 2</span>
              <h3 id="status-materi" className="font-semibold text-lg text-neutral-900 leading-tight">
                {linked ? 'Materi sudah terhubung' : 'Materi (opsional) belum dibuat'}
              </h3>
              <p className="text-sm text-neutral-600 mt-1 break-words">
                {linked && links.tautanMateri ? (
                  <a
                    href={links.tautanMateri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0369A1] underline font-mono text-xs break-all"
                  >
                    {links.tautanMateri}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  'Opsional: bila Anda memakai blog sebagai media pembelajaran, tautan materi dan LKPD diisi di Langkah 3. Tanpa itu, RPP tetap bisa dicetak.'
                )}
              </p>
            </div>
            <div className="mt-auto">
              <button type="button" onClick={() => ws.openUnit(unit.index, 'materi')} className="rt-btn">
                <Link2 className="w-4 h-4 text-[#0369A1]" />
                {linked ? 'Ubah tautan di Langkah 3' : 'Buat materi di Langkah 3 (opsional)'}
              </button>
            </div>
          </section>
        </div>

        <MediaLampiranPanel key={unit.key + unit.index} unit={unit} onSave={ws.saveLampiranMedia} />
      </main>

      <StepNav
        hint="Pastikan RPP dan media lampiran sudah sesuai. Materi (blog) opsional dan boleh dilewati."
        backLabel="Kembali ke ATP"
        onBack={() => ws.goToStep('atp')}
        altLabel="Lewati Materi, langsung cetak"
        onAlt={() => ws.goToStep('cetak')}
        nextLabel="Lanjut ke Materi (opsional)"
        onNext={() => ws.goToStep('materi')}
      />
    </div>
  );
};
