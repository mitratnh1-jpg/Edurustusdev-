import { useEffect, useRef } from 'react';
import { ClipboardPaste, LayoutTemplate, PencilLine, X } from 'lucide-react';

export type JalurEditor = 'manual' | 'prompt' | 'template';

interface MulaiEditorProps {
  judul: string;
  templateKeterangan?: string;
  onPilih: (jalur: JalurEditor) => void;
  onTutup: () => void;
}

const JALUR: { id: JalurEditor; nama: string; ket: string; Ikon: typeof PencilLine }[] = [
  { id: 'manual', nama: 'Edit manual', ket: 'Tulis sendiri soal, kategori, dan kartu di editor.', Ikon: PencilLine },
  { id: 'prompt', nama: 'Isi prompt', ket: 'Salin prompt ke AI pilihan Anda, tempel jawabannya, lalu editor terisi otomatis.', Ikon: ClipboardPaste },
  { id: 'template', nama: 'Pakai template', ket: '', Ikon: LayoutTemplate },
];

export function MulaiEditor({ judul, templateKeterangan, onPilih, onTutup }: MulaiEditorProps) {
  const pertama = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    pertama.current?.focus();
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onTutup(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onTutup]);
  return (
    <div className="gs-scroll-panel fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="gs-mulai-judul">
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="gs-mulai-judul" className="text-lg font-extrabold text-[#080b14] leading-tight break-words">{judul}</h2>
            <p className="text-xs text-zinc-600 mt-1">Pilih cara mengisi materi game.</p>
          </div>
          <button type="button" onClick={onTutup} aria-label="Tutup" className="w-9 h-9 rounded-xl bg-red-600 text-white hover:bg-red-700 inline-flex items-center justify-center shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid gap-2.5">
          {JALUR.filter(j => j.id !== 'template' || templateKeterangan).map(({ id, nama, ket, Ikon }, i) => (
            <button key={id} ref={i === 0 ? pertama : undefined} type="button" onClick={() => onPilih(id)} className="gs-card p-3 text-left hover:border-[#0369a1] transition-colors flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#e0f2fe] text-[#0369a1] inline-flex items-center justify-center shrink-0"><Ikon className="w-4 h-4" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold text-[#080b14]">{nama}</span>
                <span className="block text-xs text-zinc-600 mt-0.5">{id === 'template' ? templateKeterangan : ket}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
