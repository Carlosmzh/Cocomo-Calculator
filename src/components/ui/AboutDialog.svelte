<script lang="ts">
  interface Props {
    open?: boolean;
  }

  let { open = $bindable(false) }: Props = $props();
  let dialogEl = $state<HTMLDialogElement>();

  $effect(() => {
    const dialog = dialogEl;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });

  function close(): void {
    if (dialogEl?.open) {
      dialogEl.close();
    }
    open = false;
  }

  function onDialogClick(event: MouseEvent): void {
    if (event.target === dialogEl) {
      close();
    }
  }
</script>

<dialog
  bind:this={dialogEl}
  class="about-dialog window"
  aria-labelledby="about-title"
  onclose={() => (open = false)}
  onclick={onDialogClick}
>
  <div class="title-bar">
    <span class="title-bar-text" id="about-title">Acerca de CALCULATOR COCOMO II.2000</span>
    <button type="button" class="dialog-close" aria-label="Cerrar" onclick={close}>X</button>
  </div>

  <div class="window-body" id="about-body">
    <h2>CALCULATOR COCOMO II.2000</h2>
    <p class="about-lead">
      Simulador local de estimación COCOMO II.2000 en su modelo <strong>Post-Architecture</strong>,
      con cálculo en vivo de tamaño, esfuerzo, cronograma, personal y costo.
    </p>

    <h3>Constantes del modelo</h3>
    <div class="sunken-panel about-table-wrap">
      <table class="about-table">
        <tbody>
          <tr>
            <th scope="row">A · coeficiente de esfuerzo</th>
            <td class="mono">2.94</td>
          </tr>
          <tr>
            <th scope="row">B · exponente base de escala</th>
            <td class="mono">0.91</td>
          </tr>
          <tr>
            <th scope="row">C · coeficiente de cronograma</th>
            <td class="mono">3.67</td>
          </tr>
          <tr>
            <th scope="row">D · exponente base de cronograma</th>
            <td class="mono">0.28</td>
          </tr>
          <tr>
            <th scope="row">ATPROD · traducción automática</th>
            <td class="mono">2 400 SLOC/PM</td>
          </tr>
          <tr>
            <th scope="row">PH/PM · horas por persona-mes</th>
            <td class="mono">152 h/PM</td>
          </tr>
          <tr>
            <th scope="row">Distribución IECT</th>
            <td class="mono">118 % esfuerzo · 125 % cronograma</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3>Alcance</h3>
    <ul class="about-scope">
      <li>5 factores de escala, 16 generadores de costo en EAF y SCED separado.</li>
      <li>Reutilización AAF/AAM, traducción automática PM_Auto y volatilidad REVL.</li>
      <li>Fases Inicio, Elaboración, Construcción y Transición sobre la base LCO–IOC.</li>
      <li>Importación y exportación local de proyectos .cocomo, con gráficos derivados del cálculo.</li>
    </ul>

    <p class="about-footnote">
      Herramienta educativa independiente. COCOMO II es un modelo de USC; esta interfaz no está
      afiliada a Microsoft ni a la Universidad del Sur de California.
    </p>

    <div class="about-actions">
      <button type="button" class="default" onclick={close}>Aceptar</button>
    </div>
  </div>
</dialog>

<style>
  .about-dialog {
    width: min(560px, calc(100vw - 24px));
    max-height: calc(100dvh - 48px);
    padding: 3px;
    overflow: auto;
    color: var(--w95-black);
    background: var(--w95-silver);
    border: none;
    font-family: var(--ui-font);
    font-size: 12px;
  }

  .about-dialog::backdrop {
    background: rgba(0, 0, 0, 0.35);
  }

  .about-dialog .title-bar {
    background: var(--w95-navy);
  }

  .about-dialog .window-body {
    margin: 0;
    padding: 8px;
  }

  .about-dialog h2 {
    margin: 0 0 6px;
    font-size: 13px;
  }

  .about-dialog h3 {
    margin: 10px 0 4px;
    font-size: 12px;
  }

  .about-lead,
  .about-footnote {
    margin: 0;
    font-size: 11px;
    line-height: 1.4;
  }

  .about-footnote {
    margin-top: 8px;
  }

  .dialog-close {
    width: 16px;
    min-width: 16px;
    height: 15px;
    min-height: 15px;
    margin-left: 8px;
    padding: 0;
    color: var(--w95-black);
    background: var(--w95-silver);
    box-shadow:
      inset -1px -1px var(--w95-black),
      inset 1px 1px var(--w95-white),
      inset -2px -2px var(--w95-gray),
      inset 2px 2px #dfdfdf;
    font-family: var(--mono-font);
    font-size: 11px;
    line-height: 1;
    text-shadow: none;
  }

  .dialog-close:active {
    box-shadow:
      inset 1px 1px var(--w95-black),
      inset -1px -1px var(--w95-white);
  }

  .about-table-wrap {
    max-height: 152px;
    overflow: auto;
  }

  .about-table {
    width: 100%;
  }

  .about-table th,
  .about-table td {
    height: auto;
    padding: 3px 6px;
    white-space: normal;
  }

  .about-table th {
    font-weight: 400;
    text-align: left;
  }

  .about-table td {
    text-align: right;
  }

  .about-scope {
    margin: 0;
    padding-left: 18px;
    font-size: 11px;
    line-height: 1.45;
  }

  .about-scope li + li {
    margin-top: 2px;
  }

  .about-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;
  }

  .about-actions button {
    min-width: 76px;
  }
</style>
