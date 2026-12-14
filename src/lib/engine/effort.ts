import { COCOMO_A, COCOMO_C } from './constants';
import { DRIVER_KEYS, EAF_DRIVER_KEYS, getDriverTableValue } from './data/emTable';
import { calculateScheduleExponent } from './scale';
import type { DriverKey, Rating } from './types';

export interface EffortCalculationParams {
  sizeKsloc: number;
  exponentE: number;
  eaf: number;
  scedMultiplier: number;
  scedSchedulePct: number;
  autoEffortPM: number;
  hoursPerPM: number;
  laborRatePerHour: number;
}

export interface EffortCalculationResult {
  exponentF: number;
  nominalEffortPM: number;
  autoEffortPM: number;
  totalEffortPM: number;
  scheduleMonths: number;
  averageStaff: number;
  totalHours: number;
  totalCost: number;
}

/** Construye los 17 multiplicadores (incluyendo SCED) ya normalizados. */
export function buildDriverMultipliers(
  drivers: Record<DriverKey, Rating>,
): Record<DriverKey, number> {
  const multipliers = {} as Record<DriverKey, number>;
  for (const key of DRIVER_KEYS) {
    multipliers[key] = getDriverTableValue(key, drivers[key] ?? 'N');
  }
  return multipliers;
}

/** EAF = producto de los 16 EM, excluyendo SCED. */
export function calculateEaf(multipliers: Record<DriverKey, number>): number {
  return EAF_DRIVER_KEYS.reduce((product, key) => product * (multipliers[key] ?? 1), 1);
}

/**
 * Aplica el motor principal: PM_NS, SCED, PM_Auto, TDEV, FSP, horas y costo.
 * Si Size <= 0 retorna esfuerzo/cronograma/personal/costo en cero.
 */
export function calculateEffort(params: EffortCalculationParams): EffortCalculationResult {
  const exponentF = calculateScheduleExponent(params.exponentE);
  const hasSize = Number.isFinite(params.sizeKsloc) && params.sizeKsloc > 0;

  const nominalEffortPM = hasSize
    ? COCOMO_A * Math.pow(params.sizeKsloc, params.exponentE) * params.eaf
    : 0;

  const autoEffortPM =
    hasSize && Number.isFinite(params.autoEffortPM) && params.autoEffortPM > 0
      ? params.autoEffortPM
      : 0;

  const totalEffortPM =
    nominalEffortPM * (Number.isFinite(params.scedMultiplier) ? params.scedMultiplier : 1) +
    autoEffortPM;

  const schedulePct = Number.isFinite(params.scedSchedulePct)
    ? Math.max(0, params.scedSchedulePct)
    : 100;

  const scheduleMonths =
    nominalEffortPM > 0
      ? COCOMO_C * Math.pow(nominalEffortPM, exponentF) * (schedulePct / 100)
      : 0;

  const averageStaff = scheduleMonths > 0 ? totalEffortPM / scheduleMonths : 0;
  const totalHours = totalEffortPM * params.hoursPerPM;
  const totalCost = totalHours * params.laborRatePerHour;

  return {
    exponentF,
    nominalEffortPM,
    autoEffortPM,
    totalEffortPM,
    scheduleMonths,
    averageStaff,
    totalHours,
    totalCost,
  };
}
