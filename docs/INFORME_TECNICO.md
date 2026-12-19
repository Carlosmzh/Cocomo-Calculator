# Informe técnico de arquitectura e infraestructura

**Proyecto:** CALCULATOR COCOMO II.2000  
**Versión analizada:** `0.0.1`  
**Fecha del informe:** 17 de diciembre de 2026<br>
**Licencia:** MIT  
**Repositorio declarado:** `https://github.com/Carlosmzh/Cocomo-Calculator`  
**Identificador Tauri:** `io.github.carlosmzh.cocomo-calculator`  
**Alcance:** código fuente, arquitectura, diseño del motor, configuración, build, CI/CD y releases.  
**Método:** inspección del código y configuración del checkout, comparación del historial de Git de `bin` con `main` y ejecución de la suite Vitest. No se ejecutaron builds web ni de escritorio ni pruebas manuales de UI.<br>
**Estado del checkout:** rama `bin`, versión `0.0.1`; cambios funcionales descritos en este informe comparados con `main`.

---

## Índice

1. Resumen ejecutivo
2. Visión general del producto
3. Stack tecnológico y dependencias
4. Estructura del repositorio
5. Arquitectura y capas
6. Diseño funcional del motor
7. Ejecución y entorno de desarrollo
8. Build y empaquetado
9. CI/CD, versionado y releases
10. Infraestructura actual
11. Calidad y pruebas
12. Riesgos y deuda técnica
13. Roadmap recomendado
14. Apéndices

---

## 1. Resumen ejecutivo

CALCULATOR COCOMO II.2000 es una aplicación de estimación de esfuerzo, duración, personal y costo basada en **COCOMO II.2000 Post-Architecture**. Se distribuye como aplicación de escritorio Windows mediante **Tauri v2** y también puede ejecutarse como sitio web estático generado con **Astro**.

La arquitectura es deliberadamente simple y local-first:

- **Astro** genera un documento estático y el “escritorio” visual.
- Una única **isla Svelte 5** hidratada con `client:load` concentra toda la interacción.
- Un **motor TypeScript puro**, sin DOM ni dependencias externas, implementa el modelo COCOMO II.
- Un **singleton reactivo** (`ProjectStore`) mantiene el proyecto, notas y estado de guardado, y deriva el resultado con `$derived`.
- Los proyectos se pueden importar y exportar como archivos portables `.cocomo`; el resultado se recalcula al abrirlos.
- **Chart.js** presenta cuatro gráficos reactivos de fases y actividades.
- El cálculo se ejecuta **en vivo** en el cliente, sin backend, base de datos, red ni telemetría.
- **GitHub Actions** valida el frontend en PRs y publica instaladores MSI/NSIS al empujar un tag `v*`.

**Fortalezas principales:**

- Separación clara entre interfaz, estado y dominio.
- Motor determinista, tipado y fácil de probar de forma aislada.
- Build web estático y empaquetado Tauri para Windows.
- Documentación interna abundante y workflows de release ya operativos.
- CSP explícita y permisos Tauri acotados a zoom, selección de archivos y lectura/escritura de proyectos.

**Limitaciones principales:**

- No hay guardado automático ni recuperación de sesión: los cambios deben guardarse explícitamente en un archivo `.cocomo`.
- El formato de proyecto tiene versión de paquete y esquema, pero todavía no implementa migraciones entre versiones incompatibles.
- El motor normaliza varias entradas de forma silenciosa (por ejemplo, `AA`) y solo emite `warning`, nunca `error`.
- El caso de traducción automática con tamaño nominal cero reporta esfuerzo cero.
- Los instaladores no están firmados, no hay updater ni verificación de instalación limpia.
- El CI no compila Rust/Tauri; solo el workflow de tag lo hace.
- La distribución actual es solo Windows (MSI/NSIS).
- Parte de la especificación técnica (Early Design, multimódulo, mantenimiento, cascada, PMAT por KPA, interpolación) no está implementada.

### Ficha técnica

| Atributo | Valor |
|---|---|
| Producto | CALCULATOR COCOMO II.2000 |
| Modelo | COCOMO II.2000 Post-Architecture, proyecto único |
| Interfaz | Español, estética Windows 95/98 con `98.css` |
| Runtime de escritorio | Tauri v2 sobre WebView2 |
| Runtime web | Sitio estático en `dist/` |
| Versión | `0.0.1` |
| Node.js | `>=22.23.4`; CI usa Node 24 |
| Rust | `edition 2024`, `rust-version = "1.92"` |
| Astro | `^7.5.1` |
| Svelte | `^5.61.0` |
| Tauri | `2.13.1` |
| Persistencia | Archivos locales `.cocomo`; sin autosave ni recuperación de sesión |
| Backend / API | Ninguno |
| Base de datos | Ninguna |
| Red en runtime | Ninguna |
| Distribución | GitHub Releases (MSI/NSIS) |
| Firma de código | No configurada |
| Updater | No configurado |

---

## 2. Visión general del producto

### 2.1 Propósito

La aplicación permite estimar, para un proyecto de software:

- Esfuerzo en persona-mes (PM).
- Cronograma en meses calendario.
- Personal promedio (FSP).
- Horas de trabajo.
- Costo total.
- Distribución de esfuerzo y cronograma por fases IECT.
- Distribución de esfuerzo por actividades WBS.

El resultado se recalcula automáticamente al modificar cualquier entrada, sin botón de “Calcular”.

### 2.2 Alcance funcional implementado

- Tamaño por **KSLOC** o por **UFP** convertidos a SLOC.
- Reutilización y adaptación de código: `DM`, `CM`, `IM`, `AA`, `SU`, `UNFM`, `AT`.
- Traducción automática de código (`PM_Auto`).
- Volatilidad de requerimientos (`REVL`).
- Cinco factores de escala: `PREC`, `FLEX`, `RESL`, `TEAM`, `PMAT`.
- Dieciséis multiplicadores de esfuerzo Post-Architecture.
- Multiplicador `SCED`, aplicado por separado del EAF.
- Cálculo de `E`, `F`, `EAF`, `PM_NS`, `PM_Dev`, `TDEV`, `FSP`, horas y costo.
- Distribución por cuatro fases y siete actividades WBS.
- Guardado, apertura e importación/exportación local de proyectos `.cocomo`, con notas Markdown y validación de integridad.
- Gráficos de esfuerzo, cronograma y personal promedio por fase, más esfuerzo por actividad y fase.
- Normalización defensiva de entradas y advertencias de consistencia.

### 2.3 Fuera de alcance

Según `README.md` y `especificacion-tecnica-cocomo2.md`, no se implementan:

- Perfil **Early Design**.
- Perfil **Application Composition**.
- Agregación de varios módulos con perfiles de drivers independientes.
- Modelo de **mantenimiento**.
- Distribución de **cascada**.
- Cálculo de `PMAT` mediante las 18 Key Process Areas.
- Interpolación continua entre ratings; solo se usan valores discretos.
- Calibración local de coeficientes.
- Autosave, recuperación de sesión, impresión o colaboración.

### 2.4 Usuarios y casos de uso

- Estudiantes y docentes de ingeniería de software.
- Analistas que comparan escenarios de estimación.
- Equipos que necesitan una referencia rápida de esfuerzo, plazo y costo.
- Usuarios que prefieren una aplicación de escritorio offline.

### 2.5 Modelo de despliegue

| Canal | Artefacto | Ejecución |
|---|---|---|
| Escritorio | Instalador MSI o NSIS | Binario Rust + WebView2, offline tras instalar |
| Web | `dist/` estático | Cualquier servidor estático o apertura local |
| Desarrollo | Astro dev server en `http://localhost:4321` | Navegador o ventana Tauri |

No hay servidor de aplicación, funciones serverless, contenedores ni infraestructura cloud propia.

---

## 3. Stack tecnológico y dependencias

### 3.1 Toolchain

| Tecnología | Versión / requisito | Propósito |
|---|---|---|
| **Node.js** | `>=22.23.4` (`engines`); CI usa Node 24 | Ejecutar Astro, Vite, Vitest, scripts y el CLI de Tauri. |
| **npm** | `package-lock.json` con `lockfileVersion: 3` | Instalación reproducible y scripts. |
| **Rust** | `edition 2024`, `rust-version = "1.92"` | Compilar el host Tauri. |
| **Cargo** | Incluido con Rust | Gestión de dependencias y build del crate. |
| **Tauri CLI** | `@tauri-apps/cli ^2.13.1` | `tauri dev`, `tauri build`, empaquetado. |
| **GitHub Actions** | `ubuntu-latest`, `windows-latest` | CI y release. |

### 3.2 Frontend

| Tecnología | Versión | Propósito |
|---|---|---|
| **Astro** | `^7.5.1` | Generación estática, página única, integración Svelte. |
| **Svelte** | `^5.61.0` | Reactividad con runes, isla interactiva. |
| **TypeScript** | `^6.0.3` | Tipado estricto del frontend y del motor. |
| **98.css** | `^0.1.21` | Tema visual Windows 95/98. |
| **patch-package** | `^8.0.1` | Aplica el parche de compatibilidad de 98.css en `postinstall`. |
| **Chart.js** | `^4.6.3` | Gráficos de barras de resultados en `ChartsPanel`. |

### 3.3 Escritorio

| Tecnología | Versión | Propósito |
|---|---|---|
| **Tauri** | `2.13.1` | Ventana nativa, WebView2, empaquetado. |
| **@tauri-apps/api** | `^2.13.0` | Control del zoom nativo del WebView en escritorio. |
| **tauri-build** | `2.8.1` | Script de build del crate. |
| **WebView2** | Runtime del sistema | Motor de renderizado en Windows. |

### 3.4 Pruebas y calidad

| Herramienta | Versión | Propósito |
|---|---|---|
| **Vitest** | `^5.1.2` | Tests del motor en entorno `node`. |
| **@astrojs/check** | `^0.9.12` | `npm run check`: type-check de Astro/Svelte/TS. |
| **Cobertura** | No configurada | No hay umbrales ni reporte en CI. |
| **Lint / formato** | No configurado | No hay ESLint, Prettier ni equivalentes. |

### 3.5 Inventario de dependencias

**Dependencias de producción (`package.json`):**

```json
{
  "@astrojs/svelte": "^9.1.7",
  "@tauri-apps/api": "^2.13.0",
  "@tauri-apps/plugin-dialog": "2.8.4",
  "@tauri-apps/plugin-fs": "2.7.1",
  "98.css": "^0.1.21",
  "astro": "^7.5.1",
  "chart.js": "^4.6.3",
  "fflate": "^0.8.4",
  "svelte": "^5.61.0",
  "typescript": "^6.0.3"
}
```

**Dependencias de desarrollo:**

```json
{
  "@astrojs/check": "^0.9.12",
  "@tauri-apps/cli": "^2.13.1",
  "patch-package": "^8.0.1",
  "vitest": "^5.1.2"
}
```

**Observaciones:**

- `typescript` figura como dependencia de producción aunque se usa en build y tipado.
- `chart.js` se importa en `ChartsPanel`; `fflate` crea y lee los archivos ZIP `.cocomo`.
- `@tauri-apps/plugin-dialog` y `@tauri-apps/plugin-fs` proporcionan selección de archivos y acceso al archivo elegido en escritorio. En navegador se usan el selector y la descarga estándar.
- `98.css` se parchea con `patches/98.css+0.1.21.patch`; el parche corrige `@media (not(hover))` por `@media (not (hover))`.
- No hay dependencias de backend, red, routing, formularios, iconos ni i18n; el cálculo y el empaquetado de proyectos son locales.

### 3.6 Tecnologías ausentes

No hay:

- Backend, API HTTP, GraphQL, RPC propio ni serverless.
- Base de datos, ORM ni migraciones de datos de servidor.
- SvelteKit, router multipágina, SSR o adapter de Astro.
- Store clásico de Svelte (`writable`), Context API ni librería de estado externa.
- Framework CSS adicional, Tailwind, iconos SVG empaquetados.
- ESLint, Prettier, Stylelint, auditoría automatizada.
- Firma de código, notarización, updater, telemetría, analytics, logs estructurados.
- Tests de UI/E2E ni cobertura configurada; sí hay tests unitarios del motor, empaquetado de proyectos y datos de gráficos.

