import type { UfpCounts } from '../types';

export type UfpKey = keyof UfpCounts;

export interface UfpWeights {
  low: number;
  avg: number;
  high: number;
}

export const UFP_KEYS: UfpKey[] = ['ilf', 'eif', 'ei', 'eo', 'eq'];

/** Pesos IFPUG 4.0 ajustados por complejidad (COCOMO II.2000). */
export const UFP_WEIGHTS: Record<UfpKey, UfpWeights> = {
  ilf: { low: 7, avg: 10, high: 15 },
  eif: { low: 5, avg: 7, high: 10 },
  ei: { low: 3, avg: 4, high: 6 },
  eo: { low: 4, avg: 5, high: 7 },
  eq: { low: 3, avg: 4, high: 6 },
};
