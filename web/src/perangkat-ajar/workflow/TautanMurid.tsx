import React, { useEffect, useRef } from 'react';

type Tautan = { id: string; url: string };
type Opsi = { title: () => string; html: () => Promise<string>; get: () => Tautan | null; set: (v: Tautan | null) => void; text: (u: string) => string };
type Cloud = { share?: (o: Opsi) => HTMLElement };

declare global { interface Window { EDU_RUANG?: boolean; EDU_CLOUD?: Cloud } }

const KUNCI = 'edu.pages.slide';

function baca(): Record<string, Tautan> {
  try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch { return {}; }
}

export function modePro(): boolean {
  return typeof window !== 'undefined' && !!window.EDU_RUANG && !!window.EDU_CLOUD?.share;
}

export const TautanMurid: React.FC<{ kunci: string; judul: string; html: () => string }> = ({ kunci, judul, html }) => {
  const wadah = useRef<HTMLDivElement>(null);
  const terkini = useRef({ judul, html });
  terkini.current = { judul, html };
  useEffect(() => {
    const el = wadah.current, share = window.EDU_CLOUD?.share;
    if (!el || !share) return;
    const kartu = share({
      title: () => terkini.current.judul || 'Materi',
      html: () => Promise.resolve(terkini.current.html()),
      get: () => baca()[kunci] || null,
      set: (v) => { const m = baca(); if (v) m[kunci] = v; else delete m[kunci]; try { localStorage.setItem(KUNCI, JSON.stringify(m)); } catch { return; } },
      text: (u) => `Halo, silakan buka materi "${terkini.current.judul || 'Materi'}" di tautan ${u} lalu kerjakan sampai selesai.`,
    });
    el.replaceChildren(kartu);
    return () => { el.replaceChildren(); };
  }, [kunci]);
  return <div ref={wadah} />;
};
