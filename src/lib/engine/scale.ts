import { COCOMO_B, COCOMO_D } from './constants';
import { SCALE_FACTOR_KEYS, getScaleFactorTableValue } from './data/sfTable';
import type { Rating, ScaleFactorKey } from './types';

export interface ScaleResult {
  exponentE: number;
  scaleFactorSum: number;
  values: Record<ScaleFactorKey, number>;
}

/** Calcula el exponente de escala E y los valores numéricos de los 5 SF. */
export function calculateScale(scaleFactors: Record<ScaleFactorKey, Rating>): ScaleResult {
  const values = {} as Record<ScaleFactorKey, number>;
  let scaleFactorSum = 0;

  for (const key of SCALE_FACTOR_KEYS) {
    const rating = scaleFactors[key] ?? 'N';
    const value = getScaleFactorTableValue(key, rating);
    values[key] = value;
    scaleFactorSum += value;
  }

  const exponentE = COCOMO_B + 0.01 * scaleFactorSum;
  return { exponentE, scaleFactorSum, values };
}

/** F = D + 0.2 * (E - B). */
export function calculateScheduleExponent(exponentE: number): number {
  return COCOMO_D + 0.2 * (exponentE - COCOMO_B);
}
