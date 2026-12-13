import React from 'react';
import { parseInstruksi } from '../utils/formatInstruksi';

interface FormattedInstructionProps {
  text?: string | null;
  className?: string;
  /** Tebalkan label pendek sebelum titik dua, mis. "Produk Tertulis:" atau "Berkembang:". */
  labelTebal?: boolean;
}

/** Label dianggap label bila pendek, tanpa angka/tanda baca, dan diikuti isi. */
function denganLabel(teks: string, aktif: boolean): React.ReactNode {
  if (!aktif) return teks;
  const m = /^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s/&-]{1,30}?):\s+(\S[\s\S]*)$/.exec(teks);
  if (!m || m[1].trim().split(/\s+/).length > 4) return teks;
  return (
    <>
      <strong className="font-bold text-neutral-950">{m[1].trim()}:</strong> {m[2]}
    </>
  );
}

/**
 * Menampilkan teks instruksi panjang sebagai paragraf + daftar bernomor dengan indentasi menggantung
 * (baris kedua sejajar dengan teks, bukan dengan angka) dan sub-butir bertitik.
 */
export const FormattedInstruction: React.FC<FormattedInstructionProps> = ({ text, className = '', labelTebal = false }) => {
  const blok = parseInstruksi(text);
  if (blok.length === 0) return null;

  return (
    <div className={`space-y-1.5 text-neutral-900 leading-relaxed ${className}`}>
      {blok.map((b, i) => {
        if (b.type === 'p') return <p key={i}>{denganLabel(b.text, labelTebal)}</p>;
        if (b.type === 'ul') {
          return (
            <ul key={i} className="list-disc list-outside pl-6 space-y-0.5">
              {b.items.map((it, j) => (
                <li key={j} className="pl-1">
                  {it}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <ol key={i} className="list-decimal list-outside pl-6 space-y-1.5">
            {b.items.map((it, j) => (
              <li key={j} className="pl-1">
                {denganLabel(it.text, labelTebal)}
                {it.subs.length > 0 && (
                  <ul className="list-disc list-outside pl-5 mt-1 space-y-0.5">
                    {it.subs.map((s, k) => (
                      <li key={k} className="pl-1">
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        );
      })}
    </div>
  );
};
