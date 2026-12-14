<script lang="ts">
  import {
    PHASE_LABELS,
    formatCurrency,
    formatNumber,
    formatPercent,
  } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';

  const project = $derived(projectStore.project);
  const result = $derived(projectStore.result);

  const totalEffortPct = $derived(
    result.phases.reduce((sum, phase) => sum + phase.effortPct, 0),
  );
  const totalSchedulePct = $derived(
    result.phases.reduce((sum, phase) => sum + phase.schedulePct, 0),
  );
  const totalEffortPM = $derived(
    result.phases.reduce((sum, phase) => sum + phase.effortPM, 0),
  );
  const totalScheduleMonths = $derived(
    result.phases.reduce((sum, phase) => sum + phase.scheduleMonths, 0),
  );
  const totalCost = $derived(result.phases.reduce((sum, phase) => sum + phase.cost, 0));
</script>

<Section
  title="Distribución por fases (IECT)"
  description="Esfuerzo, cronograma, personal promedio y costo por fase del ciclo MBASE/RUP."
>
  <div class="sunken-panel table-scroll">
    <table class="wide-table">
      <caption class="visually-hidden">Distribución de esfuerzo y cronograma por fase</caption>
      <thead>
        <tr>
          <th scope="col">Fase</th>
          <th scope="col" class="num">% esfuerzo</th>
          <th scope="col" class="num">Esfuerzo (PM)</th>
          <th scope="col" class="num">% cronograma</th>
          <th scope="col" class="num">Meses</th>
          <th scope="col" class="num">Personal</th>
          <th scope="col" class="num">Costo</th>
        </tr>
      </thead>
      <tbody>
        {#each result.phases as phase (phase.key)}
          <tr>
            <th scope="row">{PHASE_LABELS[phase.key]}</th>
            <td class="num">{formatPercent(phase.effortPct, 1)}</td>
            <td class="num">{formatNumber(phase.effortPM, 2)}</td>
            <td class="num">{formatPercent(phase.schedulePct, 1)}</td>
            <td class="num">{formatNumber(phase.scheduleMonths, 2)}</td>
            <td class="num">{formatNumber(phase.avgStaff, 2)}</td>
            <td class="num">{formatCurrency(phase.cost, project.currency)}</td>
          </tr>
        {/each}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total IECT*</th>
          <td class="num">{formatPercent(totalEffortPct, 1)}</td>
          <td class="num">{formatNumber(totalEffortPM, 2)}</td>
          <td class="num">{formatPercent(totalSchedulePct, 1)}</td>
          <td class="num">{formatNumber(totalScheduleMonths, 2)}</td>
          <td class="num">—</td>
          <td class="num">{formatCurrency(totalCost, project.currency)}</td>
        </tr>
      </tfoot>
    </table>
  </div>
  <p class="table-note">
    * El total IECT suma 118 % del esfuerzo y 125 % del cronograma sobre la base LCO–IOC. Los
    porcentajes se aplican directamente sobre PM_Dev y TDEV; no se renormalizan.
  </p>
</Section>
