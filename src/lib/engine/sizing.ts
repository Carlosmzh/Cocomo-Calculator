import { ATPROD } from './constants';
import { UFP_KEYS, UFP_WEIGHTS } from './data/ufpTable';
import type { ProjectInput, UfpCounts } from './types';

export interface SizingResult {
  ufp: number;
  slocFromUfp: number;
  newKsloc: number;
  adaptedKsloc: number;
  aaf: number;
  aam: number;
  autoEffortPM: number;
  equivalentKsloc: number;
  revlKsloc: number;
  sizeKsloc: number;
  blackBoxReuse: boolean;
}

function safeCount(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Calcula UFP a partir de los conteos por tipo y complejidad. */
export function calculateUfp(counts: UfpCounts): number {
  let ufp = 0;
  for (const key of UFP_KEYS) {
    const group = counts?.[key];
    const weights = UFP_WEIGHTS[key];
    ufp += safeCount(group?.low) * weights.low;
    ufp += safeCount(group?.avg) * weights.avg;
    ufp += safeCount(group?.high) * weights.high;
  }
  return ufp;
}

/**
 * Calcula tamaño efectivo, reutilización (AAF/AAM), traducción automática
 * y ajuste por volatilidad de requerimientos.
 */
export function calculateSizing(input: ProjectInput): SizingResult {
  const ufp = calculateUfp(input.ufpCounts);
  const slocFromUfp = ufp * input.languageRatio;
  const newKsloc = input.sizingMethod === 'UFP' ? slocFromUfp / 1000 : input.newKsloc;

  const reuse = input.reuse;
  const adaptedKsloc = reuse.adaptedKsloc;
  // Redondeo técnico para que un AAF matemáticamente exacto de 50 no caiga
  // en la rama superior por error de coma flotante.
  const aaf = Math.round((0.4 * reuse.dm + 0.3 * reuse.cm + 0.3 * reuse.im) * 1e10) / 1e10;

  const blackBoxReuse = reuse.dm === 0 && reuse.cm === 0;
  const suUnfm = blackBoxReuse ? 0 : reuse.su * reuse.unfm;

  const aam =
    aaf <= 50
      ? (reuse.aa + aaf * (1 + 0.02 * suUnfm)) / 100
      : (reuse.aa + aaf + suUnfm) / 100;

  const equivalentKsloc = adaptedKsloc * (1 - reuse.at / 100) * aam;
  const autoEffortPM = (adaptedKsloc * 1000 * (reuse.at / 100)) / ATPROD;

  const revlFactor = input.revlPct / 100;
  const baseKsloc = Math.max(0, newKsloc) + Math.max(0, equivalentKsloc);
  const revlKsloc = revlFactor * baseKsloc;
  const sizeKsloc = (1 + revlFactor) * baseKsloc;

  return {
    ufp,
    slocFromUfp,
    newKsloc,
    adaptedKsloc,
    aaf,
    aam,
    autoEffortPM,
    equivalentKsloc,
    revlKsloc,
    sizeKsloc,
    blackBoxReuse,
  };
}
