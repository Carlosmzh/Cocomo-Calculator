<script lang="ts">
  import { TABS, projectStore, type TabKey } from '../../lib/state/project.svelte';

  function select(tab: TabKey): void {
    projectStore.setTab(tab);
  }

  function onKeydown(event: KeyboardEvent, index: number, trigger: HTMLButtonElement): void {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;

    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = TABS.length - 1;

    projectStore.setTab(TABS[next].key);
    const buttons = trigger.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }
</script>

<div class="tab-strip" role="tablist" aria-label="Secciones del proyecto">
  {#each TABS as tab, index (tab.key)}
    <button
      type="button"
      id={`tab-${tab.key}`}
      class="tab-button"
      role="tab"
      aria-selected={projectStore.activeTab === tab.key}
      aria-controls={`panel-${tab.key}`}
      tabindex={projectStore.activeTab === tab.key ? 0 : -1}
      onclick={() => select(tab.key)}
      onkeydown={(event) => onKeydown(event, index, event.currentTarget)}
    >
      {tab.label}
    </button>
  {/each}
</div>
