import {
  DEFAULT_CURRENCY,
  DEFAULT_HOURS_PER_PM,
  DEFAULT_LANGUAGE_RATIO,
  DEFAULT_LABOR_RATE_PER_HOUR,
  SIZE_WARNING_THRESHOLD,
} from './constants';
import {
  DRIVER_RATINGS,
  SCED_SCHEDULE_PCT,
  getDriverTableValue,
} from './data/emTable';
import { LANGUAGE_RATIOS } from './data/languageRatios';
import { SF_RATINGS, getScaleFactorTableValue } from './data/sfTable';
import { buildDriverMultipliers, calculateEaf, calculateEffort } from './effort';
import { buildPhases } from './phases';
import { calculateScale } from './scale';
import { calculateSizing } from './sizing';
import { normalizeProjectInput } from './validate';
import type {
  CalculationResult,
  DriverKey,
  ProjectInput,
  Rating,
  ScaleFactorKey,
  ValidationIssue,
} from './types';

export * from './types';

/** Proyecto inicial neutro (todo Nominal, 10 KSLOC, sin reutilización). */
export function createDefaultProject(): ProjectInput {
  return {
    name: 'Nuevo proyecto COCOMO II',
    sizingMethod: 'SLOC',
    newKsloc: 10,
    ufpCounts: {
      ilf: { low: 0, avg: 0, high: 0 },
      eif: { low: 0, avg: 0, high: 0 },
      ei: { low: 0, avg: 0, high: 0 },
      eo: { low: 0, avg: 0, high: 0 },
      eq: { low: 0, avg: 0, high: 0 },
    },
    languageRatio: DEFAULT_LANGUAGE_RATIO,
    reuse: {
      adaptedKsloc: 0,
      dm: 0,
      cm: 0,
      im: 0,
      aa: 0,
      su: 10,
      unfm: 0,
      at: 0,
    },
    revlPct: 0,
    scaleFactors: {
      PREC: 'N',
      FLEX: 'N',
      RESL: 'N',
      TEAM: 'N',
      PMAT: 'N',
    },
    costDrivers: {
      RELY: 'N',
      DATA: 'N',
      CPLX: 'N',
      RUSE: 'N',
      DOCU: 'N',
      TIME: 'N',
      STOR: 'N',
      PVOL: 'N',
      ACAP: 'N',
      PCAP: 'N',
      PCON: 'N',
      APEX: 'N',
      PLEX: 'N',
      LTEX: 'N',
      TOOL: 'N',
      SITE: 'N',
      SCED: 'N',
    },
    hoursPerPM: DEFAULT_HOURS_PER_PM,
    laborRatePerHour: DEFAULT_LABOR_RATE_PER_HOUR,
    currency: DEFAULT_CURRENCY,
  };
}

/** Opciones discretas válidas para un generador de costo. */
export function getDriverOptions(key: DriverKey): Rating[] {
  const options = DRIVER_RATINGS[key];
  return options ? [...options] : ['N'];
}

/** Multiplicador tabulado para un driver (con fallback de normalización). */
export function getDriverMultiplier(key: DriverKey, rating: Rating): number {
  return getDriverTableValue(key, rating);
}

/** Opciones de calificación para los factores de escala. */
export function getScaleFactorOptions(): Rating[] {
  return [...SF_RATINGS];
}

/** Valor numérico de un factor de escala (fallback Nominal). */
export function getScaleFactorValue(key: ScaleFactorKey, rating: Rating): number {
  return getScaleFactorTableValue(key, rating);
}

/** Catálogo de lenguajes y ratios SLOC/UFP. */
export function getLanguageOptions(): Array<{ name: string; ratio: number }> {
  return LANGUAGE_RATIOS.map((language) => ({ ...language }));
}

/** Ejecuta el modelo Post-Architecture completo para un proyecto. */
export function calculateProject(input: ProjectInput): CalculationResult {
  const { project, warnings } = normalizeProjectInput(input);

  const sizing = calculateSizing(project);
  const scaling = calculateScale(project.scaleFactors);
  const driverMultipliers = buildDriverMultipliers(project.costDrivers);
  const eaf = calculateEaf(driverMultipliers);

  const scedRating = project.costDrivers.SCED;
  const scedMultiplier = driverMultipliers.SCED;
  const scedSchedulePct = SCED_SCHEDULE_PCT[scedRating] ?? 100;

  if (sizing.sizeKsloc < SIZE_WARNING_THRESHOLD) {
    const issue: ValidationIssue = {
      severity: 'warning',
      field: 'size',
      message:
        sizing.sizeKsloc <= 0
          ? 'El tamaño efectivo del proyecto es 0 KSLOC; el esfuerzo, cronograma y costo se reportan en cero.'
          : `El tamaño efectivo (${sizing.sizeKsloc.toFixed(6)} KSLOC) es menor que 0.001 KSLOC; la precisión de COCOMO II disminuye en proyectos ultra pequeños.`,
    };
    warnings.push(issue);
  }

  const effort = calculateEffort({
    sizeKsloc: sizing.sizeKsloc,
    exponentE: scaling.exponentE,
    eaf,
    scedMultiplier,
    scedSchedulePct,
    autoEffortPM: sizing.autoEffortPM,
    hoursPerPM: project.hoursPerPM,
    laborRatePerHour: project.laborRatePerHour,
  });

  const phases = buildPhases(
    effort.totalEffortPM,
    effort.scheduleMonths,
    project.hoursPerPM,
    project.laborRatePerHour,
  );

  return {
    sizeKsloc: sizing.sizeKsloc,
    newKsloc: sizing.newKsloc,
    equivalentKsloc: sizing.equivalentKsloc,
    revlKsloc: sizing.revlKsloc,
    ufp: sizing.ufp,
    slocFromUfp: sizing.slocFromUfp,
    adaptedKsloc: project.reuse.adaptedKsloc,
    aaf: sizing.aaf,
    aam: sizing.aam,
    autoEffortPM: effort.autoEffortPM,
    exponentE: scaling.exponentE,
    exponentF: effort.exponentF,
    eaf,
    nominalEffortPM: effort.nominalEffortPM,
    totalEffortPM: effort.totalEffortPM,
    scheduleMonths: effort.scheduleMonths,
    averageStaff: effort.averageStaff,
    totalHours: effort.totalHours,
    totalCost: effort.totalCost,
    scaleFactorValues: scaling.values,
    driverMultipliers,
    sced: {
      rating: scedRating,
      multiplier: scedMultiplier,
      schedulePct: scedSchedulePct,
    },
    phases,
    warnings,
  };
}