### 3.7 Cadena de herramientas

```text
Node.js ──► npm ──► Astro/Vite ──► dist/ (HTML/CSS/JS estático)
                    │
                    └─► Vitest (tests del motor en Node)

Rust/Cargo ──► Tauri ──► binario nativo ──► MSI / NSIS
                  │
                  └─► WebView2 carga dist/ o el dev server
```

---

## 4. Estructura del repositorio

### 4.1 Árbol anotado

```text
Cocomo-Calculator/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                  # Checks y build web en PR / push a main
│   │   └── release-desktop.yml     # Build y release Windows al empujar tags v*
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   └── feature_request.yml
│   ├── dependabot.yml              # npm (agrupado) + GitHub Actions, semanal
│   └── PULL_REQUEST_TEMPLATE.md
├── docs/
│   └── BUILDING.md                 # Requisitos, comandos, versionado, troubleshooting
├── patches/
│   └── 98.css+0.1.21.patch         # Corrección de media query en 98.css
├── public/
│   ├── favicon.ico
│   ├── favicon.svg
│   └── images/                     # Capturas usadas por README
├── scripts/
│   └── check-version.mjs           # Sincronía package.json / Cargo.toml / tag
├── src/
│   ├── components/
│   │   ├── DesktopShell.astro      # Escritorio, ventana, taskbar y reloj
│   │   ├── islands/
│   │   │   └── CocomoApp.svelte    # Raíz interactiva de la isla
│   │   ├── results/
│   │   │   ├── ChartsPanel.svelte  # Gráficos reactivos con Chart.js
│   │   │   ├── MetricCard.svelte
│   │   │   ├── PhaseTable.svelte
│   │   │   └── WbsTable.svelte
│   │   ├── tabs/
│   │   │   ├── DriversTab.svelte
│   │   │   ├── ProjectTab.svelte
│   │   │   ├── ResultsTab.svelte
│   │   │   ├── ReuseTab.svelte
│   │   │   ├── ScaleTab.svelte
│   │   │   └── SizingTab.svelte
│   │   └── ui/
│   │       ├── AboutDialog.svelte
│   │       ├── MenuBar.svelte
│   │       ├── NumberField.svelte
│   │       ├── RangeField.svelte
│   │       ├── Section.svelte
│   │       ├── SelectField.svelte
│   │       ├── SummaryPanel.svelte
│   │       ├── TabBar.svelte
│   │       └── WarningsPanel.svelte
│   ├── layouts/
│   │   └── BaseLayout.astro
│   ├── lib/
│   │   ├── engine/
│   │   │   ├── constants.ts
│   │   │   ├── effort.ts
│   │   │   ├── index.ts
│   │   │   ├── phases.ts
│   │   │   ├── scale.ts
│   │   │   ├── sizing.ts
│   │   │   ├── types.ts
│   │   │   ├── validate.ts
│   │   │   └── data/
│   │   │       ├── emTable.ts
│   │   │       ├── languageRatios.ts
│   │   │       ├── phaseTable.ts
│   │   │       ├── sfTable.ts
│   │   │       └── ufpTable.ts
│   │   ├── project-package.ts      # Creación y validación del formato .cocomo
│   │   ├── result-charts.ts        # Proyección de CalculationResult a datos de gráfico
│   │   ├── state/
│   │   │   └── project.svelte.ts   # Estado, notas y seguimiento de cambios guardados
│   │   └── format.ts
│   ├── pages/
│   │   └── index.astro
│   └── styles/
│       └── global.css
├── src-tauri/
│   ├── capabilities/
│   │   └── default.json            # Permisos de zoom, diálogos y archivos de proyecto
│   ├── icons/                      # Iconos de app y bundle
│   ├── src/
│   │   ├── lib.rs                  # Builder Tauri con plugins dialog y fs
│   │   └── main.rs                 # Entry point; oculta consola en release
│   ├── build.rs
│   ├── Cargo.toml
│   ├── Cargo.lock
│   └── tauri.conf.json
├── tests/
│   ├── engine/
│   │   ├── defaults-validation.test.ts
│   │   ├── effort.test.ts
│   │   ├── phases.test.ts
│   │   └── sizing.test.ts
│   ├── project-package.test.ts     # Formato, integridad y compatibilidad .cocomo
│   └── result-charts.test.ts       # Proyección de resultados para gráficos
├── astro.config.mjs
├── svelte.config.js
├── tsconfig.json
├── vitest.config.ts
├── package.json
├── package-lock.json
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── CODE_OF_CONDUCT.md
├── LICENSE
├── especificacion-tecnica-cocomo2.md
└── PLAN_BINARIO_MULTIPLATAFORMA.md
```

### 4.2 Convenciones observadas

- **Imports relativos**: no hay aliases `paths` ni `$lib`; por ejemplo, `../../lib/engine`.
- **Runes**: el estado usa `$state`, `$derived`, `$props`, `$bindable` y `$effect`.
- **Eventos modernos**: `onclick`, `onchange`, `onkeydown`, `onclose`; no se usa `on:`.
- **Fachada del motor**: `src/lib/engine/index.ts` reexporta tipos y expone la API pública.
- **Barrel de estado**: `project.svelte.ts` exporta `TABS`, `ProjectStore` y el singleton `projectStore`.
- **Tests**: motor, formato `.cocomo` y proyección de gráficos, con Vitest.
- **Documentación**: README orientado a usuario; `docs/BUILDING.md` orientado a build; especificación técnica separada.
- **Formato de código**: 2 espacios en TS/Svelte; nombres de archivos en PascalCase para componentes y camelCase para módulos.

### 4.3 Inventario por capa

| Capa | Archivos principales |
|---|---|
| Presentación Astro | `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/components/DesktopShell.astro` |
| Presentación Svelte | `src/components/islands/CocomoApp.svelte`, `tabs/*`, `results/*`, `ui/*` |
| Estado y guardado | `src/lib/state/project.svelte.ts`, `src/lib/project-package.ts` |
| Datos de gráficos | `src/lib/result-charts.ts`, `src/components/results/ChartsPanel.svelte` |
| Dominio | `src/lib/engine/{types,constants,validate,sizing,scale,effort,phases,index}.ts` |
| Datos del modelo | `src/lib/engine/data/{emTable,sfTable,ufpTable,languageRatios,phaseTable}.ts` |
| Formato | `src/lib/format.ts` |
| Host de escritorio | `src-tauri/{Cargo.toml,build.rs,tauri.conf.json,capabilities/default.json,src/*.rs}` |
| Pruebas | `tests/engine/*.test.ts`, `tests/project-package.test.ts`, `tests/result-charts.test.ts` |
| Tooling / CI | `package.json`, `astro.config.mjs`, `svelte.config.js`, `tsconfig.json`, `vitest.config.ts`, `.github/workflows/*`, `scripts/check-version.mjs` |
| Documentación | `README.md`, `docs/BUILDING.md`, `especificacion-tecnica-cocomo2.md`, `PLAN_BINARIO_MULTIPLATAFORMA.md`, `CHANGELOG.md`, `CONTRIBUTING.md` |

### 4.4 Cambios de la rama `bin`

La comparación con `main` muestra que esta rama incorpora guardado de proyectos y gráficos de resultados. Los archivos principales añadidos o ampliados son:

| Código | Función |
|---|---|
| `src/lib/project-package.ts` | Crea y valida proyectos portables `.cocomo`; guarda entradas y notas, no resultados calculados. |
| `src/lib/state/project.svelte.ts`, `src/components/tabs/ProjectTab.svelte`, `src/components/islands/CocomoApp.svelte` | Mantienen notas y cambios sin guardar; advierten al cerrar con cambios pendientes. |
| `src/components/ui/MenuBar.svelte` | Añade nuevo, abrir, guardar y guardar como; usa diálogos y filesystem Tauri en escritorio, selector/descarga en web. |
| `src/lib/result-charts.ts`, `src/components/results/ChartsPanel.svelte` | Derivan y muestran cuatro gráficos: esfuerzo, cronograma y personal por fase, y esfuerzo por actividad/fase. |
| `src-tauri/src/lib.rs`, `Cargo.toml`, `capabilities/default.json` | Registran plugins y permisos necesarios para abrir y guardar archivos. |
| `tests/project-package.test.ts`, `tests/result-charts.test.ts` | Prueban el paquete de proyecto y los datos de gráficos. |

La secuencia de cambios de `bin` añadió dependencias y permisos, implementó las funciones, agregó pruebas y actualizó el README.

### 4.5 Archivos de gobierno del repositorio

- `CONTRIBUTING.md`: flujo de contribución, comandos obligatorios y política de PRs.
- `SECURITY.md`: canal privado para reportar vulnerabilidades.
- `CODE_OF_CONDUCT.md`: normas de convivencia.
- `LICENSE`: MIT.
- `.github/PULL_REQUEST_TEMPLATE.md`: checklist de verificación.
- `.github/ISSUE_TEMPLATE/bug_report.yml` y `feature_request.yml`.
- `.github/dependabot.yml`: actualizaciones semanales de npm y GitHub Actions.

---

## 5. Arquitectura y capas

### 5.1 Estilo y principios

La aplicación sigue una **arquitectura en capas** con un núcleo de dominio puro:

1. **Presentación**: Astro para el shell estático y Svelte para la isla interactiva.
2. **Estado/orquestación**: singleton reactivo que conecta la UI con el motor.
3. **Dominio**: motor COCOMO II puro, determinista y sin dependencias de UI.
4. **Formato**: utilidades de presentación de números, moneda y etiquetas.
5. **Host**: Tauri como contenedor nativo mínimo.
6. **Tooling**: build, tests, CI y releases.

Principios de diseño observables:

- **Separación UI/dominio**: el motor no importa Svelte, Astro ni DOM.
- **Fuente única de verdad**: las tablas y constantes del modelo viven en `engine/data` y `engine/constants`.
- **Cálculo derivado**: no hay estado duplicado del resultado; `result` se deriva del proyecto.
- **Local-first**: todo se calcula en el cliente; no hay red.
- **Host mínimo**: Tauri no añade comandos ni plugins; solo ventana y empaquetado.
- **Normalización defensiva**: el motor sanea copias de la entrada en lugar de mutar el estado.
- **Configuración declarativa**: build y bundle se controlan por archivos, no por scripts imperativos complejos.

### 5.2 Diagrama de contenedores

```mermaid
flowchart TB
  subgraph Host["Tauri v2 / WebView2"]
    subgraph Astro["Astro estático"]
      Page["index.astro"]
      Layout["BaseLayout.astro"]
      Shell["DesktopShell.astro"]
    end

    subgraph Island["Isla Svelte 5 (client:load)"]
      App["CocomoApp.svelte"]
      Chrome["MenuBar · TabBar · AboutDialog"]
      Tabs["Tabs de entrada"]
      Results["ResultsTab · MetricCard · PhaseTable · WbsTable · ChartsPanel"]
      Summary["SummaryPanel · WarningsPanel"]
    end

    Store["ProjectStore\nproject $state · result $derived · activeTab"]
    Engine["Motor COCOMO II\nTypeScript puro"]
    Format["format.ts"]
  end

  Page --> Layout --> Shell --> App
  App --> Chrome
  App --> Tabs
  App --> Results
  App --> Summary
  Tabs -- "mutan project.*" --> Store
  Store -- "calculateProject(project)" --> Engine
  Engine -- "CalculationResult + warnings" --> Store
  Store -- "result" --> Results
  Store -- "result" --> Summary
  Results --> Format
  Summary --> Format
```

### 5.3 Capas y responsabilidades

| Capa | Responsabilidad | Depende de |
|---|---|---|
| Presentación Astro | Documento, layout, shell visual, hidratación | Astro, 98.css, Svelte |
| Presentación Svelte | Formularios, navegación, resumen, resultados | Estado, formato, tipos del motor |
| Estado | Mantener `project`, derivar `result`, tab activo, resets | Motor |
| Dominio | Normalizar, calcular, distribuir fases, generar warnings | Solo TS y sus tablas |
| Formato | Números, moneda, meses, porcentajes, etiquetas | Tipos del motor |
| Host Tauri | Ventana, CSP, permisos, bundle | `dist/` |
| Tooling | Type-check, tests, build, CI, release | Código y configuración |

### 5.4 Capa de presentación

