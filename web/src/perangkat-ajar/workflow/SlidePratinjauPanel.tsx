import React, { useEffect, useRef, useState } from 'react';
import type { Slide } from '../materi/utils/materiHtml';
import { KARTU_BIRU } from './slideKartu';
import { Monitor, Smartphone } from 'lucide-react';

/** Pratinjau HTML hasil render yang sama dengan ekspor: tampilan desktop (lebar) dan ponsel (±375 px). Iframe disandbox tanpa akses origin. */
export const SlidePratinjauPanel: React.FC<{
  html: string;
  awalBuka?: boolean;
  /** Daftar slide + pengaturan kunci untuk murid. Bila tidak diisi, bagian pengaturan kunci tidak tampil. */
  slides?: Slide[];
  onSlides?: (next: Slide[]) => void;
  kunciRefleksi?: boolean;
  onKunciRefleksi?: (v: boolean) => void;
}> = ({ html, awalBuka = false, slides, onSlides, kunciRefleksi = false, onKunciRefleksi }) => {
  const [buka, setBuka] = useState(awalBuka);
  const [mode, setMode] = useState<'desktop' | 'ponsel'>('desktop');
  const frame = useRef<HTMLIFrameElement>(null);
  const versi = useRef({ html, n: 0 });
  if (versi.current.html !== html) versi.current = { html, n: versi.current.n + 1 };
  const terbaru = useRef(html);
  terbaru.current = html;
  // Posisi slide terakhir di pratinjau, supaya mengubah pengaturan kunci tidak melempar guru kembali ke slide pertama.
  const posisi = useRef(0);
  useEffect(() => {
    const dengar = (e: MessageEvent) => {
      const d = e.data as { rutusPos?: unknown } | null;
      if (e.source === frame.current?.contentWindow && d && typeof d.rutusPos === 'number') posisi.current = d.rutusPos;
    };
    window.addEventListener('message', dengar);
    return () => window.removeEventListener('message', dengar);
  }, []);
  const soal = (slides ?? []).map((s, i) => ({ s, i })).filter((x) => x.s.kind === 'soal');
  const setKunci = (daftar: number[], v: boolean) => {
    if (!slides || !onSlides) return;
    onSlides(slides.map((s, i) => (daftar.includes(i) ? { ...s, kunci: v || undefined } : s)));
  };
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
              onLoad={() => frame.current?.contentWindow?.postMessage({ html: posisi.current > 0 ? terbaru.current.replace('"p":1}', `"p":1,"m":${posisi.current}}`) : terbaru.current }, '*')}
            />
          </div>
          <p className="text-[11px] text-neutral-600">Pratinjau guru: Anda bebas berpindah slide tanpa mengisi nama dan tanpa terkunci. Murid tetap dikunci pada slide bertanda gembok sampai semua isiannya terisi. Tombol Kirim nilai di sini hanya menampilkan nilai dan ekspresi, tidak mengirim ke siapa pun. Gambar dan video memerlukan koneksi jika sumbernya dari internet.</p>
          {slides && onSlides && (
            <fieldset className="border-2 border-stone-900 rounded-lg bg-white p-3 space-y-2">
              <legend className="px-1 text-sm font-semibold text-neutral-900">Kunci slide untuk murid</legend>
              <p className="text-xs text-neutral-700">Centang slide yang harus diisi murid dulu sebelum bisa lanjut ke slide berikutnya. Guru tidak terkena kunci. Pengaturan tersimpan bersama slide dan ikut ke HTML murid.</p>
              <div className="flex gap-2 flex-wrap">
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => { setKunci(soal.map((x) => x.i), true); onKunciRefleksi?.(true); }}>Kunci semua soal dan refleksi</button>
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => { setKunci(soal.map((x) => x.i), false); onKunciRefleksi?.(false); }}>Buka semua kunci</button>
              </div>
              <ul className="space-y-1">
                {soal.map(({ s, i }) => (
                  <li key={i}>
                    <label className="flex items-start gap-2 text-sm text-neutral-900 cursor-pointer">
                      <input type="checkbox" className="mt-1" checked={!!s.kunci} onChange={(e) => setKunci([i], e.target.checked)} />
                      <span>Slide {i + 2}: {s.judul || 'Soal latihan'}</span>
                    </label>
                  </li>
                ))}
                {onKunciRefleksi && (
                  <li>
                    <label className="flex items-start gap-2 text-sm text-neutral-900 cursor-pointer">
                      <input type="checkbox" className="mt-1" checked={kunciRefleksi} onChange={(e) => onKunciRefleksi(e.target.checked)} />
                      <span>Slide Refleksi Belajar</span>
                    </label>
                  </li>
                )}
              </ul>
              {soal.length === 0 && <p className="text-xs text-neutral-600">Belum ada slide soal. Slide materi biasa tidak punya isian, jadi tidak perlu dikunci.</p>}
            </fieldset>
          )}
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
