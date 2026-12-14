/**
 * Tipos públicos del motor de cálculo COCOMO II.2000 (Post-Architecture).
 * Sin dependencias de DOM, Svelte o Astro.
 */

export type Rating = 'VL' | 'L' | 'N' | 'H' | 'VH' | 'XH';

export type ScaleFactorKey = 'PREC' | 'FLEX' | 'RESL' | 'TEAM' | 'PMAT';

export type DriverKey =
  | 'RELY'
  | 'DATA'
  | 'CPLX'
  | 'RUSE'
  | 'DOCU'
  | 'TIME'
  | 'STOR'
  | 'PVOL'
  | 'ACAP'
  | 'PCAP'
  | 'PCON'
  | 'APEX'
  | 'PLEX'
  | 'LTEX'
  | 'TOOL'
  | 'SITE'
  | 'SCED';

export interface UfpCounts {
  ilf: { low: number; avg: number; high: number };
  eif: { low: number; avg: number; high: number };
  ei: { low: number; avg: number; high: number };
  eo: { low: number; avg: number; high: number };
  eq: { low: number; avg: number; high: number };
}

export interface ReuseInput {
  adaptedKsloc: number;
  dm: number;
  cm: number;
  im: number;
  aa: 0 | 2 | 4 | 6 | 8;
  su: number;
  unfm: number;
  at: number;
}

export interface ProjectInput {
  name: string;
  sizingMethod: 'SLOC' | 'UFP';
  newKsloc: number;
  ufpCounts: UfpCounts;
  languageRatio: number;
  reuse: ReuseInput;
  revlPct: number;
  scaleFactors: Record<ScaleFactorKey, Rating>;
  costDrivers: Record<DriverKey, Rating>;
  hoursPerPM: number; // default 152
  laborRatePerHour: number; // default 50
  currency: string; // default 'USD'
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface ActivityResult {
  key: string;
  name: string;
  pct: number;
  effortPM: number;
}

export interface PhaseResult {
  key: 'inception' | 'elaboration' | 'construction' | 'transition';
  name: string;
  effortPct: number;
  effortPM: number;
  schedulePct: number;
  scheduleMonths: number;
  avgStaff: number;
  cost: number;
  activities: ActivityResult[];
}

export interface CalculationResult {
  sizeKsloc: number;
  newKsloc: number;
  equivalentKsloc: number;
  revlKsloc: number;
  ufp: number;
  slocFromUfp: number;
  adaptedKsloc: number;
  aaf: number;
  aam: number;
  autoEffortPM: number;
  exponentE: number;
  exponentF: number;
  eaf: number;
  nominalEffortPM: number;
  totalEffortPM: number;
  scheduleMonths: number;
  averageStaff: number;
  totalHours: number;
  totalCost: number;
  scaleFactorValues: Record<ScaleFactorKey, number>;
  driverMultipliers: Record<DriverKey, number>;
  sced: { rating: Rating; multiplier: number; schedulePct: number };
  phases: PhaseResult[];
  warnings: ValidationIssue[];
}

export type PhaseKey = PhaseResult['key'];
