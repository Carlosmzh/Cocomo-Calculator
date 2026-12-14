<script lang="ts">
  interface Props {
    label: string;
    value: string;
    hint?: string;
  }

  let { label, value, hint }: Props = $props();
</script>

<div class="metric-card">
  <div class="metric-label">{label}</div>
  <div class="metric-value">{value}</div>
  {#if hint}
    <p class="metric-hint">{hint}</p>
  {/if}
</div>