#### 5.4.1 Shell Astro

- `src/pages/index.astro` es la única página. Define título y descripción, monta `BaseLayout` y dentro `DesktopShell`, y renderiza `<CocomoApp client:load />`.
- `src/layouts/BaseLayout.astro` importa `98.css` y `src/styles/global.css`, y expone un `<slot/>`.
- `src/components/DesktopShell.astro` construye el “escritorio”:
  - Iconos decorativos con `aria-hidden`.
  - Ventana `.window` con title-bar.
  - Taskbar y reloj mediante `<script is:inline>`.
  - El contenido interactivo entra por slot.

No hay routing multipágina ni islas adicionales.

#### 5.4.2 Isla Svelte

`CocomoApp.svelte` es la raíz interactiva:

- Importa `projectStore` y `TABS`.
- Mantiene `aboutOpen` como estado local.
- Deriva `activeTab`, `activeTabLabel` y `warnings`.
- Renderiza `MenuBar`, `TabBar`, el panel del tab activo, `SummaryPanel` (excepto en Resultados), la barra de estado y `AboutDialog`.
- Conmuta tabs con `{#if}`; los componentes se montan y desmontan, pero los datos persisten en el store global.

La barra de estado muestra “Listo”, “COCOMO II.2000 · Post-Architecture”, el nombre del tab activo y el número de advertencias.

#### 5.4.3 Componentes y contratos

| Componente | Rol | Entradas / consumo |
|---|---|---|
| `MenuBar` | Menús Archivo, Ver, Cálculo, Ayuda; navegación por teclado; nuevo/abrir/guardar proyecto y controles de zoom en escritorio | `projectStore`; plugins Tauri dialog/fs; API Tauri Webview |
| `TabBar` | Pestañas con `role="tablist"`, roving tabindex y flechas | `TABS`, `projectStore.setTab` |
| `AboutDialog` | `<dialog>` nativo con información y constantes | `open` bindable; constantes hardcodeadas |
| `Section` | `fieldset`/`legend` con título y descripción | `title`, `description?`, `children: Snippet` |
| `NumberField` | Campo numérico con label, unidad y clamp | `value` bindable, `min/max/step/unit/hint/disabled` |
| `RangeField` | Slider con label, unidad y clamp | `value` bindable, `min/max/step/unit/hint` |
| `SelectField` | Select con opciones y callback | `value`, `options`, `onchange`, `hint/disabled/labelHidden` |
| `SummaryPanel` | KPIs y advertencias laterales | `projectStore`, `format*` |
| `WarningsPanel` | Lista de advertencias | `warnings: ValidationIssue[]`, `title?` |
| `ProjectTab` | Nombre, horas/PM, tarifa, moneda, SCED y notas Markdown | `projectStore`, `getDriverOptions`, `format*` |
| `SizingTab` | SLOC/UFP, conteos, lenguaje, ratio, REVL | `projectStore`, `getLanguageOptions`, `UFP_*` (deep import) |
| `ReuseTab` | Adaptación, DM/CM/IM, AA, SU, UNFM, AT | `projectStore`, `formatNumber` |
| `ScaleTab` | Cinco SF, E, interpretación | `projectStore`, `getScaleFactorOptions`, `format*` |
| `DriversTab` | Dieciséis EM en cuatro grupos, reset, avisos | `projectStore`, `createDefaultProject`, `getDriverOptions`, `format*` |
| `ResultsTab` | Métricas, memoria de cálculo, tablas, gráficos | `projectStore`, `format*` |
| `MetricCard` | Tarjeta presentacional de métrica | `label`, `value`, `hint?` |
| `PhaseTable` | Tabla de fases con totales | `projectStore`, `PHASE_LABELS`, `format*` |
| `WbsTable` | Matriz WBS por fase y actividad | `projectStore`, `PHASE_LABELS`, `ACTIVITY_LABELS`, `formatNumber` |
| `ChartsPanel` | Cuatro gráficos: esfuerzo, cronograma y personal por fase; esfuerzo por actividad/fase | `projectStore.result`, `buildResultChartData`, Chart.js |

#### 5.4.4 Formularios y validación de UI

- `NumberField` y `RangeField` aplican `min`/`max` en `onchange`, no en cada tecla.
- `SelectField` emite el valor como `string` y sincroniza el DOM con un `$effect`.
- Los tabs escriben directamente en `projectStore.project.*` mediante `bind:value`, `bind:group` o callbacks.
- La validación de UI es parcial: los conteos UFP crudos de `SizingTab` solo usan `min="0"` HTML; la normalización real ocurre en el motor.
- `DriversTab` filtra advertencias por `warning.field.startsWith('costDrivers.')`.
- `ProjectTab` tiene un catálogo hardcodeado de seis monedas; el motor acepta cualquier string.
- La opción “Personalizado” del selector de lenguaje en `SizingTab` no implementa un ratio editable; es un no-op.

#### 5.4.5 Accesibilidad

Fortalezas:

- `MenuBar` con roles de menú y navegación por teclado.
- `TabBar` con `role="tablist"`, roving tabindex y soporte de flechas/Home/End.
- `AboutDialog` usa `<dialog>` nativo con `showModal()` y `close()`.
- `visually-hidden` para texto auxiliar.
- `aria-live` en la zona de advertencias.

Gaps:

- `.app-window` es un `div` con `aria-label` sin rol explícito.
- `aria-live="polite"` sobre la lista completa de advertencias puede ser verboso.
- Al abrir un dropdown del menú con clic, el foco no se mueve al primer ítem.
- `SelectField` depende de `$effect` y del atributo `selected`, un patrón redundante.
- No hay tests automatizados de accesibilidad.

### 5.5 Capa de estado

#### 5.5.1 `ProjectStore`

`src/lib/state/project.svelte.ts` define:

```ts
import { calculateProject, createDefaultProject } from '../engine';

export type TabKey =
  | 'proyecto'
  | 'tamano'
  | 'reutilizacion'
  | 'escala'
  | 'multiplicadores'
  | 'resultados';

export interface TabDefinition {
  key: TabKey;
  label: string;
}

export const TABS: readonly TabDefinition[] = [
  { key: 'proyecto', label: 'Proyecto' },
  { key: 'tamano', label: 'Tamaño' },
  { key: 'reutilizacion', label: 'Reutilización' },
  { key: 'escala', label: 'Escala' },
  { key: 'multiplicadores', label: 'Multiplicadores' },
  { key: 'resultados', label: 'Resultados' },
];

export class ProjectStore {
  project = $state(createDefaultProject());
  result = $derived(calculateProject(this.project));
  activeTab = $state<TabKey>('proyecto');

  resetProject(): void {
    this.project = createDefaultProject();
    this.activeTab = 'proyecto';
  }

  resetNominal(): void {
    const defaults = createDefaultProject();
    this.project.scaleFactors = defaults.scaleFactors;
    this.project.costDrivers = defaults.costDrivers;
    this.project.reuse = defaults.reuse;
    this.project.revlPct = defaults.revlPct;
  }

  setTab(tab: TabKey): void {
    this.activeTab = tab;
  }
}

export const projectStore = new ProjectStore();
```

#### 5.5.2 API pública

| Miembro | Tipo | Descripción |
|---|---|---|
| `project` | `$state(ProjectInput)` | Estado profundo del proyecto. |
| `result` | `$derived(CalculationResult)` | Resultado recalculado en vivo. |
| `activeTab` | `$state<TabKey>` | Tab visible. |
| `resetProject()` | `void` | Restablece todo y vuelve a “Proyecto”. |
| `resetNominal()` | `void` | Restablece escala, drivers, reutilización y REVL. |
| `setTab(tab)` | `void` | Cambia el tab activo. |

#### 5.5.3 Defaults

`createDefaultProject()` en `engine/index.ts` devuelve:

| Campo | Valor inicial |
|---|---|
| `name` | `Nuevo proyecto COCOMO II` |
| `sizingMethod` | `SLOC` |
| `newKsloc` | `10` |
| `ufpCounts` | Todos los conteos en `0` |
| `languageRatio` | `53` (Java) |
| `reuse.adaptedKsloc` | `0` |
| `reuse.dm/cm/im/at` | `0` |
| `reuse.aa` | `0` |
| `reuse.su` | `10` |
| `reuse.unfm` | `0` |
| `revlPct` | `0` |
| `scaleFactors` | Todos `N` |
| `costDrivers` | Todos `N`, incluido `SCED` |
| `hoursPerPM` | `152` |
| `laborRatePerHour` | `50` |
| `currency` | `USD` |

#### 5.5.4 Reactividad

- `project` es un proxy profundo de `$state`; cualquier mutación anidada invalida `result`.
- `result` es un `$derived` memoizado; se recalcula de forma síncrona cuando cambia una dependencia.
- Los componentes consumen `projectStore.result` mediante `$derived`, por lo que comparten el mismo cálculo memoizado.
- `resetNominal()` reemplaza sub-objetos completos (`reuse`, `scaleFactors`, `costDrivers`); cualquier referencia capturada a esos objetos quedaría obsoleta.
- No hay `$effect` de autosave; guardar sigue siendo una acción explícita del usuario.

#### 5.5.5 Persistencia y archivos de proyecto

La rama `bin` añade guardado y apertura explícitos de proyectos portables `.cocomo`; no hay autosave ni recuperación de sesión. El formato contiene las entradas del proyecto y notas opcionales, valida el archivo antes de abrirlo y recalcula los resultados desde las entradas. El estado de guardado y las notas se gestionan desde `ProjectStore`.

#### 5.5.6 Resets

#### 5.5.6 Resets

Hay tres rutas de reseteo con solapamiento:

- `ProjectStore.resetProject()`: restablece todo y vuelve a “Proyecto”.
- `ProjectStore.resetNominal()`: restablece escala, drivers (incluido SCED), reutilización y REVL; conserva nombre, sizing y economía.
- `DriversTab.resetMultipliers()`: crea un proyecto por defecto y restablece solo los drivers, duplicando parte de `resetNominal()`.

### 5.6 Capa de dominio: motor COCOMO II

#### 5.6.1 Archivos

| Archivo | Responsabilidad |
|---|---|
| `types.ts` | Contratos públicos del motor. |
| `constants.ts` | Coeficientes, defaults, umbral y valores de ratings. |
| `validate.ts` | Normalización defensiva y warnings. |
| `sizing.ts` | UFP, SLOC, AAF, AAM, tamaño equivalente, `PM_Auto`, `REVL`. |
| `scale.ts` | Exponente `E` y exponente `F`. |
| `effort.ts` | Multiplicadores, EAF, esfuerzo, cronograma, personal, horas y costo. |
| `phases.ts` | Distribución por fases y WBS. |
| `index.ts` | Fachada pública y `calculateProject`. |
| `data/emTable.ts` | 17 drivers, ratings válidos, multiplicadores y SCED. |
| `data/sfTable.ts` | 5 factores de escala. |
| `data/ufpTable.ts` | Pesos IFPUG por tipo y complejidad. |
| `data/languageRatios.ts` | 18 ratios SLOC/UFP. |
| `data/phaseTable.ts` | Fases y actividades WBS. |

#### 5.6.2 Contratos

```ts
export type Rating = 'VL' | 'L' | 'N' | 'H' | 'VH' | 'XH';

export type ScaleFactorKey = 'PREC' | 'FLEX' | 'RESL' | 'TEAM' | 'PMAT';

export type DriverKey =
  | 'RELY' | 'DATA' | 'CPLX' | 'RUSE' | 'DOCU' | 'TIME' | 'STOR'
  | 'PVOL' | 'ACAP' | 'PCAP' | 'PCON' | 'APEX' | 'PLEX' | 'LTEX'
  | 'TOOL' | 'SITE' | 'SCED';

export interface ProjectInput {
  name: string;
  sizingMethod: 'SLOC' | 'UFP';
  newKsloc: number;
  ufpCounts: UfpCounts;
  languageRatio: number;
  reuse: ReuseInput;
  revlPct: number;
  scaleFactors: Record<ScaleFactorKey, Rating>;
  costDrivers: Record<DriverKey, Rating>;
  hoursPerPM: number;
  laborRatePerHour: number;
  currency: string;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface CalculationResult {
  sizeKsloc: number;
  newKsloc: number;
  equivalentKsloc: number;
  revlKsloc: number;
  ufp: number;
  slocFromUfp: number;
  adaptedKsloc: number;
  aaf: number;
  aam: number;
  autoEffortPM: number;
  exponentE: number;
  exponentF: number;
  eaf: number;
  nominalEffortPM: number;
  totalEffortPM: number;
  scheduleMonths: number;
  averageStaff: number;
  totalHours: number;
  totalCost: number;
  scaleFactorValues: Record<ScaleFactorKey, number>;
  driverMultipliers: Record<DriverKey, number>;
  sced: { rating: Rating; multiplier: number; schedulePct: number };
  phases: PhaseResult[];
  warnings: ValidationIssue[];
}
```

