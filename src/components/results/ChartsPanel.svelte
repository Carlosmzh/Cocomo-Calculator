<script lang="ts">
  import { onMount } from 'svelte';
  import {
    BarController,
    BarElement,
    CategoryScale,
    Chart,
    LinearScale,
    Legend,
    Tooltip,
    type ChartOptions,
  } from 'chart.js';
  import { buildResultChartData } from '../../lib/result-charts';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';

  type BarChart = Chart<'bar', number[], string>;

  const PHASE_COLORS = ['#000080', '#008000', '#b03030', '#808000'];

  let effortCanvas: HTMLCanvasElement;
  let scheduleCanvas: HTMLCanvasElement;
  let staffingCanvas: HTMLCanvasElement;
  let activityCanvas: HTMLCanvasElement;
  let effortChart: BarChart | undefined;
  let scheduleChart: BarChart | undefined;
  let staffingChart: BarChart | undefined;
  let activityChart: BarChart | undefined;

  Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

  function chartOptions(unit: string, horizontal = false, stacked = false): ChartOptions<'bar'> {
    const axis = horizontal ? 'x' : 'y';
    return {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: horizontal ? 'y' : 'x',
      plugins: {
        legend: { display: stacked, position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.dataset.label ? `${context.dataset.label}: ` : '';
              return `${label}${context.formattedValue} ${unit}`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          stacked,
          grid: { color: '#d0d0d0' },
          title: { display: horizontal, text: unit },
          ticks: horizontal ? { callback: (value) => `${value} ${unit}` } : undefined,
        },
        y: {
          beginAtZero: !horizontal,
          stacked,
          grid: { color: horizontal ? 'transparent' : '#d0d0d0' },
          title: { display: !horizontal, text: unit },
          ticks: horizontal ? undefined : { callback: (value) => `${value} ${unit}` },
        },
      },
      animation: false,
    };
  }

  function refreshCharts(): void {
    const data = buildResultChartData(projectStore.result);
    if (!effortChart || !scheduleChart || !staffingChart || !activityChart) return;

    effortChart.data.labels = data.phaseEffort.labels;
    if (effortChart.data.datasets[0]) {
      effortChart.data.datasets[0].data = data.phaseEffort.values;
    }

    scheduleChart.data.labels = data.phaseSchedule.labels;
    if (scheduleChart.data.datasets[0]) {
      scheduleChart.data.datasets[0].data = data.phaseSchedule.values;
    }

    staffingChart.data.labels = data.phaseStaffing.labels;
    if (staffingChart.data.datasets[0]) {
      staffingChart.data.datasets[0].data = data.phaseStaffing.values;
    }

    activityChart.data.labels = data.activityEffort.labels;
    activityChart.data.datasets = data.activityEffort.datasets.map((dataset, index) => ({
      label: dataset.label,
      data: dataset.values,
      backgroundColor: PHASE_COLORS[index % PHASE_COLORS.length],
      borderColor: '#000000',
      borderWidth: 1,
    }));

    effortChart.update('none');
    scheduleChart.update('none');
    staffingChart.update('none');
    activityChart.update('none');
  }

  onMount(() => {
    effortChart = new Chart(effortCanvas, {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Esfuerzo', data: [], backgroundColor: '#000080' }] },
      options: chartOptions('PM'),
    });
    scheduleChart = new Chart(scheduleCanvas, {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Cronograma', data: [], backgroundColor: '#008000' }] },
      options: chartOptions('meses'),
    });
    staffingChart = new Chart(staffingCanvas, {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Personal promedio', data: [], backgroundColor: '#b03030' }] },
      options: chartOptions('FSP'),
    });
    activityChart = new Chart(activityCanvas, {
      type: 'bar',
      data: { labels: [], datasets: [] },
      options: chartOptions('PM', true, true),
    });
    refreshCharts();

    return () => {
      effortChart?.destroy();
      scheduleChart?.destroy();
      staffingChart?.destroy();
      activityChart?.destroy();
      effortChart = undefined;
      scheduleChart = undefined;
      staffingChart = undefined;
      activityChart = undefined;
    };
  });

  $effect(() => {
    projectStore.result;
    refreshCharts();
  });
</script>

<Section
  title="Gráficos"
  description="Visualizaciones regeneradas desde el cálculo vigente del proyecto."
>
  <div class="chart-grid">
    <figure class="chart-card">
      <figcaption>Esfuerzo por fase (persona-mes)</figcaption>
      <div class="chart-canvas">
        <canvas bind:this={effortCanvas} role="img" aria-label="Esfuerzo en persona-mes por fase"></canvas>
      </div>
    </figure>

    <figure class="chart-card">
      <figcaption>Cronograma por fase (meses)</figcaption>
      <div class="chart-canvas">
        <canvas bind:this={scheduleCanvas} role="img" aria-label="Duración en meses por fase"></canvas>
      </div>
    </figure>

    <figure class="chart-card">
      <figcaption>Personal promedio por fase (FSP)</figcaption>
      <div class="chart-canvas">
        <canvas bind:this={staffingCanvas} role="img" aria-label="Personal promedio por fase"></canvas>
      </div>
    </figure>

    <figure class="chart-card chart-card-wide">
      <figcaption>Esfuerzo por actividad y fase (persona-mes)</figcaption>
      <div class="chart-canvas chart-canvas-tall">
        <canvas
          bind:this={activityCanvas}
          role="img"
          aria-label="Esfuerzo por actividad, desglosado por fase"
        ></canvas>
      </div>
    </figure>
  </div>

  <p class="chart-note">
    Las fases IECT suman 118 % del esfuerzo y 125 % del cronograma sobre la base LCO–IOC; se
    muestran sin normalizar. El personal es un promedio por fase, no un perfil mensual.
  </p>
</Section>

<style>
  .chart-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .chart-card {
    min-width: 0;
    margin: 0;
    padding: 8px;
    background: var(--w95-white);
    box-shadow:
      inset -1px -1px var(--w95-white),
      inset 1px 1px var(--w95-gray),
      inset -2px -2px #dfdfdf,
      inset 2px 2px var(--w95-black);
  }

  .chart-card figcaption {
    margin-bottom: 6px;
    font-weight: 700;
  }

  .chart-card-wide {
    grid-column: 1 / -1;
  }

  .chart-canvas {
    position: relative;
    height: 230px;
  }

  .chart-canvas-tall {
    height: 330px;
  }

  .chart-note {
    margin: 8px 0 0;
    font-size: 11px;
    line-height: 1.4;
  }

  @media (max-width: 760px) {
    .chart-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .chart-card-wide {
      grid-column: auto;
    }
  }
</style>
