import type { PhaseResult, Rating } from './engine';

const LOCALE = 'es-MX';

function safeNumber(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Número con separadores es-MX y decimales controlados. */
export function formatNumber(
  value: number | null | undefined,
  maximumFractionDigits = 2,
  minimumFractionDigits = 0,
): string {
  return new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits,
    minimumFractionDigits,
  }).format(safeNumber(value));
}

/** Importe con la moneda del proyecto; Intl usa es-MX como locale. */
export function formatCurrency(value: number | null | undefined, currency: string): string {
  const amount = safeNumber(value);
  const code = typeof currency === 'string' && currency.trim() ? currency.trim().toUpperCase() : 'USD';
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: code,
    }).format(amount);
  } catch {
    return `${code} ${formatNumber(amount, 2)}`;
  }
}

/** Duración en meses, con singular para exactamente un mes. */
export function formatMonths(value: number | null | undefined): string {
  const months = safeNumber(value);
  const unit = Math.abs(months - 1) < 1e-9 ? 'mes' : 'meses';
  return `${formatNumber(months, 1)} ${unit}`;
}

/** Porcentaje en puntos porcentuales (12.5 -> "12.5 %"). */
export function formatPercent(value: number | null | undefined, fractionDigits = 1): string {
  return `${formatNumber(value, fractionDigits)} %`;
}

export const RATING_LABELS: Record<Rating, string> = {
  VL: 'Muy bajo',
  L: 'Bajo',
  N: 'Nominal',
  H: 'Alto',
  VH: 'Muy alto',
  XH: 'Extra alto',
};

export const PHASE_LABELS: Record<PhaseResult['key'], string> = {
  inception: 'Inicio',
  elaboration: 'Elaboración',
  construction: 'Construcción',
  transition: 'Transición',
};

export const ACTIVITY_LABELS: Record<string, string> = {
  management: 'Gestión',
  environmentCm: 'Entorno / CM',
  requirements: 'Requisitos',
  design: 'Diseño',
  implementation: 'Implementación',
  assessment: 'Evaluación (Pruebas/V&V)',
  deployment: 'Despliegue',
};
