import { useEffect, useState } from 'react';
import { Lightbulb, Timer, Volume2, VolumeX } from 'lucide-react';
import { aturanAktif, batasWaktuSoal } from '../aturanGuru';
import { getProgressiveHints } from '../masteryEngine';
import type { Mission } from '../types';

const bisaBicara = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

export function BantuSoal({ misi, terjawab, tanpaWaktu = false }: { misi: Mission; terjawab: boolean; tanpaWaktu?: boolean }) {
  const aturan = aturanAktif();
  const batas = tanpaWaktu ? 0 : batasWaktuSoal();
  const [sisa, setSisa] = useState(batas);
  const [membaca, setMembaca] = useState(false);

  useEffect(() => {
    setSisa(batas);
    setMembaca(false);
    return () => {
      if (bisaBicara()) window.speechSynthesis.cancel();
    };
  }, [misi.id, batas]);

  useEffect(() => {
    if (!batas || terjawab) return;
    const t = window.setInterval(() => setSisa(s => (document.hidden ? s : Math.max(0, s - 1))), 1000);
    return () => window.clearInterval(t);
  }, [misi.id, batas, terjawab]);

  function bacakan() {
    if (membaca) {
      window.speechSynthesis.cancel();
      setMembaca(false);
      return;
    }
    const teks = [misi.prompt, ...misi.options.map((o, i) => `Pilihan ${i + 1}. ${o}`)].join('. ');
    const ucap = new SpeechSynthesisUtterance(teks);
    ucap.lang = 'id-ID';
    ucap.rate = 0.95;
    ucap.onend = () => setMembaca(false);
    ucap.onerror = () => setMembaca(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(ucap);
    setMembaca(true);
  }

  const habis = batas > 0 && sisa <= 0;
  const adaSuara = aturan.bacakan && bisaBicara();
  const petunjuk = !terjawab && aturan.petunjuk !== 'mati' && (aturan.petunjuk === 'intensif' || habis) && !tanpaWaktu;
  if (terjawab || (!batas && !adaSuara && !petunjuk)) return null;

  return (
    <div className="mt-2.5 space-y-2 text-left">
      {(batas > 0 || adaSuara) && (
        <div className="flex flex-wrap items-center gap-2">
          {batas > 0 && (
            <span role="timer" className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold tabular-nums ${habis || sisa <= 10 ? 'bg-amber-50 border-amber-300 text-amber-950' : 'bg-sky-50 border-sky-200 text-sky-950'}`}>
              <Timer className="w-3.5 h-3.5" aria-hidden="true" />
              {habis ? 'Waktu habis' : `${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`}
            </span>
          )}
          {adaSuara && (
            <button type="button" onClick={bacakan} aria-pressed={membaca} className="min-h-[44px] px-3 rounded-lg border border-sky-300 bg-sky-50 text-xs font-bold text-sky-950 inline-flex items-center gap-1.5">
              {membaca ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {membaca ? 'Hentikan bacaan' : 'Bacakan soal'}
            </button>
          )}
        </div>
      )}
      {habis && <p role="status" className="text-xs font-semibold text-amber-950">Waktu habis, tetapi kamu masih boleh menjawab. Baca soalnya sekali lagi dengan tenang.</p>}
      {petunjuk && (
        <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 flex items-start gap-1.5 break-words">
          <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{getProgressiveHints(misi).level1}</span>
        </p>
      )}
    </div>
  );
}
