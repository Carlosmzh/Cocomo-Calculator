<script lang="ts">
  import {
    formatCurrency,
    formatMonths,
    formatNumber,
  } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';
  import ChartsPanel from '../results/ChartsPanel.svelte';
  import MetricCard from '../results/MetricCard.svelte';
  import PhaseTable from '../results/PhaseTable.svelte';
  import WbsTable from '../results/WbsTable.svelte';

  const project = $derived(projectStore.project);
  const result = $derived(projectStore.result);
</script>

<div class="tab-stack">
  <Section
    title="Resumen de la estimación"
    description="Indicadores principales del modelo COCOMO II.2000 Post-Architecture calculados sobre la base LCO–IOC."
  >
    <div class="metric-grid">
      <MetricCard
        label="Tamaño (KSLOC)"
        value={formatNumber(result.sizeKsloc, 3)}
        hint="Tamaño efectivo: nuevo más equivalente, ajustado por REVL."
      />
      <MetricCard
        label="PM_Dev"
        value={`${formatNumber(result.totalEffortPM, 2)} PM`}
        hint="Esfuerzo total con SCED y traducción automática."
      />
      <MetricCard
        label="TDEV"
        value={formatMonths(result.scheduleMonths)}
        hint="Duración del desarrollo entre LCO e IOC."
      />
      <MetricCard
        label="FSP"
        value={`${formatNumber(result.averageStaff, 2)} FSP`}
        hint="Personal promedio a tiempo completo."
      />
      <MetricCard
        label="Costo"
        value={formatCurrency(result.totalCost, project.currency)}
        hint="Horas totales por la tarifa laboral."
      />
      <MetricCard
        label="Horas"
        value={`${formatNumber(result.totalHours, 0)} h`}
        hint={`${formatNumber(project.hoursPerPM, 0)} horas por persona-mes.`}
      />
      <MetricCard
        label="Exponente E"
        value={formatNumber(result.exponentE, 4)}
        hint="E = 0.91 + 0.01 · ΣSF."
      />
      <MetricCard
        label="EAF"
        value={formatNumber(result.eaf, 4)}
        hint="Producto de los 16 EM; SCED se excluye."
      />
    </div>
  </Section>

  <Section
    title="Memoria de cálculo"
    description="Sustitución de las ecuaciones del motor con los valores vigentes del proyecto."
  >
    <div class="sunken-panel table-scroll">
      <table class="wide-table">
        <caption class="visually-hidden">
          Memoria de cálculo de la estimación COCOMO II
        </caption>
        <thead>
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">Fórmula</th>
            <th scope="col" class="num">Valor</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">PM_NS</th>
            <td class="mono">2.94 × Size^E × EAF</td>
            <td class="num">{formatNumber(result.nominalEffortPM, 2)} PM</td>
          </tr>
          <tr>
            <th scope="row">SCED EM</th>
            <td class="mono">PM_NS × SCED_EM</td>
            <td class="num">
              {formatNumber(result.sced.multiplier, 2)} EM ·
              {formatNumber(result.sced.schedulePct, 0)} % de TDEV
            </td>
          </tr>
          <tr>
            <th scope="row">PM_Auto</th>
            <td class="mono">(Adapted_KSLOC × 1000 × AT/100) / 2400</td>
            <td class="num">{formatNumber(result.autoEffortPM, 2)} PM</td>
          </tr>
          <tr>
            <th scope="row">PM_Dev</th>
            <td class="mono">PM_NS × SCED_EM + PM_Auto</td>
            <td class="num">{formatNumber(result.totalEffortPM, 2)} PM</td>
          </tr>
          <tr>
            <th scope="row">Exponente E</th>
            <td class="mono">0.91 + 0.01 × ΣSF</td>
            <td class="num">{formatNumber(result.exponentE, 4)}</td>
          </tr>
          <tr>
            <th scope="row">Exponente F</th>
            <td class="mono">0.28 + 0.2 × (E − 0.91)</td>
            <td class="num">{formatNumber(result.exponentF, 4)}</td>
          </tr>
          <tr>
            <th scope="row">TDEV</th>
            <td class="mono">3.67 × PM_NS^F × (SCED% / 100)</td>
            <td class="num">{formatMonths(result.scheduleMonths)}</td>
          </tr>
          <tr>
            <th scope="row">Horas por persona-mes</th>
            <td class="mono">Total_Hours = PM_Dev × horas/PM</td>
            <td class="num">{formatNumber(project.hoursPerPM, 0)} h/PM</td>
          </tr>
          <tr>
            <th scope="row">Tarifa laboral</th>
            <td class="mono">Costo = Total_Hours × tarifa</td>
            <td class="num">
              {formatCurrency(project.laborRatePerHour, project.currency)} / h
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </Section>

  <PhaseTable />
  <WbsTable />

  <div class="notice">
    <span class="notice-icon" aria-hidden="true">i</span>
    <span>
      Los porcentajes de fase se aplican directamente sobre PM_Dev y TDEV de la base LCO–IOC. Por
      eso los totales del ciclo IECT suman 118 % del esfuerzo y 125 % del cronograma; no se
      renormalizan para sumar 100 %.
    </span>
  </div>

  <ChartsPanel />
</div>
