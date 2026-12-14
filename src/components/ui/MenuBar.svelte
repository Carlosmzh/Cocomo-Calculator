<script lang="ts">
  import { tick } from 'svelte';
  import { TABS, projectStore } from '../../lib/state/project.svelte';

  type MenuKey = 'archivo' | 'ver' | 'calculo' | 'ayuda';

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

  function onWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && open) {
      closeMenu();
    }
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
          onclick={() => run(() => projectStore.resetProject())}
        >
          Nuevo proyecto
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
</nav>
