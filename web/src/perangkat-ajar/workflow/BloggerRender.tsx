import React, { useRef, useState } from 'react';

// Footer sama dengan HTML kuis (.qs-foot)
const FOOTER = `<style>.qs-foot{display:flex;flex-wrap:wrap;gap:.5rem 1.2rem;align-items:center;justify-content:center;max-width:52rem;margin:1.5rem auto .6rem;padding:1rem;border-radius:14px;background:#080B14}.qs-foot img{height:24px;max-width:100%}.qs-foot a{color:#fff;font:600 .85rem ui-monospace,monospace;padding:.5rem 0}</style><footer class="qs-foot"><img src="https://edu.rutusdev.com/logo-rutusdev-edu-dark.png" alt="Rutusdev Edu"><a href="https://rutusdev.com" target="_blank" rel="noopener">&lt;/&gt; developed by @hndx07</a><a href="https://edu.rutusdev.com/donasi/" target="_blank" rel="noopener">&#9825; Donasi</a></footer>`;

function halaman(input: string): string {
  const s = input.trim().replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/, '');
  if (/<\/body>/i.test(s)) return s.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => FOOTER + '</body>');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${s}${FOOTER}</body></html>`;
}

function blogger(html: string): string {
  const a = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\r?\n|\r/g, '&#10;');
  return `<div><iframe title="Materi interaktif" style="width:100%;height:85vh;border:0" allow="clipboard-write; fullscreen" srcdoc="${a}"></iframe></div>`;
}

export const BloggerRender: React.FC = () => {
  const [teks, setTeks] = useState('');
  const [tampil, setTampil] = useState({ n: 0, html: '' });
  const [pesan, setPesan] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const tombol = 'min-h-11 px-4 rounded-full font-semibold text-sm border border-neutral-300 disabled:opacity-50';

  const salin = () => {
    navigator.clipboard.writeText(blogger(halaman(teks))).then(
      () => setPesan('Tersalin. Di Blogger pilih Tampilan HTML, tempel, lalu Publikasikan.'),
      () => setPesan('Gagal menyalin. Izinkan akses papan klip, lalu coba lagi.'),
    );
  };

  return (
    <section className="space-y-3 no-print bg-white border border-neutral-200 rounded-xl p-4" aria-label="Render HTML untuk Blogger">
      <h3 className="font-semibold text-sm text-neutral-900">Render HTML materi untuk Blogger</h3>
      <textarea className="w-full border border-neutral-300 rounded-lg p-3 font-mono text-base" rows={6} value={teks}
        onChange={(e) => { setTeks(e.target.value); setPesan(''); }} placeholder="Tempel kode HTML hasil AI di sini" aria-label="Kode HTML materi" />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${tombol} bg-yellow-400`} disabled={!teks.trim()} onClick={() => setTampil((t) => ({ n: t.n + 1, html: halaman(teks) }))}>Tampilkan</button>
        <button type="button" className={tombol} disabled={!teks.trim()} onClick={salin}>Salin HTML untuk Blogger</button>
      </div>
      <p role="status" className="text-sm text-neutral-700">{pesan}</p>
      {tampil.n > 0 && (
        <iframe key={tampil.n} ref={frame} title="Pratinjau materi" src="/tools/pratinjau/" sandbox="allow-scripts" className="w-full h-[75vh] border border-neutral-200 rounded-lg"
          onLoad={() => frame.current?.contentWindow?.postMessage({ html: tampil.html }, '*')} />
      )}
    </section>
  );
};
