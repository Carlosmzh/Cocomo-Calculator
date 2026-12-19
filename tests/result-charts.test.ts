import { describe, expect, it } from 'vitest';
import { calculateProject, createDefaultProject } from '../src/lib/engine';
import { buildResultChartData } from '../src/lib/result-charts';

describe('datos de gráficos de resultados', () => {
  it('deriva fases, actividades y personal desde el resultado COCOMO vigente', () => {
    const result = calculateProject(createDefaultProject());
    const charts = buildResultChartData(result);

    expect(charts.phaseEffort.labels).toEqual(['Inicio', 'Elaboración', 'Construcción', 'Transición']);
    expect(charts.phaseEffort.values).toEqual(result.phases.map((phase) => phase.effortPM));
    expect(charts.phaseSchedule.values).toEqual(
      result.phases.map((phase) => phase.scheduleMonths),
    );
    expect(charts.phaseStaffing.values).toEqual(result.phases.map((phase) => phase.avgStaff));

    expect(charts.activityEffort.datasets.map((dataset) => dataset.label)).toEqual([
      'Inicio',
      'Elaboración',
      'Construcción',
      'Transición',
    ]);
    expect(charts.activityEffort.labels[0]).toBe('Gestión');
    for (const [phaseIndex, phase] of result.phases.entries()) {
      const dataset = charts.activityEffort.datasets[phaseIndex];
      expect(dataset?.values.reduce((sum, value) => sum + value, 0)).toBeCloseTo(
        phase.effortPM,
        8,
      );
    }
  });
});
