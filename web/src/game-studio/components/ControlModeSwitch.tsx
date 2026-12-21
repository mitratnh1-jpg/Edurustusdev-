import { useControlPrefs } from '../controls';

interface ControlModeSwitchProps {
  flickHint: string;
  buttonsHint: string;
  joystickHint?: string;
}

export function ControlModeSwitch({ flickHint, buttonsHint, joystickHint = 'Sentuh dan geser di mana saja: joystick muncul di jarimu. Tarik ke atas untuk aksi.' }: ControlModeSwitchProps) {
  const [prefs, update] = useControlPrefs();
  const btn = (active: boolean) => `rounded-xl border px-2 py-2 text-xs font-bold ${active ? 'border-[#0369a1] bg-sky-50 text-[#080b14]' : 'border-[#e5e0da] bg-white text-zinc-700'}`;
  return (
    <div className="space-y-1.5 text-left">
      <span className="block text-xs font-bold text-zinc-700">Kontrol layar sentuh</span>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih kontrol">
        <button type="button" aria-pressed={prefs.mode === 'buttons'} onClick={() => update({ mode: 'buttons' })} className={btn(prefs.mode === 'buttons')}>Tombol</button>
        <button type="button" aria-pressed={prefs.mode === 'flick'} onClick={() => update({ mode: 'flick' })} className={btn(prefs.mode === 'flick')}>Jentik</button>
        <button type="button" aria-pressed={prefs.mode === 'joystick'} onClick={() => update({ mode: 'joystick' })} className={btn(prefs.mode === 'joystick')}>Joystick</button>
      </div>
      <p className="text-[11px] text-zinc-600">{prefs.mode === 'flick' ? flickHint : prefs.mode === 'joystick' ? joystickHint : buttonsHint}</p>
    </div>
  );
}
