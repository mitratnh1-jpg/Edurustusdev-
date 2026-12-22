import type { Emotion } from '../core/Emotion';
import type { KarakterId } from '../config/karakter';
import { EKSPRESI_KEPALA, tokohKarakter, type EkspresiKepala } from '../../../karakterBersama';

const WAJAH: Record<Emotion, EkspresiKepala> = { santai: 'santai', fokus: 'fokus', tegang: 'fokus', semangat: 'semangat', terkejut: 'kaget', antusias: 'senang', gembira: 'senang', kecewa: 'sedih' };

export function KepalaEkspresi({ karakter, emosi, label, className = '' }: { karakter: KarakterId; emosi: Emotion; label?: string; className?: string }) {
  const n = EKSPRESI_KEPALA.length;
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block shrink-0 bg-no-repeat ${className}`}
      style={{ backgroundImage: `url("${tokohKarakter(karakter)}")`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${(EKSPRESI_KEPALA.indexOf(WAJAH[emosi]) / (n - 1)) * 100}% 0` }}
    />
  );
}