**Observaciones del contrato:**

- `ValidationIssue.severity` admite `error` y `warning`, pero el motor solo emite `warning`.
- `CalculationResult` no incluye `currency`, aunque el costo se calcula en la moneda del proyecto.
- `ReuseInput.aa` está restringido a `0 | 2 | 4 | 6 | 8`.
- `ProjectInput.costDrivers` incluye `SCED`; el EAF excluye `SCED`.
- El contrato `CalculationResult` no lleva versión de esquema; el archivo portable sí incluye `schemaVersion` en `project.json` y versión/revisión en `manifest.json`.

#### 5.6.3 Pipeline de cálculo

`calculateProject(input)` en `index.ts`:

1. **Normalización**: `normalizeProjectInput(input)` devuelve una copia saneada y un array de warnings.
2. **Sizing**: `calculateSizing(project)` calcula UFP, SLOC, AAF, AAM, tamaño equivalente, `PM_Auto` y tamaño efectivo.
3. **Escala**: `calculateScale(project.scaleFactors)` calcula los valores SF y `E`.
4. **Drivers**: `buildDriverMultipliers(project.costDrivers)` construye los 17 multiplicadores.
5. **EAF**: `calculateEaf(driverMultipliers)` multiplica los 16 EM (sin SCED).
6. **SCED**: obtiene rating, multiplicador y porcentaje de cronograma.
7. **Advertencia de tamaño**: si `sizeKsloc < 0.001`, agrega un warning; si `<= 0`, el mensaje indica que el esfuerzo será cero.
8. **Esfuerzo**: `calculateEffort(...)` calcula `F`, `PM_NS`, `PM_Auto`, `PM_Dev`, `TDEV`, `FSP`, horas y costo.
9. **Fases**: `buildPhases(...)` distribuye esfuerzo, cronograma, personal, costo y actividades.
10. **Ensamblado**: devuelve `CalculationResult` con todos los valores y warnings.

#### 5.6.4 Fórmulas implementadas

**Sizing y reutilización:**

```text
UFP = Σ (conteo_tipo_complejidad × peso)
SLOC = UFP × languageRatio
New_KSLOC = SLOC / 1000                  (si sizingMethod = UFP)
New_KSLOC = newKsloc                     (si sizingMethod = SLOC)

AAF = round((0.4·DM + 0.3·CM + 0.3·IM) × 1e10) / 1e10
blackBox = (DM = 0 y CM = 0)
SU_UNFM = blackBox ? 0 : SU × UNFM

AAM = (AA + AAF·(1 + 0.02·SU_UNFM)) / 100        si AAF ≤ 50
AAM = (AA + AAF + SU_UNFM) / 100                 si AAF > 50

Equivalent_KSLOC = Adapted_KSLOC × (1 − AT/100) × AAM
PM_Auto = Adapted_KSLOC × 1000 × (AT/100) / 2400
Size = (1 + REVL/100) × (max(0, New_KSLOC) + max(0, Equivalent_KSLOC))
```

**Escala y esfuerzo:**

```text
ΣSF = PREC + FLEX + RESL + TEAM + PMAT
E = 0.91 + 0.01·ΣSF
F = 0.28 + 0.2·(E − 0.91)

EAF = Π EM de los 16 drivers (SCED excluido)
PM_NS = 2.94 × Size^E × EAF
PM_Dev = PM_NS × SCED_EM + PM_Auto
TDEV = 3.67 × PM_NS^F × (SCED_pct / 100)
FSP = PM_Dev / TDEV
Horas = PM_Dev × hoursPerPM
Costo = Horas × laborRatePerHour
```

**Condiciones de borde:**

- Si `Size <= 0`, `PM_NS`, `PM_Auto`, `PM_Dev`, `TDEV`, `FSP`, horas y costo se reportan en cero.
- `TDEV` se calcula con `PM_NS`, no con `PM_Dev`.
- `PM_Auto` solo se suma si `Size > 0`.
- `FSP` es cero si `TDEV = 0`.

#### 5.6.5 Tablas de datos

**Factores de escala (`SF_TABLE`):**

| Factor | VL | L | N | H | VH | XH |
|---|---:|---:|---:|---:|---:|---:|
| PREC | 6.20 | 4.96 | 3.72 | 2.48 | 1.24 | 0 |
| FLEX | 5.07 | 4.05 | 3.04 | 2.03 | 1.01 | 0 |
| RESL | 7.07 | 5.65 | 4.24 | 2.83 | 1.41 | 0 |
| TEAM | 5.48 | 4.38 | 3.29 | 2.19 | 1.10 | 0 |
| PMAT | 7.80 | 6.24 | 4.68 | 3.12 | 1.56 | 0 |

**Drivers de esfuerzo (`EM_TABLE`) — ratings válidos y agrupación:**

| Grupo | Driver | Ratings válidos | Nominal |
|---|---|---|---:|
| Producto | RELY | VL, L, N, H, VH | 1.00 |
| Producto | DATA | L, N, H, VH | 1.00 |
| Producto | CPLX | VL, L, N, H, VH, XH | 1.00 |
| Producto | RUSE | L, N, H, VH, XH | 1.00 |
| Producto | DOCU | VL, L, N, H, VH | 1.00 |
| Plataforma | TIME | N, H, VH, XH | 1.00 |
| Plataforma | STOR | N, H, VH, XH | 1.00 |
| Plataforma | PVOL | L, N, H, VH | 1.00 |
| Personal | ACAP | VL, L, N, H, VH | 1.00 |
| Personal | PCAP | VL, L, N, H, VH | 1.00 |
| Personal | PCON | VL, L, N, H, VH | 1.00 |
| Personal | APEX | VL, L, N, H, VH | 1.00 |
| Personal | PLEX | VL, L, N, H, VH | 1.00 |
| Personal | LTEX | VL, L, N, H, VH | 1.00 |
| Proyecto | TOOL | VL, L, N, H, VH | 1.00 |
| Proyecto | SITE | VL, L, N, H, VH, XH | 1.00 |
| Cronograma | SCED | VL, L, N, H, VH | 1.00 |

`SCED` se lista aparte porque **no forma parte del EAF**: su multiplicador se aplica al esfuerzo nominal y su porcentaje ajusta el cronograma.

**SCED:**

| Rating | SCED_EM | % de TDEV |
|---|---:|---:|
| VL | 1.43 | 75 |
| L | 1.14 | 85 |
| N | 1.00 | 100 |
| H | 1.00 | 130 |
| VH | 1.00 | 160 |

**Pesos UFP (`UFP_WEIGHTS`):**

| Tipo | Bajo | Medio | Alto |
|---|---:|---:|---:|
| ILF | 7 | 10 | 15 |
| EIF | 5 | 7 | 10 |
| EI | 3 | 4 | 6 |
| EO | 4 | 5 | 7 |
| EQ | 3 | 4 | 6 |

**Ratios de lenguaje (`LANGUAGE_RATIOS`):**

| Lenguaje | SLOC/UFP |
|---|---:|
| Ada 83 | 71 |
| Ada 95 | 49 |
| Assembly - Basic | 320 |
| Assembly - Macro | 213 |
| C | 128 |
| C++ | 55 |
| COBOL (ANSI 85) | 91 |
| Database Default | 40 |
| Fourth Generation (4GL) | 20 |
| HTML 3.0 | 15 |
| Java | 53 |
| JavaScript / Shell | 107 |
| Pascal | 91 |
| Perl | 27 |
| PowerBuilder | 16 |
| SQL / Query Default | 13 |
| Visual Basic 5.0 / 6.0 | 29 |
| Visual C++ | 34 |

**Fases (`PHASE_DEFINITIONS`):**

| Fase | Esfuerzo | Cronograma |
|---|---:|---:|
| Inception | 6 % | 12.5 % |
| Elaboration | 24 % | 37.5 % |
| Construction | 76 % | 62.5 % |
| Transition | 12 % | 12.5 % |
| **Total** | **118 %** | **125 %** |

El 100 % de la estimación base corresponde al intervalo LCO–IOC (Elaboration + Construction). Inception y Transition son porcentajes adicionales; por eso el total IECT supera 100 % y **no se renormaliza**.

**WBS (`WBS_ACTIVITIES`):**

| Actividad | Inception | Elaboration | Construction | Transition |
|---|---:|---:|---:|---:|
| Management | 14 | 12 | 10 | 14 |
| Environment / CM | 10 | 8 | 5 | 5 |
| Requirements | 38 | 18 | 8 | 4 |
| Design | 19 | 36 | 16 | 4 |
| Implementation | 8 | 13 | 34 | 19 |
| Assessment (Pruebas/V&V) | 8 | 10 | 24 | 24 |
| Deployment | 3 | 3 | 3 | 30 |
| **Total por fase** | **100** | **100** | **100** | **100** |

#### 5.6.6 Normalización y advertencias

`normalizeProjectInput` aplica estas reglas:

| Entrada | Regla | Warning |
|---|---|---|
| `name` | Si no es string no vacío, usa `Nuevo proyecto`. | No |
| `sizingMethod` | Solo `SLOC` o `UFP`; otro valor → `SLOC`. | Sí |
| `newKsloc` | Finito y ≥ 0; si no, 0. | No |
| `ufpCounts.*` | Finito y ≥ 0; no exige enteros. | No |
| `languageRatio` | Finito y ≥ 0; si no, 53. `0` se conserva. | No |
| `reuse.adaptedKsloc` | Finito y ≥ 0. | No |
| `reuse.dm/cm/im/at` | Clamp 0–100. | No |
| `reuse.aa` | Se ajusta al valor permitido más cercano (0, 2, 4, 6, 8); empate hacia abajo. | No |
| `reuse.su` | Clamp 10–50. | No |
| `reuse.unfm` | Clamp 0–1. | No |
| `revlPct` | Clamp 0–100. | No |
| Ratings de escala | Si no es válido, `N`. | Sí |
| Ratings de drivers | Si no es válido, `N`; `TIME`/`STOR` VL/L → `N`; `DATA` VL → `L`. | Sí |
| RUSE/DOCU/RELY | Reglas cruzadas de consistencia. | Sí |
| Caja negra | `DM=0` y `CM=0` → `SU·UNFM=0`; se advierte si `adaptedKsloc>0` o `SU·UNFM>0`. | Sí |
| `hoursPerPM` | Finito; si `<= 0`, 152. | No |
| `laborRatePerHour` | Finito; negativo → 0; no finito → 50. | No |
| `currency` | String no vacío; si no, `USD`. | No |
| `sizeKsloc` | Si `< 0.001`, warning; si `<= 0`, mensaje de resultado cero. | Sí |

**Consecuencia importante:** el motor normaliza una **copia**; el `project` del store conserva los valores crudos. La UI puede mostrar una entrada y el cálculo usar otra, y solo algunos casos generan warning.

#### 5.6.7 Invariantes

- `EAF` es el producto de los 16 EM; `SCED` se aplica por separado.
- `PM_Dev = PM_NS · SCED_EM + PM_Auto`.
- `TDEV` se calcula con `PM_NS`, no con `PM_Dev`.
- Las fases suman 118 % de esfuerzo y 125 % de cronograma.
- Cada columna WBS suma 100 %.
- El motor no muta la entrada.
- El motor es determinista y no usa aleatoriedad, red ni DOM.
- Solo se emiten warnings; nunca errores.

#### 5.6.8 Pruebas del motor

