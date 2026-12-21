import type { RaceVehicle } from '../types';

export interface VehicleHandling {
  steerPower: number;
  damping: number;
  grip: number;
  maxLateralSpeed: number;
  assistStiffness: number;
  assistDamping: number;
  paceMult: number;
  accelMult: number;
  idleSteer: number;
}

export const VEHICLE_HANDLING: Record<RaceVehicle, VehicleHandling> = {
  mobil: { steerPower: 21, damping: 6.5, grip: 1, maxLateralSpeed: 3.4, assistStiffness: 1, assistDamping: 0.88, paceMult: 1, accelMult: 1, idleSteer: 0.5 },
  motor: { steerPower: 30, damping: 7.2, grip: 0.94, maxLateralSpeed: 4.1, assistStiffness: 1.2, assistDamping: 0.8, paceMult: 1.02, accelMult: 1.1, idleSteer: 0.6 },
  roket: { steerPower: 27, damping: 4, grip: 0.76, maxLateralSpeed: 4.8, assistStiffness: 0.95, assistDamping: 0.6, paceMult: 1.1, accelMult: 1.3, idleSteer: 0.45 },
  sepeda: { steerPower: 15, damping: 7.5, grip: 1, maxLateralSpeed: 2.3, assistStiffness: 0.8, assistDamping: 0.97, paceMult: 0.9, accelMult: 0.85, idleSteer: 0.7 },
};

export function handlingFor(vehicle: RaceVehicle | string | undefined): VehicleHandling {
  return VEHICLE_HANDLING[vehicle as RaceVehicle] || VEHICLE_HANDLING.mobil;
}
