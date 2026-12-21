import { useCallback, useEffect, useRef, useState } from 'react';
import type { InputState } from './inputState';

const RADIUS = 54;

interface Props {
  input: InputState;
  disabled?: boolean;
}

function HoldButton({ label, tone, size, onChange, disabled, ariaLabel }: { label: string; tone: string; size: string; onChange: (down: boolean) => void; disabled?: boolean; ariaLabel: string }) {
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
      className={`${size} ${tone} rounded-full font-black text-white select-none touch-none border-2 border-white/70 shadow-lg transition-transform ${down ? 'scale-90 brightness-110' : ''} disabled:opacity-40`}
      onPointerDown={e => {
        if (idRef.current !== null) return;
        e.preventDefault();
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

export function TouchControls({ input, disabled }: Props) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ ox: number; oy: number; dx: number } | null>(null);

  const stop = useCallback(() => {
    pointer.current = null;
    input.touchSteer = 0;
    setKnob(null);
  }, [input]);

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  useEffect(() => {
    const reset = () => {
      stop();
      input.releaseAll();
    };
    window.addEventListener('blur', reset);
    window.addEventListener('orientationchange', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('orientationchange', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [input, stop]);

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 px-3 pb-4 pointer-events-none" style={{ touchAction: 'none' }}>
      <div
        ref={zoneRef}
        className="relative pointer-events-auto touch-none select-none rounded-3xl bg-white/10 border border-white/30"
        style={{ width: 'min(40vw, 210px)', height: 'min(34vh, 170px)' }}
        aria-label="Joystick kemudi"
        role="group"
        onPointerDown={e => {
          if (pointer.current !== null || disabled) return;
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          pointer.current = e.pointerId;
          origin.current = { x: e.clientX, y: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            pointer.current = e.pointerId;
          }
          input.touchSteer = 0;
          setKnob({ ox: e.clientX - rect.left, oy: e.clientY - rect.top, dx: 0 });
        }}
        onPointerMove={e => {
          if (pointer.current !== e.pointerId) return;
          const dx = Math.max(-RADIUS, Math.min(RADIUS, e.clientX - origin.current.x));
          const dead = 6;
          const v = Math.abs(dx) < dead ? 0 : Math.sign(dx) * ((Math.abs(dx) - dead) / (RADIUS - dead));
          input.touchSteer = Math.max(-1, Math.min(1, v));
          setKnob(k => (k ? { ...k, dx } : k));
        }}
        onPointerUp={e => {
          if (pointer.current === e.pointerId) stop();
        }}
        onPointerCancel={e => {
          if (pointer.current === e.pointerId) stop();
        }}
        onLostPointerCapture={e => {
          if (pointer.current === e.pointerId) stop();
        }}
      >
        {!knob && <p className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white/80 text-center px-3">Geser untuk menyetir</p>}
        {knob && (
          <>
            <span className="absolute rounded-full border-2 border-white/70 bg-white/15" style={{ width: RADIUS * 2, height: RADIUS * 2, left: knob.ox - RADIUS, top: knob.oy - RADIUS }} />
            <span className="absolute rounded-full bg-white/90 shadow" style={{ width: 44, height: 44, left: knob.ox - 22 + knob.dx, top: knob.oy - 22 }} />
          </>
        )}
      </div>
      <div className="pointer-events-auto flex items-end gap-2">
        <div className="flex flex-col gap-2 items-center">
          <HoldButton label="ITEM" ariaLabel="Pakai item" tone="bg-sky-600" size="w-[56px] h-[56px] text-[11px]" disabled={disabled} onChange={d => { input.touchItem = d; }} />
          <HoldButton label="TURBO" ariaLabel="Turbo" tone="bg-orange-500" size="w-[56px] h-[56px] text-[11px]" disabled={disabled} onChange={d => { input.touchTurbo = d; }} />
          <HoldButton label="DRIFT" ariaLabel="Drift" tone="bg-violet-600" size="w-[56px] h-[56px] text-[11px]" disabled={disabled} onChange={d => { input.touchDrift = d; }} />
        </div>
        <div className="flex flex-col gap-2 items-center">
          <HoldButton label="GAS" ariaLabel="Gas" tone="bg-emerald-600" size="w-[80px] h-[80px] text-sm" disabled={disabled} onChange={d => { input.touchGas = d; }} />
          <HoldButton label="REM" ariaLabel="Rem" tone="bg-red-600" size="w-[56px] h-[56px] text-[11px]" disabled={disabled} onChange={d => { input.touchBrake = d; }} />
        </div>
      </div>
    </div>
  );
}
