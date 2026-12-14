<script lang="ts">
  import { ACTIVITY_LABELS, PHASE_LABELS, formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';

  const result = $derived(projectStore.result);

  const rows = $derived.by(() => {
    const baseActivities = result.phases[0]?.activities ?? [];
    return baseActivities.map((activity) => {
      const values = result.phases.map(
        (phase) => phase.activities.find((item) => item.key === activity.key)?.effortPM ?? 0,
      );
      return {
        key: activity.key,
        name: ACTIVITY_LABELS[activity.key] ?? activity.name,
        values,
        total: values.reduce((sum, value) => sum + value, 0),
      };
    });
  });

  const phaseTotals = $derived(result.phases.map((phase) => phase.effortPM));
  const grandTotal = $derived(phaseTotals.reduce((sum, value) => sum + value, 0));
</script>

<Section
  title="Matriz WBS por actividad"
  description="Esfuerzo en persona-mes (PM) por actividad y fase del ciclo IECT."
>
  <div class="sunken-panel table-scroll">
    <table class="wide-table">
      <caption class="visually-hidden">Matriz de actividades WBS por fase</caption>
      <thead>
        <tr>
          <th scope="col">Actividad</th>
          {#each result.phases as phase (phase.key)}
            <th scope="col" class="num">{PHASE_LABELS[phase.key]} (PM)</th>
          {/each}
          <th scope="col" class="num">Total (PM)</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.key)}
          <tr>
            <th scope="row">{row.name}</th>
            {#each row.values as value}
              <td class="num">{formatNumber(value, 2)}</td>
            {/each}
            <td class="num">{formatNumber(row.total, 2)}</td>
          </tr>
        {/each}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total por fase</th>
          {#each phaseTotals as total}
            <td class="num">{formatNumber(total, 2)}</td>
          {/each}
          <td class="num">{formatNumber(grandTotal, 2)}</td>
        </tr>
      </tfoot>
    </table>
  </div>
  <p class="table-note">
    Los totales por fase corresponden al 118 % del esfuerzo de la base LCO–IOC; no se
    renormalizan para sumar 100 %.
  </p>
</Section>
