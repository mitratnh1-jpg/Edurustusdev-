import React, { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';

/** Pratinjau HTML hasil render yang sama dengan ekspor: tampilan desktop (lebar) dan ponsel (±375 px). Iframe disandbox tanpa akses origin. */
export const SlidePratinjauPanel: React.FC<{ html: string }> = ({ html }) => {
  const [buka, setBuka] = useState(false);
  const [mode, setMode] = useState<'desktop' | 'ponsel'>('desktop');
  return (
    <section className="rt-card p-3 space-y-2" aria-label="Pratinjau slide">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm text-neutral-900">Pratinjau desktop dan ponsel</h3>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Tutup' : 'Buka'}</button>
      </div>
      {buka && (
        <>
          <div role="radiogroup" aria-label="Ukuran pratinjau" className="flex gap-2">
            {([['desktop', 'Desktop', Monitor], ['ponsel', 'Ponsel', Smartphone]] as const).map(([k, nama, Ikon]) => (
              <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
                className={`h-9 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold flex items-center gap-1 ${mode === k ? 'bg-[#FEF08A]' : 'bg-white'}`}>
                <Ikon className="w-4 h-4" aria-hidden /> {nama}
              </button>
            ))}
          </div>
          <div className="overflow-auto bg-stone-200 rounded-lg p-2 flex justify-center">
            <iframe
              title={`Pratinjau slide (${mode})`}
              srcDoc={html}
              sandbox="allow-scripts allow-forms"
              style={{ width: mode === 'ponsel' ? 375 : '100%', maxWidth: '100%', height: mode === 'ponsel' ? 640 : 520, border: 0, background: '#fff' }}
            />
          </div>
          <p className="text-[11px] text-neutral-600">Pratinjau memakai HTML yang sama dengan hasil ekspor. Mode layar penuh dan pengiriman nilai tidak berfungsi di pratinjau.</p>
        </>
      )}
    </section>
  );
};
