<script lang="ts">
  import {
    getScaleFactorOptions,
    type Rating,
    type ScaleFactorKey,
  } from '../../lib/engine';
  import { RATING_LABELS, formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';
  import SelectField from '../ui/SelectField.svelte';

  interface ScaleFactorDefinition {
    key: ScaleFactorKey;
    label: string;
    hint: string;
  }

  const SCALE_FACTORS: readonly ScaleFactorDefinition[] = [
    {
      key: 'PREC',
      label: 'Precedencia',
      hint: 'Grado de experiencia previa del equipo con sistemas similares.',
    },
    {
      key: 'FLEX',
      label: 'Flexibilidad de desarrollo',
      hint: 'Flexibilidad de requisitos, arquitectura y proceso ante cambios.',
    },
    {
      key: 'RESL',
      label: 'Resolución de arquitectura/riesgo',
      hint: 'Grado de definición de la arquitectura y de mitigación de riesgos.',
    },
    {
      key: 'TEAM',
      label: 'Cohesión del equipo',
      hint: 'Cohesión y alineación del equipo con los objetivos del proyecto.',
    },
    {
      key: 'PMAT',
      label: 'Madurez del proceso',
      hint: 'Madurez del proceso según CMM/CMMI; XH aporta 0.00 en la tabla.',
    },
  ];

  const ratingOptions = getScaleFactorOptions().map((rating) => ({
    value: rating,
    label: RATING_LABELS[rating],
  }));

  const project = $derived(projectStore.project);
  const result = $derived(projectStore.result);

  const scaleFactorSum = $derived(
    SCALE_FACTORS.reduce((sum, factor) => sum + result.scaleFactorValues[factor.key], 0),
  );

  const interpretation = $derived.by(() => {
    const exponent = result.exponentE;
    if (Math.abs(exponent - 1) < 0.0005) {
      return {
        title: 'Escala neutra',
        detail: 'E ≈ 1: las economías y deseconomías de escala se equilibran.',
      };
    }
    if (exponent < 1) {
      return {
        title: 'Economías de escala',
        detail: 'E < 1: el esfuerzo crece menos que proporcionalmente al tamaño.',
      };
    }
    return {
      title: 'Deseconomías de escala',
      detail: 'E > 1: el esfuerzo crece más que proporcionalmente al tamaño.',
    };
  });

  function updateFactor(key: ScaleFactorKey, value: string): void {
    projectStore.project.scaleFactors[key] = value as Rating;
  }
</script>

<div class="tab-stack">
  <Section
    title="Factores de escala"
    description="El exponente de escala se obtiene con E = 0.91 + 0.01 · ΣSF, donde ΣSF es la suma de los cinco factores. E < 1 indica economías de escala, E > 1 deseconomías y E ≈ 1 un comportamiento neutro."
  >
    <div class="sunken-panel table-scroll">
      <table class="scale-table">
        <caption class="visually-hidden">
          Factores de escala del proyecto y su contribución al exponente E
        </caption>
        <thead>
          <tr>
            <th scope="col">Factor de escala</th>
            <th scope="col">Calificación</th>
            <th scope="col" class="num">Valor (SF)</th>
          </tr>
        </thead>
        <tbody>
          {#each SCALE_FACTORS as factor (factor.key)}
            <tr>
              <th scope="row">
                <span class="row-caption">
                  {factor.label}<span class="abbr">{factor.key}</span>
                </span>
                <span class="row-hint">{factor.hint}</span>
              </th>
              <td>
                <SelectField
                  label={`Calificación de ${factor.label} (${factor.key})`}
                  labelHidden
                  value={project.scaleFactors[factor.key]}
                  options={ratingOptions}
                  onchange={(value) => updateFactor(factor.key, value)}
                />
              </td>
              <td class="num">{formatNumber(result.scaleFactorValues[factor.key], 2)}</td>
            </tr>
          {/each}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">ΣSF</th>
            <td>Suma de los cinco factores</td>
            <td class="num">{formatNumber(scaleFactorSum, 2)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div class="derived-grid">
      <div>
        <span class="derived-label">ΣSF</span>
        <span class="derived-value">{formatNumber(scaleFactorSum, 2)}</span>
        <span class="derived-formula">PREC + FLEX + RESL + TEAM + PMAT</span>
      </div>
      <div>
        <span class="derived-label">Exponente de escala E</span>
        <span class="derived-value">{formatNumber(result.exponentE, 4)}</span>
        <span class="derived-formula">E = 0.91 + 0.01 · ΣSF</span>
      </div>
      <div>
        <span class="derived-label">Interpretación</span>
        <span class="derived-value">{interpretation.title}</span>
        <span class="derived-formula">{interpretation.detail}</span>
      </div>
    </div>

    <div class="notice">
      <span class="notice-icon" aria-hidden="true">i</span>
      <span>
        Equivalencia PMAT con CMM/CMMI: VL = nivel 1 (mitad inferior), L = nivel 1 (mitad
        superior), N = nivel 2, H = nivel 3, VH = nivel 4 y XH = nivel 5. En la tabla de factores,
        XH aporta 0.00 al sumatorio.
      </span>
    </div>
  </Section>
</div>
