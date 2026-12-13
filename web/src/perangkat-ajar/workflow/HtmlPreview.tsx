import React, { useRef } from 'react';

interface HtmlPreviewProps {
  html: string;
  title?: string;
  className?: string;
}

/**
 * Pratinjau HTML mandiri lewat halaman /tools/pratinjau/ (terisolasi + CSP longgar khusus halaman itu).
 * Jangan memakai iframe srcDoc: srcDoc mewarisi CSP situs (style-src 'self'), sehingga CSS dan JS inline
 * milik materi diblokir dan hasilnya tampil sebagai teks polos tanpa gaya.
 * Halaman pratinjau menulis ulang dokumennya sekali, jadi iframe dipasang ulang (key) setiap HTML berubah.
 */
export const HtmlPreview: React.FC<HtmlPreviewProps> = ({ html, title = 'Pratinjau materi', className }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const versi = useRef({ html, n: 0 });
  if (versi.current.html !== html) versi.current = { html, n: versi.current.n + 1 };
  const terbaru = useRef(html);
  terbaru.current = html;

  return (
    <iframe
      key={versi.current.n}
      ref={frame}
      title={title}
      src="/tools/pratinjau/"
      sandbox="allow-scripts"
      allow="fullscreen; clipboard-write"
      allowFullScreen
      className={className ?? 'w-full h-[70vh] border border-[#e5e0da] rounded-lg bg-white'}
      onLoad={() => frame.current?.contentWindow?.postMessage({ html: terbaru.current }, '*')}
    />
  );
};
