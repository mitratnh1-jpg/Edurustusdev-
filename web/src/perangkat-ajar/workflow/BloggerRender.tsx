import React, { useRef, useState } from 'react';
import { blogger, halaman } from '../materi/utils/bloggerWrap';
import { modePro, TautanMurid } from './TautanMurid';

export const BloggerRender: React.FC<{ kunci?: string; judul?: string }> = ({ kunci, judul }) => {
  const pro = modePro();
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
    <section className="space-y-3 no-print bg-white border border-neutral-200 rounded-xl p-4" aria-label={pro ? 'Render HTML menjadi tautan murid' : 'Render HTML untuk Blogger'}>
      <h3 className="font-semibold text-sm text-neutral-900">{pro ? 'Render HTML materi menjadi tautan murid' : 'Render HTML materi untuk Blogger'}</h3>
      <textarea className="w-full border border-neutral-300 rounded-lg p-3 font-mono text-base" rows={6} value={teks}
        onChange={(e) => { setTeks(e.target.value); setPesan(''); }} placeholder="Tempel kode HTML hasil AI di sini" aria-label="Kode HTML materi" />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${tombol} bg-yellow-400`} disabled={!teks.trim()} onClick={() => setTampil((t) => ({ n: t.n + 1, html: halaman(teks) }))}>Tampilkan</button>
        {!pro && <button type="button" className={tombol} disabled={!teks.trim()} onClick={salin}>Salin HTML untuk Blogger</button>}
      </div>
      <p role="status" className="text-sm text-neutral-700">{pesan}</p>
      {pro && teks.trim() && <TautanMurid kunci={'manual:' + (kunci || 'materi')} judul={judul || 'Materi'} html={() => halaman(teks)} />}
      {tampil.n > 0 && (
        <iframe key={tampil.n} ref={frame} title="Pratinjau materi" src="/tools/pratinjau/" sandbox="allow-scripts" className="w-full h-[60vh] border border-neutral-200 rounded-lg"
          onLoad={() => frame.current?.contentWindow?.postMessage({ html: tampil.html }, '*')} />
      )}
    </section>
  );
};
