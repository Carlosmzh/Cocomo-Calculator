import { describe, expect, it } from 'vitest';
import { calculateProject, createDefaultProject } from '../../src/lib/engine';

describe('fases y WBS', () => {
  it('suma 118% de esfuerzo y 125% de cronograma, y cuadra actividades por fase', () => {
    const project = createDefaultProject();
    project.newKsloc = 10;
    const result = calculateProject(project);

    expect(result.phases.map((phase) => phase.key)).toEqual([
      'inception',
      'elaboration',
      'construction',
      'transition',
    ]);

    const totalPhaseEffort = result.phases.reduce((sum, phase) => sum + phase.effortPM, 0);
    const totalPhaseSchedule = result.phases.reduce(
      (sum, phase) => sum + phase.scheduleMonths,
      0,
    );

    expect(totalPhaseEffort).toBeCloseTo(result.totalEffortPM * 1.18, 8);
    expect(totalPhaseSchedule).toBeCloseTo(result.scheduleMonths * 1.25, 8);

    for (const phase of result.phases) {
      expect(phase.activities).toHaveLength(7);

      const activityPctSum = phase.activities.reduce(
        (sum, activity) => sum + activity.pct,
        0,
      );
      const activityEffortSum = phase.activities.reduce(
        (sum, activity) => sum + activity.effortPM,
        0,
      );

      expect(activityPctSum).toBeCloseTo(100, 10);
      expect(activityEffortSum).toBeCloseTo(phase.effortPM, 8);

      for (const activity of phase.activities) {
        expect(activity.effortPM).toBeCloseTo(phase.effortPM * (activity.pct / 100), 10);
      }

      expect(phase.effortPM).toBeCloseTo(result.totalEffortPM * (phase.effortPct / 100), 10);
      expect(phase.scheduleMonths).toBeCloseTo(
        result.scheduleMonths * (phase.schedulePct / 100),
        10,
      );
      expect(phase.avgStaff).toBeCloseTo(phase.effortPM / phase.scheduleMonths, 8);
      expect(phase.cost).toBeCloseTo(phase.effortPM * 152 * 50, 6);
    }

    const totalPhaseCost = result.phases.reduce((sum, phase) => sum + phase.cost, 0);
    expect(totalPhaseCost).toBeCloseTo(result.totalCost * 1.18, 6);

    const inceptionManagement = result.phases[0]?.activities.find(
      (activity) => activity.key === 'management',
    );
    expect(inceptionManagement?.pct).toBe(14);

    const transitionDeployment = result.phases[3]?.activities.find(
      (activity) => activity.key === 'deployment',
    );
    expect(transitionDeployment?.pct).toBe(30);
  });
});
