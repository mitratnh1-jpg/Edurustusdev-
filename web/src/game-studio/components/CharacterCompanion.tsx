import { useEffect, useRef } from 'react';
import {
  type CharacterPose,
  createCharacterAnimState,
  drawCharacter2D,
  stepCharacterAnim,
  type CharacterExpression,
} from '../characterRenderer';
import type { AvatarAccessoryId, AvatarAgeGroup, AvatarGender, AvatarSkinTone, AvatarStyle } from '../avatarProfile';
import type { AvatarId } from '../types';
import type { KarakterId } from '../karakterBersama';

interface CharacterCompanionProps {
  avatarId: AvatarId;
  karakter?: KarakterId;
  pose?: CharacterPose;
  gender?: AvatarGender;
  style?: AvatarStyle;
  accessory?: AvatarAccessoryId;
  ageGroup?: AvatarAgeGroup;
  skinTone?: AvatarSkinTone;
  expression?: CharacterExpression;
  size?: number;
  facing?: 1 | -1;
  className?: string;
}

export function CharacterCompanion({
  avatarId,
  karakter,
  pose = 'idle',
  gender,
  style,
  accessory,
  ageGroup,
  skinTone,
  expression,
  size = 76,
  facing = 1,
  className = '',
}: CharacterCompanionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ avatarId, karakter, pose, gender, style, accessory, ageGroup, skinTone, expression, facing });
  propsRef.current = { avatarId, karakter, pose, gender, style, accessory, ageGroup, skinTone, expression, facing };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const animState = createCharacterAnimState();
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let walkPhase = 0;

    const drawFrame = (t: number, dt: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.round(size * dpr);
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const {
        avatarId: av,
        pose: currentPose,
        gender: gen,
        style: st,
        accessory: acc,
        facing: face,
      } = propsRef.current;
      const charScale = size / 84;
      if (currentPose === 'run') walkPhase += dt * 13.5;
      else if (currentPose === 'walk') walkPhase += dt * 9.5;
      const speedNorm = currentPose === 'run' ? 1.25 : currentPose === 'walk' ? 0.85 : 0;
      stepCharacterAnim(animState, dt, {
        pose: currentPose,
        time: t,
        walkPhase,
        speedNorm,
      });

      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(size / 2, size - 7 * charScale, 19 * charScale, 4.5 * charScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(size / 2, size - 8 * charScale);
      drawCharacter2D(ctx, {
        avatarId: av,
        karakter: propsRef.current.karakter,
        time: t,
        pose: currentPose,
        gender: gen,
        style: st,
        accessory: acc,
        ageGroup: propsRef.current.ageGroup,
        skinTone: propsRef.current.skinTone,
        expression: propsRef.current.expression,
        walkPhase,
        speedNorm,
        facing: face,
        scale: charScale,
        animState,
      });
      ctx.restore();
    };

    if (reduced) {
      drawFrame(0.3, 0.016);
      return;
    }

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      elapsed += dt;
      drawFrame(elapsed, dt);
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
