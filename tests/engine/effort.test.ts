import { describe, expect, it } from 'vitest';
import { calculateProject, createDefaultProject } from '../../src/lib/engine';

const NOMINAL_E = 0.91 + 0.01 * (3.72 + 3.04 + 4.24 + 3.29 + 4.68);

function nominal10(): ReturnType<typeof createDefaultProject> {
  const project = createDefaultProject();
  project.newKsloc = 10;
  return project;
}

describe('esfuerzo: proyecto nominal de 10 KSLOC', () => {
  it('reproduce E, PM_NS, TDEV y FSP desde las fórmulas', () => {
    const result = calculateProject(nominal10());

    const expectedPM = 2.94 * Math.pow(10, NOMINAL_E);
    const expectedF = 0.28 + 0.2 * (NOMINAL_E - 0.91);
    const expectedTdev = 3.67 * Math.pow(expectedPM, expectedF);

    expect(result.exponentE).toBeCloseTo(NOMINAL_E, 12);
    expect(result.exponentF).toBeCloseTo(expectedF, 12);
    expect(result.eaf).toBeCloseTo(1, 12);
    expect(result.nominalEffortPM).toBeCloseTo(expectedPM, 8);
    expect(result.totalEffortPM).toBeCloseTo(expectedPM, 8);
    expect(result.scheduleMonths).toBeCloseTo(expectedTdev, 8);
    expect(result.averageStaff).toBeCloseTo(expectedPM / expectedTdev, 8);

    // Valores de referencia de la especificación.
    expect(result.exponentE).toBeCloseTo(1.0997, 4);
    expect(result.nominalEffortPM).toBeCloseTo(37, 1);
    expect(result.scheduleMonths).toBeCloseTo(11.6, 1);
    expect(result.averageStaff).toBeCloseTo(3.2, 1);

    expect(result.totalHours).toBeCloseTo(expectedPM * 152, 6);
    expect(result.totalCost).toBeCloseTo(expectedPM * 152 * 50, 5);
  });
});

describe('esfuerzo: caso de referencia de 8.434 KSLOC', () => {
  it('reproduce el esfuerzo, cronograma y personal promedio documentados', () => {
    const project = createDefaultProject();
    project.newKsloc = 8.434;
    project.scaleFactors.FLEX = 'H';
    project.scaleFactors.RESL = 'H';
    project.scaleFactors.TEAM = 'H';
    project.costDrivers.RELY = 'H';
    project.costDrivers.RUSE = 'H';
    project.costDrivers.LTEX = 'H';
    project.costDrivers.TOOL = 'H';

    const result = calculateProject(project);

    expect(result.totalEffortPM).toBeCloseTo(27.43, 2);
    expect(result.scheduleMonths).toBeCloseTo(10.3, 1);
    expect(result.averageStaff).toBeCloseTo(2.67, 2);
  });
});

describe('esfuerzo: SCED', () => {
  it('aplica 1.43 a PM, 75% a TDEV y excluye SCED de EAF', () => {
    const nominal = calculateProject(nominal10());

    const forced = createDefaultProject();
    forced.newKsloc = 10;
    forced.costDrivers.SCED = 'VL';
    const result = calculateProject(forced);

    expect(result.eaf).toBeCloseTo(1, 12);
    expect(result.driverMultipliers.SCED).toBe(1.43);
    expect(result.nominalEffortPM).toBeCloseTo(nominal.nominalEffortPM, 10);
    expect(result.totalEffortPM).toBeCloseTo(nominal.totalEffortPM * 1.43, 8);
    expect(result.scheduleMonths).toBeCloseTo(nominal.scheduleMonths * 0.75, 8);
    expect(result.sced).toEqual({ rating: 'VL', multiplier: 1.43, schedulePct: 75 });
  });
});

describe('esfuerzo: tamaños cero y ultra pequeños', () => {
  it('retorna cero esfuerzo/cronograma/personal/costo para Size=0 y emite warning', () => {
    const project = createDefaultProject();
    project.newKsloc = 0;

    expect(() => calculateProject(project)).not.toThrow();
    const result = calculateProject(project);

    expect(result.sizeKsloc).toBe(0);
    expect(result.nominalEffortPM).toBe(0);
    expect(result.totalEffortPM).toBe(0);
    expect(result.autoEffortPM).toBe(0);
    expect(result.scheduleMonths).toBe(0);
    expect(result.averageStaff).toBe(0);
    expect(result.totalHours).toBe(0);
    expect(result.totalCost).toBe(0);
    expect(result.warnings.some((warning) => warning.field === 'size')).toBe(true);

    for (const phase of result.phases) {
      expect(phase.effortPM).toBe(0);
      expect(phase.scheduleMonths).toBe(0);
      expect(phase.avgStaff).toBe(0);
      expect(phase.cost).toBe(0);
      for (const activity of phase.activities) {
        expect(activity.effortPM).toBe(0);
      }
    }
  });

  it('anula también PM_Auto cuando Size<=0 (sin excepciones)', () => {
    const project = createDefaultProject();
    project.newKsloc = 0;
    project.reuse = {
      adaptedKsloc: 10,
      dm: 10,
      cm: 10,
      im: 10,
      aa: 4,
      su: 10,
      unfm: 0.5,
      at: 100,
    };

    const result = calculateProject(project);
    expect(result.sizeKsloc).toBe(0);
    expect(result.autoEffortPM).toBe(0);
    expect(result.totalEffortPM).toBe(0);
    expect(result.totalCost).toBe(0);
  });

  it('no lanza para tamaño tiny, emite warning y mantiene valores finitos', () => {
    const project = createDefaultProject();
    project.newKsloc = 0.0005;

    expect(() => calculateProject(project)).not.toThrow();
    const result = calculateProject(project);

    expect(result.sizeKsloc).toBeCloseTo(0.0005, 12);
    expect(result.warnings.some((warning) => warning.field === 'size')).toBe(true);
    expect(result.scheduleMonths).toBeGreaterThan(0);
    expect(Number.isFinite(result.averageStaff)).toBe(true);
    expect(Number.isFinite(result.totalCost)).toBe(true);
  });
});
