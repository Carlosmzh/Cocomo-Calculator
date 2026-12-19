<script lang="ts">
  import { projectStore, TABS } from '../../lib/state/project.svelte';
  import DriversTab from '../tabs/DriversTab.svelte';
  import ProjectTab from '../tabs/ProjectTab.svelte';
  import ResultsTab from '../tabs/ResultsTab.svelte';
  import ReuseTab from '../tabs/ReuseTab.svelte';
  import ScaleTab from '../tabs/ScaleTab.svelte';
  import SizingTab from '../tabs/SizingTab.svelte';
  import AboutDialog from '../ui/AboutDialog.svelte';
  import MenuBar from '../ui/MenuBar.svelte';
  import SummaryPanel from '../ui/SummaryPanel.svelte';
  import TabBar from '../ui/TabBar.svelte';

  let aboutOpen = $state(false);

  const activeTab = $derived(projectStore.activeTab);
  const activeTabLabel = $derived(
    TABS.find((tab) => tab.key === projectStore.activeTab)?.label ?? '',
  );
  const warnings = $derived(projectStore.result.warnings);
  const fileMessage = $derived(
    projectStore.fileError
      ? projectStore.fileMessage
      : projectStore.isDirty
        ? 'Cambios sin guardar'
        : projectStore.fileMessage || 'Listo',
  );

  function warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (!projectStore.isDirty) return;
    event.preventDefault();
    event.returnValue = '';
  }
</script>

<svelte:window onbeforeunload={warnBeforeUnload} />

<div class="app">
  <MenuBar onabout={() => (aboutOpen = true)} />
  <TabBar />

  <div class="app-main" class:results-mode={activeTab === 'resultados'}>
    <section
      class="tab-panel"
      role="tabpanel"
      id={`panel-${activeTab}`}
      aria-labelledby={`tab-${activeTab}`}
    >
      {#if activeTab === 'proyecto'}
        <ProjectTab />
      {:else if activeTab === 'tamano'}
        <SizingTab />
      {:else if activeTab === 'reutilizacion'}
        <ReuseTab />
      {:else if activeTab === 'escala'}
        <ScaleTab />
      {:else if activeTab === 'multiplicadores'}
        <DriversTab />
      {:else if activeTab === 'resultados'}
        <ResultsTab />
      {/if}
    </section>

    {#if activeTab !== 'resultados'}
      <aside class="summary-aside">
        <SummaryPanel />
      </aside>
    {/if}
  </div>

  <div class="status-bar app-status">
    <span
      class="status-bar-field"
      class:file-error={projectStore.fileError}
      role={projectStore.fileError ? 'alert' : 'status'}
    >
      {fileMessage}
    </span>
    <span class="status-bar-field status-meta">COCOMO II.2000 · Post-Architecture</span>
    <span class="status-bar-field">{activeTabLabel}</span>
    <span class="status-bar-field status-warnings" class:has-warnings={warnings.length > 0}>
      Advertencias: {warnings.length}
    </span>
  </div>

  <AboutDialog bind:open={aboutOpen} />
</div>
