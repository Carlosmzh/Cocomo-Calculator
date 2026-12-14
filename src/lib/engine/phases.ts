import { PHASE_DEFINITIONS, WBS_ACTIVITIES } from './data/phaseTable';
import type { PhaseResult } from './types';

/**
 * Distribuye esfuerzo y cronograma en las 4 fases IECT y en la matriz WBS.
 * Los porcentajes de fase se aplican sobre PM_Dev y TDEV respectivamente.
 */
export function buildPhases(
  totalEffortPM: number,
  scheduleMonths: number,
  hoursPerPM: number,
  laborRatePerHour: number,
): PhaseResult[] {
  const effortBase = Number.isFinite(totalEffortPM) ? Math.max(0, totalEffortPM) : 0;
  const scheduleBase = Number.isFinite(scheduleMonths) ? Math.max(0, scheduleMonths) : 0;

  return PHASE_DEFINITIONS.map((definition) => {
    const effortPM = effortBase * (definition.effortPct / 100);
    const phaseScheduleMonths = scheduleBase * (definition.schedulePct / 100);
    const avgStaff = phaseScheduleMonths > 0 ? effortPM / phaseScheduleMonths : 0;
    const cost = effortPM * hoursPerPM * laborRatePerHour;

    const activities = WBS_ACTIVITIES.map((activity) => {
      const pct = activity.pct[definition.key];
      return {
        key: activity.key,
        name: activity.name,
        pct,
        effortPM: effortPM * (pct / 100),
      };
    });

    return {
      key: definition.key,
      name: definition.name,
      effortPct: definition.effortPct,
      effortPM,
      schedulePct: definition.schedulePct,
      scheduleMonths: phaseScheduleMonths,
      avgStaff,
      cost,
      activities,
    };
  });
}
