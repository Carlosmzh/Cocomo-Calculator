<script lang="ts">
  import { getDriverOptions } from '../../lib/engine';
  import type { Rating } from '../../lib/engine';
  import { formatNumber, formatPercent, RATING_LABELS } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import NumberField from '../ui/NumberField.svelte';
  import Section from '../ui/Section.svelte';
  import SelectField from '../ui/SelectField.svelte';

  const currencyOptions = [
    { value: 'USD', label: 'USD · Dólar estadounidense' },
    { value: 'MXN', label: 'MXN · Peso mexicano' },
    { value: 'EUR', label: 'EUR · Euro' },
    { value: 'COP', label: 'COP · Peso colombiano' },
    { value: 'ARS', label: 'ARS · Peso argentino' },
    { value: 'CLP', label: 'CLP · Peso chileno' },
  ];

  const scedOptions = getDriverOptions('SCED').map((rating) => ({
    value: rating,
    label: `${RATING_LABELS[rating]} (${rating})`,
  }));

  const sced = $derived(projectStore.result.sced);
  const currency = $derived(projectStore.project.currency);

  function setSced(value: string): void {
    projectStore.project.costDrivers.SCED = value as Rating;
  }
</script>

<div class="tab-stack">
  <Section
    title="Datos del proyecto"
    description="Identificación, productividad y costo base usados en el cálculo."
  >
    <div class="form-grid">
      <div class="field">
        <label class="field-label" for="project-name">Nombre del proyecto</label>
        <input
          id="project-name"
          type="text"
          bind:value={projectStore.project.name}
          autocomplete="off"
        />
      </div>

      <NumberField
        label="Horas por persona-mes"
        bind:value={projectStore.project.hoursPerPM}
        min={1}
        step={1}
        unit="h/PM"
        hint="Valor de referencia COCOMO II.2000: 152 horas por persona-mes."
      />

      <NumberField
        label="Tarifa laboral por hora"
        bind:value={projectStore.project.laborRatePerHour}
        min={0}
        step={1}
        unit={currency}
        hint="Costo de una hora de trabajo en la moneda seleccionada."
      />

      <SelectField
        label="Moneda"
        value={currency}
        options={currencyOptions}
        onchange={(value) => (projectStore.project.currency = value)}
        hint="Se usa para el costo total y el desglose por fases."
      />
    </div>
  </Section>

  <Section
    title="Restricción de cronograma (SCED)"
    description="Ajuste por compresión o expansión del cronograma requerido."
  >
    <div class="form-grid narrow">
      <SelectField
        label="Calificación SCED"
        value={projectStore.project.costDrivers.SCED}
        options={scedOptions}
        onchange={setSced}
        hint="SCED no forma parte de EAF: multiplica el esfuerzo de desarrollo y escala TDEV."
      />
    </div>

    <div class="derived-grid compact">
      <div>
        <span class="derived-label">Multiplicador de esfuerzo</span>
        <span class="derived-value">{formatNumber(sced.multiplier, 2, 2)}×</span>
        <span class="derived-formula">PM_Dev = PM_NS × SCED</span>
      </div>
      <div>
        <span class="derived-label">Cronograma resultante</span>
        <span class="derived-value">{formatPercent(sced.schedulePct, 0)}</span>
        <span class="derived-formula">TDEV = TDEV nominal × SCED %</span>
      </div>
    </div>

    <div class="notice">
      <span class="notice-icon" aria-hidden="true">i</span>
      <p>
        SCED afecta tanto el esfuerzo como el cronograma: valores bajos comprimen el plazo y
        aumentan el esfuerzo; valores altos expanden el plazo sin cambiar el esfuerzo nominal.
      </p>
    </div>
  </Section>

  <Section
    title="Notas del proyecto"
    description="Supuestos o contexto en texto Markdown; se guardan dentro del archivo .cocomo."
  >
    <label class="field-label" for="project-notes">Notas</label>
    <textarea
      id="project-notes"
      bind:value={projectStore.notes}
      rows="8"
      maxlength="131072"
      spellcheck="true"
    ></textarea>
  </Section>
</div>
