import { describe, expect, it } from 'vitest';
import {
  calculateProject,
  createDefaultProject,
  getDriverMultiplier,
  getDriverOptions,
  getScaleFactorOptions,
  getScaleFactorValue,
} from '../../src/lib/engine';

function allResultNumbers(result: ReturnType<typeof calculateProject>): number[] {
  const numbers = [
    result.sizeKsloc,
    result.newKsloc,
    result.equivalentKsloc,
    result.revlKsloc,
    result.ufp,
    result.slocFromUfp,
    result.adaptedKsloc,
    result.aaf,
    result.aam,
    result.autoEffortPM,
    result.exponentE,
    result.exponentF,
    result.eaf,
    result.nominalEffortPM,
    result.totalEffortPM,
    result.scheduleMonths,
    result.averageStaff,
    result.totalHours,
    result.totalCost,
    result.sced.multiplier,
    result.sced.schedulePct,
  ];

  for (const phase of result.phases) {
    numbers.push(
      phase.effortPct,
      phase.effortPM,
      phase.schedulePct,
      phase.scheduleMonths,
      phase.avgStaff,
      phase.cost,
    );
    for (const activity of phase.activities) {
      numbers.push(activity.pct, activity.effortPM);
    }
  }

  return numbers;
}

describe('createDefaultProject y calculateProject', () => {
  it('produce un resultado sin NaN ni Infinity y sin advertencias', () => {
    const project = createDefaultProject();
    const result = calculateProject(project);

    for (const value of allResultNumbers(result)) {
      expect(Number.isFinite(value)).toBe(true);
    }
    for (const multiplier of Object.values(result.driverMultipliers)) {
      expect(Number.isFinite(multiplier)).toBe(true);
    }
    for (const value of Object.values(result.scaleFactorValues)) {
      expect(Number.isFinite(value)).toBe(true);
    }

    expect(result.warnings).toHaveLength(0);
    expect(result.sizeKsloc).toBeCloseTo(10, 12);
    expect(result.sced).toEqual({ rating: 'N', multiplier: 1, schedulePct: 100 });
  });
});

describe('getters discretos', () => {
  it('expone opciones y valores tabulados sin interpolación', () => {
    expect(getScaleFactorOptions()).toEqual(['VL', 'L', 'N', 'H', 'VH', 'XH']);
    expect(getScaleFactorValue('PMAT', 'VL')).toBe(7.8);
    expect(getScaleFactorValue('PREC', 'N')).toBe(3.72);

    expect(getDriverOptions('TIME')).toEqual(['N', 'H', 'VH', 'XH']);
    expect(getDriverOptions('STOR')).toEqual(['N', 'H', 'VH', 'XH']);
    expect(getDriverOptions('DATA')).toEqual(['L', 'N', 'H', 'VH']);
    expect(getDriverOptions('CPLX')).toEqual(['VL', 'L', 'N', 'H', 'VH', 'XH']);
    expect(getDriverOptions('SCED')).toEqual(['VL', 'L', 'N', 'H', 'VH']);

    expect(getDriverMultiplier('RELY', 'VH')).toBe(1.26);
    expect(getDriverMultiplier('TIME', 'VL')).toBe(1);
    expect(getDriverMultiplier('DATA', 'VL')).toBe(0.9);
  });
});

describe('normalización y validaciones', () => {
  it('normaliza TIME/STOR VL o L a N y DATA VL a L con warnings', () => {
    const project = createDefaultProject();
    project.costDrivers.TIME = 'VL';
    project.costDrivers.STOR = 'L';
    project.costDrivers.DATA = 'VL';

    const result = calculateProject(project);

    expect(result.driverMultipliers.TIME).toBe(1);
    expect(result.driverMultipliers.STOR).toBe(1);
    expect(result.driverMultipliers.DATA).toBe(0.9);
    expect(result.eaf).toBeCloseTo(0.9, 12);

    const fields = result.warnings.map((warning) => warning.field);
    expect(fields).toContain('costDrivers.TIME');
    expect(fields).toContain('costDrivers.STOR');
    expect(fields).toContain('costDrivers.DATA');
  });

  it('valida RUSE contra DOCU y RELY', () => {
    const project = createDefaultProject();
    project.costDrivers.RUSE = 'VH';
    project.costDrivers.DOCU = 'N';
    project.costDrivers.RELY = 'L';

    const result = calculateProject(project);
    const text = result.warnings.map((warning) => warning.message).join(' | ');

    expect(text).toMatch(/DOCU/);
    expect(text).toMatch(/RELY/);
  });

  it('coacciona NaN, negativos y rangos fuera de límite sin propagar NaN', () => {
    const project = createDefaultProject();
    project.newKsloc = Number.NaN;
    project.revlPct = Number.NaN;
    project.hoursPerPM = Number.NaN;
    project.laborRatePerHour = Number.NaN;
    project.reuse.adaptedKsloc = Number.NaN;
    project.reuse.dm = 150;
    project.reuse.cm = -20;
    project.reuse.im = Number.NaN;
    project.reuse.su = 100;
    project.reuse.unfm = 5;
    project.reuse.at = 150;

    const result = calculateProject(project);

    for (const value of allResultNumbers(result)) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(result.sizeKsloc).toBe(0);
    expect(result.aaf).toBe(40); // DM 150 -> 100, CM -20 -> 0, IM NaN -> 0
    expect(result.warnings.some((warning) => warning.field === 'size')).toBe(true);
  });
});