| Archivo | Cobertura |
|---|---|
| `defaults-validation.test.ts` | Defaults, getters, normalización, interacciones RUSE/DOCU/RELY, NaN y rangos. |
| `effort.test.ts` | Caso nominal de 10 KSLOC, caso de referencia 8.434, SCED VL, tamaño 0/tiny, `PM_Auto` anulado. |
| `phases.test.ts` | Distribución 118 %/125 %, WBS y costos. |
| `sizing.test.ts` | UFP 109, ratios 53/128, límite AAF 50/50.01, caja negra, AT 0/50/100. |

### 5.7 Capa de formato

`src/lib/format.ts`:

- `formatNumber(value, max=2, min=0)` con locale fijo `es-MX`.
- `formatCurrency(value, currency)`:
  - Convierte el código a mayúsculas.
  - Usa `Intl.NumberFormat` con `style: 'currency'`.
  - Si el código es inválido, devuelve `CODE amount`.
- `formatMonths(value)` con singular “mes” para 1.
- `formatPercent(value, digits=1)` en puntos porcentuales.
- `RATING_LABELS`, `PHASE_LABELS`, `ACTIVITY_LABELS`.

Observaciones:

- El locale es fijo, aunque la moneda sea otra.
- `formatNumber` crea un `Intl.NumberFormat` en cada llamada; en tablas grandes puede ser costoso.
- `format.ts` importa tipos del motor, mezclando formato y dominio.
- No hay tests de formato.

### 5.8 Capa de host Tauri

- `src-tauri/src/main.rs`: entry point; oculta la consola en release con `windows_subsystem = "windows"`.
- `src-tauri/src/lib.rs`: registra los plugins Tauri dialog y fs para gestionar archivos de proyecto.
- `src-tauri/build.rs`: `tauri_build::build()`.
- `src-tauri/Cargo.toml`: Tauri 2.13.1, tauri-build 2.8.1 y plugins dialog 2.8.4/fs 2.7.1.
- `src-tauri/capabilities/default.json`: permisos para zoom, diálogos abrir/guardar/confirmar y lectura/escritura de archivos de proyecto.
- El zoom se controla con `getCurrentWebview().setZoom()`, controles en la barra de menús, `Ctrl +`, `Ctrl -`, `Ctrl 0` y `Ctrl + rueda`; se conserva en `localStorage`.
- `src-tauri/tauri.conf.json`:
  - `productName`: `CALCULATOR COCOMO II.2000`.
  - `version`: `../package.json`.
  - `identifier`: `io.github.carlosmzh.cocomo-calculator`.
  - `frontendDist`: `../dist`.
  - `devUrl`: `http://localhost:4321`.
  - `beforeDevCommand`: `npm run dev`.
  - `beforeBuildCommand`: `npm run build`.
  - Ventana 1280×800, mínima 960×640, redimensionable, no fullscreen.
  - CSP explícita.
  - Bundle MSI/NSIS, iconos, categoría `Utility`.

**CSP:**

```json
{
  "default-src": "'self'",
  "connect-src": "ipc: http://ipc.localhost",
  "img-src": "'self' asset: http://asset.localhost blob: data:",
  "font-src": "'self' asset: http://asset.localhost data:",
  "style-src": "'self' 'unsafe-inline'",
  "object-src": "'none'",
  "base-uri": "'self'"
}
```

La CSP es razonablemente estricta. `style-src 'unsafe-inline'` es necesario por los estilos inline de Svelte/Astro. Además de zoom, Tauri tiene permisos específicos para diálogos y archivos del proyecto; no hay permisos de shell, HTTP ni notificaciones.

### 5.9 Fronteras e imports

Grafo simplificado:

```text
UI (Astro/Svelte)
  ├──► state/project.svelte.ts ──► engine/index.ts ──► engine/*
  ├──► engine (tipos, opciones, etiquetas)
  └──► format.ts ──► engine (tipos)

engine/*
  └──► solo módulos internos y tablas; sin UI, sin estado, sin formato

src-tauri/*
  └──► Tauri y plugins dialog/fs; no conoce el dominio
```

Excepciones y acoplamientos:

- `SizingTab.svelte` importa `UFP_KEYS`, `UFP_WEIGHTS` y `UfpKey` directamente desde `engine/data/ufpTable`, saltando la fachada.
- `AboutDialog.svelte` hardcodea constantes del modelo.
- `ProjectTab.svelte` hardcodea el catálogo de monedas.
- `DriversTab.svelte` conoce el prefijo `costDrivers.` de los warnings.
- `format.ts` importa tipos del engine.
- No hay regla de lint que impida deep imports.

### 5.10 Flujo de datos de extremo a extremo

```mermaid
sequenceDiagram
  actor U as Usuario
  participant C as Componente de tab
  participant S as ProjectStore
  participant E as calculateProject
  participant N as normalizeProjectInput
  participant R as Results / Summary

  U->>C: edita campo (bind:value u onchange)
  C->>S: muta project.* (proxy profundo)
  S->>S: invalida result ($derived)
  S->>E: calculateProject(project)
  E->>N: normaliza copia + warnings
  N-->>E: ProjectInput saneado
  E->>E: sizing → escala → EAF → esfuerzo → fases
  E-->>S: CalculationResult
  S-->>R: result reactivo
  R-->>U: métricas, tablas y advertencias
```

Pasos concretos:

1. `index.astro` renderiza `BaseLayout` → `DesktopShell` → `<CocomoApp client:load />`.
2. `CocomoApp` lee `projectStore` y monta el tab activo.
3. El usuario edita un campo; el componente muta `projectStore.project.*`.
4. Svelte invalida `result` y ejecuta `calculateProject`.
5. El motor normaliza una copia, calcula y devuelve un `CalculationResult`.
6. Los consumidores leen `projectStore.result` y formatean con `format.ts`.
7. La barra de estado muestra el número de warnings; `SummaryPanel` los lista; `DriversTab` filtra los de drivers.
8. El usuario puede abrir o guardar proyectos `.cocomo`; el resultado se regenera al abrir.
9. Los gráficos toman sus datos del resultado calculado en el store.

### 5.11 Decisiones de diseño y patrones

| Decisión | Implementación | Efecto |
|---|---|---|
| Fachada del dominio | `engine/index.ts` | API estable para UI y estado. |
| Estado singleton con runes | `ProjectStore` + `projectStore` | Acceso simple, sin Context API. |
| Resultado derivado | `$derived(calculateProject(...))` | Cálculo en vivo y memoizado. |
| Shell estático + isla | Astro + `client:load` | Carga simple, sin routing. |
| Capacidades explícitas | Plugins dialog/fs y permisos acotados | Guardado local sin backend ni permisos amplios de filesystem. |
| Normalización defensiva | Copia saneada + warnings | Tolera importaciones/entradas imperfectas. |
| Tablas estáticas | `engine/data/*` | Coeficientes centralizados y auditables. |
| Presentacional vs contenedor | `MetricCard`, tablas vs tabs | Componentes simples y reutilizables. |
| Formato centralizado | `format.ts` | Consistencia visual. |
| Configuración declarativa | `tauri.conf.json`, `astro.config.mjs` | Build reproducible. |

### 5.12 Deuda arquitectónica

- Acoplamiento directo de los tabs al estado global; no hay acciones ni setters.
- Lógica de resets duplicada.
- Constantes del modelo hardcodeadas en la UI.
- Deep import del motor desde `SizingTab`.
- `format.ts` mezcla presentación y tipos de dominio.
- No hay guardado automático ni recuperación de sesión; el usuario debe guardar los cambios.
- El formato de proyecto tiene versión, pero no implementa migraciones entre revisiones incompatibles.
- El motor no distingue errores de warnings.
- La validación está repartida entre HTML, componentes, estado y motor.

---

## 6. Diseño funcional del motor

### 6.1 Entradas

| Grupo | Campos |
|---|---|
| Proyecto | `name`, `hoursPerPM`, `laborRatePerHour`, `currency`, `SCED` |
| Tamaño | `sizingMethod`, `newKsloc`, `ufpCounts`, `languageRatio`, `revlPct` |
| Reutilización | `adaptedKsloc`, `dm`, `cm`, `im`, `aa`, `su`, `unfm`, `at` |
| Escala | `PREC`, `FLEX`, `RESL`, `TEAM`, `PMAT` |
| Drivers | `RELY`, `DATA`, `CPLX`, `RUSE`, `DOCU`, `TIME`, `STOR`, `PVOL`, `ACAP`, `PCAP`, `PCON`, `APEX`, `PLEX`, `LTEX`, `TOOL`, `SITE` |

### 6.2 Sizing y reutilización

- **SLOC**: el usuario introduce KSLOC directamente.
- **UFP**: se cuentan cinco tipos de función con tres complejidades; se aplican pesos IFPUG y se multiplica por el ratio del lenguaje.
- **Reutilización**: el código adaptado se pondera por AAF/AAM; la traducción automática se descuenta del tamaño equivalente y se suma como `PM_Auto`.
- **REVL**: incrementa el tamaño efectivo por volatilidad de requisitos.

### 6.3 Escala

Los cinco factores se califican de `VL` a `XH`. `XH` aporta 0 en todos los factores, incluido `PMAT`. La suma se usa para `E`; un `E` mayor implica deseconomías de escala.

### 6.4 Drivers y EAF

- 16 drivers de esfuerzo se multiplican para formar el EAF.
- `SCED` no forma parte del EAF: su multiplicador se aplica al esfuerzo nominal y su porcentaje ajusta el cronograma.
- Cada driver tiene ratings válidos propios; la UI limita las opciones y el motor normaliza entradas inválidas.

### 6.5 Esfuerzo, cronograma, personal y costo

- `PM_NS` es el esfuerzo nominal antes de SCED y traducción automática.
- `PM_Dev` es el esfuerzo total reportado.
- `TDEV` usa `PM_NS` y el porcentaje SCED.
- `FSP` es `PM_Dev / TDEV`.
- Horas y costo se calculan sobre `PM_Dev`.

### 6.6 Fases y WBS

- Cuatro fases IECT con porcentajes de esfuerzo y cronograma.
- Siete actividades WBS con porcentajes que suman 100 % por fase.
- El total de fases supera 100 % de forma intencional; no se renormaliza.

### 6.7 Salidas

`CalculationResult` incluye:

- Tamaños: `sizeKsloc`, `newKsloc`, `equivalentKsloc`, `revlKsloc`, `ufp`, `slocFromUfp`, `adaptedKsloc`.
- Reutilización: `aaf`, `aam`.
- Traducción automática: `autoEffortPM`.
- Exponentes: `exponentE`, `exponentF`.
- EAF y esfuerzos: `eaf`, `nominalEffortPM`, `totalEffortPM`.
- Cronograma y personal: `scheduleMonths`, `averageStaff`.
- Economía: `totalHours`, `totalCost`.
- Detalle: `scaleFactorValues`, `driverMultipliers`, `sced`.
- Distribución: `phases` con actividades.
- Advertencias: `warnings`.

### 6.8 Defaults

Ver sección 5.5.3. Los defaults permiten abrir la aplicación con un proyecto nominal de 10 KSLOC y obtener un resultado inmediato.

### 6.9 Normalización y warnings

Ver sección 5.6.6. Los warnings se muestran en:

- Barra de estado (contador).
- `SummaryPanel` (lista).
- `DriversTab` (solo warnings de drivers).
- `WarningsPanel` cuando se usa explícitamente.

### 6.10 Ejemplo nominal ilustrativo

Proyecto de 10 KSLOC, todos los factores y drivers en `N`, sin reutilización, `REVL=0`, `SCED=N`, 152 h/PM y 50/h:

| Salida | Valor |
|---|---:|
| ΣSF | 18.97 |
| E | 1.0997 |
| F | 0.31794 |
| EAF | 1.00 |
| PM_NS | 36.99 PM |
| PM_Dev | 36.99 PM |
| TDEV | 11.57 meses |
| FSP | 3.20 personas |
| Horas | 5,622 |
| Costo | 281,100 USD |

Este ejemplo es ilustrativo y se deriva de las fórmulas implementadas; no sustituye un vector de prueba formal.

### 6.11 Caso de referencia documentado

`README.md` documenta un caso de contraste con 8.434 KSLOC, PREC/FLEX/RESL/TEAM/PMAT y cuatro drivers ajustados, con resultado aproximado de:

- Esfuerzo: 27.43 PM.
- Cronograma: 10.3 meses.
- Personal promedio: 2.67 personas.

