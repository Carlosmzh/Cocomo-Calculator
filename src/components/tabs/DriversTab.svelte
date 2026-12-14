<script lang="ts">
  import {
    createDefaultProject,
    getDriverOptions,
    type DriverKey,
    type Rating,
    type ValidationIssue,
  } from '../../lib/engine';
  import { RATING_LABELS, formatNumber } from '../../lib/format';
  import { projectStore } from '../../lib/state/project.svelte';
  import Section from '../ui/Section.svelte';
  import SelectField from '../ui/SelectField.svelte';
  import WarningsPanel from '../ui/WarningsPanel.svelte';

  interface DriverDefinition {
    key: DriverKey;
    label: string;
    hint: string;
  }

  interface DriverGroup {
    id: string;
    title: string;
    description: string;
    drivers: readonly DriverDefinition[];
  }

  interface SelectOption {
    value: string;
    label: string;
  }

  const DRIVER_GROUPS: readonly DriverGroup[] = [
    {
      id: 'producto',
      title: 'Producto',
      description: 'Atributos del producto que modifican el esfuerzo de desarrollo.',
      drivers: [
        {
          key: 'RELY',
          label: 'Fiabilidad requerida',
          hint: 'Consecuencia de fallas: de molestia leve a riesgo para vidas humanas.',
        },
        {
          key: 'DATA',
          label: 'Tamaño de la base de datos',
          hint: 'Relación entre bytes de datos y líneas de código del programa.',
        },
        {
          key: 'CPLX',
          label: 'Complejidad del producto',
          hint: 'Control, cálculo, dispositivos, gestión de datos e interfaz.',
        },
        {
          key: 'RUSE',
          label: 'Desarrollo para reutilización',
          hint: 'Esfuerzo adicional para producir componentes reutilizables.',
        },
        {
          key: 'DOCU',
          label: 'Correspondencia de la documentación',
          hint: 'Ajuste entre la documentación del ciclo de vida y las necesidades.',
        },
      ],
    },
    {
      id: 'plataforma',
      title: 'Plataforma',
      description: 'Restricciones y volatilidad de la plataforma de ejecución.',
      drivers: [
        {
          key: 'TIME',
          label: 'Restricción de tiempo de ejecución',
          hint: 'Porcentaje de utilización del tiempo de CPU disponible.',
        },
        {
          key: 'STOR',
          label: 'Restricción de almacenamiento principal',
          hint: 'Porcentaje de ocupación de la memoria principal.',
        },
        {
          key: 'PVOL',
          label: 'Volatilidad de la plataforma',
          hint: 'Frecuencia de cambios en hardware, sistema operativo y herramientas.',
        },
      ],
    },
    {
      id: 'personal',
      title: 'Personal',
      description: 'Capacidad, experiencia y continuidad del equipo de software.',
      drivers: [
        {
          key: 'ACAP',
          label: 'Capacidad de los analistas',
          hint: 'Habilidad de análisis, diseño y comunicación.',
        },
        {
          key: 'PCAP',
          label: 'Capacidad de los programadores',
          hint: 'Habilidad, eficiencia y calidad de programación.',
        },
        {
          key: 'PCON',
          label: 'Continuidad del personal',
          hint: 'Estabilidad de la plantilla durante el ciclo de vida.',
        },
        {
          key: 'APEX',
          label: 'Experiencia en la aplicación',
          hint: 'Experiencia del equipo en el dominio de la aplicación.',
        },
        {
          key: 'PLEX',
          label: 'Experiencia en la plataforma',
          hint: 'Experiencia con el hardware, sistema operativo y herramientas.',
        },
        {
          key: 'LTEX',
          label: 'Experiencia en lenguaje y herramientas',
          hint: 'Dominio del lenguaje de programación y del entorno de herramientas.',
        },
      ],
    },
    {
      id: 'proyecto',
      title: 'Proyecto',
      description: 'Herramientas disponibles y organización multisitio del proyecto.',
      drivers: [
        {
          key: 'TOOL',
          label: 'Uso de herramientas de software',
          hint: 'Integración, madurez y cobertura del entorno de herramientas.',
        },
        {
          key: 'SITE',
          label: 'Desarrollo multisitio',
          hint: 'Dispersión geográfica y coordinación entre sitios.',
        },
      ],
    },
  ];

  function buildDriverOptions(): Record<DriverKey, SelectOption[]> {
    const options = {} as Record<DriverKey, SelectOption[]>;
    for (const group of DRIVER_GROUPS) {
      for (const driver of group.drivers) {
        options[driver.key] = getDriverOptions(driver.key).map((rating) => ({
          value: rating,
          label: RATING_LABELS[rating],
        }));
      }
    }
    return options;
  }

  const driverOptions = buildDriverOptions();

  const project = $derived(projectStore.project);
  const result = $derived(projectStore.result);

  const driverWarnings = $derived(
    result.warnings.filter((warning) => warning.field.startsWith('costDrivers.')),
  );

  const warningsByDriver = $derived.by(() => {
    const map = new Map<DriverKey, ValidationIssue[]>();
    for (const warning of driverWarnings) {
      const key = warning.field.slice('costDrivers.'.length) as DriverKey;
      const current = map.get(key) ?? [];
      current.push(warning);
      map.set(key, current);
    }
    return map;
  });

  const groupProducts = $derived.by(() => {
    const products = {} as Record<string, number>;
    for (const group of DRIVER_GROUPS) {
      products[group.id] = group.drivers.reduce(
        (product, driver) => product * result.driverMultipliers[driver.key],
        1,
      );
    }
    return products;
  });

  function updateDriver(key: DriverKey, value: string): void {
    projectStore.project.costDrivers[key] = value as Rating;
  }

  function resetMultipliers(): void {
    projectStore.project.costDrivers = createDefaultProject().costDrivers;
  }
