<script lang="ts">
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';
</script>

<Section
  title="Gráficos"
  description="Contenedor reservado para las visualizaciones de esfuerzo, costo y sensibilidad."
>
  <div
    class="charts-placeholder"
    data-ksloc={projectStore.result.sizeKsloc}
    data-project={projectStore.project.name}
  >
    <p class="charts-placeholder-title">Los gráficos se cargarán aquí</p>
    <p class="charts-placeholder-hint">
      Este panel está listo para que el agente de gráficos reemplace su contenido.
    </p>
  </div>
</Section>

<style>
  .charts-placeholder {
    display: grid;
    place-items: center;
    min-height: 130px;
    padding: 20px;
    color: var(--w95-black);
    background: var(--w95-white);
    box-shadow:
      inset -1px -1px var(--w95-white),
      inset 1px 1px var(--w95-gray),
      inset -2px -2px #dfdfdf,
      inset 2px 2px var(--w95-black);
    text-align: center;
  }

  .charts-placeholder-title {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
  }

  .charts-placeholder-hint {
    margin: 4px 0 0;
    font-size: 11px;
    line-height: 1.4;
  }
</style>
