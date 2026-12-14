<script lang="ts">
  import { formatCurrency, formatMonths, formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from './Section.svelte';
  import WarningsPanel from './WarningsPanel.svelte';

  const project = $derived(projectStore.project);
  const result = $derived(projectStore.result);
</script>

<div class="summary-panel">
  <Section title="Resumen del proyecto">
    <p class="summary-name" title={project.name}>{project.name}</p>
    <dl class="summary-list">
      <div class="summary-row">
        <dt>Tamaño</dt>
        <dd>{formatNumber(result.sizeKsloc, 3)} KSLOC</dd>
      </div>
      <div class="summary-row">
        <dt>Exponente E</dt>
        <dd>{formatNumber(result.exponentE, 4)}</dd>
      </div>
      <div class="summary-row">
        <dt>EAF</dt>
        <dd>{formatNumber(result.eaf, 4)}</dd>
      </div>
      <div class="summary-row">
        <dt>PM_Dev</dt>
        <dd>{formatNumber(result.totalEffortPM, 2)} PM</dd>
      </div>
      <div class="summary-row">
        <dt>TDEV</dt>
        <dd>{formatMonths(result.scheduleMonths)}</dd>
      </div>
      <div class="summary-row">
        <dt>FSP</dt>
        <dd>{formatNumber(result.averageStaff, 2)} FSP</dd>
      </div>
      <div class="summary-row">
        <dt>Horas</dt>
        <dd>{formatNumber(result.totalHours, 0)} h</dd>
      </div>
      <div class="summary-row">
        <dt>Costo</dt>
        <dd>{formatCurrency(result.totalCost, project.currency)}</dd>
      </div>
    </dl>
    <p class="summary-footnote">
      Cálculo en vivo sobre la base LCO–IOC. Las fases IECT se muestran sin renormalizar.
    </p>
  </Section>

  <WarningsPanel warnings={result.warnings} />
</div>
