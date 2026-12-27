<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { invoke, isTauri } from '@tauri-apps/api/core';
  import { getCurrentWebview } from '@tauri-apps/api/webview';
  import {
    confirm as confirmDialog,
    open as openDialog,
    save as saveDialog,
  } from '@tauri-apps/plugin-dialog';
  import { readFile, stat, writeFile } from '@tauri-apps/plugin-fs';
  import {
    createProjectPackage,
    PROJECT_FILE_EXTENSION,
    PROJECT_MIME_TYPE,
    MAX_PROJECT_ARCHIVE_BYTES,
    readProjectPackage,
  } from '../../lib/project-package';
  import { TABS, projectStore } from '../../lib/state/project.svelte';

  type MenuKey = 'archivo' | 'ver' | 'calculo' | 'ayuda';

  const ZOOM_MIN = 50;
  const ZOOM_MAX = 200;
  const ZOOM_STEP = 10;
  const ZOOM_STORAGE_KEY = 'cocomo-calculator.zoom';
  const WHEEL_ZOOM_THRESHOLD = 80;

  interface Props {
    onabout: () => void;
  }

  let { onabout }: Props = $props();

  const MENU_ORDER: MenuKey[] = ['archivo', 'ver', 'calculo', 'ayuda'];
  const MENU_LABELS: Record<MenuKey, string> = {
    archivo: 'Archivo',
    ver: 'Ver',
    calculo: 'Cálculo',
    ayuda: 'Ayuda',
  };

  let open = $state<MenuKey | null>(null);
  let menuBar = $state<HTMLElement>();
  let projectFileInput = $state<HTMLInputElement>();
  let desktopZoom = $state(false);
  let zoomPercent = $state(100);
  let zoomError = $state(false);
  let appliedZoomPercent = 100;
  let zoomQueue = Promise.resolve();
  let wheelDelta = 0;

  onMount(() => {
    desktopZoom = isTauri();
    if (!desktopZoom) return;

    window.addEventListener('wheel', onWindowWheel, { passive: false });
    void restoreZoom().catch(reportZoomError);
    return () => window.removeEventListener('wheel', onWindowWheel);
  });

  function closeMenu(): void {
    open = null;
  }

  function toggleMenu(menu: MenuKey): void {
    open = open === menu ? null : menu;
  }

  function run(action: () => void): void {
    closeMenu();
    action();
  }

  async function runFileAction(action: () => Promise<void>): Promise<void> {
    closeMenu();
    projectStore.setFileMessage('', false);
    try {
      await action();
    } catch (error) {
      console.error('No se pudo completar la operación del proyecto.', error);
      projectStore.setFileMessage(
        error instanceof Error ? error.message : 'Ocurrió un error inesperado al gestionar el proyecto.',
        true,
      );
    }
  }

  async function canReplaceProject(): Promise<boolean> {
    if (!projectStore.isDirty) return true;
    const message = 'Hay cambios sin guardar. ¿Deseas descartarlos?';
    return isTauri()
      ? confirmDialog(message, { title: 'Cambios sin guardar', kind: 'warning' })
      : window.confirm(message);
  }

  async function openProject(): Promise<void> {
    if (!(await canReplaceProject())) return;

    if (!isTauri()) {
      projectFileInput?.click();
      return;
    }

    const path = await openDialog({
      title: 'Abrir proyecto COCOMO',
      multiple: false,
      filters: [{ name: 'Proyecto COCOMO', extensions: ['cocomo'] }],
    });
    if (!path) return;

    const fileInfo = await stat(path);
    if (!fileInfo.isFile || fileInfo.isSymlink) {
      throw new Error('El elemento seleccionado no es un archivo de proyecto válido.');
    }
    if (fileInfo.size > MAX_PROJECT_ARCHIVE_BYTES) {
      throw new Error('El archivo del proyecto supera el tamaño máximo de 5 MiB.');
    }
    const contents = await readProjectPackage(await readFile(path));
    projectStore.loadProject(contents.project, contents.notes, contents.createdAt, path);
    projectStore.setFileMessage(
      contents.warnings.length > 0
        ? `Proyecto abierto; revisa las ${contents.warnings.length} advertencias del modelo.`
        : 'Proyecto abierto.',
      false,
    );
  }

  async function openBrowserProject(event: Event): Promise<void> {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    if (!file) return;

    await runFileAction(async () => {
      if (file.size > MAX_PROJECT_ARCHIVE_BYTES) {
        throw new Error('El archivo del proyecto supera el tamaño máximo de 5 MiB.');
      }
      const contents = await readProjectPackage(new Uint8Array(await file.arrayBuffer()));
      projectStore.loadProject(contents.project, contents.notes, contents.createdAt, null);
      projectStore.setFileMessage(
        contents.warnings.length > 0
          ? `Proyecto abierto; revisa las ${contents.warnings.length} advertencias del modelo.`
          : 'Proyecto abierto.',
        false,
      );
    });
    input.value = '';
  }

  function getSafeProjectFilename(): string {
    const safeName = projectStore.project.name
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
      .replace(/[. ]+$/g, '')
      .slice(0, 100);
    return `${safeName || 'proyecto-cocomo'}${PROJECT_FILE_EXTENSION}`;
  }

  function getSafeReportFilename(): string {
    const safeName = projectStore.project.name
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
      .replace(/[. ]+$/g, '')
      .slice(0, 100);
    return `${safeName || 'proyecto-cocomo'}.pdf`;
  }

  function addProjectExtension(path: string): string {
    return path.toLowerCase().endsWith(PROJECT_FILE_EXTENSION)
      ? path
      : `${path}${PROJECT_FILE_EXTENSION}`;
  }

  function addPdfExtension(path: string): string {
    return path.toLowerCase().endsWith('.pdf') ? path : `${path}.pdf`;
  }

  function downloadProject(bytes: Uint8Array): void {
    const url = URL.createObjectURL(
      new Blob([bytes], { type: PROJECT_MIME_TYPE }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = getSafeProjectFilename();
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  async function saveProject(saveAs: boolean): Promise<void> {
    const bytes = await createProjectPackage(
      projectStore.project,
      projectStore.notes,
      projectStore.createdAt,
    );

    if (!isTauri()) {
      downloadProject(bytes);
      projectStore.markSaved();
      return;
    }

    let path = saveAs ? null : projectStore.currentFilePath;
    if (!path) {
      path = await saveDialog({
        title: 'Guardar proyecto COCOMO',
        defaultPath: getSafeProjectFilename(),
        filters: [{ name: 'Proyecto COCOMO', extensions: ['cocomo'] }],
      });
    }
    if (!path) return;

    path = addProjectExtension(path);
    await writeFile(path, bytes);
    projectStore.markSaved(path);
  }

  async function exportReport(): Promise<void> {
    if (!isTauri()) {
      projectStore.setFileMessage(
        'La exportación de PDF está disponible únicamente en la aplicación de escritorio.',
        false,
      );
      return;
    }

    const path = await saveDialog({
      title: 'Exportar informe PDF',
      defaultPath: getSafeReportFilename(),
      filters: [{ name: 'Documento PDF', extensions: ['pdf'] }],
    });
    if (!path) return;

    const reportPath = addPdfExtension(path);
    const payload = {
      project: projectStore.project,
      result: projectStore.result,
      notes: projectStore.notes,
      generatedAt: new Date().toISOString(),
    };
    const bytes = new Uint8Array(await invoke<number[]>('generate_report', { payload }));
    await writeFile(reportPath, bytes);
    projectStore.setFileMessage('Informe PDF exportado.', false);
  }

  async function createNewProject(): Promise<void> {
    if (await canReplaceProject()) projectStore.resetProject();
  }

  async function openMenu(menu: MenuKey): Promise<void> {
    open = menu;
    await tick();
    menuBar
      ?.querySelector<HTMLElement>(
        `[data-menu="${menu}"] [role="menuitem"], [data-menu="${menu}"] [role="menuitemradio"]`,
      )
      ?.focus();
  }

  function focusTrigger(menu: MenuKey): void {
    menuBar?.querySelector<HTMLButtonElement>(`[data-menu-button="${menu}"]`)?.focus();
  }

  function onTriggerKeydown(event: KeyboardEvent, menu: MenuKey): void {
    const index = MENU_ORDER.indexOf(menu);

    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      void openMenu(menu);
      return;
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      focusTrigger(MENU_ORDER[(index + delta + MENU_ORDER.length) % MENU_ORDER.length]);
    }
  }

  function onMenuKeydown(event: KeyboardEvent, menu: MenuKey): void {
    const menuEl = menuBar?.querySelector<HTMLElement>(`[data-menu="${menu}"] .menu-dropdown`);
    const items = Array.from(
      menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? [],
    );
    const current = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(current + 1) % items.length]?.focus();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(current - 1 + items.length) % items.length]?.focus();
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      focusTrigger(menu);
      return;
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const index = MENU_ORDER.indexOf(menu);
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = MENU_ORDER[(index + delta + MENU_ORDER.length) % MENU_ORDER.length];
      void openMenu(next);
    }
  }

  function applyZoom(percent: number): Promise<void> {
    const nextZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, percent));
    zoomPercent = nextZoom;
    zoomQueue = zoomQueue.then(async () => {
      try {
        await getCurrentWebview().setZoom(nextZoom / 100);
        appliedZoomPercent = nextZoom;
        localStorage.setItem(ZOOM_STORAGE_KEY, String(nextZoom));
        zoomError = false;
      } catch (error) {
        if (zoomPercent === nextZoom) zoomPercent = appliedZoomPercent;
        reportZoomError(error);
      }
    });
    return zoomQueue;
  }

  async function restoreZoom(): Promise<void> {
    const storedZoom = localStorage.getItem(ZOOM_STORAGE_KEY);
    if (storedZoom === null) return;

    const savedZoom = Number(storedZoom);
    if (!Number.isInteger(savedZoom) || savedZoom < ZOOM_MIN || savedZoom > ZOOM_MAX) {
      localStorage.removeItem(ZOOM_STORAGE_KEY);
      return;
    }

    await applyZoom(savedZoom);
  }

  function reportZoomError(error: unknown): void {
    console.error('No se pudo cambiar el zoom de la ventana.', error);
    zoomError = true;
  }

  function changeZoom(percent: number): void {
    closeMenu();
    void applyZoom(percent).catch(reportZoomError);
  }

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && open) {
      closeMenu();
    }

    if (!desktopZoom || !event.ctrlKey || event.altKey || event.metaKey) return;

    if (event.key === '0' || event.code === 'Numpad0') {
      event.preventDefault();
      changeZoom(100);
    } else if (
      event.key === '+' ||
      event.key === '=' ||
      event.code === 'NumpadAdd'
    ) {
      event.preventDefault();
      changeZoom(zoomPercent + ZOOM_STEP);
    } else if (
      event.key === '-' ||
      event.key === '_' ||
      event.code === 'NumpadSubtract'
    ) {
      event.preventDefault();
      changeZoom(zoomPercent - ZOOM_STEP);
    }
  }

  function onWindowWheel(event: WheelEvent): void {
    if (!desktopZoom || !event.ctrlKey || event.altKey || event.metaKey) {
      wheelDelta = 0;
      return;
    }

    event.preventDefault();

    const deltaY =
      event.deltaY *
      (event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? window.innerHeight
          : 1);

    if (deltaY === 0) return;
    if (Math.sign(deltaY) !== Math.sign(wheelDelta)) wheelDelta = 0;
    wheelDelta += deltaY;

    const accumulatedDelta = Math.abs(wheelDelta);
    if (accumulatedDelta < WHEEL_ZOOM_THRESHOLD) return;

    const steps = Math.max(1, Math.floor(accumulatedDelta / WHEEL_ZOOM_THRESHOLD));
    const direction = wheelDelta < 0 ? 1 : -1;
    wheelDelta = 0;
    changeZoom(zoomPercent + direction * ZOOM_STEP * steps);
  }

  function stepZoom(direction: -1 | 1): void {
    const nextZoom = zoomPercent + direction * ZOOM_STEP;
    if (nextZoom < ZOOM_MIN || nextZoom > ZOOM_MAX) return;
    changeZoom(nextZoom);
  }

  function onWindowPointerDown(event: PointerEvent): void {
    if (!open) return;
    if (event.target instanceof Node && menuBar?.contains(event.target)) return;
    closeMenu();
  }
