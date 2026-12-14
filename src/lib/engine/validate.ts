import {
  AA_VALUES,
  DEFAULT_CURRENCY,
  DEFAULT_HOURS_PER_PM,
  DEFAULT_LANGUAGE_RATIO,
  DEFAULT_LABOR_RATE_PER_HOUR,
  RATING_ORDINAL,
} from './constants';
import { DRIVER_KEYS, DRIVER_RATINGS } from './data/emTable';
import { SCALE_FACTOR_KEYS, SF_RATINGS } from './data/sfTable';
import type {
  DriverKey,
  ProjectInput,
  Rating,
  ReuseInput,
  ScaleFactorKey,
  UfpCounts,
  ValidationIssue,
} from './types';

export interface NormalizedProjectInput {
  project: ProjectInput;
  warnings: ValidationIssue[];
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeNonNegative(value: unknown, fallback = 0): number {
  return Math.max(0, finiteOr(value, fallback));
}

function normalizePercentage(value: unknown): number {
  return clamp(finiteOr(value, 0), 0, 100);
}

function isRating(value: unknown, allowed: readonly Rating[]): value is Rating {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function normalizeAa(value: unknown): 0 | 2 | 4 | 6 | 8 {
  const clamped = clamp(finiteOr(value, 0), 0, 8);
  let nearest: 0 | 2 | 4 | 6 | 8 = 0;
  for (const candidate of AA_VALUES) {
    if (Math.abs(candidate - clamped) < Math.abs(nearest - clamped)) {
      nearest = candidate;
    }
  }
  return nearest;
}

function normalizeDriverRating(
  key: DriverKey,
  value: unknown,
  warnings: ValidationIssue[],
): Rating {
  if (value === undefined || value === null) return 'N';
  if (isRating(value, DRIVER_RATINGS[key])) return value;

  if ((key === 'TIME' || key === 'STOR') && (value === 'VL' || value === 'L')) {
    warnings.push({
      severity: 'warning',
      field: `costDrivers.${key}`,
      message: `${key} no admite calificación ${value}; se normaliza a Nominal (N).`,
    });
    return 'N';
  }

  if (key === 'DATA' && value === 'VL') {
    warnings.push({
      severity: 'warning',
      field: 'costDrivers.DATA',
      message: 'DATA no admite calificación VL; se normaliza a Low (L).',
    });
    return 'L';
  }

  warnings.push({
    severity: 'warning',
    field: `costDrivers.${key}`,
    message: `Calificación "${String(value)}" no válida para ${key}; se normaliza a Nominal (N).`,
  });
  return 'N';
}

function normalizeScaleRating(
  key: ScaleFactorKey,
  value: unknown,
  warnings: ValidationIssue[],
): Rating {
  if (value === undefined || value === null) return 'N';
  if (isRating(value, SF_RATINGS)) return value;
  warnings.push({
    severity: 'warning',
    field: `scaleFactors.${key}`,
    message: `Calificación "${String(value)}" no válida para ${key}; se normaliza a Nominal (N).`,
  });
  return 'N';
}

function normalizeCountGroup(value: unknown): { low: number; avg: number; high: number } {
  const raw = asRecord(value);
  return {
    low: normalizeNonNegative(raw.low),
    avg: normalizeNonNegative(raw.avg),
    high: normalizeNonNegative(raw.high),
  };
}

/** Reglas de validación cruzada entre RUSE, DOCU y RELY. */
export function validateRatingInteractions(
  costDrivers: Record<DriverKey, Rating>,
  warnings: ValidationIssue[],
): void {
  const ruse = costDrivers.RUSE;
  const ruseOrdinal = RATING_ORDINAL[ruse];
  const docuOrdinal = RATING_ORDINAL[costDrivers.DOCU];
  const relyOrdinal = RATING_ORDINAL[costDrivers.RELY];

  if (ruse === 'H' && docuOrdinal < RATING_ORDINAL.N) {
    warnings.push({
      severity: 'warning',
      field: 'costDrivers.DOCU',
      message: 'RUSE High requiere que DOCU sea al menos Nominal.',
    });
  }

  if (ruse === 'VH' || ruse === 'XH') {
    if (docuOrdinal < RATING_ORDINAL.H) {
      warnings.push({
        severity: 'warning',
        field: 'costDrivers.DOCU',
        message: 'RUSE Very High/Extra High requiere que DOCU sea al menos High.',
      });
    }
    if (relyOrdinal < ruseOrdinal - 1) {
      warnings.push({
        severity: 'warning',
        field: 'costDrivers.RELY',
        message: 'RELY no debe estar más de un nivel por debajo de RUSE.',
      });
    }
  }
}

/**
 * Normaliza entradas defensivamente: ratings inválidos, NaN, rangos y
 * porcentajes. Devuelve una copia limpia y las advertencias generadas.
 */
export function normalizeProjectInput(input: ProjectInput): NormalizedProjectInput {
  const warnings: ValidationIssue[] = [];
  const raw = asRecord(input);

  const name =
    typeof raw.name === 'string' && raw.name.trim().length > 0 ? raw.name : 'Nuevo proyecto';
  const sizingMethod: ProjectInput['sizingMethod'] =
    raw.sizingMethod === 'UFP' ? 'UFP' : 'SLOC';
  if (raw.sizingMethod !== undefined && raw.sizingMethod !== 'SLOC' && raw.sizingMethod !== 'UFP') {
    warnings.push({
      severity: 'warning',
      field: 'sizingMethod',
      message: `Método de sizing "${String(raw.sizingMethod)}" no válido; se usa SLOC.`,
    });
  }

  const countsRaw = asRecord(raw.ufpCounts);
  const ufpCounts: UfpCounts = {
    ilf: normalizeCountGroup(countsRaw.ilf),
    eif: normalizeCountGroup(countsRaw.eif),
    ei: normalizeCountGroup(countsRaw.ei),
    eo: normalizeCountGroup(countsRaw.eo),
    eq: normalizeCountGroup(countsRaw.eq),
  };

  const reuseRaw = asRecord(raw.reuse);
  const reuse: ReuseInput = {
    adaptedKsloc: normalizeNonNegative(reuseRaw.adaptedKsloc),
    dm: normalizePercentage(reuseRaw.dm),
    cm: normalizePercentage(reuseRaw.cm),
    im: normalizePercentage(reuseRaw.im),
    aa: normalizeAa(reuseRaw.aa),
    su: clamp(finiteOr(reuseRaw.su, 10), 10, 50),
    unfm: clamp(finiteOr(reuseRaw.unfm, 0), 0, 1),
    at: normalizePercentage(reuseRaw.at),
  };

  const scaleFactors = {} as Record<ScaleFactorKey, Rating>;
  const scaleRaw = asRecord(raw.scaleFactors);
  for (const key of SCALE_FACTOR_KEYS) {
    scaleFactors[key] = normalizeScaleRating(key, scaleRaw[key], warnings);
  }

  const costDrivers = {} as Record<DriverKey, Rating>;
  const driversRaw = asRecord(raw.costDrivers);
  for (const key of DRIVER_KEYS) {
    costDrivers[key] = normalizeDriverRating(key, driversRaw[key], warnings);
  }

  validateRatingInteractions(costDrivers, warnings);

  const blackBoxReuse = reuse.dm === 0 && reuse.cm === 0;
  if (
    blackBoxReuse &&
    (reuse.adaptedKsloc > 0 || reuse.su * reuse.unfm > 0)
  ) {
    warnings.push({
      severity: 'warning',
      field: 'reuse.su',
      message:
        'Reutilización de caja negra (DM=0 y CM=0): SU × UNFM se fuerza a 0 en el cálculo de AAM.',
    });
  }

  const hoursPerPM = finiteOr(raw.hoursPerPM, DEFAULT_HOURS_PER_PM);
  const laborRatePerHour = normalizeNonNegative(
    raw.laborRatePerHour,
    DEFAULT_LABOR_RATE_PER_HOUR,
  );

  const project: ProjectInput = {
    name,
    sizingMethod,
    newKsloc: normalizeNonNegative(raw.newKsloc),
    ufpCounts,
    languageRatio: normalizeNonNegative(raw.languageRatio, DEFAULT_LANGUAGE_RATIO),
    reuse,
    revlPct: normalizePercentage(raw.revlPct),
    scaleFactors,
    costDrivers,
    hoursPerPM: hoursPerPM > 0 ? hoursPerPM : DEFAULT_HOURS_PER_PM,
    laborRatePerHour,
    currency:
      typeof raw.currency === 'string' && raw.currency.trim().length > 0
        ? raw.currency
        : DEFAULT_CURRENCY,
  };

  return { project, warnings };
}
