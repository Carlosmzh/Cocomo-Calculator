<script lang="ts">
  interface Props {
    label: string;
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    hint?: string;
  }

  let {
    label,
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    unit = '%',
    hint,
  }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-hint`;

  function normalize(): void {
    let next = Number(value);
    if (!Number.isFinite(next)) next = min;
    if (next < min) next = min;
    if (next > max) next = max;
    value = next;
  }
</script>

<div class="field range-field">
  <div class="range-header">
    <label class="field-label" for={id}>{label}</label>
    <div class="range-value">
      <input
        type="number"
        bind:value
        {min}
        {max}
        {step}
        aria-label={`${label} (valor exacto)`}
        aria-describedby={hint ? hintId : undefined}
        autocomplete="off"
        onchange={normalize}
      />
      {#if unit}
        <span aria-hidden="true">{unit}</span>
      {/if}
    </div>
  </div>
  <input {id} type="range" bind:value {min} {max} {step} />
  {#if hint}
    <p class="field-hint" id={hintId}>{hint}</p>
  {/if}
</div>
