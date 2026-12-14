<script lang="ts">
  interface Props {
    label: string;
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    hint?: string;
    disabled?: boolean;
  }

  let {
    label,
    value = $bindable(0),
    min = 0,
    max,
    step = 1,
    unit,
    hint,
    disabled = false,
  }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-hint`;

  function normalize(): void {
    let next = Number(value);
    if (!Number.isFinite(next)) next = min;
    if (next < min) next = min;
    if (max !== undefined && next > max) next = max;
    value = next;
  }
</script>

<div class="field number-field">
  <label class="field-label" for={id}>{label}</label>
  <div class="input-row">
    <input
      {id}
      type="number"
      bind:value
      {min}
      {max}
      {step}
      {disabled}
      autocomplete="off"
      aria-describedby={hint ? hintId : undefined}
      onchange={normalize}
    />
    {#if unit}
      <span class="field-unit" aria-hidden="true">{unit}</span>
    {/if}
  </div>
  {#if hint}
    <p class="field-hint" id={hintId}>{hint}</p>
  {/if}
</div>
