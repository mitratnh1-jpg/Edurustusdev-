import { useCallback, useEffect, useRef, useState } from 'react';
import type { CtrlMode } from '../../../controls';
import type { DriveMode, InputState } from './inputState';

const RADIUS = 56;
const TURBO_PULL = 70;

interface Props {
  input: InputState;
  disabled?: boolean;
  mode: CtrlMode;
  drive: DriveMode;
}

function HoldButton({ label, tone, size, onChange, disabled, ariaLabel, className = '' }: { label: string; tone: string; size: string; onChange: (down: boolean) => void; disabled?: boolean; ariaLabel: string; className?: string }) {
  const [down, setDown] = useState(false);
  const idRef = useRef<number | null>(null);
  const release = useCallback(() => {
    idRef.current = null;
    setDown(false);
    onChange(false);
  }, [onChange]);
  useEffect(() => {
    if (disabled) release();
  }, [disabled, release]);
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      className={`${size} ${tone} ${className} rounded-full font-black text-white select-none touch-none border-2 border-white/80 shadow-lg transition-transform ${down ? 'scale-90 brightness-125' : ''} disabled:opacity-40`}
      onPointerDown={e => {
        if (idRef.current !== null) return;
        e.preventDefault();
        e.stopPropagation();
        idRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          idRef.current = e.pointerId;
        }
        setDown(true);
        onChange(true);
      }}
      onPointerUp={e => {
        if (idRef.current === e.pointerId) release();
      }}
      onPointerCancel={e => {
        if (idRef.current === e.pointerId) release();
      }}
      onLostPointerCapture={e => {
        if (idRef.current === e.pointerId) release();
      }}
      onContextMenu={e => e.preventDefault()}
    >
      {label}
    </button>
  );
}

/** Permukaan sentuh layar penuh: joystick melayang atau jentik. Tombol aksi ada di atasnya. */
function SteerSurface({ input, disabled, mode }: { input: InputState; disabled?: boolean; mode: 'joystick' | 'flick' }) {
  const pointer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const anchor = useRef({ x: 0, t: 0 });
  const lastDir = useRef(0);
  const turboLatch = useRef(false);
  const [knob, setKnob] = useState<{ ox: number; oy: number; dx: number; dy: number } | null>(null);

  const stop = useCallback(() => {
    pointer.current = null;
    input.touchSteer = 0;
    if (turboLatch.current) {
      input.touchTurbo = false;
      turboLatch.current = false;
    }
    setKnob(null);
  }, [input]);

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  useEffect(() => stop, [stop]);

  return (
    <div
      className="absolute inset-0 z-10 touch-none select-none"
      style={{ touchAction: 'none' }}
      aria-label={mode === 'joystick' ? 'Joystick melayang' : 'Area jentik'}
      role="group"
      onPointerDown={e => {
        if (pointer.current !== null || disabled) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        pointer.current = e.pointerId;
        origin.current = { x: e.clientX, y: e.clientY };
        anchor.current = { x: e.clientX, t: performance.now() };
        lastDir.current = 0;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          pointer.current = e.pointerId;
        }
        input.touchSteer = 0;
        setKnob({ ox: e.clientX - rect.left, oy: e.clientY - rect.top, dx: 0, dy: 0 });
      }}
      onPointerMove={e => {
        if (pointer.current !== e.pointerId) return;
        const dx = e.clientX - origin.current.x;
        const dy = e.clientY - origin.current.y;
        if (mode === 'joystick') {
          const c = Math.max(-RADIUS, Math.min(RADIUS, dx));
          const n = Math.abs(c) / RADIUS;
          const v = n < 0.07 ? 0 : Math.sign(c) * Math.pow((n - 0.07) / 0.93, 1.15);
          input.touchSteer = Math.max(-1, Math.min(1, v));
          const pulled = dy < -TURBO_PULL;
          if (pulled !== turboLatch.current) {
            turboLatch.current = pulled;
            input.touchTurbo = pulled;
          }
          setKnob(k => (k ? { ...k, dx: c, dy: Math.max(-RADIUS, Math.min(RADIUS, dy)) } : k));
        } else {
          const now = performance.now();
          const mx = e.clientX - anchor.current.x;
          if (Math.abs(mx) > 22 && now - anchor.current.t < 450) {
            lastDir.current = Math.sign(mx);
            input.touchSteer = lastDir.current * 0.65;
            anchor.current = { x: e.clientX, t: now };
          } else if (now - anchor.current.t >= 450) {
            anchor.current = { x: e.clientX, t: now };
          }
          const pulled = dy < -TURBO_PULL * 1.2;
          if (pulled !== turboLatch.current) {
            turboLatch.current = pulled;
            input.touchTurbo = pulled;
          }
          setKnob(k => (k ? { ...k, dx: Math.max(-RADIUS, Math.min(RADIUS, dx)), dy: Math.max(-RADIUS, Math.min(RADIUS, dy)) } : k));
        }
      }}
      onPointerUp={e => {
        if (pointer.current !== e.pointerId) return;
        if (mode === 'flick' && lastDir.current !== 0) input.flick(lastDir.current, 0.9);
        stop();
      }}
      onPointerCancel={e => {
        if (pointer.current === e.pointerId) stop();
      }}
      onLostPointerCapture={e => {
        if (pointer.current === e.pointerId) stop();
      }}
    >
      {!knob && (
        <p className="absolute left-3 bottom-6 max-w-[55%] rounded-xl bg-black/30 px-3 py-2 text-[12px] font-bold text-white/90 pointer-events-none">
          {mode === 'joystick' ? 'Sentuh lalu geser kiri/kanan di mana saja untuk menyetir. Tarik ke atas untuk Turbo.' : 'Jentik kiri atau kanan untuk berbelok, lepas jari untuk lurus. Jentik ke atas untuk Turbo.'}
        </p>
      )}
      {knob && (
        <>
          <span className="absolute rounded-full border-2 border-white/80 bg-white/15 pointer-events-none" style={{ width: RADIUS * 2, height: RADIUS * 2, left: knob.ox - RADIUS, top: knob.oy - RADIUS }} />
          <span className="absolute rounded-full bg-white shadow-lg pointer-events-none" style={{ width: 48, height: 48, left: knob.ox - 24 + knob.dx, top: knob.oy - 24 + knob.dy * 0.4 }} />
        </>
      )}
    </div>
  );
}

