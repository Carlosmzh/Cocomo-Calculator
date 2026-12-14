import type { DriverKey, Rating } from '../types';

export const DRIVER_KEYS: DriverKey[] = [
  'RELY',
  'DATA',
  'CPLX',
  'RUSE',
  'DOCU',
  'TIME',
  'STOR',
  'PVOL',
  'ACAP',
  'PCAP',
  'PCON',
  'APEX',
  'PLEX',
  'LTEX',
  'TOOL',
  'SITE',
  'SCED',
];

/** Calificaciones válidas por generador de costo. */
export const DRIVER_RATINGS: Record<DriverKey, Rating[]> = {
  RELY: ['VL', 'L', 'N', 'H', 'VH'],
  DATA: ['L', 'N', 'H', 'VH'],
  CPLX: ['VL', 'L', 'N', 'H', 'VH', 'XH'],
  RUSE: ['L', 'N', 'H', 'VH', 'XH'],
  DOCU: ['VL', 'L', 'N', 'H', 'VH'],
  TIME: ['N', 'H', 'VH', 'XH'],
  STOR: ['N', 'H', 'VH', 'XH'],
  PVOL: ['L', 'N', 'H', 'VH'],
  ACAP: ['VL', 'L', 'N', 'H', 'VH'],
  PCAP: ['VL', 'L', 'N', 'H', 'VH'],
  PCON: ['VL', 'L', 'N', 'H', 'VH'],
  APEX: ['VL', 'L', 'N', 'H', 'VH'],
  PLEX: ['VL', 'L', 'N', 'H', 'VH'],
  LTEX: ['VL', 'L', 'N', 'H', 'VH'],
  TOOL: ['VL', 'L', 'N', 'H', 'VH'],
  SITE: ['VL', 'L', 'N', 'H', 'VH', 'XH'],
  SCED: ['VL', 'L', 'N', 'H', 'VH'],
};

/** Tabla oficial de multiplicadores de esfuerzo (Post-Architecture). */
export const EM_TABLE: Record<DriverKey, Partial<Record<Rating, number>>> = {
  RELY: { VL: 0.82, L: 0.92, N: 1.0, H: 1.1, VH: 1.26 },
  DATA: { L: 0.9, N: 1.0, H: 1.14, VH: 1.28 },
  CPLX: { VL: 0.73, L: 0.87, N: 1.0, H: 1.17, VH: 1.34, XH: 1.74 },
  RUSE: { L: 0.95, N: 1.0, H: 1.07, VH: 1.15, XH: 1.24 },
  DOCU: { VL: 0.81, L: 0.91, N: 1.0, H: 1.11, VH: 1.23 },
  TIME: { N: 1.0, H: 1.11, VH: 1.29, XH: 1.63 },
  STOR: { N: 1.0, H: 1.05, VH: 1.17, XH: 1.46 },
  PVOL: { L: 0.87, N: 1.0, H: 1.15, VH: 1.3 },
  ACAP: { VL: 1.42, L: 1.19, N: 1.0, H: 0.85, VH: 0.71 },
  PCAP: { VL: 1.34, L: 1.15, N: 1.0, H: 0.88, VH: 0.76 },
  PCON: { VL: 1.29, L: 1.12, N: 1.0, H: 0.9, VH: 0.81 },
  APEX: { VL: 1.22, L: 1.1, N: 1.0, H: 0.88, VH: 0.81 },
  PLEX: { VL: 1.19, L: 1.09, N: 1.0, H: 0.91, VH: 0.85 },
  LTEX: { VL: 1.2, L: 1.09, N: 1.0, H: 0.91, VH: 0.84 },
  TOOL: { VL: 1.17, L: 1.09, N: 1.0, H: 0.9, VH: 0.78 },
  SITE: { VL: 1.22, L: 1.09, N: 1.0, H: 0.93, VH: 0.86, XH: 0.8 },
  SCED: { VL: 1.43, L: 1.14, N: 1.0, H: 1.0, VH: 1.0 },
};

/** Porcentaje de cronograma asociado a SCED. */
export const SCED_SCHEDULE_PCT: Partial<Record<Rating, number>> = {
  VL: 75,
  L: 85,
  N: 100,
  H: 130,
  VH: 160,
};

/** Los 16 EM que entran en EAF (SCED se excluye). */
export const EAF_DRIVER_KEYS: DriverKey[] = DRIVER_KEYS.filter((key) => key !== 'SCED');

/**
 * Devuelve el multiplicador tabulado para un driver. Si la calificación no
 * existe en la tabla aplica el fallback documentado (DATA VL -> L, resto N).
 */
export function getDriverTableValue(key: DriverKey, rating: Rating): number {
  const table = EM_TABLE[key];
  if (!table) return 1;
  if (table[rating] !== undefined) return table[rating] as number;
  if (key === 'DATA' && rating === 'VL') return table.L ?? 1;
  return table.N ?? 1;
}

/** Multiplicador de SCED normalizado (XH no está definido -> Nominal). */
export function getScedSchedulePct(rating: Rating): number {
  return SCED_SCHEDULE_PCT[rating] ?? 100;
}
