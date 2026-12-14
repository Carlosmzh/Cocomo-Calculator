import { calculateProject, createDefaultProject } from '../engine';

export type TabKey =
  | 'proyecto'
  | 'tamano'
  | 'reutilizacion'
  | 'escala'
  | 'multiplicadores'
  | 'resultados';

export interface TabDefinition {
  key: TabKey;
  label: string;
}

export const TABS: readonly TabDefinition[] = [
  { key: 'proyecto', label: 'Proyecto' },
  { key: 'tamano', label: 'Tamaño' },
  { key: 'reutilizacion', label: 'Reutilización' },
  { key: 'escala', label: 'Escala' },
  { key: 'multiplicadores', label: 'Multiplicadores' },
  { key: 'resultados', label: 'Resultados' },
];

/**
 * Estado único de la aplicación. El resultado se deriva del motor puro y se
 * recalcula en vivo con cada cambio profundo del proyecto.
 */
export class ProjectStore {
  project = $state(createDefaultProject());
  result = $derived(calculateProject(this.project));
  activeTab = $state<TabKey>('proyecto');

  /** Nuevo proyecto: restablece todas las entradas y vuelve a Proyecto. */
  resetProject(): void {
    this.project = createDefaultProject();
    this.activeTab = 'proyecto';
  }

  /**
   * Restablece únicamente los valores nominales de cálculo: factores de
   * escala, generadores de costo (incluido SCED), reutilización y REVL.
   */
  resetNominal(): void {
    const defaults = createDefaultProject();
    this.project.scaleFactors = defaults.scaleFactors;
    this.project.costDrivers = defaults.costDrivers;
    this.project.reuse = defaults.reuse;
    this.project.revlPct = defaults.revlPct;
  }

  setTab(tab: TabKey): void {
    this.activeTab = tab;
  }
}

export const projectStore = new ProjectStore();
