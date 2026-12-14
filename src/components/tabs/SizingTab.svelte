<script lang="ts">
  import { getLanguageOptions } from '../../lib/engine';
  import { UFP_KEYS, UFP_WEIGHTS, type UfpKey } from '../../lib/engine/data/ufpTable';
  import { formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import NumberField from '../ui/NumberField.svelte';
  import RangeField from '../ui/RangeField.svelte';
  import Section from '../ui/Section.svelte';
  import SelectField from '../ui/SelectField.svelte';

  const UFP_LABELS: Record<UfpKey, string> = {
    ilf: 'Archivos lógicos internos',
    eif: 'Archivos de interfaz externa',
    ei: 'Entradas externas',
    eo: 'Salidas externas',
    eq: 'Consultas externas',
  };

  const UFP_ROWS = UFP_KEYS.map((key) => ({ key, label: UFP_LABELS[key] }));

  const COMPLEXITIES = [
    { key: 'low', label: 'baja' },
    { key: 'avg', label: 'media' },
    { key: 'high', label: 'alta' },
  ] as const;

  const languages = getLanguageOptions();
  const matchedLanguage = $derived(
    languages.find((language) => language.ratio === projectStore.project.languageRatio),
  );
  const languageOptions = $derived([
    ...languages.map((language) => ({
      value: language.name,
      label: `${language.name} · ${formatNumber(language.ratio, 0)} SLOC/UFP`,
    })),
    ...(matchedLanguage ? [] : [{ value: 'custom', label: 'Personalizado' }]),
  ]);
  const ratioHint = $derived(
    matchedLanguage
      ? `Coincide con ${matchedLanguage.name}: ${formatNumber(matchedLanguage.ratio, 0)} SLOC/UFP.`
      : 'Personalizado: el ratio no coincide con ningún lenguaje del catálogo.',
  );

  const result = $derived(projectStore.result);
  const sizingMethod = $derived(projectStore.project.sizingMethod);

  function setLanguage(value: string): void {
    const language = languages.find((item) => item.name === value);
    if (language) {
      projectStore.project.languageRatio = language.ratio;
    }
  }
</script>

<div class="tab-stack">
  <Section
    title="Método de dimensionamiento"
    description="Elija el tamaño directo en SLOC o estímelo a partir de puntos de función no ajustados."
  >
    <div class="field" role="radiogroup" aria-labelledby="sizing-method-label">
      <span class="field-label" id="sizing-method-label">Método</span>
      <div class="radio-stack">
        <div class="field-row">
          <input
            id="sizing-sloc"
            type="radio"
            name="sizing-method"
            value="SLOC"
            bind:group={projectStore.project.sizingMethod}
          />
          <label for="sizing-sloc">SLOC · líneas de código fuente</label>
        </div>
        <div class="field-row">
          <input
            id="sizing-ufp"
            type="radio"
            name="sizing-method"
            value="UFP"
            bind:group={projectStore.project.sizingMethod}
          />
          <label for="sizing-ufp">UFP · puntos de función no ajustados</label>
        </div>
      </div>
    </div>

    {#if sizingMethod === 'SLOC'}
      <div class="form-grid narrow">
        <NumberField
          label="KSLOC nuevo"
          bind:value={projectStore.project.newKsloc}
          min={0}
          step={0.1}
          unit="KSLOC"
          hint="Tamaño de código nuevo, en miles de líneas lógicas."
        />
      </div>
    {:else}
      <div class="table-scroll">
        <table class="ufp-table">
          <thead>
            <tr>
              <th scope="col">Tipo de función</th>
              <th scope="col">Complejidad baja</th>
              <th scope="col">Complejidad media</th>
              <th scope="col">Complejidad alta</th>
            </tr>
          </thead>
          <tbody>
            {#each UFP_ROWS as row (row.key)}
              <tr>
                <th scope="row">{row.label}</th>
                {#each COMPLEXITIES as complexity (complexity.key)}
                  <td>
                    <div class="ufp-cell">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`${row.label}, complejidad ${complexity.label}`}
                        bind:value={projectStore.project.ufpCounts[row.key][complexity.key]}
                      />
                      <span class="ufp-weight" aria-hidden="true">
                        × {UFP_WEIGHTS[row.key][complexity.key]}
                      </span>
                    </div>
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <div class="form-grid">
        <SelectField
          label="Lenguaje de implementación"
          value={matchedLanguage?.name ?? 'custom'}
          options={languageOptions}
          onchange={setLanguage}
          hint="Seleccione un lenguaje del catálogo o ajuste el ratio manualmente."
        />

        <NumberField
          label="Ratio SLOC/UFP"
          bind:value={projectStore.project.languageRatio}
          min={0}
          step={1}
          unit="SLOC/UFP"
          hint={ratioHint}
        />
      </div>
    {/if}

    <div class="derived-grid">
      <div>
        <span class="derived-label">UFP</span>
        <span class="derived-value">{formatNumber(result.ufp, 2)}</span>
        <span class="derived-formula">Σ conteos × pesos</span>
      </div>
      <div>
        <span class="derived-label">SLOC desde UFP</span>
        <span class="derived-value">{formatNumber(result.slocFromUfp, 0)}</span>
        <span class="derived-formula">UFP × ratio</span>
      </div>
      <div>
        <span class="derived-label">KSLOC nuevo</span>
        <span class="derived-value">{formatNumber(result.newKsloc, 4)}</span>
        <span class="derived-formula">
          {sizingMethod === 'UFP' ? 'SLOC / 1000' : 'Entrada directa'}
        </span>
      </div>
    </div>
  </Section>

  <Section title="Volatilidad de requerimientos (REVL)">
    <RangeField
      label="REVL · código desechado"
      bind:value={projectStore.project.revlPct}
      min={0}
      max={100}
      step={1}
      unit="%"
      hint="Porcentaje acumulado de código entregado que se desecha por cambios de requerimientos o interfaces."
    />

    <div class="derived-grid compact">
      <div>
        <span class="derived-label">Tamaño efectivo</span>
        <span class="derived-value">{formatNumber(result.sizeKsloc, 4)} KSLOC</span>
        <span class="derived-formula">KSLOC nuevo + KSLOC equivalente</span>
      </div>
    </div>

    <p class="table-note">Size = (1 + REVL / 100) × (KSLOC nuevo + KSLOC equivalente).</p>
  </Section>
</div>
