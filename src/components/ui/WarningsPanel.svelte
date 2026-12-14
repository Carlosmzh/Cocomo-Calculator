<script lang="ts">
  import type { ValidationIssue } from '../../lib/engine';
  import Section from './Section.svelte';

  interface Props {
    warnings: ValidationIssue[];
    title?: string;
  }

  let { warnings, title = 'Advertencias' }: Props = $props();
</script>

<div class="warnings-panel" aria-live="polite">
  <Section title={`${title} (${warnings.length})`}>
    {#if warnings.length === 0}
      <p class="warning-empty">Sin advertencias. Las entradas cumplen las reglas del modelo.</p>
    {:else}
      <ul class="warning-list">
        {#each warnings as warning}
          <li class="warning-item">
            <span class="warning-badge" aria-hidden="true">
              {warning.severity === 'error' ? 'X' : '!'}
            </span>
            <div>
              <span class="visually-hidden">
                {warning.severity === 'error' ? 'Error: ' : 'Advertencia: '}
              </span>
              <span>{warning.message}</span>
              <span class="warning-field">{warning.field}</span>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </Section>
</div>
