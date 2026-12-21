export type KartClass = 'speed' | 'balanced' | 'heavy';

export interface KartHandling {
  id: KartClass;
  label: string;
  accel: number;
  topSpeed: number;
  brake: number;
  drag: number;
  steer: number;
  steerResponse: number;
  grip: number;
  driftGrip: number;
  boostMult: number;
  boostDuration: number;
  weight: number;
  radius: number;
  airControl: number;
}

export const KART_CLASSES: Record<KartClass, KartHandling> = {
  speed: { id: 'speed', label: 'Speed', accel: 300, topSpeed: 470, brake: 540, drag: 0.35, steer: 2.5, steerResponse: 9, grip: 6.5, driftGrip: 2.6, boostMult: 1.4, boostDuration: 1.6, weight: 0.8, radius: 15, airControl: 0.35 },
  balanced: { id: 'balanced', label: 'Balanced', accel: 290, topSpeed: 430, brake: 540, drag: 0.35, steer: 2.7, steerResponse: 10, grip: 8.5, driftGrip: 3.0, boostMult: 1.38, boostDuration: 1.6, weight: 1, radius: 16, airControl: 0.3 },
  heavy: { id: 'heavy', label: 'Heavy', accel: 255, topSpeed: 400, brake: 580, drag: 0.32, steer: 2.3, steerResponse: 8, grip: 10, driftGrip: 3.5, boostMult: 1.32, boostDuration: 1.7, weight: 1.5, radius: 18, airControl: 0.2 },
};

export const KART_CLASS_LIST: KartClass[] = ['speed', 'balanced', 'heavy'];