No se re-ejecutó este caso durante la elaboración del informe; se cita como referencia interna del proyecto.

### 6.12 Casos límite

- Tamaño efectivo cero: esfuerzo, cronograma, personal, horas y costo en cero; warning.
- Tamaño menor que 0.001 KSLOC: warning de precisión.
- `AT=100` con tamaño nominal cero: `PM_Auto` se calcula pero se anula por `Size <= 0`.
- `AA` no discreto: se redondea al valor permitido más cercano sin warning.
- `DM=CM=0`: caja negra; `SU·UNFM` se fuerza a 0.
- Ratings inválidos: se normalizan y se advierte.
- `hoursPerPM <= 0`: se usa 152.
- Tarifa negativa: se usa 0.
- Moneda vacía: se usa USD.
- `languageRatio=0`: se obtiene 0 SLOC sin warning.

---

## 7. Ejecución y entorno de desarrollo

### 7.1 Prerequisitos

| Componente | Requisito |
|---|---|
| Sistema operativo | Windows 10/11 para escritorio; cualquier SO con Node para web |
| Node.js | `>=22.23.4` |
| npm | Incluido con Node |
| Rust | Stable, `>=1.92` |
| Toolchain Rust | MSVC en Windows (`stable-x86_64-pc-windows-msvc`) |
| Visual Studio Build Tools | Carga “Desktop development with C++” (MSVC + Windows SDK) |
| WebView2 Runtime | Incluido en Windows moderno; instalable aparte |
| VBScript | Característica opcional necesaria para compilar MSI |
| Git | Opcional para desarrollo; necesario para releases |

### 7.2 Configuración paso a paso

```powershell
# 1. Situarse en el proyecto
cd C:\Users\ASUS\Desktop\Cocomo-Calculator

# 2. Instalar dependencias reproducibles
npm ci
# postinstall ejecuta patch-package y aplica patches/98.css+0.1.21.patch

# 3. Verificar tipos y versiones
npm run check
npm run check:version

# 4. Ejecutar tests
npm test

# 5. Desarrollo web
npm run dev          # http://localhost:4321

# 6. Desarrollo de escritorio
npm run dev:desktop  # tauri dev; beforeDevCommand lanza Astro
```

### 7.3 Comandos

| Comando | Acción |
|---|---|
| `npm ci` | Instalación limpia desde `package-lock.json`. |
| `npm run dev` | Servidor Astro en el puerto 4321. |
| `npm run build` | Build estático en `dist/`. |
| `npm run preview` | Sirve el build de Astro. |
| `npm run check` | Type-check de Astro/Svelte/TS. |
| `npm run check:version` | Valida sincronía de versiones y tag. |
| `npm test` | Vitest en modo run. |
| `npm run test:watch` | Vitest en modo watch. |
| `npm run dev:desktop` | `tauri dev`. |
| `npm run build:desktop` | `tauri build`. |
| `npm run tauri -- <args>` | Passthrough al CLI de Tauri. |
| `npm run postinstall` | `patch-package` (automático). |

### 7.4 Variables de entorno y configuración

- **No hay variables de entorno de aplicación** ni `.env`.
- **CI:** `GITHUB_TOKEN` lo inyecta GitHub; `GITHUB_REF_TYPE` y `GITHUB_REF_NAME` son estándar y los usa `check-version.mjs`.
- **Puerto:** `devUrl` en `tauri.conf.json` debe coincidir con el puerto de Astro (4321 por defecto).
- **CSP:** definida en `tauri.conf.json`.
- **Permisos:** `src-tauri/capabilities/default.json`.
- **Versión:** `package.json` es la fuente; `tauri.conf.json` apunta a él; `Cargo.toml` debe coincidir.
- **Parche:** se aplica en `postinstall`; si falla, reinstalar dependencias.

### 7.5 Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| Falla `patch-package` | `node_modules` corrupto | Eliminar `node_modules` y `npm ci`. |
| Error de linker/MSVC | Build Tools incompletos | Instalar “Desktop development with C++” y Windows SDK. |
| Error al compilar MSI | VBScript deshabilitado | Habilitar VBScript en características opcionales. |
| Ventana en blanco en Tauri | Astro no sirve en 4321 o `dist/` ausente | Verificar puerto y ejecutar `npm run build`. |
| App no abre | WebView2 ausente | Instalar WebView2 Runtime. |
| `check:version` falla | Versiones desincronizadas | Sincronizar `package.json` y `Cargo.toml`. |
| SmartScreen advierte | Instalador sin firma | Verificar origen y usar “Más información → Ejecutar de todas formas”. |

---

## 8. Build y empaquetado

### 8.1 Build web

```powershell
npm run build   # astro build
```

- Astro genera HTML/CSS/JS estático en `dist/`.
- No hay adapter, SSR ni funciones serverless.
- La isla Svelte se hidrata en el cliente.
- El parche de 98.css se aplica antes del build.
- `dist/` está excluido por `.gitignore`.

### 8.2 Build de escritorio

```powershell
npm run build:desktop   # tauri build
```

Secuencia:

1. Tauri ejecuta `beforeBuildCommand`: `npm run build`.
2. Astro genera `dist/`.
3. Cargo compila el crate en release.
4. Tauri empaqueta según `bundle.targets`: MSI y NSIS.
5. Los artefactos quedan en `src-tauri/target/release/`.

### 8.3 Artefactos

| Artefacto | Ruta |
|---|---|
| Ejecutable | `src-tauri/target/release/calculator-cocomo-ii.exe` |
| Instalador MSI | `src-tauri/target/release/bundle/msi/*.msi` |
| Instalador NSIS | `src-tauri/target/release/bundle/nsis/*-setup.exe` |

Nombres documentados de ejemplo:

- `CALCULATOR COCOMO II.2000_0.0.1_x64_en-US.msi`
- `CALCULATOR COCOMO II.2000_0.0.1_x64-setup.exe`

### 8.4 Configuración relevante

| Archivo | Función |
|---|---|
| `tauri.conf.json` | Producto, versión, identifier, ventana, CSP, bundle. |
| `Cargo.toml` | Paquete, edición, versión, dependencias Tauri. |
| `build.rs` | `tauri_build::build()`. |
| `capabilities/default.json` | Permisos de la ventana `main`. |
| `astro.config.mjs` | Integración Svelte; sin adapter. |
| `svelte.config.js` | `vitePreprocess()`. |
| `tsconfig.json` | Strict; incluye `.astro/types.d.ts` y `**/*`; excluye `dist` y `src-tauri/target`. |
| `vitest.config.ts` | Entorno `node`; tests en `tests/**/*.test.ts`. |
| `package.json` | Scripts, engines, dependencias. |

### 8.5 Limitaciones

- Solo Windows (`msi`, `nsis`); no dmg, AppImage ni deb.
- Sin firma de código ni notarización.
- Sin updater.
- Sin checksums.
- Sin verificación de instalación limpia en CI.
- CI no compila Rust/Tauri en PRs.
- No hay guardado automático ni recuperación de sesión.
- El bundle no incluye WebView2 fijo; depende del runtime del sistema o del bootstrapper.

### 8.6 Multiplataforma

`PLAN_BINARIO_MULTIPLATAFORMA.md` documenta el objetivo futuro de añadir macOS y Linux:

- Linux: `ubuntu-latest`, dependencias del sistema para Tauri, AppImage/deb.
- macOS: `macos-latest`, dmg, posibles requisitos de firma/notarización.
- Iconos, identidad y pruebas por plataforma.
- Ajustes de workflow y versionado.

En el estado actual, solo Windows está configurado.

---

## 9. CI/CD, versionado y releases

### 9.1 Estado del repositorio

- Checkout analizado: rama `bin`, versión `0.0.1`.
- El informe compara los cambios de esta rama con `main`; la CI de push sigue configurada para ejecutarse en `main`.
- `README.md` declara el repositorio `https://github.com/Carlosmzh/Cocomo-Calculator`.
- `Cargo.toml` declara el mismo repositorio.

### 9.2 CI — `.github/workflows/ci.yml`

**Triggers:**

- `pull_request` (cualquier rama).
- `push` a `main`.

**Permisos:** `contents: read`.

**Job `web`:**

- Runner: `ubuntu-latest`.
- Pasos:
  1. `actions/checkout@v7`.
  2. `actions/setup-node@v7` con Node 24 y caché npm.
  3. `npm ci`.
  4. `npm run check`.
  5. `npm run check:version`.
  6. `npm test`.
  7. `npm run build`.

**Cobertura del CI:**

- No compila Rust/Tauri.
- No ejecuta lint ni auditoría.
- No sube artefactos.
- No usa matriz.
- No tiene `workflow_dispatch`.

### 9.3 Release — `.github/workflows/release-desktop.yml`

**Trigger:** solo `push` de tags `v*`.

**Permisos:** `contents: write`.

**Job `windows`:**

- Runner: `windows-latest`.
- Pasos:
  1. Checkout.
  2. Node 24 con caché npm.
  3. Rust stable (`dtolnay/rust-toolchain@stable`).
  4. Caché Rust (`swatinem/rust-cache@v2`, workspace `src-tauri -> target`).
  5. `npm ci`.
  6. `npm run check`.
  7. `npm run check:version`.
  8. `npm test`.
  9. `tauri-apps/tauri-action@v1`:
     - `GITHUB_TOKEN: secrets.GITHUB_TOKEN`.
     - `tagName: github.ref_name`.
     - `releaseName: "CALCULATOR COCOMO II.2000 <tag>"`.
     - `releaseBody` con instrucciones de descarga.
     - `releaseDraft: false`.
     - `prerelease: false`.
     - `args: --bundles msi,nsis`.

**Consecuencia:** al empujar un tag válido, la release se publica inmediatamente con los instaladores adjuntos. No hay draft, gate de instalación ni aprobación manual.

### 9.4 Versionado

- **SemVer** (`MAJOR.MINOR.PATCH`) y **Keep a Changelog**.
- Versión actual: `0.0.1`.
- Fuente de versión: `package.json`.
- `tauri.conf.json` usa `"version": "../package.json"`.
- `Cargo.toml` debe mantener la misma versión.
- `package-lock.json` también refleja `0.0.1`.
- `CHANGELOG.md` solo tiene `[Unreleased]`; no hay sección de versión publicada.

`scripts/check-version.mjs` valida:

1. `tauri.conf.json.version === "../package.json"`.
2. `package.json.version === Cargo.toml [package].version`.
3. Si `GITHUB_REF_TYPE=tag`, el tag debe ser `v<versión>`.

Se ejecuta en CI, en release y manualmente.

### 9.5 Proceso exacto de release

```powershell
# 1. Partir de main actualizado y verde
git switch main
git pull

# 2. Bump de versión sin crear tag
npm version 0.1.0 --no-git-tag-version

# 3. Editar src-tauri/Cargo.toml → version = "0.1.0"
# 4. Verificar sincronía
npm run check:version

# 5. Actualizar CHANGELOG.md
#    Mover [Unreleased] a [0.1.0] - YYYY-MM-DD

# 6. Commit y push
git add package.json package-lock.json src-tauri/Cargo.toml CHANGELOG.md
git commit -m "chore(release): v0.1.0"
git push origin main

# 7. Crear y empujar tag anotado
git tag -a v0.1.0 -m "CALCULATOR COCOMO II.2000 v0.1.0"
git push origin v0.1.0

# 8. Verificar release y assets
gh release view v0.1.0 --json assets,isDraft,isPrerelease
gh release download v0.1.0
```

Si el tag no coincide con la versión, `check:version` falla antes de compilar y no se publica nada.

### 9.6 Publicación manual (fallback)

```powershell
npm ci
npm run build:desktop
gh release create v0.1.0 `
  "src-tauri/target/release/bundle/msi/*.msi" `
  "src-tauri/target/release/bundle/nsis/*-setup.exe" `
  --title "CALCULATOR COCOMO II.2000 v0.1.0" `
  --notes-file CHANGELOG.md
```

Esta vía no ejecuta `check:version` ni `tauri-action`; úsala solo si el workflow falla.

### 9.7 Flujo de ramas recomendado

Para operar el pipeline tal como está diseñado:

