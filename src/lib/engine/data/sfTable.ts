import { RATING_ORDER } from '../constants';
import type { Rating, ScaleFactorKey } from '../types';

export const SCALE_FACTOR_KEYS: ScaleFactorKey[] = ['PREC', 'FLEX', 'RESL', 'TEAM', 'PMAT'];

export const SF_RATINGS: Rating[] = [...RATING_ORDER];

/** Valores de los 5 factores de escala (COCOMO II.2000). */
export const SF_TABLE: Record<ScaleFactorKey, Record<Rating, number>> = {
  PREC: { VL: 6.2, L: 4.96, N: 3.72, H: 2.48, VH: 1.24, XH: 0 },
  FLEX: { VL: 5.07, L: 4.05, N: 3.04, H: 2.03, VH: 1.01, XH: 0 },
  RESL: { VL: 7.07, L: 5.65, N: 4.24, H: 2.83, VH: 1.41, XH: 0 },
  TEAM: { VL: 5.48, L: 4.38, N: 3.29, H: 2.19, VH: 1.1, XH: 0 },
  PMAT: { VL: 7.8, L: 6.24, N: 4.68, H: 3.12, VH: 1.56, XH: 0 },
};

/** Devuelve el valor de un factor de escala, usando Nominal como fallback. */
export function getScaleFactorTableValue(key: ScaleFactorKey, rating: Rating): number {
  const table = SF_TABLE[key];
  if (!table) return 0;
  return table[rating] ?? table.N;
}
