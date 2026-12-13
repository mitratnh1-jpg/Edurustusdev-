import React from 'react';
import { adaIsiHtml, sanitasiHtmlLampiran } from '../utils/lampiranHtml';

interface Props {
  /** HTML mentah dari Excel (Kode Embed) atau editor manual; dibersihkan sebelum dipasang. */
  html?: string | null;
  className?: string;
}

/** Cetak HTML lampiran (teks, tabel, tautan, dan gambar termasuk dari Google Drive). Tidak menampilkan apa pun bila kosong. */
export const LampiranHtml: React.FC<Props> = ({ html, className = '' }) => {
  const bersih = React.useMemo(() => (adaIsiHtml(html) ? sanitasiHtmlLampiran(html) : ''), [html]);
  if (!bersih) return null;
  return <div className={`lampiran-html ${className}`} dangerouslySetInnerHTML={{ __html: bersih }} />;
};