- `main` protegida: PR obligatorio, checks requeridos (`check`, `check:version`, `test`, `build`), sin force-push ni borrado.
- Ramas cortas: `feat/*`, `fix/*`, `chore/*`, `docs/*`.
- Tags `vX.Y.Z` solo desde `main` y solo cuando `check:version` pase.
- Opcional: `release/*` para estabilizar y `hotfix/*` desde el tag anterior.
- Permitir bypass de administrador si hay un único mantenedor.

### 9.8 Dependabot y comunidad

- Dependabot semanal:
  - npm, directorio `/`, agrupado (`*`).
  - GitHub Actions, directorio `/`.
  - No configura Cargo.
- Plantilla de PR con checklist de `check`, `check:version`, `test`, `build`.
- Plantillas de issue para bug y feature.
- `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `LICENSE`.

### 9.9 Seguridad

Fortalezas:

- CSP explícita.
- Permisos Tauri mínimos (`core:default` y permiso específico para el zoom del WebView).
- Sin secretos en el repositorio.
- Sin backend ni red en runtime.
- `GITHUB_TOKEN` con permisos limitados por workflow.
- Dependabot para npm y Actions.

Debilidades:

- Instaladores sin firma ni notarización.
- Sin updater firmado.
- Sin checksums publicados.
- Acciones fijadas por tag, no por SHA.
- Sin auditoría `npm audit` en CI.
- Sin SAST ni análisis de dependencias más allá de Dependabot.
- Sin protección de rama configurada en el repositorio.
- `releaseDraft: false` publica de inmediato.

### 9.10 Riesgos del release

- Un tag mal creado puede publicar una versión no probada.
- No hay gate de instalación limpia.
- No hay rollback automatizado.
- No hay checksums para verificar descargas.
- La release es inmutable solo si se configura; GitHub permite editar assets.
- SmartScreen puede reducir la confianza del usuario.

---

## 10. Infraestructura actual

### 10.1 Inventario

| Componente | Implementación actual | Estado |
|---|---|---|
| Desarrollo local | Windows + Node + Rust + WebView2 | Operativo |
| Build web | Astro estático en `dist/` | Operativo |
| Build escritorio | Tauri + Cargo + MSI/NSIS | Operativo en Windows |
| CI | GitHub Actions `ubuntu-latest` | Operativo |
| Release | GitHub Actions `windows-latest` + GitHub Releases | Operativo por tag |
| Backend | Ninguno | No aplica |
| Base de datos | Ninguna | No aplica |
| Persistencia | Archivos locales `.cocomo` | Guardado manual; sin autosave |
| Autenticación | Ninguna | No aplica |
| Red en runtime | Ninguna | Por diseño |
| Telemetría | Ninguna | Ausente |
| Logs | No estructurados | Ausente |
| CDN / hosting web | No configurado | No definido |
| Firma de código | No configurada | Ausente |
| Updater | No configurado | Ausente |
| Checksums | No publicados | Ausente |
| Secretos | `GITHUB_TOKEN` automático | Mínimo |
| Protección de ramas | No verificable | No configurada en el checkout |
| Retención de artefactos | No configurada explícitamente | Por defecto de GitHub |
| Observabilidad | Ninguna | Ausente |
| Backup / DR | No aplica (sin datos de proyecto persistidos) | No aplica |

### 10.2 Matriz de entornos

| Entorno | SO | Node | Rust | WebView2 | Propósito |
|---|---|---|---|---|---|
| Desarrollo web | Windows/Linux/macOS | ≥22.23.4 | No | No | Astro dev server |
| Desarrollo escritorio | Windows | ≥22.23.4 | ≥1.92 | Sí | `tauri dev` |
| CI web | Ubuntu | 24 | No | No | Checks y build |
| CI release | Windows | 24 | Stable | Sí | MSI/NSIS y release |
| Usuario escritorio | Windows 10/11 | No | No | Sí | App instalada |
| Usuario web | Navegador moderno | No | No | No | Sitio estático |

### 10.3 Flujo de artefactos

```mermaid
flowchart LR
  Dev["Código fuente"] --> PR["Pull request"]
  PR --> CI["CI web\ncheck · version · test · build"]
  CI --> Main["main"]
  Main --> Tag["Tag vX.Y.Z"]
  Tag --> Rel["Release Desktop\nWindows runner"]
  Rel --> Dist["dist/ + compilación Rust"]
  Dist --> MSI["MSI"]
  Dist --> NSIS["NSIS"]
  MSI --> GH["GitHub Release"]
  NSIS --> GH
