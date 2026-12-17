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
  notes = $state('');
  result = $derived(calculateProject(this.project));
  activeTab = $state<TabKey>('proyecto');
  createdAt = $state(new Date().toISOString());
  currentFilePath = $state<string | null>(null);
  fileMessage = $state('');
  fileError = $state(false);
  private savedSnapshot = $state('');
  isDirty = $derived(this.getSnapshot() !== this.savedSnapshot);

  constructor() {
    this.savedSnapshot = this.getSnapshot();
  }

  /** Nuevo proyecto: restablece todas las entradas y vuelve a Proyecto. */
  resetProject(): void {
    this.project = createDefaultProject();
    this.notes = '';
    this.createdAt = new Date().toISOString();
    this.currentFilePath = null;
    this.savedSnapshot = this.getSnapshot();
    this.activeTab = 'proyecto';
    this.setFileMessage('Proyecto nuevo.', false);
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

  loadProject(
    project: ReturnType<typeof createDefaultProject>,
    notes: string,
    createdAt: string,
    filePath: string | null,
  ): void {
    this.project = project;
    this.notes = notes;
    this.createdAt = createdAt;
    this.currentFilePath = filePath;
    this.savedSnapshot = this.getSnapshot();
    this.activeTab = 'proyecto';
  }

  markSaved(filePath?: string): void {
    if (filePath !== undefined) this.currentFilePath = filePath;
    this.savedSnapshot = this.getSnapshot();
    this.setFileMessage('Proyecto guardado.', false);
  }

  setFileMessage(message: string, isError: boolean): void {
    this.fileMessage = message;
    this.fileError = isError;
  }

  private getSnapshot(): string {
    return JSON.stringify({ project: this.project, notes: this.notes });
  }
}

export const projectStore = new ProjectStore();
