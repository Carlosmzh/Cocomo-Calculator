import type { PhaseKey } from '../types';

export interface PhaseDefinition {
  key: PhaseKey;
  name: string;
  effortPct: number;
  schedulePct: number;
}

/** Distribución de esfuerzo y cronograma del ciclo IECT (MBASE / RUP). */
export const PHASE_DEFINITIONS: PhaseDefinition[] = [
  { key: 'inception', name: 'Inception', effortPct: 6, schedulePct: 12.5 },
  { key: 'elaboration', name: 'Elaboration', effortPct: 24, schedulePct: 37.5 },
  { key: 'construction', name: 'Construction', effortPct: 76, schedulePct: 62.5 },
  { key: 'transition', name: 'Transition', effortPct: 12, schedulePct: 12.5 },
];

export interface WbsActivityDefinition {
  key: string;
  name: string;
  pct: Record<PhaseKey, number>;
}

/** Matriz WBS RUP. Cada columna suma 100%. */
export const WBS_ACTIVITIES: WbsActivityDefinition[] = [
  {
    key: 'management',
    name: 'Management',
    pct: { inception: 14, elaboration: 12, construction: 10, transition: 14 },
  },
  {
    key: 'environmentCm',
    name: 'Environment / CM',
    pct: { inception: 10, elaboration: 8, construction: 5, transition: 5 },
  },
  {
    key: 'requirements',
    name: 'Requirements',
    pct: { inception: 38, elaboration: 18, construction: 8, transition: 4 },
  },
  {
    key: 'design',
    name: 'Design',
    pct: { inception: 19, elaboration: 36, construction: 16, transition: 4 },
  },
  {
    key: 'implementation',
    name: 'Implementation',
    pct: { inception: 8, elaboration: 13, construction: 34, transition: 19 },
  },
  {
    key: 'assessment',
    name: 'Assessment (Pruebas/V&V)',
    pct: { inception: 8, elaboration: 10, construction: 24, transition: 24 },
  },
  {
    key: 'deployment',
    name: 'Deployment',
    pct: { inception: 3, elaboration: 3, construction: 3, transition: 30 },
  },
];
