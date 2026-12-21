import {
  type AvatarAccessoryId,
  type AvatarAgeGroup,
  type AvatarSkinTone,
  type AvatarGender,
  type AvatarStyle,
  getAvatarProfile,
} from './avatarProfile';
import { AVATAR_OPTIONS, VEHICLE_OPTIONS } from './templates';
import { KARAKTER_BERSAMA, gambarSiap, kartKarakter, tokohKarakter, type KarakterId } from './karakterBersama';
import type { AvatarId, RaceVehicle } from './types';

export type CharacterExpression = 'neutral' | 'happy' | 'focused' | 'surprised' | 'excited' | 'worried' | 'sad';

export type CharacterPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'interact'
  | 'think'
  | 'celebrate'
  | 'hurt'
  | 'defeat';

export interface CharacterAnimState {
  frontLegAngle: number;
  backLegAngle: number;
  frontKnee: number;
  backKnee: number;
  frontAnkle: number;
  backAnkle: number;
  frontArmAngle: number;
  backArmAngle: number;
  frontElbow: number;
  backElbow: number;
  bodyBob: number;
  bodyTilt: number;
  headTilt: number;
  headBob: number;
  packBob: number;
  scarfLift: number;
  windBoost: number;
  landRecover: number;
}

export interface CharacterRenderParams {
  avatarId: AvatarId;
  karakter?: KarakterId;
  time: number;
  pose: CharacterPose;
  gender?: AvatarGender;
  style?: AvatarStyle;
  accessory?: AvatarAccessoryId;
  ageGroup?: AvatarAgeGroup;
  skinTone?: AvatarSkinTone;
  expression?: CharacterExpression;
  walkPhase?: number;
  speedNorm?: number;
  vyNorm?: number;
  scaleX?: number;
  scaleY?: number;
  facing?: number;
  scale?: number;
  lean?: number;
  lantern?: boolean;
  animState?: CharacterAnimState;
}

