import { AVATAR_OPTIONS, VEHICLE_OPTIONS } from './templates';
import type { AvatarId, RaceVehicle } from './types';

export type CharacterPose = 'idle' | 'walk' | 'jump' | 'fall' | 'celebrate' | 'hurt';

export interface CharacterRenderParams {
  avatarId: AvatarId;
  time: number;
  pose: CharacterPose;
  walkPhase?: number;
  speedNorm?: number;
  scaleX?: number;
  scaleY?: number;
  facing?: number;
  scale?: number;
  lean?: number;
  lantern?: boolean;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function getAvatarPalette(avatarId: AvatarId) {
  return AVATAR_OPTIONS.find(a => a.id === avatarId) || AVATAR_OPTIONS[0];
}

function drawLimbLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  thighAngle: number,
  kneeBend: number,
  pantColor: string,
  bootColor: string,
  soleColor: string,
) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(thighAngle);
  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, -1, 9, 10, 4);
  ctx.fill();
  ctx.translate(0, 7.5);
  ctx.rotate(kneeBend);
  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.roundRect(-4.2, -1, 8.4, 8, 3.8);
  ctx.fill();
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.roundRect(-4.6, 5.2, 12.2, 6.2, [3, 4.5, 2.5, 2.5]);
  ctx.fill();
  ctx.fillStyle = soleColor;
  ctx.fillRect(-4.6, 9.8, 12.2, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(1, 6, 4.5, 2, 1);
  ctx.fill();
  ctx.restore();
}

function drawLimbArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  armAngle: number,
  elbowBend: number,
  sleeveColor: string,
  cuffColor: string,
  skinColor: string,
  holdLantern?: boolean,
) {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(armAngle);
  ctx.fillStyle = sleeveColor;
  ctx.beginPath();
  ctx.roundRect(-4.2, -2, 8.4, 12, 4);
  ctx.fill();
  ctx.translate(0, 8.5);
  ctx.rotate(elbowBend);
  ctx.fillStyle = sleeveColor;
  ctx.beginPath();
  ctx.roundRect(-3.8, -1.5, 7.6, 10.2, 3.5);
  ctx.fill();
  ctx.fillStyle = cuffColor;
  ctx.beginPath();
  ctx.roundRect(-4.2, 6.5, 8.4, 3, 1.5);
  ctx.fill();
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, 11.2, 4.3, 0, Math.PI * 2);
  ctx.fill();
  if (holdLantern) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 14, 3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-4, 15, 8, 2.4);
    ctx.fillRect(-4, 24, 8, 2.4);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(-3.4, 17.2, 6.8, 7, 1.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 20.7, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAvatarHeadwear(ctx: CanvasRenderingContext2D, avatarId: AvatarId, hat: string, scarf: string, time: number) {
  const hatDark = shadeHex(hat, 0.78);
  const hatLight = shadeHex(hat, 1.18);

  if (avatarId === 'cendekia') {
    ctx.fillStyle = hatDark;
    ctx.beginPath();
    ctx.arc(0, -5, 12.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.moveTo(-18, -9);
    ctx.lineTo(0, -15.5);
    ctx.lineTo(18, -9);
    ctx.lineTo(0, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hatLight;
    ctx.lineWidth = 1;
    ctx.stroke();
    const sway = Math.sin(time * 3.4) * 2.2;
    ctx.strokeStyle = scarf;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(-10 + sway * 0.5, -7);
    ctx.lineTo(-13 + sway, 4);
    ctx.stroke();
    ctx.fillStyle = scarf;
    ctx.beginPath();
    ctx.arc(-13 + sway, 5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (avatarId === 'ilmuwan') {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -4.5, 13.4, Math.PI * 0.96, 0.04);
    ctx.fill();
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.roundRect(-13.5, -10.5, 27, 6.2, 3);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(-4.5, -7.5, 4.8, 0, Math.PI * 2);
    ctx.arc(5.5, -7.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(-4.5, -7.5, 3.3, 0, Math.PI * 2);
    ctx.arc(5.5, -7.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-5.6, -8.7, 1.1, 0, Math.PI * 2);
    ctx.arc(4.4, -8.7, 1.1, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (avatarId === 'teknisi') {
    ctx.fillStyle = hat;
    ctx.beginPath();
    ctx.arc(0, -4.5, 14.2, Math.PI * 1.02, -0.02);
    ctx.fill();
    ctx.fillStyle = hatLight;
    ctx.beginPath();
    ctx.roundRect(-3.2, -18.5, 6.4, 12.5, 3);
    ctx.fill();
    ctx.fillStyle = hatDark;
    ctx.beginPath();
    ctx.roundRect(-15, -6, 33, 4.5, 2.2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(7, -11.5, 6, 5.2, 1.5);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(11.6, -8.9, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (avatarId === 'pemandu') {
    ctx.fillStyle = hatDark;
    ctx.beginPath();
    ctx.arc(0, -4.5, 13.4, Math.PI * 1.03, -0.03);
    ctx.fill();
    ctx.fillStyle = scarf;
    ctx.beginPath();
    ctx.roundRect(-13.6, -7.8, 27.2, 4.4, 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(4.5, -5.6, 2.1, 0, Math.PI * 2);
    ctx.fill();
    const flutter = Math.sin(time * 4.8) * 1.8;
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(-10, -7);
    ctx.quadraticCurveTo(-18, -16 + flutter, -14, -22 + flutter);
    ctx.quadraticCurveTo(-7, -17, -7, -7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-11, -13);
    ctx.lineTo(-14, -22 + flutter);
    ctx.lineTo(-9, -18);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(0, -5, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = hatLight;
  ctx.beginPath();
  ctx.ellipse(-2, -12, 6, 3.2, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.roundRect(-13.3, -8.2, 26.6, 3.8, 1.5);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(4, -6.3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hatDark;
  ctx.beginPath();
  ctx.roundRect(-17.5, -5.8, 37, 4.8, 2.4);
  ctx.fill();
}

export function drawCharacter2D(ctx: CanvasRenderingContext2D, params: CharacterRenderParams) {
  const {
    avatarId,
    time,
    pose,
    walkPhase = 0,
    speedNorm = 0,
    scaleX = 1,
    scaleY = 1,
    facing = 1,
    scale = 1,
    lean = 0,
    lantern = false,
  } = params;

  const av = getAvatarPalette(avatarId);
  const coatDark = shadeHex(av.coat, 0.78);
  const coatLight = shadeHex(av.coat, 1.18);
  const scarfDark = shadeHex(av.scarf, 0.8);
  const skin = '#f7cba2';
  const skinShade = '#e6ad7d';
  const pantFront = '#2b3950';
  const pantBack = '#1d2738';
  const bootFront = '#6b3818';
  const bootBack = '#4a2610';
  const sole = '#1e1b18';
  const hairColor = '#3b2416';

  const isWalking = pose === 'walk';
  const isJump = pose === 'jump';
  const isFall = pose === 'fall';
  const isCheer = pose === 'celebrate';
  const isHurt = pose === 'hurt';

  const breath = pose === 'idle' ? Math.sin(time * 2.8) : 0;
  const walkBounce = isWalking ? Math.abs(Math.sin(walkPhase)) * 3.6 * Math.max(0.45, speedNorm) : 0;
  const cheerBounce = isCheer ? Math.abs(Math.sin(time * 10.5)) * 7 : 0;
  const bodyBob = -walkBounce - cheerBounce + breath * 1.15;

  const stride = isWalking ? Math.sin(walkPhase) * Math.max(0.55, speedNorm) : 0;
  const liftA = isWalking ? Math.max(0, Math.cos(walkPhase)) * 0.42 : 0;
  const liftB = isWalking ? Math.max(0, -Math.cos(walkPhase)) * 0.42 : 0;

  let frontLegAngle = stride * 0.62;
  let backLegAngle = -stride * 0.62;
  let frontKnee = liftA;
  let backKnee = liftB;
  let frontArmAngle = -stride * 0.68;
  let backArmAngle = stride * 0.68;
  let frontElbow = -0.22 - Math.max(0, -stride) * 0.35;
  let backElbow = -0.22 - Math.max(0, stride) * 0.35;
  let bodyTilt = lean;
  let headTilt = 0;

  if (isJump) {
    frontLegAngle = -0.45;
    frontKnee = 0.72;
    backLegAngle = 0.35;
    backKnee = 0.45;
    frontArmAngle = -2.25;
    frontElbow = -0.35;
    backArmAngle = -1.75;
    backElbow = -0.45;
    bodyTilt = 0.08;
    headTilt = -0.06;
  } else if (isFall) {
    frontLegAngle = 0.28;
    frontKnee = 0.25;
    backLegAngle = -0.25;
    backKnee = 0.55;
    frontArmAngle = -1.25;
    frontElbow = -0.5;
    backArmAngle = -0.85;
    backElbow = -0.45;
    bodyTilt = -0.05;
    headTilt = 0.06;
  } else if (isCheer) {
    const wave = Math.sin(time * 12) * 0.24;
    frontArmAngle = -2.65 + wave;
    frontElbow = -0.25;
    backArmAngle = -2.45 - wave;
    backElbow = -0.3;
    frontLegAngle = -0.18;
    backLegAngle = 0.18;
    bodyTilt = Math.sin(time * 5.2) * 0.06;
    headTilt = Math.sin(time * 5.2) * -0.08;
  } else if (isHurt) {
    const shake = Math.sin(time * 32) * 0.08;
    bodyTilt = -0.18 + shake;
    headTilt = -0.12 + shake;
    frontArmAngle = -0.75;
    frontElbow = -0.9;
    backArmAngle = 0.35;
    backElbow = -0.6;
  } else if (pose === 'idle') {
    frontArmAngle = Math.sin(time * 2.2) * 0.08 + 0.06;
    backArmAngle = -Math.sin(time * 2.2) * 0.08 - 0.04;
    frontElbow = -0.16;
    backElbow = -0.14;
    headTilt = Math.sin(time * 1.4) * 0.035;
  }

  if (lantern && !isJump && !isCheer && !isHurt) {
    frontArmAngle = -0.68 + Math.sin(time * 3.1) * 0.06;
    frontElbow = -0.32;
  }

  ctx.save();
  ctx.scale(facing * scale * scaleX, scale * scaleY);
  ctx.translate(0, bodyBob);

  const windBoost = isWalking ? 9 + speedNorm * 10 : isJump || isFall ? 12 : isCheer ? 6 : 2;
  const wave1 = Math.sin(time * (isWalking ? 13 : 5.5)) * (isWalking ? 5 : 3.2);
  const wave2 = Math.cos(time * (isWalking ? 13 : 5.5) - 0.8) * (isWalking ? 6 : 3.8);
  const scarfLift = isFall ? -11 : isJump ? 8 : 0;

  ctx.fillStyle = scarfDark;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.quadraticCurveTo(-18 - windBoost * 0.55, -33 + wave1 + scarfLift * 0.4, -26 - windBoost, -26 + wave2 + scarfLift);
  ctx.lineTo(-22 - windBoost * 0.85, -18 + wave2 + scarfLift);
  ctx.quadraticCurveTo(-13 - windBoost * 0.35, -24 + wave1 * 0.6, -4, -28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = av.scarf;
  ctx.beginPath();
  ctx.moveTo(-6, -35);
  ctx.quadraticCurveTo(-17 - windBoost * 0.5, -35 + wave1 + scarfLift * 0.4, -24 - windBoost * 0.9, -28 + wave2 + scarfLift);
  ctx.lineTo(-22 - windBoost * 0.78, -23 + wave2 + scarfLift);
  ctx.quadraticCurveTo(-13 - windBoost * 0.35, -29 + wave1 * 0.6, -5, -30);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(0, -18);
  ctx.rotate(bodyTilt);
  ctx.translate(0, 18);

  drawLimbLeg(ctx, 4.2, -19, backLegAngle, backKnee, pantBack, bootBack, sole);
  drawLimbArm(ctx, 8, -32.5, backArmAngle, backElbow, coatDark, scarfDark, skinShade);

  ctx.fillStyle = '#9a4414';
  ctx.beginPath();
  ctx.roundRect(-18.5, -36.5, 10, 18, 4.5);
  ctx.fill();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.roundRect(-18.5, -36.5, 10, 6.2, [4.5, 4.5, 2, 2]);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-15.5, -31.8, 3.6, 2.8);

  ctx.fillStyle = av.coat;
  ctx.beginPath();
  ctx.roundRect(-12, -37.5, 24, 21.5, [8, 8, 5, 5]);
  ctx.fill();

  ctx.fillStyle = coatLight;
  ctx.beginPath();
  ctx.roundRect(-10.5, -36.5, 9, 17, [6, 3, 3, 4]);
  ctx.fill();

  ctx.fillStyle = coatDark;
  ctx.beginPath();
  ctx.moveTo(2.5, -35);
  ctx.lineTo(12, -35);
  ctx.lineTo(12, -20);
  ctx.quadraticCurveTo(12, -16, 7, -16);
  ctx.lineTo(2.5, -16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(0.6, -34, 1.8, 17);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(-1.8, -28.5, 1.2, 0, Math.PI * 2);
  ctx.arc(-1.8, -23.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5a2e10';
  ctx.beginPath();
  ctx.roundRect(-12.2, -20.5, 24.4, 4.2, 1.5);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.roundRect(1, -21, 5.2, 5.2, 1.2);
  ctx.fill();

  ctx.fillStyle = av.scarf;
  ctx.beginPath();
  ctx.roundRect(-12.5, -38.5, 25, 6.8, 3.4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.roundRect(-10.5, -37.5, 14, 2, 1);
  ctx.fill();

  drawLimbLeg(ctx, -4.2, -19, frontLegAngle, frontKnee, pantFront, bootFront, sole);

  ctx.save();
  ctx.translate(0, -47.5);
  ctx.rotate(headTilt);

  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.arc(-12.2, 1.5, 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0.5, 0, 13.2, 12.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(-3, -3.5, 11.2, Math.PI * 0.68, Math.PI * 1.9);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-12.6, -4.5, 6, 8.5, 3);
  ctx.fill();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
  ctx.beginPath();
  ctx.ellipse(9.5, 3.2, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(-2.5, 3.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const blinkCycle = time % 4.1;
  const isBlink = pose !== 'celebrate' && pose !== 'hurt' && blinkCycle > 3.94;

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';

  if (isCheer) {
    ctx.beginPath();
    ctx.arc(0.5, -0.5, 2.8, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.6, -0.5, 2.6, Math.PI, 0);
    ctx.stroke();
  } else if (isHurt) {
    ctx.beginPath();
    ctx.moveTo(-2.2, -2);
    ctx.lineTo(2.4, 1);
    ctx.moveTo(2.4, -2);
    ctx.lineTo(-2.2, 1);
    ctx.moveTo(5.6, -2);
    ctx.lineTo(9.8, 1);
    ctx.moveTo(9.8, -2);
    ctx.lineTo(5.6, 1);
    ctx.stroke();
  } else if (isBlink) {
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(3, 0);
    ctx.moveTo(5.5, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0.5, -0.4, 2.7, 3.3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.8, -0.4, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(1.1, -0.2, 1.8, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(8.3, -0.2, 1.7, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.8, -1.3, 0.85, 0, Math.PI * 2);
    ctx.arc(9, -1.3, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (isCheer) {
    ctx.fillStyle = '#991b1b';
    ctx.arc(4.8, 4.2, 3.6, 0, Math.PI);
    ctx.fill();
  } else if (isJump) {
    ctx.fillStyle = '#9a3412';
    ctx.ellipse(5, 5, 2.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isHurt) {
    ctx.arc(5, 7.6, 3.1, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.arc(4.8, 3.6, 3.3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  drawAvatarHeadwear(ctx, avatarId, av.hat, av.scarf, time);
  ctx.restore();

  drawLimbArm(ctx, -6.5, -32.5, frontArmAngle, frontElbow, av.coat, av.scarf, skin, lantern);

  ctx.restore();
  ctx.restore();
}

export interface RaceVehicleRenderParams {
  vehicle: RaceVehicle;
  avatarId: AvatarId;
  time: number;
  steer: number;
  boosting: boolean;
  hitFlash: boolean;
  speedNorm: number;
}

export function drawRaceVehicle2D(ctx: CanvasRenderingContext2D, params: RaceVehicleRenderParams) {
  const { vehicle, avatarId, time, steer, boosting, hitFlash, speedNorm } = params;
  const vOpt = VEHICLE_OPTIONS.find(v => v.id === vehicle) || VEHICLE_OPTIONS[0];
  const av = getAvatarPalette(avatarId);
  const bodyDark = shadeHex(vOpt.color, 0.72);
  const bodyLight = shadeHex(vOpt.color, 1.24);
  const bob = Math.sin(time * (12 + speedNorm * 14)) * (boosting ? 1.8 : 0.9);
  const tilt = steer * 0.24;
  const wheelAngle = steer * 0.42;
  const scarfWave = Math.sin(time * (18 + speedNorm * 12)) * 5.5;

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(tilt);

  if (boosting) {
    const flameLen = 30 + Math.sin(time * 48) * 9;
    const drawFlame = (fx: number, fy: number, w: number) => {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
      ctx.beginPath();
      ctx.moveTo(fx - w, fy);
      ctx.lineTo(fx, fy + flameLen);
      ctx.lineTo(fx + w, fy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.52, fy);
      ctx.lineTo(fx, fy + flameLen * 0.62);
      ctx.lineTo(fx + w * 0.52, fy);
      ctx.closePath();
      ctx.fill();
    };
    if (vehicle === 'mobil') {
      drawFlame(-10, 36, 6);
      drawFlame(10, 36, 6);
    } else if (vehicle === 'roket') {
      drawFlame(0, 34, 11);
    } else {
      drawFlame(0, 34, 7.5);
    }
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(3, 8, vehicle === 'motor' || vehicle === 'sepeda' ? 16 : 27, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawScarf = (sx: number, sy: number) => {
    ctx.fillStyle = av.scarf;
    ctx.beginPath();
    ctx.moveTo(sx - 3, sy);
    ctx.quadraticCurveTo(sx - 6 + scarfWave * 0.6 - steer * 10, sy + 14, sx + scarfWave - steer * 16, sy + 26);
    ctx.lineTo(sx + scarfWave - steer * 16 + 5, sy + 24);
    ctx.quadraticCurveTo(sx + 2 + scarfWave * 0.6 - steer * 10, sy + 12, sx + 3, sy);
    ctx.closePath();
    ctx.fill();
  };

  const drawDriverHelmet = (hx: number, hy: number, r: number) => {
    ctx.fillStyle = av.hat;
    ctx.beginPath();
    ctx.arc(hx, hy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(hx, hy - r * 0.28, r * 0.72, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(hx - r * 0.25, hy - r * 0.35, r * 0.28, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.fill();
  };

  if (vehicle === 'motor' || vehicle === 'sepeda') {
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(wheelAngle);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-5.5, -13, 11, 24, 5);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-6, 12, 12, 24, 5);
    ctx.fill();

    ctx.fillStyle = hitFlash ? '#ef4444' : vOpt.color;
    ctx.beginPath();
    ctx.roundRect(-11, -24, 22, 48, 11);
    ctx.fill();
    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-3.5, -22, 7, 44);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.lineTo(16, -11);
    ctx.stroke();

    ctx.fillStyle = av.coat;
    ctx.beginPath();
    ctx.ellipse(0, 3, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f7cba2';
    ctx.beginPath();
    ctx.arc(-11, -9, 3.2, 0, Math.PI * 2);
    ctx.arc(11, -9, 3.2, 0, Math.PI * 2);
    ctx.fill();

    drawScarf(0, 2);
    drawDriverHelmet(0, -2, 9.5);
  } else if (vehicle === 'roket') {
    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(-27, 36);
    ctx.lineTo(-11, 30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(27, 36);
    ctx.lineTo(11, 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-9, 28, 18, 8, 3);
    ctx.fill();

    ctx.fillStyle = hitFlash ? '#ef4444' : vOpt.color;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.quadraticCurveTo(20, -14, 17, 29);
    ctx.lineTo(-17, 29);
    ctx.quadraticCurveTo(-20, -14, 0, -44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyLight;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.quadraticCurveTo(-11, -12, -10, 26);
    ctx.lineTo(-2, 26);
    ctx.quadraticCurveTo(-3, -12, 0, -42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-15, 16, 30, 5);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -5, 10.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    drawDriverHelmet(0, -4, 7.6);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-3, -9, 4.5, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const drawWheel = (wx: number, wy: number, angle: number) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(angle);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-4.8, -9.5, 9.6, 19, 3.5);
      ctx.fill();
      ctx.restore();
    };
    drawWheel(-22, -20, wheelAngle);
    drawWheel(22, -20, wheelAngle);
    drawWheel(-22, 19, 0);
    drawWheel(22, 19, 0);

    ctx.fillStyle = hitFlash ? '#ef4444' : vOpt.color;
    ctx.beginPath();
    ctx.roundRect(-21, -37, 42, 74, [15, 15, 10, 10]);
    ctx.fill();

    ctx.fillStyle = bodyLight;
    ctx.beginPath();
    ctx.roundRect(-18.5, -34, 14, 66, [12, 4, 4, 8]);
    ctx.fill();

    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-4, -37, 8, 74);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.roundRect(-22, 29, 44, 7, 3);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-15.5, -16, 31, 26, 8);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-13.5, -14, 27, 9, [6, 6, 2, 2]);
    ctx.fill();

    drawScarf(0, 4);
    ctx.fillStyle = av.coat;
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawDriverHelmet(0, -1, 7.8);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(-17, -37, 8, 4, 2);
    ctx.roundRect(9, -37, 8, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-17, 34, 8, 3);
    ctx.fillRect(9, 34, 8, 3);
  }

  ctx.restore();
}
