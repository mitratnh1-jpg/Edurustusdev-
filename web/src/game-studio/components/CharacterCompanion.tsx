import { useEffect, useRef } from 'react';
import { type CharacterPose, drawCharacter2D } from '../characterRenderer';
import type { AvatarId } from '../types';

interface CharacterCompanionProps {
  avatarId: AvatarId;
  pose?: CharacterPose;
  size?: number;
  facing?: 1 | -1;
  className?: string;
}

export function CharacterCompanion({
  avatarId,
  pose = 'idle',
  size = 76,
  facing = 1,
  className = '',
}: CharacterCompanionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ avatarId, pose, facing });
  propsRef.current = { avatarId, pose, facing };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const drawFrame = (t: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.round(size * dpr);
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const { avatarId: av, pose: currentPose, facing: face } = propsRef.current;
      const charScale = size / 84;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(size / 2, size - 7 * charScale, 19 * charScale, 4.5 * charScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(size / 2, size - 8 * charScale);
      drawCharacter2D(ctx, {
        avatarId: av,
        time: t,
        pose: currentPose,
        walkPhase: t * 10,
        speedNorm: currentPose === 'walk' ? 0.85 : 0,
        facing: face,
        scale: charScale,
      });
      ctx.restore();
    };

    if (reduced) {
      drawFrame(0.3);
      return;
    }

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      elapsed += dt;
      drawFrame(elapsed);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block shrink-0 pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}