export function createCharacterAnimState(): CharacterAnimState {
  return {
    frontLegAngle: 0,
    backLegAngle: 0,
    frontKnee: 0,
    backKnee: 0,
    frontAnkle: 0,
    backAnkle: 0,
    frontArmAngle: 0.06,
    backArmAngle: -0.04,
    frontElbow: -0.16,
    backElbow: -0.14,
    bodyBob: 0,
    bodyTilt: 0,
    headTilt: 0,
    headBob: 0,
    packBob: 0,
    scarfLift: 0,
    windBoost: 2,
    landRecover: 0,
  };
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function computeTargetPose(
  pose: CharacterPose,
  time: number,
  walkPhase: number,
  speedNorm: number,
  vyNorm: number,
  lean: number,
  lantern: boolean,
  landRecover: number,
): CharacterAnimState {
  const isRunning = pose === 'run';
  const isWalking = pose === 'walk' || isRunning;
  const isAirborne = pose === 'jump' || pose === 'fall';
  const isJump = pose === 'jump';
  const isInteract = pose === 'interact';
  const isThink = pose === 'think';
  const isCheer = pose === 'celebrate';
  const isHurt = pose === 'hurt';
  const isDefeat = pose === 'defeat';

  const sp = clamp(isRunning ? Math.max(1.12, speedNorm) : speedNorm, 0, 1.45);
  const gaitAmp = isWalking ? Math.max(0.45, Math.min(isRunning ? 1.32 : 1.15, sp)) : 0;

  const s = Math.sin(walkPhase);
  const c = Math.cos(walkPhase);
  const doubleWave = -Math.cos(walkPhase * 2);

  const breath = pose === 'idle' || isThink ? Math.sin(time * 2.7) : 0;
  const walkDip = isWalking ? (doubleWave * (isRunning ? 3.2 : 2.4) + (isRunning ? 2.4 : 1.8)) * gaitAmp : 0;
  const cheerBounce = isCheer ? Math.abs(Math.sin(time * 10.5)) * 7.2 : 0;
  const landDip = landRecover * 5.2;
  const defeatDrop = isDefeat ? 3.4 : 0;

  let bodyBob = -walkDip - cheerBounce + breath * 1.15 + landDip + defeatDrop;
  let headBob = breath * 0.45;
  let packBob = 0;

  let frontLegAngle = 0;
  let backLegAngle = 0;
  let frontKnee = 0;
  let backKnee = 0;
  let frontAnkle = 0;
  let backAnkle = 0;
  let frontArmAngle = Math.sin(time * 2.2) * 0.075 + 0.06;
  let backArmAngle = -Math.sin(time * 2.2) * 0.075 - 0.04;
  let frontElbow = -0.16;
  let backElbow = -0.14;
  let bodyTilt = lean;
  let headTilt = pose === 'idle' ? Math.sin(time * 1.35) * 0.032 : 0;
  let scarfLift = 0;
  let windBoost = 2 + sp * 3;

  if (isWalking) {
    const passFront = Math.max(0, c);
    const passBack = Math.max(0, -c);
    const pushFront = Math.max(0, -s);
    const pushBack = Math.max(0, s);

    frontLegAngle = s * (isRunning ? 0.84 : 0.72) * gaitAmp;
    backLegAngle = -s * (isRunning ? 0.84 : 0.72) * gaitAmp;

    frontKnee = (0.08 + passFront * (isRunning ? 0.84 : 0.68) + pushFront * 0.14) * gaitAmp;
    backKnee = (0.08 + passBack * (isRunning ? 0.84 : 0.68) + pushBack * 0.14) * gaitAmp;

    frontAnkle = (passFront * -0.22 + pushFront * 0.34 - Math.max(0, s) * 0.12) * gaitAmp;
    backAnkle = (passBack * -0.22 + pushBack * 0.34 - Math.max(0, -s) * 0.12) * gaitAmp;

    const armLag = Math.sin(walkPhase - 0.25);
    frontArmAngle = -armLag * (isRunning ? 0.96 : 0.78) * gaitAmp;
    backArmAngle = armLag * (isRunning ? 0.96 : 0.78) * gaitAmp;
    frontElbow = (isRunning ? -0.78 : -0.28) - Math.max(0, -armLag) * 0.56 * gaitAmp;
    backElbow = (isRunning ? -0.78 : -0.28) - Math.max(0, armLag) * 0.56 * gaitAmp;

    bodyTilt = lean + (isRunning ? 0.14 : 0) + Math.sin(walkPhase * 2) * 0.025 * gaitAmp;
    headTilt = -bodyTilt * 0.4 + Math.sin(walkPhase * 2 - 0.6) * 0.035 * gaitAmp;
    headBob = Math.sin(walkPhase * 2 - 0.55) * 1.55 * gaitAmp;
    packBob = Math.sin(walkPhase * 2 - 0.9) * 2.1 * gaitAmp;
    windBoost = (isRunning ? 15 : 9) + sp * 12;
  } else if (isAirborne) {
    const tAir = clamp(vyNorm, -1, 1);
    const u = (tAir + 1) * 0.5;
    const apex = 1 - Math.abs(tAir);

    frontLegAngle = -0.58 + u * 0.88 - apex * 0.12;
    backLegAngle = 0.42 - u * 0.72 + apex * 0.06;
    frontKnee = 0.84 - u * 0.56 + apex * 0.22;
    backKnee = 0.5 + u * 0.16 + apex * 0.18;
    frontAnkle = 0.36 - u * 0.52;
    backAnkle = 0.42 - u * 0.48;

    frontArmAngle = -2.35 + u * 1.15 - apex * 0.16;
    backArmAngle = -1.9 + u * 1.05;
    frontElbow = -0.32 - u * 0.26 - apex * 0.12;
    backElbow = -0.4 - u * 0.2;

    bodyTilt = (isJump ? 0.11 : -0.06) * (1 - u * 0.8) + u * -0.07 + lean * 0.35;
    headTilt = -0.08 + u * 0.16;
    bodyBob = Math.sin(time * 5.2) * 0.9 * apex;
    headBob = -tAir * 1.1;
    packBob = -tAir * 2.2;
    scarfLift = 9 - u * 21;
    windBoost = 11 + Math.abs(tAir) * 6;
  } else if (isInteract) {
    const reach = Math.sin(time * 8.5) * 0.12;
    frontArmAngle = -1.25 + reach;
    frontElbow = -0.35 + reach * 0.5;
    backArmAngle = -0.35;
    backElbow = -0.4;
    bodyTilt = 0.12;
    headTilt = 0.06;
    frontKnee = 0.16;
    backKnee = 0.14;
    windBoost = 4;
  } else if (isThink) {
    const nod = Math.sin(time * 2.4) * 0.05;
    frontArmAngle = -0.95;
    frontElbow = -1.65 + nod;
    backArmAngle = 0.18;
    backElbow = -0.5;
    bodyTilt = -0.03;
    headTilt = 0.12 + nod;
    windBoost = 2.5;
  } else if (isCheer) {
    const wave = Math.sin(time * 12) * 0.24;
    frontArmAngle = -2.65 + wave;
    frontElbow = -0.25;
    backArmAngle = -2.45 - wave;
    backElbow = -0.3;
    frontLegAngle = -0.18;
    backLegAngle = 0.18;
    frontKnee = 0.12;
    backKnee = 0.12;
    bodyTilt = Math.sin(time * 5.2) * 0.06;
    headTilt = Math.sin(time * 5.2) * -0.08;
    headBob = Math.sin(time * 10.5 - 0.5) * 1.2;
    packBob = Math.sin(time * 10.5 - 0.8) * 1.8;
    windBoost = 6.5;
  } else if (isHurt) {
    const shake = Math.sin(time * 32) * 0.08;
    bodyTilt = -0.18 + shake;
    headTilt = -0.12 + shake;
    frontArmAngle = -0.75;
    frontElbow = -0.9;
    backArmAngle = 0.35;
    backElbow = -0.6;
    frontKnee = 0.18;
    backKnee = 0.24;
  } else if (isDefeat) {
    bodyTilt = 0.22;
    headTilt = 0.26 + Math.sin(time * 2.2) * 0.04;
    frontArmAngle = 0.32;
    frontElbow = -0.12;
    backArmAngle = 0.24;
    backElbow = -0.1;
    frontLegAngle = -0.14;
    backLegAngle = 0.14;
    frontKnee = 0.32;
    backKnee = 0.32;
    windBoost = 1.5;
  } else if (landRecover > 0.02) {
    frontLegAngle = -0.16 * landRecover;
    backLegAngle = 0.14 * landRecover;
    frontKnee = 0.42 * landRecover;
    backKnee = 0.38 * landRecover;
    frontAnkle = -0.18 * landRecover;
    backAnkle = -0.16 * landRecover;
    frontArmAngle += -0.45 * landRecover;
    backArmAngle += 0.38 * landRecover;
    bodyTilt = 0.1 * landRecover;
    headTilt = -0.06 * landRecover;
    packBob = 2.4 * landRecover;
  }

  if (lantern && !isAirborne && !isCheer && !isHurt) {
    frontArmAngle = -0.68 + Math.sin(time * 3.1 + walkPhase * 0.5) * 0.075;
    frontElbow = -0.32;
  }

  return {
    frontLegAngle,
    backLegAngle,
    frontKnee,
    backKnee,
    frontAnkle,
    backAnkle,
    frontArmAngle,
    backArmAngle,
    frontElbow,
    backElbow,
    bodyBob,
    bodyTilt,
    headTilt,
    headBob,
    packBob,
    scarfLift,
    windBoost,
    landRecover,
  };
}

export function stepCharacterAnim(
  state: CharacterAnimState,
  dt: number,
  input: {
    pose: CharacterPose;
    time: number;
    walkPhase?: number;
    speedNorm?: number;
    vyNorm?: number;
    lean?: number;
    lantern?: boolean;
  },
) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  state.landRecover = Math.max(0, state.landRecover - safeDt * 5.2);

  const fallbackVy = input.pose === 'jump' ? -0.75 : input.pose === 'fall' ? 0.8 : 0;
  const vyNorm = typeof input.vyNorm === 'number' ? input.vyNorm : fallbackVy;
  const target = computeTargetPose(
    input.pose,
    input.time,
    input.walkPhase || 0,
    input.speedNorm || 0,
    vyNorm,
    input.lean || 0,
    Boolean(input.lantern),
    state.landRecover,
  );

  const limbRate = input.pose === 'run' ? 28 : input.pose === 'walk' ? 24 : input.pose === 'jump' || input.pose === 'fall' ? 18 : input.pose === 'hurt' ? 28 : 14;
  const bodyRate = input.pose === 'walk' || input.pose === 'run' ? 22 : 15;
  const lagRate = 11;

  state.frontLegAngle = damp(state.frontLegAngle, target.frontLegAngle, limbRate, safeDt);
  state.backLegAngle = damp(state.backLegAngle, target.backLegAngle, limbRate, safeDt);
  state.frontKnee = damp(state.frontKnee, target.frontKnee, limbRate, safeDt);
  state.backKnee = damp(state.backKnee, target.backKnee, limbRate, safeDt);
  state.frontAnkle = damp(state.frontAnkle, target.frontAnkle, limbRate, safeDt);
  state.backAnkle = damp(state.backAnkle, target.backAnkle, limbRate, safeDt);
  state.frontArmAngle = damp(state.frontArmAngle, target.frontArmAngle, limbRate, safeDt);
  state.backArmAngle = damp(state.backArmAngle, target.backArmAngle, limbRate, safeDt);
  state.frontElbow = damp(state.frontElbow, target.frontElbow, limbRate, safeDt);
  state.backElbow = damp(state.backElbow, target.backElbow, limbRate, safeDt);
  state.bodyBob = damp(state.bodyBob, target.bodyBob, bodyRate, safeDt);
  state.bodyTilt = damp(state.bodyTilt, target.bodyTilt, bodyRate, safeDt);
  state.headTilt = damp(state.headTilt, target.headTilt, lagRate, safeDt);
  state.headBob = damp(state.headBob, target.headBob, lagRate, safeDt);
  state.packBob = damp(state.packBob, target.packBob, lagRate, safeDt);
  state.scarfLift = damp(state.scarfLift, target.scarfLift, 10, safeDt);
  state.windBoost = damp(state.windBoost, target.windBoost, 8, safeDt);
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
  ankleAngle = 0,
  feminine = false,
  skinColor = '#fde0c8',
  sockTrimColor = '#f43f5e',
) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(thighAngle);
  if (feminine) {
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.roundRect(-3.8, -1, 7.6, 8.6, 3.6);
    ctx.fill();
    ctx.fillStyle = pantColor;
    ctx.beginPath();
    ctx.roundRect(-3.9, 4.2, 7.8, 5.2, 2.2);
    ctx.fill();
    ctx.fillStyle = sockTrimColor;
    ctx.fillRect(-3.9, 4.2, 7.8, 1.9);
    ctx.translate(0, 7.5);
    ctx.rotate(kneeBend);
    ctx.fillStyle = pantColor;
    ctx.beginPath();
    ctx.roundRect(-3.6, -1, 7.2, 8.0, 3.4);
    ctx.fill();
    ctx.translate(0, 6.2);
    ctx.rotate(ankleAngle);
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(-4.1, -1.2, 10.8, 6.0, [2.8, 4.8, 2.6, 2.6]);
    ctx.fill();
    ctx.fillStyle = soleColor;
    ctx.fillRect(-4.1, 3.4, 10.8, 1.8);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(-1.4, -0.4, 3.2, 1.6, 0.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(1.8, 0.2, 3.6, 1.7, 0.9);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, -1, 9, 10, 4);
  ctx.fill();
  ctx.translate(0, 7.5);
  ctx.rotate(kneeBend);
  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.roundRect(-4.2, -1, 8.4, 8.2, 3.8);
  ctx.fill();
  ctx.translate(0, 6.2);
  ctx.rotate(ankleAngle);
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.roundRect(-4.6, -1, 12.4, 6.2, [3, 4.5, 2.5, 2.5]);
  ctx.fill();
  ctx.fillStyle = soleColor;
  ctx.fillRect(-4.6, 3.6, 12.4, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.roundRect(1, -0.2, 4.5, 2, 1);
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
  feminine = false,
) {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(armAngle);
  ctx.fillStyle = sleeveColor;
  ctx.beginPath();
  if (feminine) {
    ctx.roundRect(-3.6, -2, 7.2, 11.4, 3.6);
  } else {
    ctx.roundRect(-4.2, -2, 8.4, 12, 4);
  }
  ctx.fill();
  ctx.translate(0, 8.5);
  ctx.rotate(elbowBend);
  ctx.fillStyle = sleeveColor;
  ctx.beginPath();
  if (feminine) {
    ctx.roundRect(-3.2, -1.5, 6.4, 9.6, 3.2);
  } else {
    ctx.roundRect(-3.8, -1.5, 7.6, 10.2, 3.5);
  }
  ctx.fill();
  ctx.fillStyle = cuffColor;
  ctx.beginPath();
  if (feminine) {
    ctx.roundRect(-3.8, 5.8, 7.6, 3.2, 1.6);
  } else {
    ctx.roundRect(-4.2, 6.5, 8.4, 3, 1.5);
  }
  ctx.fill();
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, feminine ? 10.6 : 11.2, feminine ? 3.8 : 4.3, 0, Math.PI * 2);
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

  if (avatarId === 'penjelajah') return;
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

function drawCuteRibbonBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  tilt = 0,
) {
  const bowDark = shadeHex(color, 0.76);
  const bowLight = shadeHex(color, 1.24);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  ctx.fillStyle = bowDark;
  ctx.beginPath();
  ctx.moveTo(-size * 0.15, size * 0.2);
  ctx.lineTo(-size * 0.75, size * 1.15);
  ctx.lineTo(-size * 0.15, size * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(size * 0.15, size * 0.2);
  ctx.lineTo(size * 0.75, size * 1.15);
  ctx.lineTo(size * 0.15, size * 0.92);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-size * 1.15, -size * 0.85, -size * 1.05, size * 0.15);
  ctx.quadraticCurveTo(-size * 0.95, size * 0.78, 0, size * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 1.15, -size * 0.85, size * 1.05, size * 0.15);
  ctx.quadraticCurveTo(size * 0.95, size * 0.78, 0, size * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = bowLight;
  ctx.beginPath();
  ctx.ellipse(-size * 0.56, -size * 0.16, size * 0.28, size * 0.16, -0.35, 0, Math.PI * 2);
  ctx.ellipse(size * 0.56, -size * 0.16, size * 0.28, size * 0.16, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bowDark;
  ctx.beginPath();
  ctx.arc(0, size * 0.08, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bowLight;
  ctx.beginPath();
  ctx.arc(-size * 0.07, -size * 0.02, size * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  gender: AvatarGender,
  style: AvatarStyle,
  hairColor: string,
  accentColor: string,
  time: number,
  windBoost: number,
  scarfLift: number,
) {
  if (gender !== 'perempuan') return;
  const wave = Math.sin(time * 5.2) * 2.6;
  const hairDark = shadeHex(hairColor, 0.74);
  const hairLight = shadeHex(hairColor, 1.38);

  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.ellipse(-4.5, 1.5, 11.4, 11.8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'klasik') {
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(-11.5, -5.5);
    ctx.quadraticCurveTo(-23.5 - windBoost * 0.45, -3.5 + wave + scarfLift * 0.35, -27 - windBoost * 0.68, 10.5 + wave + scarfLift * 0.55);
    ctx.quadraticCurveTo(-21.5 - windBoost * 0.35, 16 + wave * 0.7, -14.5, 8.5 + wave * 0.4);
    ctx.quadraticCurveTo(-18, 12.5, -13.5, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-11, -5.5);
    ctx.quadraticCurveTo(-21.5 - windBoost * 0.4, -4.5 + wave * 0.85 + scarfLift * 0.3, -24.5 - windBoost * 0.58, 7.5 + wave * 0.9 + scarfLift * 0.45);
    ctx.quadraticCurveTo(-19.5 - windBoost * 0.25, 11 + wave * 0.55, -12, 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairLight;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14.5, -2.5);
    ctx.quadraticCurveTo(-19.5 - windBoost * 0.25, 0.5 + wave * 0.65, -21.5 - windBoost * 0.4, 6.2 + wave * 0.75);
    ctx.stroke();

    drawCuteRibbonBow(ctx, -11.6, -4.6, 4.4, shadeHex(accentColor, 1.12), -0.35);
    return;
  }

  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.moveTo(-11, -8);
  ctx.quadraticCurveTo(-19 - windBoost * 0.28, 3 + wave * 0.45, -18.5 - windBoost * 0.36, 13.8 + wave * 0.5);
  ctx.quadraticCurveTo(-11.5, 16.5 + wave * 0.3, -4, 12.5);
  ctx.lineTo(10.5, 11.5);
  ctx.quadraticCurveTo(13.5, 5, 11, -4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.moveTo(-10.5, -7);
  ctx.quadraticCurveTo(-17.5 - windBoost * 0.22, 2.5 + wave * 0.4, -16.5 - windBoost * 0.28, 12 + wave * 0.42);
  ctx.quadraticCurveTo(-10.5, 14.5 + wave * 0.25, -4, 10.8);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = hairLight;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12.5, -1.5);
  ctx.quadraticCurveTo(-15.2 - windBoost * 0.16, 4 + wave * 0.35, -14.2 - windBoost * 0.22, 9.5 + wave * 0.38);
  ctx.stroke();
}

function drawFrontHairDetail(
  ctx: CanvasRenderingContext2D,
  gender: AvatarGender,
  style: AvatarStyle,
  hairColor: string,
  accentColor: string,
) {
  ctx.fillStyle = hairColor;
  if (gender === 'perempuan') {
    const hairLight = shadeHex(hairColor, 1.38);
    ctx.beginPath();
    ctx.arc(-1.8, -3.6, 11.7, Math.PI * 0.72, Math.PI * 1.94);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-11.2, -5.8);
    ctx.quadraticCurveTo(-3.5, -13.2, 5.2, -10.5);
    ctx.quadraticCurveTo(10.8, -7.2, 12.2, 0.2);
    ctx.quadraticCurveTo(8.5, -4.4, 3.6, -5.8);
    ctx.quadraticCurveTo(1.8, -4.2, 0.2, -5.8);
    ctx.quadraticCurveTo(-5.5, -5.2, -9.8, -1.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-12.2, -3.2);
    ctx.quadraticCurveTo(-13.2, 4.5, -10.2, style === 'petualang' ? 12.4 : 8.8);
    ctx.quadraticCurveTo(-7.2, 6.2, -7.6, -2.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(9.8, -4.5);
    ctx.quadraticCurveTo(12.6, 0.5, 11.4, 5.8);
    ctx.quadraticCurveTo(9.5, 2.2, 8.8, -2.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairLight;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-1.2, -7.8, 6.6, Math.PI * 1.15, Math.PI * 1.72);
    ctx.stroke();

    if (style === 'petualang') {
      ctx.strokeStyle = shadeHex(accentColor, 0.8);
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-1.8, -3.6, 11.6, Math.PI * 1.02, Math.PI * 1.98);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-1.8, -3.8, 11.6, Math.PI * 1.04, Math.PI * 1.96);
      ctx.stroke();
    } else {
      ctx.fillStyle = shadeHex(accentColor, 1.15);
      ctx.beginPath();
      ctx.roundRect(-9.6, -5.8, 4.8, 2.1, 1.05);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(-6.0, -4.75, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.beginPath();
  ctx.arc(-3, -3.5, 11.2, Math.PI * 0.68, Math.PI * 1.9);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-12.6, -4.5, 6, 8.5, 3);
  ctx.fill();
  if (style === 'petualang') {
    ctx.fillStyle = hairColor;
    const duri: Array<[number, number, number, number]> = [[-12, -6, -16, -13], [-7, -10, -9, -18], [-1, -12, 1, -20], [5, -11, 9, -18], [10, -7, 15, -11]];
    for (const [x, y, tx, ty] of duri) {
      ctx.beginPath();
      ctx.moveTo(x - 3.2, y + 1.5);
      ctx.lineTo(tx, ty);
      ctx.lineTo(x + 3.2, y + 1.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = shadeHex(hairColor, 1.4);
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.5, -10);
    ctx.lineTo(-8.2, -15.5);
    ctx.moveTo(2, -11.5);
    ctx.lineTo(1.5, -17);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = hairColor;
  const acak: Array<[number, number, number, number]> = [[-11, -7, -15, -12], [-4, -11, -6, -16.5], [3, -11.5, 6, -16], [9, -8, 13.5, -10.5]];
  for (const [x, y, tx, ty] of acak) {
    ctx.beginPath();
    ctx.moveTo(x - 3.6, y + 1.8);
    ctx.quadraticCurveTo(tx - 1, ty + 2, tx, ty);
    ctx.quadraticCurveTo(tx + 1.5, ty + 3, x + 3.6, y + 1.4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKepalaGambar(ctx: CanvasRenderingContext2D, img: HTMLImageElement, ekspresi: CharacterExpression, time: number) {
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const w = 42;
  const h = (w * sh) / sw;
  ctx.drawImage(img, 0, 0, sw, sh, -w / 2 + 1, 14 - h, w, h);
  ctx.save();
  if (ekspresi === 'happy' || ekspresi === 'excited') {
    ctx.fillStyle = '#facc15';
    for (const [x, y, r] of [[19, -24, 2.6], [23, -15, 1.7]] as const) {
      const k = r * (1 + 0.25 * Math.sin(time * 6 + x));
      ctx.beginPath();
      ctx.moveTo(x, y - k * 1.8);
      ctx.lineTo(x + k * 0.5, y - k * 0.5);
      ctx.lineTo(x + k * 1.8, y);
      ctx.lineTo(x + k * 0.5, y + k * 0.5);
      ctx.lineTo(x, y + k * 1.8);
      ctx.lineTo(x - k * 0.5, y + k * 0.5);
      ctx.lineTo(x - k * 1.8, y);
      ctx.lineTo(x - k * 0.5, y - k * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (ekspresi === 'surprised') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(18, -30, 4, 10, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, -16.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (ekspresi === 'sad' || ekspresi === 'worried') {
    const x = ekspresi === 'sad' ? 9 : 17;
    const y = (ekspresi === 'sad' ? 2 : -14) + ((time * 8) % 4);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.quadraticCurveTo(x + 3, y, x, y + 2.4);
    ctx.quadraticCurveTo(x - 3, y, x, y - 4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCharacter2D(ctx: CanvasRenderingContext2D, params: CharacterRenderParams) {
  const shared = getAvatarProfile();
  const kb = KARAKTER_BERSAMA[params.karakter || shared.karakter] || KARAKTER_BERSAMA.rutu;
  const {
    avatarId,
    time,
    pose,
    gender = kb.gender,
    style = kb.style,
    accessory = shared.accessory,
    ageGroup = shared.ageGroup,
    skinTone = shared.skinTone,
    expression,
    walkPhase = 0,
    speedNorm = 0,
    vyNorm,
    scaleX = 1,
    scaleY = 1,
    facing = 1,
    scale = 1,
    lean = 0,
    lantern = false,
    animState,
  } = params;

  const av = { ...getAvatarPalette(avatarId), coat: kb.baju, scarf: kb.bajuGaris };
  const aksen = kb.aksen;
  const coatDark = shadeHex(av.coat, 0.78);
  const coatLight = shadeHex(av.coat, 1.18);
  const scarfDark = shadeHex(av.scarf, 0.8);
  const isGirl = gender === 'perempuan';
  const skinPalette: Record<AvatarSkinTone, [string, string]> = {
    cerah: ['#ffe6d2', '#edc2a5'],
    'kuning-langsat': ['#f6d2ad', '#dcae83'],
    'sawo-matang': ['#c98e62', '#a96d49'],
    gelap: ['#8d5a3b', '#70432f'],
  };
  const [skin, skinShade] = skinPalette[skinTone];
  const resolvedExpression: CharacterExpression = expression || (pose === 'celebrate' ? 'happy' : pose === 'hurt' ? 'surprised' : pose === 'defeat' ? 'sad' : pose === 'think' ? 'focused' : pose === 'jump' || pose === 'fall' ? 'excited' : 'neutral');
  const isHappyFace = resolvedExpression === 'happy' || resolvedExpression === 'excited';
  const isSurprisedFace = resolvedExpression === 'surprised';
  const isFocusedFace = resolvedExpression === 'focused';
  const isWorriedFace = resolvedExpression === 'worried';
  const isSadFace = resolvedExpression === 'sad';
  const ageHeadScale = ageGroup === 'sd' ? 1.14 : ageGroup === 'smp' ? 1.07 : 1;
  const ageBodyScale = ageGroup === 'sd' ? 0.94 : ageGroup === 'smp' ? 0.98 : 1;
  const pantFront = shadeHex(kb.baju, 0.86);
  const pantBack = shadeHex(kb.baju, 0.66);
  const bootFront = isGirl ? (style === 'klasik' ? '#881337' : '#9a3412') : '#6b3818';
  const bootBack = isGirl ? (style === 'klasik' ? '#5e0d26' : '#6c240c') : '#4a2610';
  const sole = '#1e1b18';
  const hairColor = kb.rambut;

  const isWalking = pose === 'walk' || pose === 'run';
  const isJump = pose === 'jump';
  const isFall = pose === 'fall';
  const isCheer = pose === 'celebrate';
  const isHurt = pose === 'hurt';
  const isDefeat = pose === 'defeat';
  const isThink = pose === 'think';

  const fallbackVy = isJump ? -0.75 : isFall ? 0.8 : 0;
  const poseState = animState || computeTargetPose(
    pose,
    time,
    walkPhase,
    speedNorm,
    typeof vyNorm === 'number' ? vyNorm : fallbackVy,
    lean,
    lantern,
    0,
  );

  const {
    frontLegAngle,
    backLegAngle,
    frontKnee,
    backKnee,
    frontAnkle,
    backAnkle,
    frontArmAngle,
    backArmAngle,
    frontElbow,
    backElbow,
    bodyBob,
    bodyTilt,
    headTilt,
    headBob,
    packBob,
    scarfLift,
    windBoost,
  } = poseState;

  ctx.save();
  ctx.scale(facing * scale * scaleX, scale * scaleY);
  ctx.translate(0, bodyBob);

  const scarfPhase = isWalking ? walkPhase * 1.1 + time * 4 : time * (isJump || isFall ? 8.5 : 5.2);
  const waveAmp = isWalking ? 4.4 + Math.min(2.6, speedNorm * 2.2) : isJump || isFall ? 5.2 : 3.2;
  const wave1 = Math.sin(scarfPhase) * waveAmp;
  const wave2 = Math.cos(scarfPhase - 0.9) * (waveAmp * 1.18);

  if (accessory === 'jubah') {
    const capeColor = shadeHex(av.scarf, 0.86);
    ctx.fillStyle = shadeHex(av.scarf, 0.62);
    ctx.beginPath();
    ctx.moveTo(-7, -36);
    ctx.quadraticCurveTo(-24 - windBoost * 0.65, -24 + wave1 * 0.8 + scarfLift * 0.4, -29 - windBoost * 1.05, -7 + wave2 + scarfLift);
    ctx.lineTo(-10 - windBoost * 0.3, -11 + wave1 * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = capeColor;
    ctx.beginPath();
    ctx.moveTo(-6, -37);
    ctx.quadraticCurveTo(-21 - windBoost * 0.5, -26 + wave1 * 0.7 + scarfLift * 0.3, -25 - windBoost * 0.88, -10 + wave2 + scarfLift);
    ctx.lineTo(-9, -14);
    ctx.closePath();
    ctx.fill();
  }

  if (accessory === 'sayap') {
    const flap = Math.sin(time * (isJump || isCheer ? 14 : 6)) * 0.16;
    ctx.save();
    ctx.translate(-12, -31);
    ctx.rotate(-0.35 + flap);
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -14, -24, -2);
    ctx.quadraticCurveTo(-16, 4, -10, 2);
    ctx.quadraticCurveTo(-14, 10, -4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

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
  ctx.scale(1, ageBodyScale);
  ctx.rotate(bodyTilt);
  ctx.translate(0, 18);

  drawLimbLeg(
    ctx,
    4.0,
    -19,
    backLegAngle,
    backKnee,
    pantBack,
    bootBack,
    sole,
    backAnkle,
    isGirl,
    skinShade,
    scarfDark,
  );
  drawLimbArm(ctx, isGirl ? 7.0 : 8, -32.5, backArmAngle, backElbow, coatDark, scarfDark, skinShade, false, isGirl);

  ctx.save();
  ctx.translate(0, packBob);
  ctx.fillStyle = isGirl ? '#c2410c' : '#9a4414';
  ctx.beginPath();
  ctx.roundRect(isGirl ? -17.2 : -18.5, isGirl ? -35.8 : -36.5, isGirl ? 9.2 : 10, isGirl ? 16.2 : 18, 4.5);
  ctx.fill();
  ctx.fillStyle = isGirl ? '#9a3412' : '#78350f';
  ctx.beginPath();
  ctx.roundRect(isGirl ? -17.2 : -18.5, isGirl ? -35.8 : -36.5, isGirl ? 9.2 : 10, 5.8, [4.5, 4.5, 2, 2]);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  if (isGirl) {
    ctx.beginPath();
    ctx.arc(-13.2, -30.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-15.5, -31.8, 3.6, 2.8);
  }
  ctx.restore();

  if (isGirl) {
    const skirtSwing = isWalking ? Math.sin(walkPhase) * 1.1 : 0;
    const skirtMain = style === 'klasik' ? shadeHex(av.coat, 0.94) : shadeHex(av.coat, 0.8);
    const skirtFold = style === 'klasik' ? coatDark : '#1e293b';

    ctx.fillStyle = av.coat;
    ctx.beginPath();
    ctx.moveTo(-9.6, -37.2);
    ctx.lineTo(9.6, -37.2);
    ctx.lineTo(8.3, -22.5);
    ctx.lineTo(-8.3, -22.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coatLight;
    ctx.beginPath();
    ctx.moveTo(-8.5, -36.2);
    ctx.lineTo(-1.2, -36.2);
    ctx.lineTo(-1.6, -23.5);
    ctx.lineTo(-7.5, -23.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = coatDark;
    ctx.beginPath();
    ctx.moveTo(2.4, -35.5);
    ctx.lineTo(9.3, -35.5);
    ctx.lineTo(8.2, -23);
    ctx.lineTo(2.4, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(-4.2, -32.4, 4.4, 2.3, 0.28, 0, Math.PI * 2);
    ctx.ellipse(4.4, -32.4, 4.4, 2.3, -0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skirtMain;
    ctx.beginPath();
    ctx.moveTo(-8.3, -23.2);
    ctx.lineTo(8.3, -23.2);
    ctx.lineTo(13.8 + skirtSwing, -13.6);
    ctx.quadraticCurveTo(skirtSwing * 0.4, -11.4, -13.8 + skirtSwing, -13.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = skirtFold;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.8, -22.5);
    ctx.lineTo(-8.6 + skirtSwing * 0.85, -13.4);
    ctx.moveTo(-0.5, -22.5);
    ctx.lineTo(-1.4 + skirtSwing * 0.55, -12.9);
    ctx.moveTo(4.2, -22.5);
    ctx.lineTo(6.8 + skirtSwing * 0.85, -13.2);
    ctx.stroke();

    ctx.strokeStyle = style === 'klasik' ? '#fff7ed' : shadeHex(av.scarf, 1.2);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12.6 + skirtSwing * 0.9, -15.1);
    ctx.quadraticCurveTo(skirtSwing * 0.4, -13.2, 12.6 + skirtSwing * 0.9, -15.1);
    ctx.stroke();

    if (style === 'petualang') {
      ctx.fillStyle = av.coat;
      ctx.beginPath();
      ctx.roundRect(-8.8, -21.2, 4.6, 4.2, 1.2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(0.2, -31, 1.4, 8);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(-1.8, -28.4, 1.15, 0, Math.PI * 2);
    ctx.arc(-1.8, -25.2, 1.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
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
  }

  if (accessory === 'kompas') {
    const cx = isGirl ? 4.8 : 5.5;
    const cy = isGirl ? -27.5 : -27;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, cy, isGirl ? 3.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, isGirl ? 2.3 : 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 2);
    ctx.lineTo(cx + 1, cy);
    ctx.lineTo(cx - 1, cy);
    ctx.closePath();
    ctx.fill();
  }

  if (isGirl) {
    ctx.fillStyle = '#6d2e16';
    ctx.beginPath();
    ctx.roundRect(-9.2, -24.2, 18.4, 3.4, 1.4);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(0.8, -24.7, 4.4, 4.4, 1.6);
    ctx.fill();

    ctx.fillStyle = av.scarf;
    ctx.beginPath();
    ctx.roundRect(-10.8, -38.4, 21.6, 5.8, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.roundRect(-8.8, -37.5, 12, 1.7, 0.9);
    ctx.fill();
    drawCuteRibbonBow(ctx, 3.6, -33.4, 3.8, shadeHex(av.scarf, 1.18), 0.12);
  } else {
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
  }

  drawLimbLeg(
    ctx,
    -4.0,
    -19,
    frontLegAngle,
    frontKnee,
    pantFront,
    bootFront,
    sole,
    frontAnkle,
    isGirl,
    skin,
    av.scarf,
  );

  ctx.save();
  ctx.translate(0, -47.5 + headBob);
  ctx.rotate(headTilt);
  ctx.scale(ageHeadScale, ageHeadScale);

  const kepalaImg = gambarSiap(tokohKarakter(kb.id));
  if (kepalaImg) drawKepalaGambar(ctx, kepalaImg, resolvedExpression, time);
  else {
  drawBackHair(ctx, gender, style, hairColor, aksen, time, windBoost, scarfLift);

  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.arc(-12.0, 1.6, isGirl ? 2.9 : 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(isGirl ? 0.3 : 0.5, isGirl ? 0.3 : 0, isGirl ? 12.9 : 13.2, isGirl ? 12.3 : 12.6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawFrontHairDetail(ctx, gender, style, hairColor, aksen);

  ctx.fillStyle = isGirl ? 'rgba(244, 114, 182, 0.54)' : 'rgba(251, 113, 133, 0.36)';
  ctx.beginPath();
  ctx.ellipse(9.5, 3.3, isGirl ? 3.4 : 3.2, isGirl ? 2.1 : 2, 0, 0, Math.PI * 2);
  ctx.ellipse(-2.6, 3.6, isGirl ? 3.0 : 2.8, isGirl ? 1.9 : 1.8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isGirl) {
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.48)';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8.5, 3.6);
    ctx.lineTo(9.3, 2.7);
    ctx.moveTo(10.0, 3.8);
    ctx.lineTo(10.8, 2.9);
    ctx.moveTo(-3.4, 3.9);
    ctx.lineTo(-2.6, 3.0);
    ctx.moveTo(-2.0, 4.1);
    ctx.lineTo(-1.2, 3.2);
    ctx.stroke();
  }

  const blinkCycle = time % 4.1;
  const isBlink = !isHappyFace && !isSurprisedFace && !isSadFace && !isWorriedFace && blinkCycle > 3.94;

  if (isGirl) {
    ctx.strokeStyle = shadeHex(hairColor, 0.85);
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    const browLift = isFocusedFace ? -0.9 : isHappyFace ? -0.5 : isWorriedFace || isSadFace ? 0.8 : isSurprisedFace ? -1.1 : 0;
    ctx.beginPath();
    ctx.moveTo(-1.6, -5.1 + browLift);
    ctx.quadraticCurveTo(0.6, -6.0 + browLift, 2.8, -5.2 + browLift);
    ctx.moveTo(5.6, -5.2 + browLift);
    ctx.quadraticCurveTo(7.7, -6.0 + browLift, 9.7, -5.0 + browLift);
    ctx.stroke();
  }

  ctx.strokeStyle = isGirl ? '#1e1b4b' : '#0f172a';
  ctx.fillStyle = isGirl ? '#1e1b4b' : '#0f172a';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';

  if (isHappyFace) {
    ctx.beginPath();
    ctx.arc(0.5, -0.3, isGirl ? 2.9 : 2.8, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.6, -0.3, isGirl ? 2.7 : 2.6, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    if (isGirl) {
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-2.3, -1.2);
      ctx.lineTo(-3.6, -2.5);
      ctx.moveTo(10.2, -1.2);
      ctx.lineTo(11.4, -2.4);
      ctx.stroke();
    }
  } else if (isSurprisedFace) {
    ctx.beginPath();
    ctx.ellipse(0.5, -0.5, 3.2, 4.0, 0, 0, Math.PI * 2);
    ctx.ellipse(7.8, -0.5, 3.0, 3.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isSadFace || isWorriedFace) {
    ctx.beginPath();
    ctx.moveTo(-2, 0.8);
    ctx.lineTo(3, -0.4);
    ctx.moveTo(5.5, -0.4);
    ctx.lineTo(10, 0.8);
    ctx.stroke();
  } else if (isBlink) {
    if (isGirl) {
      ctx.beginPath();
      ctx.arc(0.5, -1.2, 2.7, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7.7, -1.2, 2.5, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-2.0, -0.2);
      ctx.lineTo(-3.2, -0.9);
      ctx.moveTo(10.1, -0.2);
      ctx.lineTo(11.2, -0.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(3, 0);
      ctx.moveTo(5.5, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
    }
  } else if (isGirl) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0.4, -0.5, 3.05, 3.75, 0, 0, Math.PI * 2);
    ctx.ellipse(7.7, -0.5, 2.85, 3.65, 0, 0, Math.PI * 2);
    ctx.fill();

    const pxOff = isFocusedFace ? 0.5 : 0;
    const pyOff = isFocusedFace ? -0.6 : 0;
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.ellipse(0.9 + pxOff, -0.3 + pyOff, 2.15, 2.75, 0, 0, Math.PI * 2);
    ctx.ellipse(8.1 + pxOff, -0.3 + pyOff, 2.0, 2.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(0.9 + pxOff, 0.7 + pyOff, 1.35, 0, Math.PI);
    ctx.arc(8.1 + pxOff, 0.7 + pyOff, 1.25, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.75, -1.6, 1.05, 0, Math.PI * 2);
    ctx.arc(8.9, -1.6, 0.98, 0, Math.PI * 2);
    ctx.arc(0.1, 0.85, 0.52, 0, Math.PI * 2);
    ctx.arc(7.35, 0.85, 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.05;
    ctx.beginPath();
    ctx.arc(0.4, -0.5, 3.15, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.7, -0.5, 2.95, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-2.3, -2.1);
    ctx.quadraticCurveTo(-3.4, -2.9, -3.7, -4.0);
    ctx.moveTo(-1.4, -3.1);
    ctx.lineTo(-2.4, -4.4);
    ctx.moveTo(10.2, -2.0);
    ctx.quadraticCurveTo(11.3, -2.7, 11.7, -3.8);
    ctx.moveTo(9.4, -3.0);
    ctx.lineTo(10.5, -4.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0.5, -0.4, 2.7, 3.3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.8, -0.4, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(isFocusedFace ? 1.5 : 1.1, isFocusedFace ? -1 : -0.2, 1.8, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(isFocusedFace ? 8.6 : 8.3, isFocusedFace ? -1 : -0.2, 1.7, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.8, -1.3, 0.85, 0, Math.PI * 2);
    ctx.arc(9, -1.3, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (accessory === 'kacamata') {
    ctx.strokeStyle = isGirl ? '#7c2d12' : '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.beginPath();
    ctx.arc(0.8, -0.2, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.1, -0.2, 3.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.7, -0.2);
    ctx.lineTo(4.2, -0.2);
    ctx.moveTo(-3.3, -0.4);
    ctx.lineTo(-9, -1.2);
    ctx.stroke();
  }

  ctx.strokeStyle = isGirl ? '#be185d' : '#7c2d12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (isHappyFace) {
    ctx.fillStyle = isGirl ? '#be185d' : '#991b1b';
    ctx.arc(4.8, 4.2, isGirl ? 3.3 : 3.6, 0, Math.PI);
    ctx.fill();
    if (isGirl) {
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(4.8, 6.2, 1.9, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isSurprisedFace) {
    ctx.fillStyle = isGirl ? '#be185d' : '#9a3412';
    ctx.ellipse(4.9, 5, isGirl ? 1.8 : 2.2, isGirl ? 2.2 : 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isGirl) {
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(4.9, 5.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isWorriedFace) {
    ctx.fillStyle = isGirl ? '#9d174d' : '#7f1d1d';
    ctx.ellipse(4.9, 5.6, isGirl ? 2.4 : 2.8, 3.4 + Math.sin(time * 38) * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isGirl ? '#fda4af' : '#fb7185';
    ctx.beginPath();
    ctx.ellipse(4.9, 7.0, 1.5, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(125, 211, 252, 0.9)';
    ctx.beginPath();
    ctx.moveTo(12.6, -9.5);
    ctx.quadraticCurveTo(14.6, -6.2, 12.6, -4.8);
    ctx.quadraticCurveTo(10.6, -6.2, 12.6, -9.5);
    ctx.fill();
  } else if (isSadFace || isWorriedFace) {
    ctx.arc(4.9, 7.5, 2.9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (isFocusedFace) {
    ctx.moveTo(3.2, 5.2);
    ctx.quadraticCurveTo(5, 4.4, 6.8, 4.8);
    ctx.stroke();
  } else {
    ctx.arc(4.8, isGirl ? 3.8 : 3.6, isGirl ? 2.9 : 3.3, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
    if (isGirl) {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
      ctx.beginPath();
      ctx.ellipse(4.8, 6.2, 1.8, 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAvatarHeadwear(ctx, avatarId, av.hat, av.scarf, time);
  }

  if (accessory === 'mahkota') {
    if (kepalaImg) ctx.translate(0, -12);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, -14.5);
    ctx.lineTo(-8.5, -24);
    ctx.lineTo(-3, -19.5);
    ctx.lineTo(0, -25.5);
    ctx.lineTo(3, -19.5);
    ctx.lineTo(8.5, -24);
    ctx.lineTo(7, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -18, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (accessory === 'bintang') {
    const ox = -18 + Math.sin(time * 2.6) * 3;
    const oy = -58 + Math.cos(time * 3.4) * 3.5;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(time * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 5.6 : 2.5;
      const a = -Math.PI / 2 + (Math.PI * i) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawLimbArm(ctx, isGirl ? -5.8 : -6.5, -32.5, frontArmAngle, frontElbow, av.coat, av.scarf, skin, lantern, isGirl);

  ctx.restore();
  ctx.restore();
}

export interface RaceVehicleRenderParams {
  vehicle: RaceVehicle;
  avatarId: AvatarId;
  karakter?: KarakterId;
  time: number;
  steer: number;
  boosting: boolean;
  hitFlash: boolean;
  speedNorm: number;
  throttle?: number;
  braking?: boolean;
  gender?: AvatarGender;
  style?: AvatarStyle;
  accessory?: AvatarAccessoryId;
  ageGroup?: AvatarAgeGroup;
  skinTone?: AvatarSkinTone;
  expression?: CharacterExpression;
}

export function drawRaceVehicle2D(ctx: CanvasRenderingContext2D, params: RaceVehicleRenderParams) {
  const shared = getAvatarProfile();
  const {
    vehicle,
    avatarId,
    time,
    steer,
    boosting,
    hitFlash,
    speedNorm,
    throttle = 0,
    braking = false,
    gender = KARAKTER_BERSAMA[params.karakter || shared.karakter].gender,
    style = KARAKTER_BERSAMA[params.karakter || shared.karakter].style,
    accessory = shared.accessory,
    ageGroup = shared.ageGroup,
    skinTone = shared.skinTone,
    expression = hitFlash ? 'surprised' : boosting ? 'excited' : speedNorm > 0.82 ? 'focused' : 'happy',
  } = params;
  const kbr = KARAKTER_BERSAMA[params.karakter || shared.karakter] || KARAKTER_BERSAMA.rutu;
  const vBase = VEHICLE_OPTIONS.find(v => v.id === vehicle) || VEHICLE_OPTIONS[0];
  const vOpt = vehicle === 'mobil' ? { ...vBase, color: kbr.kart, trim: kbr.kartGaris } : vBase;
  const av = { ...getAvatarPalette(avatarId), scarf: kbr.aksen, hat: kbr.kart };
  const bodyDark = shadeHex(vOpt.color, 0.72);
  const bodyLight = shadeHex(vOpt.color, 1.24);
  const bob = Math.sin(time * (12 + speedNorm * 14)) * (boosting ? 1.8 : 0.9);
  const tilt = steer * 0.24;
  const wheelAngle = steer * 0.42;
  const scarfWave = Math.sin(time * (18 + speedNorm * 12)) * 5.5;

  const treadPhase = (time * (14 + speedNorm * 70)) % 6;
  const drawTire = (wx: number, wy: number, angle: number, w: number, h: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(angle);
    ctx.fillStyle = '#0b1120';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(4, w / 2.4));
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let ty = -h / 2 + 1.5 + treadPhase; ty < h / 2 - 1; ty += 6) {
      ctx.moveTo(-w / 2 + 1.2, ty);
      ctx.lineTo(w / 2 - 1.2, ty);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.fillRect(-w * 0.12, -h / 2 + 2, w * 0.24, h - 4);
    ctx.restore();
  };
  const bodyGradient = (x0: number, x1: number) => {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, bodyLight);
    g.addColorStop(0.42, vOpt.color);
    g.addColorStop(1, bodyDark);
    return g;
  };
  const glow = (gx: number, gy: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const tailGlow = (positions: [number, number][]) => {
    const r = braking ? 9 : 5;
    const col = braking ? 'rgba(248, 113, 113, 0.95)' : 'rgba(239, 68, 68, 0.4)';
    for (const [tx, ty] of positions) glow(tx, ty, r, col);
  };
  const exhaustFlame = (fx: number, fy: number, w: number) => {
    if (boosting || throttle < 0.5 || speedNorm < 0.25) return;
    const len = 5 + speedNorm * 9 + Math.sin(time * 70 + fx) * 2.4;
    ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
    ctx.beginPath();
    ctx.moveTo(fx - w, fy);
    ctx.lineTo(fx, fy + len);
    ctx.lineTo(fx + w, fy);
    ctx.closePath();
    ctx.fill();
  };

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

  const kartImg = vehicle === 'mobil' ? gambarSiap(kartKarakter(kbr.id)) : null;
  if (kartImg) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    const frame = steer < -0.28 ? 5 : steer > 0.28 ? 7 : 6;
    const f = kartImg.naturalWidth / 4;
    const ukuran = 76;
    ctx.save();
    if (hitFlash && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.55;
    ctx.drawImage(kartImg, (frame % 4) * f, Math.floor(frame / 4) * f, f, f, -ukuran / 2, 40 - ukuran * (186 / 192), ukuran, ukuran);
    ctx.restore();
    if (braking) tailGlow([[-12, 20], [12, 20]]);
    exhaustFlame(-6, 34, 3);
    exhaustFlame(6, 34, 3);
    ctx.restore();
    return;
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
    if (gender === 'perempuan') {
      const hairC = kbr.rambut;
      const hairHi = shadeHex(hairC, 1.35);
      if (style === 'klasik') {
        ctx.fillStyle = hairC;
        ctx.beginPath();
        ctx.moveTo(hx - r * 0.42, hy + r * 0.25);
        ctx.quadraticCurveTo(hx + scarfWave * 0.55 - steer * 9, hy + r * 1.95, hx + scarfWave * 0.9 - steer * 13, hy + r * 2.7);
        ctx.quadraticCurveTo(hx + r * 0.42 + scarfWave * 0.6 - steer * 8, hy + r * 2.3, hx + r * 0.42, hy + r * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hairHi;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hx, hy + r * 0.6);
        ctx.quadraticCurveTo(hx + scarfWave * 0.4 - steer * 6, hy + r * 1.6, hx + scarfWave * 0.7 - steer * 10, hy + r * 2.2);
        ctx.stroke();
        drawCuteRibbonBow(ctx, hx, hy + r * 0.78, 3.8, shadeHex(av.scarf, 1.18), 0);
      } else {
        ctx.fillStyle = hairC;
        ctx.beginPath();
        ctx.moveTo(hx - r * 0.72, hy + r * 0.15);
        ctx.quadraticCurveTo(hx - r * 0.95 + scarfWave * 0.4 - steer * 7, hy + r * 1.55, hx - r * 0.45 + scarfWave * 0.5 - steer * 9, hy + r * 2.05);
        ctx.lineTo(hx - r * 0.05 + scarfWave * 0.3 - steer * 5, hy + r * 1.55);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx + r * 0.72, hy + r * 0.15);
        ctx.quadraticCurveTo(hx + r * 0.95 + scarfWave * 0.4 - steer * 7, hy + r * 1.55, hx + r * 0.45 + scarfWave * 0.5 - steer * 9, hy + r * 2.05);
        ctx.lineTo(hx + r * 0.05 + scarfWave * 0.3 - steer * 5, hy + r * 1.55);
        ctx.closePath();
        ctx.fill();
        drawCuteRibbonBow(ctx, hx - r * 0.55, hy + r * 0.45, 2.8, shadeHex(av.scarf, 1.25), -0.3);
      }
    }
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
    const skinTones: Record<AvatarSkinTone, string> = { cerah: '#ffe6d2', 'kuning-langsat': '#f6d2ad', 'sawo-matang': '#c98e62', gelap: '#8d5a3b' };
    ctx.fillStyle = skinTones[skinTone];
    ctx.beginPath();
    ctx.ellipse(hx, hy + r * 0.48, r * 0.67, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#172554';
    const eyeY = hy + r * 0.36;
    const eyeH = expression === 'surprised' ? r * 0.18 : r * 0.11;
    ctx.beginPath();
    if (expression === 'happy') {
      ctx.arc(hx - r * 0.25, eyeY, r * 0.12, Math.PI, 0);
      ctx.arc(hx + r * 0.25, eyeY, r * 0.12, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.ellipse(hx - r * 0.25, eyeY, r * 0.075, eyeH, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + r * 0.25, eyeY, r * 0.075, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = Math.max(0.7, r * 0.07);
    ctx.beginPath();
    if (expression === 'sad' || expression === 'worried') {
      ctx.arc(hx, hy + r * 0.76, r * 0.12, Math.PI * 1.08, Math.PI * 1.92);
    } else if (expression === 'surprised' || expression === 'excited') {
      ctx.ellipse(hx, hy + r * 0.73, r * 0.09, r * 0.12, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(hx, hy + r * 0.66, r * 0.15, 0.12 * Math.PI, 0.88 * Math.PI);
    }
    ctx.stroke();
    if (accessory === 'mahkota') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.55, hy - r * 0.6);
      ctx.lineTo(hx - r * 0.6, hy - r * 1.25);
      ctx.lineTo(hx - r * 0.2, hy - r * 0.9);
      ctx.lineTo(hx, hy - r * 1.38);
      ctx.lineTo(hx + r * 0.2, hy - r * 0.9);
      ctx.lineTo(hx + r * 0.6, hy - r * 1.25);
      ctx.lineTo(hx + r * 0.55, hy - r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };

  if (vehicle === 'motor' || vehicle === 'sepeda') {
    drawTire(0, -24, wheelAngle, 11, 25);
    drawTire(0, 24, 0, 12, 25);

    ctx.fillStyle = '#334155';
    ctx.fillRect(8.5, 10, 3.4, 20);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
    ctx.fillRect(9.1, 10, 1, 20);
    exhaustFlame(10.2, 30, 1.8);

    ctx.fillStyle = hitFlash ? '#ef4444' : bodyGradient(-11, 11);
    ctx.beginPath();
    ctx.roundRect(-11, -26, 22, 52, 11);
    ctx.fill();
    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-3.2, -24, 6.4, 46);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-9, -24, 3.5, 34, 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-6.5, 4, 13, 20, 6);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(-4.2, -29, 8.4, 4.6, 2.2);
    ctx.fill();
    glow(0, -32, 9, 'rgba(254, 240, 138, 0.32)');

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-17, -11);
    ctx.lineTo(17, -11);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(-17, -11, 2.1, 0, Math.PI * 2);
    ctx.arc(17, -11, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = av.coat;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-15.5, -10.5);
    ctx.moveTo(8, 0);
    ctx.lineTo(15.5, -10.5);
    ctx.stroke();

    ctx.fillStyle = av.coat;
    ctx.beginPath();
    ctx.ellipse(0, 4, 12, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(-3.5, 1, 4.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f7cba2';
    ctx.beginPath();
    ctx.arc(-16, -10.5, 3, 0, Math.PI * 2);
    ctx.arc(16, -10.5, 3, 0, Math.PI * 2);
    ctx.fill();

    tailGlow([[0, 27]]);
    ctx.fillStyle = braking ? '#fecaca' : '#ef4444';
    ctx.fillRect(-3.5, 25.5, 7, 2.6);

    drawScarf(0, 2);
    drawDriverHelmet(0, -2, 9.5 * (ageGroup === 'sd' ? 1.14 : ageGroup === 'smp' ? 1.07 : 1));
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
    exhaustFlame(0, 36, 5);
    glow(0, 36, braking ? 4 : 7, braking ? 'rgba(148, 163, 184, 0.3)' : 'rgba(251, 146, 60, 0.5)');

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
    drawDriverHelmet(0, -4, 7.6 * (ageGroup === 'sd' ? 1.14 : ageGroup === 'smp' ? 1.07 : 1));
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-3, -9, 4.5, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawTire(-23, -20, wheelAngle, 10, 20);
    drawTire(23, -20, wheelAngle, 10, 20);
    drawTire(-23, 20, 0, 10.4, 21);
    drawTire(23, 20, 0, 10.4, 21);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.roundRect(-26, -45, 52, 7, 3);
    ctx.fill();
    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-26, -46, 4, 9);
    ctx.fillRect(22, -46, 4, 9);

    ctx.fillStyle = hitFlash ? '#ef4444' : bodyGradient(-21, 21);
    ctx.beginPath();
    ctx.roundRect(-21, -38, 42, 76, [16, 16, 10, 10]);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.roundRect(-18.5, -35, 9, 64, [10, 3, 3, 6]);
    ctx.fill();

    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-3.6, -38, 7.2, 76);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(-0.4, -38, 0.8, 76);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-19, -8, 3.2, 8);
    ctx.fillRect(15.8, -8, 3.2, 8);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.roundRect(-25, 29, 50, 8, 3);
    ctx.fill();
    ctx.fillStyle = vOpt.trim;
    ctx.fillRect(-25, 28, 4, 10);
    ctx.fillRect(21, 28, 4, 10);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-15.5, -16, 31, 28, 9);
    ctx.fill();

    const glass = ctx.createLinearGradient(0, -15, 0, -4);
    glass.addColorStop(0, '#7dd3fc');
    glass.addColorStop(1, '#0284c7');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(-13.5, -14.5, 27, 9.5, [7, 7, 2, 2]);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-10, -13.5);
    ctx.lineTo(-4, -13.5);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();

    drawScarf(0, 4);
    ctx.fillStyle = av.coat;
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawDriverHelmet(0, -1, 7.8 * (ageGroup === 'sd' ? 1.14 : ageGroup === 'smp' ? 1.07 : 1));

    glow(-13, -41, 10, 'rgba(254, 240, 138, 0.3)');
    glow(13, -41, 10, 'rgba(254, 240, 138, 0.3)');
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.roundRect(-17, -38, 8, 4, 2);
    ctx.roundRect(9, -38, 8, 4, 2);
    ctx.fill();

    tailGlow([[-13, 37], [13, 37]]);
    ctx.fillStyle = braking ? '#fecaca' : '#ef4444';
    ctx.fillRect(-17, 34, 8, 3);
    ctx.fillRect(9, 34, 8, 3);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-5, 36, 3, 4);
    ctx.fillRect(2, 36, 3, 4);
    exhaustFlame(-3.5, 40, 2);
    exhaustFlame(3.5, 40, 2);
  }

  ctx.restore();
}
