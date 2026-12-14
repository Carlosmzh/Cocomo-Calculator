import { describe, expect, it } from 'vitest';
import {
  calculateProject,
  createDefaultProject,
  getLanguageOptions,
} from '../../src/lib/engine';
import type { ProjectInput, ReuseInput } from '../../src/lib/engine';

function withReuse(overrides: Partial<ReuseInput>): ProjectInput {
  const project = createDefaultProject();
  project.newKsloc = 10;
  project.reuse = { ...project.reuse, ...overrides };
  return project;
}

describe('sizing: UFP y conversión por lenguaje', () => {
  it('calcula UFP mixto y lo convierte con ratios Java 53 y C 128', () => {
    const project = createDefaultProject();
    project.sizingMethod = 'UFP';
    project.newKsloc = 999; // debe ignorarse en modo UFP
    project.ufpCounts = {
      ilf: { low: 2, avg: 1, high: 1 },
      eif: { low: 1, avg: 0, high: 1 },
      ei: { low: 3, avg: 2, high: 1 },
      eo: { low: 0, avg: 3, high: 1 },
      eq: { low: 2, avg: 1, high: 0 },
    };
    project.languageRatio = 53;

    // 39 + 15 + 23 + 22 + 10 = 109 UFP
    const java = calculateProject(project);
    expect(java.ufp).toBe(109);
    expect(java.slocFromUfp).toBe(109 * 53);
    expect(java.newKsloc).toBeCloseTo(5.777, 10);

    const c = calculateProject({ ...project, languageRatio: 128 });
    expect(c.ufp).toBe(109);
    expect(c.slocFromUfp).toBe(109 * 128);
    expect(c.newKsloc).toBeCloseTo(13.952, 10);
  });

  it('expone Java 53 y C 128 en el catálogo de lenguajes', () => {
    const languages = getLanguageOptions();
    expect(languages.find((language) => language.name === 'Java')?.ratio).toBe(53);
    expect(languages.find((language) => language.name === 'C')?.ratio).toBe(128);
  });
});

describe('sizing: reutilización AAF/AAM', () => {
  it('usa la rama AAF <= 50 exactamente en el límite', () => {
    const project = withReuse({
      adaptedKsloc: 10,
      dm: 50,
      cm: 100,
      im: 0,
      aa: 4,
      su: 10,
      unfm: 0.5,
      at: 0,
    });
    const result = calculateProject(project);

    expect(result.aaf).toBe(50);
    // (4 + 50 * (1 + 0.02 * 10 * 0.5)) / 100 = 0.59
    expect(result.aam).toBeCloseTo(0.59, 10);
    expect(result.equivalentKsloc).toBeCloseTo(5.9, 10);
  });

  it('usa la rama AAF > 50 con AAF = 50.01', () => {
    const project = withReuse({
      adaptedKsloc: 10,
      dm: 50.025,
      cm: 100,
      im: 0,
      aa: 4,
      su: 10,
      unfm: 0.5,
      at: 0,
    });
    const result = calculateProject(project);

    expect(result.aaf).toBeCloseTo(50.01, 10);
    // (4 + 50.01 + 10 * 0.5) / 100 = 0.5901
    expect(result.aam).toBeCloseTo(0.5901, 10);
    expect(result.equivalentKsloc).toBeCloseTo(5.901, 10);
  });

  it('fuerza SU*UNFM=0 en caja negra y calcula AAM = (AA + 0.3*IM)/100', () => {
    const project = withReuse({
      adaptedKsloc: 10,
      dm: 0,
      cm: 0,
      im: 20,
      aa: 4,
      su: 50,
      unfm: 1,
      at: 0,
    });
    const result = calculateProject(project);

    expect(result.aaf).toBeCloseTo(6, 10);
    expect(result.aam).toBeCloseTo((4 + 0.3 * 20) / 100, 10);
    expect(result.aam).toBeCloseTo(0.1, 10);
    expect(result.equivalentKsloc).toBeCloseTo(1, 10);
    expect(result.sizeKsloc).toBeCloseTo(11, 10);
    expect(result.warnings.some((warning) => warning.field === 'reuse.su')).toBe(true);
  });
});

describe('sizing: traducción automática', () => {
  const baseReuse: ReuseInput = {
    adaptedKsloc: 4,
    dm: 10,
    cm: 10,
    im: 10,
    aa: 4,
    su: 10,
    unfm: 0.5,
    at: 0,
  };

  it('calcula PM_Auto en unidades PM y equivale 50% de 4 KSLOC', () => {
    const project = createDefaultProject();
    project.newKsloc = 10;
    project.reuse = { ...baseReuse, at: 50 };

    const result = calculateProject(project);
    const expectedAuto = (4 * 1000 * 0.5) / 2400;

    expect(result.aaf).toBeCloseTo(10, 10);
    expect(result.aam).toBeCloseTo(0.15, 10);
    expect(result.equivalentKsloc).toBeCloseTo(4 * 0.5 * 0.15, 10);
    expect(result.autoEffortPM).toBeCloseTo(expectedAuto, 10);
    expect(result.totalEffortPM).toBeCloseTo(result.nominalEffortPM + expectedAuto, 8);
    expect(result.sizeKsloc).toBeCloseTo(10 + 0.3, 10);
  });

  it('AT=0 no suma esfuerzo automático y AT=100 elimina el tamaño equivalente', () => {
    const at0 = createDefaultProject();
    at0.newKsloc = 10;
    at0.reuse = { ...baseReuse, at: 0 };
    const r0 = calculateProject(at0);
    expect(r0.autoEffortPM).toBe(0);
    expect(r0.equivalentKsloc).toBeCloseTo(0.6, 10);

    const at100 = createDefaultProject();
    at100.newKsloc = 10;
    at100.reuse = { ...baseReuse, at: 100 };
    const r100 = calculateProject(at100);
    expect(r100.autoEffortPM).toBeCloseTo((4 * 1000) / 2400, 10);
    expect(r100.equivalentKsloc).toBe(0);
    expect(r100.sizeKsloc).toBeCloseTo(10, 10);
    expect(r100.totalEffortPM).toBeCloseTo(r100.nominalEffortPM + r100.autoEffortPM, 8);
  });
});