</script>

<div class="tab-stack">
  <Section
    title="Multiplicadores de esfuerzo (EAF)"
    description="El factor de ajuste de esfuerzo es el producto de los 16 generadores de costo. SCED se excluye del producto: solo ajusta el cronograma en el motor."
  >
    <div class="group-product">
      <span>EAF total (16 EM, sin SCED)</span>
      <span class="mono">{formatNumber(result.eaf, 4)}</span>
    </div>
    <div class="notice">
      <span class="notice-icon" aria-hidden="true">i</span>
      <span>
        EAF = EM_RELY × EM_DATA × EM_CPLX × … × EM_TOOL × EM_SITE. Cada generador aporta su
        multiplicador tabulado; las calificaciones disponibles dependen del generador.
      </span>
    </div>
    <div class="button-row">
      <button type="button" onclick={resetMultipliers}>
        Restablecer multiplicadores a nominal
      </button>
      <span class="button-help">
        Asigna todos los multiplicadores de esfuerzo a Nominal (1.00), incluido SCED; no cambia
        tamaño, escala, reutilización ni parámetros económicos.
      </span>
    </div>
  </Section>

  {#each DRIVER_GROUPS as group (group.id)}
    <Section title={group.title} description={group.description}>
      <div class="group-product">
        <span>{group.title}: producto de sus multiplicadores</span>
        <span class="mono">{formatNumber(groupProducts[group.id], 4)}</span>
      </div>
      <div class="sunken-panel table-scroll">
        <table class="driver-table">
          <caption class="visually-hidden">
            Multiplicadores de esfuerzo del grupo {group.title}
          </caption>
          <thead>
            <tr>
              <th scope="col">Generador de costo</th>
              <th scope="col">Calificación</th>
              <th scope="col" class="num">Multiplicador</th>
            </tr>
          </thead>
          <tbody>
            {#each group.drivers as driver (driver.key)}
              {@const issues = warningsByDriver.get(driver.key) ?? []}
              <tr>
                <th scope="row">
                  <span class="row-caption">
                    {driver.label}<span class="abbr">{driver.key}</span>
                    {#if issues.length > 0}
                      <span
                        class="driver-warning"
                        title={issues.map((issue) => issue.message).join(' ')}
                      >
                        <span class="warning-badge" aria-hidden="true">!</span>
                        <span class="visually-hidden">Advertencia en {driver.key}</span>
                      </span>
                    {/if}
                  </span>
                  <span class="row-hint">{driver.hint}</span>
                  {#each issues as issue}
                    <span class="row-hint">Advertencia: {issue.message}</span>
                  {/each}
                </th>
                <td>
                  <SelectField
                    label={`Calificación de ${driver.label} (${driver.key})`}
                    labelHidden
                    value={project.costDrivers[driver.key]}
                    options={driverOptions[driver.key]}
                    onchange={(value) => updateDriver(driver.key, value)}
                  />
                </td>
                <td class="num">{formatNumber(result.driverMultipliers[driver.key], 2)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Section>
  {/each}

  <WarningsPanel warnings={driverWarnings} title="Advertencias de multiplicadores" />
</div>