</script>

<svelte:window onkeydown={onWindowKeydown} onpointerdown={onWindowPointerDown} />

<nav class="menu-bar" bind:this={menuBar} aria-label="Menú principal">
  <div class="menu-root" data-menu="archivo">
    <button
      type="button"
      class="menu-trigger"
      class:open={open === 'archivo'}
      aria-haspopup="menu"
      aria-expanded={open === 'archivo'}
      aria-controls="menu-archivo"
      data-menu-button="archivo"
      onclick={() => toggleMenu('archivo')}
      onkeydown={(event) => onTriggerKeydown(event, 'archivo')}
    >
      {MENU_LABELS.archivo}
    </button>
    {#if open === 'archivo'}
      <div
        class="menu-dropdown"
        id="menu-archivo"
        role="menu"
        aria-label="Archivo"
        onkeydown={(event) => onMenuKeydown(event, 'archivo')}
      >
        <button
          type="button"
          role="menuitem"
          onclick={() => void runFileAction(createNewProject)}
        >
          Nuevo proyecto
        </button>
        <button
          type="button"
          role="menuitem"
          onclick={() => void runFileAction(openProject)}
        >
          Abrir proyecto...
        </button>
        <button
          type="button"
          role="menuitem"
          onclick={() => void runFileAction(() => saveProject(false))}
        >
          Guardar proyecto
        </button>
        <button
          type="button"
          role="menuitem"
          onclick={() => void runFileAction(() => saveProject(true))}
        >
          Guardar como...
        </button>
        <button
          type="button"
          role="menuitem"
          onclick={() => void runFileAction(exportReport)}
        >
          Exportar informe PDF...
        </button>
      </div>
    {/if}
  </div>

  <div class="menu-root" data-menu="ver">
    <button
      type="button"
      class="menu-trigger"
      class:open={open === 'ver'}
      aria-haspopup="menu"
      aria-expanded={open === 'ver'}
      aria-controls="menu-ver"
      data-menu-button="ver"
      onclick={() => toggleMenu('ver')}
      onkeydown={(event) => onTriggerKeydown(event, 'ver')}
    >
      {MENU_LABELS.ver}
    </button>
    {#if open === 'ver'}
      <div
        class="menu-dropdown"
        id="menu-ver"
        role="menu"
        aria-label="Ver"
        onkeydown={(event) => onMenuKeydown(event, 'ver')}
      >
        {#each TABS as tab (tab.key)}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={projectStore.activeTab === tab.key}
            onclick={() => run(() => projectStore.setTab(tab.key))}
          >
            <span
              class="menu-check"
              class:checked={projectStore.activeTab === tab.key}
              aria-hidden="true"
            ></span>
            {tab.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="menu-root" data-menu="calculo">
    <button
      type="button"
      class="menu-trigger"
      class:open={open === 'calculo'}
      aria-haspopup="menu"
      aria-expanded={open === 'calculo'}
      aria-controls="menu-calculo"
      data-menu-button="calculo"
      onclick={() => toggleMenu('calculo')}
      onkeydown={(event) => onTriggerKeydown(event, 'calculo')}
    >
      {MENU_LABELS.calculo}
    </button>
    {#if open === 'calculo'}
      <div
        class="menu-dropdown"
        id="menu-calculo"
        role="menu"
        aria-label="Cálculo"
        onkeydown={(event) => onMenuKeydown(event, 'calculo')}
      >
        <button
          type="button"
          role="menuitem"
          onclick={() => run(() => projectStore.resetNominal())}
        >
          Restablecer valores nominales
        </button>
      </div>
    {/if}
  </div>

  <div class="menu-root" data-menu="ayuda">
    <button
      type="button"
      class="menu-trigger"
      class:open={open === 'ayuda'}
      aria-haspopup="menu"
      aria-expanded={open === 'ayuda'}
      aria-controls="menu-ayuda"
      data-menu-button="ayuda"
      onclick={() => toggleMenu('ayuda')}
      onkeydown={(event) => onTriggerKeydown(event, 'ayuda')}
    >
      {MENU_LABELS.ayuda}
    </button>
    {#if open === 'ayuda'}
      <div
        class="menu-dropdown"
        id="menu-ayuda"
        role="menu"
        aria-label="Ayuda"
        onkeydown={(event) => onMenuKeydown(event, 'ayuda')}
      >
        <button type="button" role="menuitem" onclick={() => run(onabout)}>Acerca de</button>
      </div>
    {/if}
  </div>

  <input
    bind:this={projectFileInput}
    class="visually-hidden"
    type="file"
    accept=".cocomo,application/vnd.cocomo-calculator.project+zip"
    aria-label="Seleccionar un proyecto COCOMO"
    onchange={openBrowserProject}
  />

  {#if desktopZoom}
    <div class="zoom-controls" role="group" aria-label="Controles de zoom">
      <button
        type="button"
        class="zoom-control"
        aria-label="Disminuir zoom"
        aria-keyshortcuts="Control+Minus"
        aria-disabled={zoomPercent <= ZOOM_MIN}
        title="Disminuir zoom (Ctrl -)"
        onclick={() => stepZoom(-1)}
      >−</button>
      <button
        type="button"
        class="zoom-control zoom-value"
        aria-label={`Restablecer zoom al 100 %. Nivel actual: ${zoomPercent} %`}
        aria-keyshortcuts="Control+0"
        title="Restablecer zoom (Ctrl 0)"
        onclick={() => changeZoom(100)}
      >{zoomPercent}%</button>
      <button
        type="button"
        class="zoom-control"
        aria-label="Aumentar zoom"
        aria-keyshortcuts="Control+Plus"
        aria-disabled={zoomPercent >= ZOOM_MAX}
        title="Aumentar zoom (Ctrl +)"
        onclick={() => stepZoom(1)}
      >+</button>
      {#if zoomError}
        <span class="zoom-error" role="status">Error de zoom</span>
      {/if}
    </div>
  {/if}
</nav>