export function TouchControls({ input, disabled, mode, drive }: Props) {
  useEffect(() => {
    const reset = () => input.releaseAll();
    window.addEventListener('blur', reset);
    window.addEventListener('orientationchange', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('orientationchange', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [input]);

  useEffect(() => {
    input.releaseAll();
  }, [mode, input]);

  return (
    <>
      {mode !== 'buttons' && <SteerSurface input={input} disabled={disabled} mode={mode} />}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3 pb-4 pointer-events-none" style={{ touchAction: 'none' }}>
        {mode === 'buttons' ? (
          <div className="pointer-events-auto flex items-end gap-3">
            <HoldButton label="◀" ariaLabel="Belok kiri" tone="bg-sky-600/90" size="w-[88px] h-[88px] text-3xl" disabled={disabled} onChange={d => { input.touchLeft = d; }} />
            <HoldButton label="▶" ariaLabel="Belok kanan" tone="bg-sky-600/90" size="w-[88px] h-[88px] text-3xl" disabled={disabled} onChange={d => { input.touchRight = d; }} />
          </div>
        ) : (
          <span />
        )}
        <div className="pointer-events-auto flex items-end gap-2">
          {drive === 'manual' && (
            <div className="flex flex-col gap-2 items-center">
              <HoldButton label="REM" ariaLabel="Rem" tone="bg-red-600/90" size="w-[52px] h-[52px] text-[11px]" disabled={disabled} onChange={d => { input.touchBrake = d; }} />
              <HoldButton label="GAS" ariaLabel="Gas" tone="bg-emerald-600/95" size="w-[78px] h-[78px] text-sm" disabled={disabled} onChange={d => { input.touchGas = d; }} />
            </div>
          )}
          <div className="flex flex-col gap-2 items-center">
            <HoldButton label="ITEM" ariaLabel="Pakai item" tone="bg-sky-600/95" size="w-[56px] h-[56px] text-[11px]" disabled={disabled} onChange={d => { input.touchItem = d; }} />
            <div className="flex items-end gap-2">
              {drive === 'autogas' && <HoldButton label="REM" ariaLabel="Rem" tone="bg-red-600/80" size="w-[44px] h-[44px] text-[10px]" disabled={disabled} onChange={d => { input.touchBrake = d; }} />}
              <HoldButton label="TURBO" ariaLabel="Turbo" tone="bg-orange-500/95" size="w-[60px] h-[60px] text-[10px]" disabled={disabled} onChange={d => { input.touchTurbo = d; }} />
            </div>
            <HoldButton label="DRIFT" ariaLabel="Drift" tone="bg-violet-600/95" size="w-[72px] h-[72px] text-sm" disabled={disabled} onChange={d => { input.touchDrift = d; }} />
          </div>
        </div>
      </div>
    </>
  );
}
