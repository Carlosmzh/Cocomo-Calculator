<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    description?: string;
    children: Snippet;
  }

  let { title, description, children }: Props = $props();
</script>

<fieldset class="section">
  <legend>{title}</legend>
  {#if description}
    <p class="section-description">{description}</p>
  {/if}
  {@render children()}
</fieldset>
