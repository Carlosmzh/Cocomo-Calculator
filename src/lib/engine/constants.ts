import type { Rating } from './types';

/** Coeficiente de esfuerzo base A. */
export const COCOMO_A = 2.94;
/** Exponente base de escala B. */
export const COCOMO_B = 0.91;
/** Coeficiente base de cronograma C. */
export const COCOMO_C = 3.67;
/** Exponente base de cronograma D. */
export const COCOMO_D = 0.28;
/** Productividad de traducción automática (SLOC / PM). */
export const ATPROD = 2400;
/** Horas laborales por persona-mes por defecto. */
export const DEFAULT_HOURS_PER_PM = 152;
/** Tarifa laboral por hora por defecto. */
export const DEFAULT_LABOR_RATE_PER_HOUR = 50;
/** Moneda por defecto. */
export const DEFAULT_CURRENCY = 'USD';
/** Ratio SLOC/UFP por defecto (Java). */
export const DEFAULT_LANGUAGE_RATIO = 53;
/** Umbral de advertencia para tamaños ultra pequeños (KSLOC). */
export const SIZE_WARNING_THRESHOLD = 0.001;

/** Orden discreto de calificaciones, de menor a mayor. */
export const RATING_ORDER: readonly Rating[] = ['VL', 'L', 'N', 'H', 'VH', 'XH'];

/** Valor ordinal de cada calificación (VL=0 ... XH=5). */
export const RATING_ORDINAL: Record<Rating, number> = {
  VL: 0,
  L: 1,
  N: 2,
  H: 3,
  VH: 4,
  XH: 5,
};

/** Valores discretos permitidos para el parámetro AA de reutilización. */
export const AA_VALUES: readonly (0 | 2 | 4 | 6 | 8)[] = [0, 2, 4, 6, 8];