```

### 10.4 Capacidad y escalabilidad

- El cálculo es local y de complejidad constante; no hay cuellos de botella de servidor.
- El estado vive en memoria; el tamaño del proyecto es pequeño y no requiere paginación.
- La app es single-user y single-project.
- La infraestructura de CI es GitHub-hosted; no hay runners autohospedados.
- El costo operativo se limita a minutos de Actions y almacenamiento de releases.

### 10.5 Observabilidad

No hay:

- Logs estructurados.
- Métricas.
- Trazas.
- Crash reporting.
- Analytics de uso.
- Health checks.

La única señal es la barra de estado y los warnings en la UI.

### 10.6 Backup y recuperación

Los proyectos solo se conservan en los archivos `.cocomo` que guarda el usuario; no hay copia automática ni recuperación de sesión. Los artefactos de release viven en GitHub Releases; el código fuente, en el repositorio. No hay política de backup documentada.

### 10.7 Costos

No hay costos de servidores ni bases de datos. Los costos potenciales son:

- Minutos de GitHub Actions (especialmente `windows-latest`).
- Almacenamiento y ancho de banda de GitHub Releases.
- Certificado de firma de código, si se adopta.
- Distribución web, si se publica fuera de GitHub Pages.

---

## 11. Calidad y pruebas

### 11.1 Pruebas existentes

| Archivo | Tipo | Cobertura |
|---|---|---|
| `tests/engine/defaults-validation.test.ts` | Unitario | Defaults, getters, normalización, interacciones, NaN/rangos. |
| `tests/engine/effort.test.ts` | Unitario | Esfuerzo nominal, caso 8.434, SCED VL, tamaño 0/tiny, PM_Auto. |
| `tests/engine/phases.test.ts` | Unitario | Fases 118 %/125 %, WBS, costos. |
| `tests/engine/sizing.test.ts` | Unitario | UFP, ratios, AAF 50/50.01, caja negra, AT. |
| `tests/project-package.test.ts` | Unitario | Creación/lectura, MIME, compatibilidad e integridad del paquete. |
| `tests/result-charts.test.ts` | Unitario | Datos derivados de fases, personal y actividades para gráficos. |

La ejecución de `npm test` en la rama `bin` pasó: 6 archivos y 24 pruebas.

### 11.2 Type checking

- `npm run check` ejecuta `astro check`.
- `tsconfig.json` extiende `astro/tsconfigs/strict`.
- Incluye `.astro/types.d.ts` y `**/*`; excluye `dist` y `src-tauri/target`.
- No hay `paths` ni aliases.

### 11.3 Lint, formato y auditoría

No configurados:

- ESLint.
- Prettier.
- Stylelint.
- `npm audit` en CI.
- Análisis de dependencias más allá de Dependabot.
- SAST.

### 11.4 Cobertura

No hay configuración de cobertura ni umbrales. Los tests cubren el motor, paquetes de proyecto y proyección de gráficos, pero no:

- `ProjectStore`.
- `format.ts`.
- Interacción de guardado/apertura de extremo a extremo.
- Componentes Svelte.
- Flujo end-to-end.
- Build Tauri.

### 11.5 Deuda de pruebas

- Faltan SCED `L`, `H`, `VH`.
- Falta `revlPct > 0`.
- Falta UFP en modo SLOC.
- Falta normalización de `AA`.
- Faltan horas y tarifa personalizadas.
- Falta `normalizeProjectInput` directo.
- Falta `getScedSchedulePct`.
- Faltan tests de moneda.
- Faltan tests de `PM_Auto` con tamaño 0.
- Faltan tests de IM/REVL > 100.
- No hay tests de UI ni de accesibilidad.

---

## 12. Riesgos y deuda técnica

| ID | Área | Severidad | Descripción | Impacto | Mitigación sugerida |
|---|---|---|---|---|---|
| R1 | Estado | Media | No hay autosave ni recuperación de sesión; el archivo `.cocomo` requiere guardado explícito. | Los cambios no guardados se pierden al cerrar. | Mantener avisos de cambios pendientes; valorar recuperación automática. |
| R2 | Motor | Alta | `AA` se redondea en silencio. | Resultados importados cambian sin trazabilidad. | Warning con valor original y elegido. |
| R3 | Motor | Alta | `PM_Auto` se anula si `Size <= 0`. | Proyecto solo de traducción automática reporta esfuerzo 0. | Sumar `PM_Auto` y definir TDEV con la especificación. |
| R4 | Motor | Media | `IM` y `REVL` se limitan a 0–100. | Divergencia con la especificación. | Aceptar >100 o documentar el límite. |
| R5 | Motor | Media | `CalculationResult` no incluye `currency`. | La UI no puede mostrar la moneda desde el contrato. | Añadir `currency` al resultado. |
| R6 | Motor | Media | Solo se emiten warnings; nunca errores. | No se distingue dato inválido de resultado válido con salvedad. | Usar `error` para datos no confiables. |
| R7 | Motor | Media | `blackBoxReuse` no se usa; `getScedSchedulePct` es código muerto. | Deuda y confusión. | Exponer o eliminar. |
| R8 | Motor | Media | UFP no exige enteros; `languageRatio=0` da 0 SLOC sin warning. | Entradas inválidas silenciosas. | Validar enteros y ratio >0. |
| R9 | UI | Media | Constantes del modelo hardcodeadas en `AboutDialog`. | Divergencia con el motor. | Importar constantes. |
| R10 | UI | Media | `SizingTab` hace deep import de `ufpTable`. | Salta la fachada y acopla a datos internos. | Exportar desde el barrel. |
| R11 | UI | Media | “Personalizado” en lenguaje es no-op. | UX inconsistente. | Implementar ratio editable o eliminar la opción. |
| R12 | UI | Media | Catálogo de monedas hardcodeado (6). | Moneda importada no aparece en el select. | Catálogo centralizado y validación. |
| R13 | UI | Baja | Gráficos sin pruebas de renderizado de componentes ni accesibilidad automatizada. | Errores visuales podrían escapar a las pruebas unitarias de datos. | Añadir pruebas de UI si se incorpora infraestructura de componentes. |
| R14 | UI | Baja | `global.css` monolítico (1152 líneas) con clases muertas. | Mantenimiento difícil. | Dividir por capas y limpiar. |
| R15 | UI | Baja | Accesibilidad con gaps menores. | Experiencia con teclado/lector de pantalla. | Revisión a11y y tests. |
| R16 | Estado | Media | Componentes mutan estado anidado sin setters. | Acoplamiento y validación dispersa. | Acciones de dominio en el store. |
| R17 | Estado | Baja | Resets duplicados. | Divergencia de comportamiento. | Centralizar en el store. |
| R18 | DevOps | Alta | Instaladores sin firma. | SmartScreen y desconfianza. | Certificado de firma. |
| R19 | DevOps | Alta | Sin updater. | Actualizaciones manuales. | Updater firmado con endpoint. |
| R20 | DevOps | Alta | Release inmediata sin gate de instalación. | Publicación de builds no probados. | Draft + smoke test. |
| R21 | DevOps | Media | CI no compila Rust/Tauri. | Errores de escritorio detectados tarde. | Job Rust en CI. |
| R22 | DevOps | Media | Sin checksums ni verificación de assets. | Descargas no verificables. | Generar `SHA256SUMS.txt`. |
| R23 | DevOps | Media | Versión duplicada manualmente. | Riesgo de desincronización. | Script de bump único. |
| R24 | DevOps | Media | Sin Dependabot para Cargo. | Dependencias Rust desactualizadas. | Añadir ecosistema `cargo`. |
| R25 | DevOps | Media | Sin lint/auditoría en CI. | Calidad y seguridad variables. | ESLint/Prettier/audit. |
| R26 | DevOps | Media | Solo Windows. | Cobertura de plataformas limitada. | Plan multiplataforma. |
| R27 | DevOps | Baja | Sin `workflow_dispatch`. | No se puede relanzar un release manualmente. | Añadir trigger manual. |
| R28 | DevOps | Baja | Acciones fijadas por tag, no por SHA. | Riesgo de supply chain. | Fijar por SHA. |
| R29 | Docs | Media | Especificación más amplia que la implementación. | Expectativas incorrectas. | ADR de alcance. |
| R30 | Docs | Baja | La documentación debe reflejar las nuevas funciones de proyectos y gráficos en todas las ramas. | Diferencias entre README e informe técnico. | Mantener el informe alineado con el código de cada rama. |
| R31 | Motor | Baja | Fases suman 118 %/125 % sin renormalizar. | Puede confundir; está documentado. | Mantener y explicar en UI. |
| R32 | Infra | Baja | Sin telemetría/logs. | Diagnóstico limitado. | Logs opt-in y crash reporting. |

---

## 13. Roadmap recomendado

| Fase | Prioridad | Objetivo | Alcance | Esfuerzo |
|---|---|---|---|---|
| 0. Fundaciones | P0 | Versionar y proteger el repositorio. | `git init`, remoto, `main` protegida, release base `v0.0.1`, runbook. | S |
| 1. Corrección del motor | P0 | Evitar resultados silenciosamente incorrectos. | Severidades, warning de AA, IM/REVL >100, UFP enteros, ratio 0, `PM_Auto`, `currency`, limpieza. | M |
| 2. CI/CD confiable | P0 | Validar frontend y escritorio. | Job Rust (`fmt`, `clippy`, `test`), lint/format, auditoría, `workflow_dispatch`, Dependabot Cargo, release `v0.1.0`. | M |
| 3. Persistencia | P1 | Reducir pérdida de cambios. | Autosave/recuperación opcionales y evolución del esquema `.cocomo`; el guardado e importación manual ya están implementados. | M |
| 4. Consistencia UI | P1 | Eliminar duplicaciones y no-ops. | `AboutDialog` sin constantes, barrel único, “Personalizado” real, catálogo de monedas y warnings con severidad. | M |
| 5. Release hardening | P1 | Releases verificables. | Checksums, notas desde CHANGELOG, gate MSI/NSIS, decisión de firma/updater, `v0.3.0`. | M/L |
| 6. Cobertura | P2 | Red de seguridad. | Tests faltantes del engine, store, persistencia, formato y smoke tests de UI; umbrales. | M |
| 7. Deuda UI | P2 | Mantenibilidad y accesibilidad. | Dividir CSS, revisar accesibilidad y añadir pruebas de interfaz. | M/L |
| 8. Alcance COCOMO II | P2 | Alinear producto y especificación. | ADR; PMAT por KPA/interpolación, Early Design, multimódulo, mantenimiento, cascada. | L/XL |

### Definition of Done transversal

Cada release debe cumplir:

```powershell
npm ci
npm run check
npm run check:version
npm test
npm run build
```

Además:

- CI requerido en verde.
- Sin secretos en el repositorio.
- `CHANGELOG.md` actualizado.
- Versión sincronizada entre `package.json` y `src-tauri/Cargo.toml`.
- Tag `vX.Y.Z` correcto.
- Assets MSI/NSIS verificados.
- Instalación limpia probada en Windows.

---

## 14. Apéndices

### Apéndice A — Inventario de archivos por capa

| Archivo | Rol |
|---|---|
| `src/pages/index.astro` | Página única; monta layout, shell e isla. |
| `src/layouts/BaseLayout.astro` | HTML base, imports de estilos, slot. |
| `src/components/DesktopShell.astro` | Escritorio, ventana, taskbar, reloj. |
| `src/components/islands/CocomoApp.svelte` | Raíz interactiva; tabs, resumen, estado de diálogo. |
| `src/components/ui/MenuBar.svelte` | Menús y acciones globales. |
| `src/components/ui/TabBar.svelte` | Navegación por pestañas. |
| `src/components/ui/AboutDialog.svelte` | Diálogo “Acerca de”. |
| `src/components/ui/Section.svelte` | Contenedor de sección. |
| `src/components/ui/NumberField.svelte` | Campo numérico. |
| `src/components/ui/RangeField.svelte` | Slider. |
| `src/components/ui/SelectField.svelte` | Select. |
| `src/components/ui/SummaryPanel.svelte` | KPIs y warnings laterales. |
| `src/components/ui/WarningsPanel.svelte` | Lista de warnings. |
| `src/components/tabs/ProjectTab.svelte` | Datos del proyecto, economía, SCED. |
| `src/components/tabs/SizingTab.svelte` | Tamaño SLOC/UFP, lenguaje, REVL. |
| `src/components/tabs/ReuseTab.svelte` | Reutilización y adaptación. |
| `src/components/tabs/ScaleTab.svelte` | Factores de escala. |
| `src/components/tabs/DriversTab.svelte` | Multiplicadores de esfuerzo. |
| `src/components/tabs/ResultsTab.svelte` | Resultados y memoria de cálculo. |
| `src/components/results/MetricCard.svelte` | Tarjeta de métrica. |
| `src/components/results/PhaseTable.svelte` | Tabla de fases. |
| `src/components/results/WbsTable.svelte` | Matriz WBS. |
| `src/components/results/ChartsPanel.svelte` | Gráficos de resultados. |
| `src/lib/project-package.ts` | Lectura, escritura y validación de proyectos `.cocomo`. |
| `src/lib/result-charts.ts` | Conversión del resultado calculado en datos para gráficos. |
| `src/lib/state/project.svelte.ts` | Store singleton, proyecto, notas y estado de guardado. |
| `src/lib/format.ts` | Formato y etiquetas. |
| `src/lib/engine/index.ts` | Fachada y `calculateProject`. |
| `src/lib/engine/types.ts` | Contratos. |
| `src/lib/engine/constants.ts` | Coeficientes y defaults. |
| `src/lib/engine/validate.ts` | Normalización y warnings. |
| `src/lib/engine/sizing.ts` | Sizing y reutilización. |
| `src/lib/engine/scale.ts` | Exponentes. |
| `src/lib/engine/effort.ts` | Esfuerzo y cronograma. |
| `src/lib/engine/phases.ts` | Fases y WBS. |
| `src/lib/engine/data/emTable.ts` | Drivers y SCED. |
| `src/lib/engine/data/sfTable.ts` | Factores de escala. |
| `src/lib/engine/data/ufpTable.ts` | Pesos UFP. |
| `src/lib/engine/data/languageRatios.ts` | Ratios de lenguaje. |
| `src/lib/engine/data/phaseTable.ts` | Fases y actividades. |
| `src-tauri/src/main.rs` | Entry point. |
| `src-tauri/src/lib.rs` | Builder Tauri. |
| `src-tauri/build.rs` | Build script. |
| `src-tauri/tauri.conf.json` | Configuración de app y bundle. |
| `src-tauri/Cargo.toml` | Crate y dependencias. |
| `src-tauri/capabilities/default.json` | Permisos. |
| `scripts/check-version.mjs` | Validación de versiones. |
| `.github/workflows/ci.yml` | CI. |
| `.github/workflows/release-desktop.yml` | Release Windows. |
| `tests/engine/*.test.ts` | Tests del motor. |
| `tests/project-package.test.ts` | Tests del formato `.cocomo`. |
| `tests/result-charts.test.ts` | Tests de los datos de gráficos. |

### Apéndice B — Chuleta de comandos

```powershell
# Instalación
npm ci

# Desarrollo web
npm run dev

# Desarrollo escritorio
npm run dev:desktop

# Calidad
npm run check
npm run check:version
npm test
npm run test:watch

# Build web
npm run build
npm run preview

# Build escritorio
npm run build:desktop

# Tauri passthrough
npm run tauri -- <args>

# Release (ejemplo)
npm version 0.1.0 --no-git-tag-version
# editar src-tauri/Cargo.toml
npm run check:version
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
gh release view v0.1.0 --json assets
```

### Apéndice C — Glosario

| Término | Significado |
|---|---|
| **COCOMO II** | Constructive Cost Model II, modelo de estimación de esfuerzo. |
| **Post-Architecture** | Perfil de COCOMO II usado tras definir la arquitectura. |
| **KSLOC** | Miles de líneas lógicas de código fuente. |
| **SLOC** | Líneas lógicas de código fuente. |
| **UFP** | Unadjusted Function Points, puntos de función no ajustados. |
| **PM** | Persona-mes. |
| **E** | Exponente de escala. |
| **F** | Exponente de cronograma. |
| **SF** | Scale Factor, factor de escala. |
| **EM** | Effort Multiplier, multiplicador de esfuerzo. |
| **EAF** | Effort Adjustment Factor, producto de los 16 EM. |
| **SCED** | Required Development Schedule, multiplicador de cronograma. |
| **AAF** | Adaptation Adjustment Factor. |
| **AAM** | Adaptation Adjustment Multiplier. |
| **AT** | Porcentaje de traducción automática. |
| **REVL** | Requirements Volatility. |
| **TDEV** | Time to Develop, cronograma. |
| **FSP** | Full-Time Equivalent Staff, personal promedio. |
| **IECT** | Inception, Elaboration, Construction, Transition. |
| **WBS** | Work Breakdown Structure. |
| **Tauri** | Framework de apps de escritorio con webview y backend Rust. |
| **WebView2** | Runtime de Microsoft Edge usado por Tauri en Windows. |
| **MSI** | Windows Installer. |
| **NSIS** | Nullsoft Scriptable Install System. |
| **CSP** | Content Security Policy. |
| **SemVer** | Semantic Versioning. |

### Apéndice D — Referencias internas

| Documento | Contenido |
|---|---|
| `README.md` | Descripción, alcance, fórmulas, uso, caso de referencia. |
| `especificacion-tecnica-cocomo2.md` | Especificación matemática completa del modelo. |
| `docs/BUILDING.md` | Requisitos, comandos, versionado y troubleshooting. |
| `PLAN_BINARIO_MULTIPLATAFORMA.md` | Plan de evolución a macOS/Linux. |
| `CHANGELOG.md` | Historial de cambios. |
| `CONTRIBUTING.md` | Flujo de contribución y comandos obligatorios. |
| `SECURITY.md` | Reporte de vulnerabilidades. |
| `CODE_OF_CONDUCT.md` | Normas de conducta. |
| `.github/PULL_REQUEST_TEMPLATE.md` | Checklist de PR. |
| `.github/ISSUE_TEMPLATE/*` | Plantillas de issue. |

### Apéndice E — Checklist de verificación

**Código y tipos**

- [ ] `npm ci` sin errores.
- [ ] `npm run check` sin errores.
- [ ] `npm run check:version` sin errores.
- [ ] `npm test` en verde.
- [ ] `npm run build` genera `dist/`.

**Escritorio**

- [ ] `npm run dev:desktop` abre la ventana.
- [ ] `npm run build:desktop` genera MSI y NSIS.
- [ ] La app funciona sin conexión tras instalar.
- [ ] WebView2 está presente en la máquina de prueba.

**Release**

- [ ] Versión sincronizada en `package.json` y `Cargo.toml`.
- [ ] Tag `vX.Y.Z` coincide con la versión.
- [ ] CHANGELOG actualizado.
- [ ] Release publicada con MSI y NSIS.
- [ ] Instalación limpia probada en Windows.
- [ ] SmartScreen documentado.

**Seguridad**

- [ ] Sin secretos en el repositorio.
- [ ] CSP vigente.
- [ ] Permisos Tauri mínimos.
- [ ] Dependencias revisadas.

### Apéndice F — Limitaciones del informe

- Se ejecutó `npm test`; no se ejecutaron `npm run check`, `npm run build` ni `npm run build:desktop`.
- No se verificó el comportamiento real de la UI en un navegador o en WebView2.
- La comparación de historial se hizo sobre el checkout local de `bin` frente a `main`; no se verificó la configuración remota de GitHub.
- Las versiones de dependencias se tomaron de `package.json` y `package-lock.json`; pueden existir diferencias con el entorno local.
- Los resultados numéricos de ejemplo se derivan de las fórmulas del código, no de una ejecución del motor.
- Las referencias a la especificación técnica se basan en `README.md` y `especificacion-tecnica-cocomo2.md`; no se validó cada ecuación contra una fuente externa.
- La actualización modifica únicamente este informe; no se cambió código ni configuración.

---

**Fin del informe.**
