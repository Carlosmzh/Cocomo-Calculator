<script lang="ts">
  export interface SelectOption {
    value: string;
    label: string;
  }

  interface Props {
    label: string;
    value: string;
    options: readonly SelectOption[];
    onchange: (value: string) => void;
    hint?: string;
    disabled?: boolean;
    labelHidden?: boolean;
  }

  let {
    label,
    value,
    options,
    onchange,
    hint,
    disabled = false,
    labelHidden = false,
  }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-hint`;
  let selectEl = $state<HTMLSelectElement>();

  $effect(() => {
    if (selectEl && selectEl.value !== value) {
      selectEl.value = value;
    }
  });
</script>

<div class="field select-field">
  <label class:visually-hidden={labelHidden} class="field-label" for={id}>{label}</label>
  <select
    {id}
    bind:this={selectEl}
    {disabled}
    aria-describedby={hint ? hintId : undefined}
    onchange={(event) => onchange(event.currentTarget.value)}
  >
    {#each options as option}
      <option value={option.value} selected={option.value === value}>{option.label}</option>
    {/each}
  </select>
  {#if hint}
    <p class="field-hint" id={hintId}>{hint}</p>
  {/if}
</div>
