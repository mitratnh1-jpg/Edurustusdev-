import { useState } from 'react';
import { buatPromptAi, CONTOH_MARKDOWN, parseMateriMarkdown, type RancanganMateri } from '../materiMarkdown';
import type { GameGenre } from '../types';

interface RancangMateriProps {
  genre: GameGenre;
  subject: string;
  className: string;
  onSubject: (v: string) => void;
  onClassName: (v: string) => void;
  onApply: (r: RancanganMateri) => void;
}

export function RancangMateri({ genre, subject, className, onSubject, onClassName, onApply }: RancangMateriProps) {
  const [materi, setMateri] = useState('');
  const [jumlah, setJumlah] = useState(8);
  const [md, setMd] = useState('');
  const [pesan, setPesan] = useState('');
  const [hasil, setHasil] = useState<RancanganMateri | null>(null);

  async function salinPrompt() {
    const teks = buatPromptAi({ materi, subject, className, jumlah, genre });
    try {
      await navigator.clipboard.writeText(teks);
      setPesan('Prompt tersalin. Tempel di ChatGPT, Gemini, atau AI lain, lalu salin jawabannya ke kotak di bawah.');
    } catch {
      setMd(teks);
      setPesan('Papan klip tidak diizinkan. Prompt ditaruh di kotak di bawah; salin manual.');
    }
  }

  function terapkan() {
    const r = parseMateriMarkdown(md);
    setHasil(r);
    if (r.missions.length || r.items.length) {
      onApply(r);
      setPesan(`Diterapkan: ${r.missions.length} soal${r.items.length ? `, ${r.categories.length} kelompok, ${r.items.length} kartu` : ''}. Periksa di bawah lalu Simpan.`);
    } else {
      setPesan('');
    }
  }

  return (
    <section className="gs-card p-5 space-y-4" aria-labelledby="gs-rancang">
      <div>
        <h3 id="gs-rancang" className="text-base font-bold">Rancang cepat dari materi</h3>
        <p className="text-xs text-zinc-600">Isi mata pelajaran, kelas, dan materi. Salin prompt ke AI, tempel jawabannya, lalu terapkan. Bisa juga menulis langsung dengan format Markdown.</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block text-xs font-semibold text-zinc-700 min-w-0">
          Mata pelajaran
          <input className="gs-input mt-1" maxLength={50} value={subject} onChange={e => onSubject(e.target.value)} placeholder="Contoh: IPA" />
        </label>
        <label className="block text-xs font-semibold text-zinc-700 min-w-0">
          Kelas
          <input className="gs-input mt-1" maxLength={30} value={className} onChange={e => onClassName(e.target.value)} placeholder="Contoh: VII-A" />
        </label>
        <label className="block text-xs font-semibold text-zinc-700 min-w-0">
          Jumlah soal
          <select className="gs-input mt-1" value={jumlah} onChange={e => setJumlah(Number(e.target.value))}>
            {[5, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n} soal</option>)}
          </select>
        </label>
      </div>
      <label className="block text-xs font-semibold text-zinc-700">
        Materi
        <textarea className="gs-input mt-1 min-h-[96px]" maxLength={4000} value={materi} onChange={e => setMateri(e.target.value)} placeholder="Tempel ringkasan materi, tujuan pembelajaran, atau poin penting di sini." />
      </label>
      <button type="button" onClick={salinPrompt} className="gs-btn-secondary w-full py-2.5 text-sm">Salin prompt AI</button>
      <label className="block text-xs font-semibold text-zinc-700">
        Jawaban AI atau Markdown buatan sendiri
        <textarea className="gs-input mt-1 min-h-[140px] font-mono text-xs" maxLength={30000} value={md} onChange={e => setMd(e.target.value)} placeholder={'1. Pertanyaan?\n- [x] Jawaban benar\n- [ ] Pilihan lain\n> Pembahasan: ...'} />
      </label>
      <details className="rounded-xl border border-[#e5e0da] bg-white p-3 text-xs">
        <summary className="cursor-pointer font-semibold">Lihat contoh format Markdown</summary>
        <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] text-zinc-700">{CONTOH_MARKDOWN}</pre>
      </details>
      <button type="button" onClick={terapkan} disabled={!md.trim()} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">Terapkan ke game</button>
      {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
      {hasil && hasil.warnings.length > 0 && (
        <ul className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 list-disc pl-6 space-y-0.5">
          {hasil.warnings.slice(0, 8).map(w => <li key={w}>{w}</li>)}
        </ul>
      )}
    </section>
  );
}
