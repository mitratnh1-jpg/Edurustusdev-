import { useRef, useState } from 'react';
import { buzz } from '../audio';

export interface FloatingJoystickVector {
  x: number;
  y: number;
  active: boolean;
}

interface FloatingJoystickSurfaceProps {
  ariaLabel?: string;
  haptic?: boolean;
  maxRadius?: number;
  onChange: (vec: FloatingJoystickVector) => void;
  onQuickTap?: (clientX: number, clientY: number) => void;
  onUpPull?: () => void;
}

export function FloatingJoystickSurface({
  ariaLabel = 'Area joystick melayang',
  haptic = true,
  maxRadius = 44,
  onChange,
  onQuickTap,
  onUpPull,
}: FloatingJoystickSurfaceProps) {
  const originRef = useRef<{
    id: number;
    anchorX: number;
    anchorY: number;
    startT: number;
    moved: boolean;
    upTriggered: boolean;
  } | null>(null);

  const [visual, setVisual] = useState<{
    anchorX: number;
    anchorY: number;
    knobX: number;
    knobY: number;
  } | null>(null);

  function handleDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    originRef.current = {
      id: e.pointerId,
      anchorX: e.clientX,
      anchorY: e.clientY,
      startT: performance.now(),
      moved: false,
      upTriggered: false,
    };
    setVisual({
      anchorX: e.clientX,
      anchorY: e.clientY,
      knobX: 0,
      knobY: 0,
    });
    onChange({ x: 0, y: 0, active: true });
    if (haptic) buzz(6);
  }

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    const tr = originRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    const dx = e.clientX - tr.anchorX;
    const dy = e.clientY - tr.anchorY;
    const dist = Math.hypot(dx, dy);
    if (dist > 11) tr.moved = true;

    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    const nx = kx / maxRadius;
    const ny = ky / maxRadius;

    setVisual({
      anchorX: tr.anchorX,
      anchorY: tr.anchorY,
      knobX: kx,
      knobY: ky,
    });
    onChange({ x: nx, y: ny, active: true });

    if (ny < -0.72 && !tr.upTriggered) {
      tr.upTriggered = true;
      if (haptic) buzz(12);
      onUpPull?.();
    } else if (ny > -0.35) {
      tr.upTriggered = false;
    }
  }

  function handleEnd(e: React.PointerEvent<HTMLDivElement>) {
    const tr = originRef.current;
    if (!tr || tr.id !== e.pointerId) return;
    originRef.current = null;
    setVisual(null);
    onChange({ x: 0, y: 0, active: false });
    const elapsed = performance.now() - tr.startT;
    if (!tr.moved && elapsed < 240) {
      onQuickTap?.(e.clientX, e.clientY);
    }
  }

  return (
    <div
      className="gs-flick-surface"
      aria-label={ariaLabel}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleEnd}
      onPointerCancel={handleEnd}
      onLostPointerCapture={handleEnd}
    >
      {visual && (
        <div
          className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none rounded-full border-2 border-white/55 bg-slate-950/55 shadow-2xl backdrop-blur-xs flex items-center justify-center"
          style={{
            left: visual.anchorX,
            top: visual.anchorY,
            width: maxRadius * 2 + 24,
            height: maxRadius * 2 + 24,
          }}
        >
          <span className="absolute top-1.5 w-1.5 h-1.5 rounded-full bg-white/50" />
          <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-white/35" />
          <span className="absolute left-1.5 w-1.5 h-1.5 rounded-full bg-white/50" />
          <span className="absolute right-1.5 w-1.5 h-1.5 rounded-full bg-white/50" />
          <div
            className="w-12 h-12 rounded-full bg-gradient-to-b from-sky-300 to-sky-600 border-2 border-white shadow-lg"
            style={{
              transform: `translate(${visual.knobX}px, ${visual.knobY}px)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
