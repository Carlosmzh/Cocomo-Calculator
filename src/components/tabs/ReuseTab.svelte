<script lang="ts">
  import { formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import NumberField from '../ui/NumberField.svelte';
  import RangeField from '../ui/RangeField.svelte';
  import Section from '../ui/Section.svelte';
  import SelectField from '../ui/SelectField.svelte';

  const AA_OPTIONS = [
    { value: '0', label: '0 · Ninguno' },
    { value: '2', label: '2 · Búsqueda básica de módulos y documentación' },
    { value: '4', label: '4 · T&E de módulo leve y documentación' },
    { value: '6', label: '6 · T&E considerable y documentación' },
    { value: '8', label: '8 · T&E extensas y documentación' },
  ];

  const UNFM_OPTIONS = [
    { value: '0', label: '0.0 · Completamente familiarizado' },
    { value: '0.2', label: '0.2 · Mayormente familiarizado' },
    { value: '0.4', label: '0.4 · Algo familiarizado' },
    { value: '0.6', label: '0.6 · Considerablemente familiarizado' },
    { value: '0.8', label: '0.8 · Mayormente no familiarizado' },
    { value: '1', label: '1.0 · Completamente desconocido' },
  ];

  const result = $derived(projectStore.result);
  const blackBox = $derived(
    projectStore.project.reuse.dm === 0 && projectStore.project.reuse.cm === 0,
  );

  function setAa(value: string): void {
    projectStore.project.reuse.aa = Number(value) as 0 | 2 | 4 | 6 | 8;
  }

  function setUnfm(value: string): void {
    projectStore.project.reuse.unfm = Number(value);
  }
</script>

<div class="tab-stack">
  <Section
    title="Código adaptado"
    description="Código preexistente que se reutiliza, adapta o integra en el producto."
  >
    <div class="form-grid narrow">
      <NumberField
        label="KSLOC adaptado"
        bind:value={projectStore.project.reuse.adaptedKsloc}
        min={0}
        step={0.1}
        unit="KSLOC"
        hint="Tamaño del código reutilizado antes de aplicar AAF, AAM y traducción automática."
      />
    </div>
  </Section>

  <Section
    title="Ajuste de adaptación"
    description="Parámetros de adaptación, comprensión, familiaridad y traducción del código reutilizado."
  >
    <div class="form-grid">
      <RangeField
        label="DM · Diseño modificado"
        bind:value={projectStore.project.reuse.dm}
        min={0}
        max={100}
        step={1}
        hint="Porcentaje del diseño reutilizado que debe modificarse."
      />
      <RangeField
        label="CM · Código modificado"
        bind:value={projectStore.project.reuse.cm}
        min={0}
        max={100}
        step={1}
        hint="Porcentaje del código fuente reutilizado que debe modificarse."
      />
      <RangeField
        label="IM · Integración requerida"
        bind:value={projectStore.project.reuse.im}
        min={0}
        max={100}
        step={1}
        hint="Esfuerzo de integración y pruebas respecto a código completamente nuevo."
      />
    </div>

    <div class="form-grid">
      <SelectField
        label="AA · Evaluación y asimilación"
        value={String(projectStore.project.reuse.aa)}
        options={AA_OPTIONS}
        onchange={setAa}
        hint="Esfuerzo de evaluación e integración del componente reutilizable."
      />
      <RangeField
        label="SU · Comprensión del software"
        bind:value={projectStore.project.reuse.su}
        min={10}
        max={50}
        step={1}
        hint="Dificultad de entendimiento por estructura, claridad y autodescripción del código."
      />
      <SelectField
        label="UNFM · Desconocimiento del programador"
        value={String(projectStore.project.reuse.unfm)}
        options={UNFM_OPTIONS}
        onchange={setUnfm}
        hint="0 = totalmente familiarizado; 1 = completamente desconocido."
      />
      <RangeField
        label="AT · Traducción automática"
        bind:value={projectStore.project.reuse.at}
        min={0}
        max={100}
        step={1}
        hint="Porcentaje del código adaptado traducido automáticamente (ATPROD = 2400 SLOC/PM)."
      />
    </div>

    {#if blackBox}
      <div class="notice">
        <span class="notice-icon" aria-hidden="true">!</span>
        <p>
          Reutilización de caja negra (DM = 0 y CM = 0): SU × UNFM se anula en el cálculo de AAM.
        </p>
      </div>
    {/if}

    <div class="derived-grid">
      <div>
        <span class="derived-label">AAF</span>
        <span class="derived-value">{formatNumber(result.aaf, 2)}</span>
        <span class="derived-formula">0.4·DM + 0.3·CM + 0.3·IM</span>
      </div>
      <div>
        <span class="derived-label">AAM</span>
        <span class="derived-value">{formatNumber(result.aam, 4)}</span>
        <span class="derived-formula">
          (AA + AAF·(1 + 0.02·SU·UNFM)) / 100 si AAF ≤ 50; (AA + AAF + SU·UNFM) / 100 si AAF &gt;
          50
        </span>
      </div>
      <div>
        <span class="derived-label">KSLOC equivalente</span>
        <span class="derived-value">{formatNumber(result.equivalentKsloc, 4)} KSLOC</span>
        <span class="derived-formula">Adaptado × (1 − AT / 100) × AAM</span>
      </div>
      <div>
        <span class="derived-label">PM_Auto</span>
        <span class="derived-value">{formatNumber(result.autoEffortPM, 2)} PM</span>
        <span class="derived-formula">Adaptado × 1000 × (AT / 100) / 2400</span>
      </div>
    </div>
  </Section>
</div>
