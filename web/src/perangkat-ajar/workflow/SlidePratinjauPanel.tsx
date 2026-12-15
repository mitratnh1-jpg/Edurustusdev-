import React, { useRef, useState } from 'react';
import { KARTU_BIRU } from './slideKartu';
import { Monitor, Smartphone } from 'lucide-react';

/** Pratinjau HTML hasil render yang sama dengan ekspor: tampilan desktop (lebar) dan ponsel (±375 px). Iframe disandbox tanpa akses origin. */
export const SlidePratinjauPanel: React.FC<{ html: string; awalBuka?: boolean }> = ({ html, awalBuka = false }) => {
  const [buka, setBuka] = useState(awalBuka);
  const [mode, setMode] = useState<'desktop' | 'ponsel'>('desktop');
  const frame = useRef<HTMLIFrameElement>(null);
  const versi = useRef({ html, n: 0 });
  if (versi.current.html !== html) versi.current = { html, n: versi.current.n + 1 };
  const terbaru = useRef(html);
  terbaru.current = html;
  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Pratinjau slide">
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
          <div className="overflow-auto bg-stone-200 rounded-lg p-2 flex justify-center min-h-0">
            <iframe
              key={versi.current.n}
              ref={frame}
              title={`Pratinjau slide (${mode})`}
              src="/tools/pratinjau/"
              sandbox="allow-scripts allow-forms"
              allow="fullscreen; clipboard-write"
              allowFullScreen
              style={{ width: mode === 'ponsel' ? 375 : '100%', maxWidth: '100%', height: mode === 'ponsel' ? 640 : 520, border: 0, background: '#fff' }}
              onLoad={() => frame.current?.contentWindow?.postMessage({ html: terbaru.current }, '*')}
            />
          </div>
          <p className="text-[11px] text-neutral-600">Pratinjau memakai HTML dan CSS yang sama dengan hasil ekspor. Mode layar penuh dan pengiriman nilai tidak berfungsi di pratinjau; gambar dan video memerlukan koneksi jika sumbernya dari internet.</p>
        </>
      )}
    </section>
  );
};

/** Pratinjau satu halaman (slide yang sedang diedit). Diperbarui setelah jeda singkat saat mengetik agar tidak berkedip. */
export const SlideHalamanPratinjau: React.FC<{ html: string; nomor: number }> = ({ html, nomor }) => {
  const [mode, setMode] = useState<'desktop' | 'ponsel'>('desktop');
  const [tampil, setTampil] = useState({ html, n: 0 });
  React.useEffect(() => {
    const t = window.setTimeout(() => setTampil((v) => (v.html === html ? v : { html, n: v.n + 1 })), 450);
    return () => window.clearTimeout(t);
  }, [html]);
  const frame = useRef<HTMLIFrameElement>(null);
  const terbaru = useRef(tampil.html);
  terbaru.current = tampil.html;
  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label={`Pratinjau halaman slide ${nomor}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-semibold text-sm text-neutral-900">Pratinjau halaman {nomor}</h3>
        <div role="radiogroup" aria-label="Ukuran pratinjau" className="flex gap-2">
          {([['desktop', 'Desktop', Monitor], ['ponsel', 'Ponsel', Smartphone]] as const).map(([k, nama, Ikon]) => (
            <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
              className={`h-8 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold flex items-center gap-1 ${mode === k ? 'bg-[#FEF08A]' : 'bg-white'}`}>
              <Ikon className="w-4 h-4" aria-hidden /> {nama}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-auto bg-stone-200 rounded-lg p-2 flex justify-center min-h-0">
        <iframe
          key={`${tampil.n}-${mode}`}
          ref={frame}
          title={`Pratinjau halaman ${nomor} (${mode})`}
          src="/tools/pratinjau/"
          sandbox="allow-scripts allow-forms"
          style={{ width: mode === 'ponsel' ? 375 : '100%', maxWidth: '100%', height: mode === 'ponsel' ? 560 : 380, border: 0, background: '#fff' }}
          onLoad={() => frame.current?.contentWindow?.postMessage({ html: terbaru.current }, '*')}
        />
      </div>
      <p className="text-[11px] text-neutral-600">Hanya halaman ini yang ditampilkan, dengan HTML dan gaya yang sama seperti hasil ekspor. Perubahan tampil beberapa saat setelah Anda berhenti mengetik.</p>
    </section>
  );
};
