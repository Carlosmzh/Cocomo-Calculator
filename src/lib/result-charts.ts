import { ACTIVITY_LABELS, PHASE_LABELS } from './format';
import type { CalculationResult } from './engine';

export interface SimpleChartData {
  labels: string[];
  values: number[];
}

export interface StackedChartData {
  labels: string[];
  datasets: Array<{ label: string; values: number[] }>;
}

export interface ResultChartData {
  phaseEffort: SimpleChartData;
  phaseSchedule: SimpleChartData;
  phaseStaffing: SimpleChartData;
  activityEffort: StackedChartData;
}

export function buildResultChartData(result: CalculationResult): ResultChartData {
  const phases = result.phases;
  const activityKeys = phases[0]?.activities.map((activity) => activity.key) ?? [];

  return {
    phaseEffort: {
      labels: phases.map((phase) => PHASE_LABELS[phase.key]),
      values: phases.map((phase) => phase.effortPM),
    },
    phaseSchedule: {
      labels: phases.map((phase) => PHASE_LABELS[phase.key]),
      values: phases.map((phase) => phase.scheduleMonths),
    },
    phaseStaffing: {
      labels: phases.map((phase) => PHASE_LABELS[phase.key]),
      values: phases.map((phase) => phase.avgStaff),
    },
    activityEffort: {
      labels: activityKeys.map((key) => ACTIVITY_LABELS[key] ?? key),
      datasets: phases.map((phase) => ({
        label: PHASE_LABELS[phase.key],
        values: activityKeys.map(
          (key) => phase.activities.find((activity) => activity.key === key)?.effortPM ?? 0,
        ),
      })),
    },
  };
}
