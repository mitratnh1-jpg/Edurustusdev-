import React, { useEffect, useRef } from 'react';

type Tautan = { id: string; url: string; h?: string };
type Opsi = { title: () => string; html: () => Promise<string>; get: () => Tautan | null; set: (v: Tautan | null) => void; text: (u: string) => string };
type Rekap = { title: () => string; ref: () => string; collector: () => string; detail?: (r: { result?: { rows?: { n: string; q: string; a: string; g: string }[] } }) => { q: string; a: string; g?: string }[] };
type Cloud = { share?: (o: Opsi) => HTMLElement; recap?: (o: Rekap) => HTMLElement; api?: (p: string, i?: RequestInit) => Promise<Response>; image?: (f: File) => Promise<string> };

declare global { interface Window { EDU_RUANG?: boolean; EDU_CLOUD?: Cloud } }

const KUNCI = 'edu.pages.slide';
const KOLEKTOR = 'edu.materi.procol';
const CID = /^[a-z0-9]{24}$/;

function baca(): Record<string, Tautan> {
  try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch { return {}; }
}

function kolektor(): string {
  try { const v = localStorage.getItem(KOLEKTOR) || ''; return CID.test(v) ? v : ''; } catch { return ''; }
}

async function pastikanKolektor(app: string): Promise<string> {
  const ada = kolektor();
  const api = window.EDU_CLOUD?.api;
  if (!api) throw new Error('Layanan cloud belum siap. Muat ulang ruang kerja.');
  const r = await api('collectors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ auto: true, app }) });
  const d = await r.json() as { id?: string; detail?: string };
  if (!d.id) { if (ada) return ada; throw new Error(d.detail || 'Pengumpul hasil belum bisa disiapkan.'); }
  if (d.id !== ada) { try { localStorage.setItem(KOLEKTOR, d.id); } catch { return d.id; } }
  return d.id;
}

function sisipkan(html: string, id: string, ref: string, app: string): string {
  if (!html.includes('rutus-materi-submit')) return html;
  const ep = 'https://edu.rutusdev.com/api/edu/q/' + id;
  const pasang = `<script>window.AX_PRO=1;window.AX_EXEC=${JSON.stringify(ep)};window.AX_REF=${JSON.stringify(ref).replace(/</g, '\\u003c')};window.AX_APP=${JSON.stringify(app)};</script>`;
  return html.replace(/<script/i, pasang + '<script').replace('&#128228; Kirim ke Spreadsheet Guru', '&#128228; Kirim ke guru (Rutusdev Edu)');
}

export function gambarPro(): boolean {
  return modePro() && typeof window.EDU_CLOUD?.image === 'function';
}

export async function unggahGambarPro(file: File): Promise<string> {
  const f = window.EDU_CLOUD?.image;
  if (!f) throw new Error('Layanan cloud belum siap. Muat ulang ruang kerja.');
  return f(file);
}

export function modePro(): boolean {
  return typeof window !== 'undefined' && !!window.EDU_RUANG && !!window.EDU_CLOUD?.share;
}

export const TautanMurid: React.FC<{ kunci: string; judul: string; html: () => string; app?: string; rekap?: boolean }> = ({ kunci, judul, html, app, rekap }) => {
  const wadah = useRef<HTMLDivElement>(null);
  const terkini = useRef({ judul, html });
  terkini.current = { judul, html };
  useEffect(() => {
    const el = wadah.current, cloud = window.EDU_CLOUD;
    if (!el || !cloud?.share) return;
    const nama = app || 'lesson-planner';
    const kartu = cloud.share({
      title: () => terkini.current.judul || 'Materi',
      html: async () => {
        const isi = terkini.current.html();
        if (!rekap || !isi.includes('rutus-materi-submit')) return isi;
        return sisipkan(isi, await pastikanKolektor(nama), kunci, nama);
      },
      get: () => baca()[kunci] || null,
      set: (v) => { const m = baca(); if (v) m[kunci] = v; else delete m[kunci]; try { localStorage.setItem(KUNCI, JSON.stringify(m)); } catch { return; } },
      text: (u) => `Halo, silakan buka materi "${terkini.current.judul || 'Materi'}" di tautan ${u} lalu kerjakan sampai selesai.`,
    });
    const isi: HTMLElement[] = [kartu];
    if (rekap && cloud.recap) isi.push(cloud.recap({
      title: () => terkini.current.judul || 'materi',
      ref: () => kunci,
      collector: kolektor,
      detail: (r) => (r.result?.rows || []).map(x => ({ q: x.q, a: x.a, g: x.g })),
    }));
    el.replaceChildren(...isi);
    return () => { el.replaceChildren(); };
  }, [kunci, app, rekap]);
  return <div ref={wadah} />;
};
