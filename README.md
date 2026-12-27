# CALCULATOR COCOMO II.2000

[![CI](https://github.com/Carlosmzh/Cocomo-Calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/Carlosmzh/Cocomo-Calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Descargar y ejecutar

La aplicación de escritorio para Windows se publica en
[GitHub Releases](https://github.com/Carlosmzh/Cocomo-Calculator/releases/latest).
Descarga el instalador `.exe` (NSIS) o `.msi`. Si todavía no hay una release,
puedes obtener el código desde **Code → Download ZIP** o clonando el
repositorio; las instrucciones para compilar están en
[docs/BUILDING.md](docs/BUILDING.md).

Los instaladores todavía no están firmados. Si Windows muestra una advertencia
de SmartScreen, verifica que descargaste el archivo desde esta página oficial
de Releases antes de elegir **Más información → Ejecutar de todas formas**.
La aplicación funciona sin conexión una vez instalada; instalar WebView2 puede
requerir conexión si el runtime no está presente. WebView2 también se puede
instalar desde el [sitio oficial de Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

Para contribuir o ejecutar la versión web, consulta [Desarrollo](#desarrollo)
y [CONTRIBUTING.md](CONTRIBUTING.md).

Aplicación web de estimación de esfuerzo, duración, personal y costo basada en
COCOMO II.2000, modelo Post-Architecture. La interfaz permite configurar el
tamaño, la reutilización, los factores de escala y los generadores de costo; el
resultado se recalcula al cambiar las entradas.

El motor implementa las ecuaciones y tablas descritas en este documento. Es una
herramienta de apoyo para estimar y comparar escenarios, no una garantía del
costo o la duración reales de un proyecto. La calidad de la estimación depende
de la calidad de las entradas y de la calibración local del modelo.

## Alcance del modelo

Esta versión calcula **un proyecto** con el modelo **Post-Architecture** de
COCOMO II.2000. Incluye:

- Tamaño por KSLOC o por puntos de función no ajustados (UFP) convertidos a
  SLOC.
- Reutilización y adaptación de software, traducción automática y volatilidad
  de requerimientos.
- Los cinco factores de escala y los 16 multiplicadores de esfuerzo de
  Post-Architecture.
- El multiplicador SCED, que ajusta el esfuerzo y el cronograma por separado
  del EAF.
- Esfuerzo, cronograma, personal promedio, horas, costo y distribuciones por
  fases y actividades.
- Importación y exportación local de proyectos `.cocomo`; al abrirlos, el
  resultado se recalcula desde las entradas guardadas.
- Gráficos de esfuerzo y cronograma por fase, esfuerzo por actividad y personal
  promedio por fase.
- Generación local de informes PDF con variables, porcentajes, fórmulas,
  resultados, advertencias, notas y los gráficos de la aplicación.

No implementa los perfiles Early Design o Applications Composition, estimación
de mantenimiento, agregación de varios módulos con perfiles de drivers
independientes ni distribución de cascada. El desglose de fases es la
distribución IECT indicada en este documento.

### Proyectos portables y gráficos

Los proyectos se guardan como archivos `.cocomo`, que son archivos ZIP con el
tipo MIME `application/vnd.cocomo-calculator.project+zip`. Incluyen un
`manifest.json` versionado con metadatos y SHA-256 de los archivos de contenido,
un `project.json` con las entradas del modelo y, si hay notas, un `notes.md`.
No guardan resultados autoritativos: al importar, la aplicación valida el
paquete y vuelve a calcular a partir de `project.json`. La aplicación no
recupera automáticamente el último proyecto al iniciar.

Los gráficos presentan el esfuerzo por fase, los meses por fase, el personal
promedio por fase y el esfuerzo de actividades desglosado por fase. Los
porcentajes IECT se muestran tal como los calcula el modelo: suman 118 % del
esfuerzo y 125 % del cronograma, por lo que no se representan como un pastel ni
se normalizan. El personal es un promedio por fase, no un perfil mensual
Rayleigh; tampoco son gráficos de sensibilidad ni de probabilidad.

### Informe PDF

Desde **Archivo → Exportar informe PDF** se genera un informe local mediante
Typst integrado en la aplicación de escritorio. No requiere conexión a internet
ni instalar un compilador externo. El documento incluye las entradas del
proyecto y sus calificaciones, los porcentajes y valores usados, la memoria de
cálculo con fórmulas, los resultados centrales, las distribuciones por fase y
actividad, las advertencias y las notas del proyecto. También incorpora los
cuatro gráficos: esfuerzo por fase, duración por fase, personal promedio por
fase y esfuerzo por actividad/fase.

El personal mostrado es el promedio calculado por fase, no un perfil mensual
Rayleigh. El informe no genera análisis de sensibilidad, mantenimiento ni
probabilidades. El PDF es una instantánea para consulta; para modificar las
entradas, guarda o importa el proyecto `.cocomo`.

## Cómo funciona la estimación

Las cantidades de tamaño se expresan en **KSLOC**, es decir, miles de líneas
lógicas de código fuente. El esfuerzo se expresa en **persona-mes (PM)** y el
cronograma en meses calendario.

### 1. Tamaño del software

Se puede introducir el tamaño nuevo directamente en KSLOC o estimarlo mediante
UFP.

Para UFP se cuentan cinco tipos de funciones con complejidad baja, media
(Average) o alta:

| Tipo | Bajo | Medio | Alto |
| --- | ---: | ---: | ---: |
| Archivo lógico interno (ILF) | 7 | 10 | 15 |
| Archivo de interfaz externa (EIF) | 5 | 7 | 10 |
| Entrada externa (EI) | 3 | 4 | 6 |
| Salida externa (EO) | 4 | 5 | 7 |
| Consulta externa (EQ) | 3 | 4 | 6 |

El total se convierte a líneas de código usando el ratio del lenguaje:

```text
UFP = suma de (conteo por tipo y complejidad × peso correspondiente)
SLOC = UFP × ratio SLOC/UFP
New_KSLOC = SLOC / 1000
```

La aplicación proporciona ratios para varios lenguajes y usa Java
(53 SLOC/UFP) como valor inicial.

### 2. Reutilización y tamaño efectivo

El código adaptado se pondera por su esfuerzo de adaptación. Primero se calcula
el factor de adaptación:

```text
AAF = 0.4 × DM + 0.3 × CM + 0.3 × IM
```

`DM`, `CM` e `IM` representan, respectivamente, porcentajes de diseño
modificado, código modificado e integración/pruebas. El modificador de
adaptación es:

```text
si AAF ≤ 50: AAM = [AA + AAF × (1 + 0.02 × SU × UNFM)] / 100
si AAF > 50: AAM = [AA + AAF + SU × UNFM] / 100
```

`AA` representa el esfuerzo de evaluación y asimilación; `SU`, la dificultad
de comprensión; y `UNFM`, la falta de familiaridad del equipo. Si `DM = 0` y
`CM = 0`, el motor trata el caso como reutilización de caja negra y anula el
término `SU × UNFM`.

El tamaño equivalente reutilizado y el esfuerzo de traducción automática son:

```text
Equivalent_KSLOC = Adapted_KSLOC × (1 − AT / 100) × AAM
PM_Auto = Adapted_KSLOC × 1000 × (AT / 100) / ATPROD
```

`AT` es el porcentaje traducido automáticamente y `ATPROD` vale 2400 SLOC/PM.
La volatilidad de requerimientos agrega trabajo descartado al tamaño:

```text
Size = (New_KSLOC + Equivalent_KSLOC) × (1 + REVL / 100)
```

### 3. Factores de escala y exponente E

Los factores `PREC`, `FLEX`, `RESL`, `TEAM` y `PMAT` representan precedencia,
flexibilidad, resolución de arquitectura y riesgos, cohesión del equipo y
madurez del proceso. Cada uno se califica desde Muy bajo (VL) hasta Extra alto
(XH), usando la tabla COCOMO II.2000.

```text
ΣSF = PREC + FLEX + RESL + TEAM + PMAT
E = 0.91 + 0.01 × ΣSF
```

`E` gobierna cómo escala el esfuerzo al aumentar el tamaño: `E < 1` corresponde
a economías de escala, `E > 1` a deseconomías y `E ≈ 1` a un comportamiento
aproximadamente lineal. La opción XH aporta `0.00` para los factores de escala,
incluido PMAT.

### 4. Multiplicadores de esfuerzo y EAF

Los 16 drivers Post-Architecture se organizan en cuatro grupos:

| Grupo | Drivers |
| --- | --- |
| Producto | RELY, DATA, CPLX, RUSE, DOCU |
| Plataforma | TIME, STOR, PVOL |
| Personal | ACAP, PCAP, PCON, APEX, PLEX, LTEX |
| Proyecto | TOOL, SITE |

Cada driver tiene sus propias calificaciones válidas y multiplicadores
tabulados. El motor calcula:

```text
EAF = producto de EM_RELY, EM_DATA, EM_CPLX, EM_RUSE, EM_DOCU,
      EM_TIME, EM_STOR, EM_PVOL, EM_ACAP, EM_PCAP, EM_PCON,
      EM_APEX, EM_PLEX, EM_LTEX, EM_TOOL y EM_SITE
```

**SCED no forma parte del EAF.** Su multiplicador de esfuerzo se aplica después
al esfuerzo nominal. La aplicación restringe las opciones de cada driver a las
calificaciones tabuladas; por ejemplo, DATA no ofrece VL y TIME/STOR no ofrecen
VL ni L. Las entradas inválidas recibidas por el motor se normalizan y generan
advertencias cuando corresponde.

### 5. Esfuerzo, cronograma, personal y costo

El cálculo principal usa los coeficientes COCOMO II.2000 `A = 2.94`,
`B = 0.91`, `C = 3.67` y `D = 0.28`:

```text
PM_NS = 2.94 × Size^E × EAF
PM_Dev = PM_NS × SCED_EM + PM_Auto
F = 0.28 + 0.2 × (E − 0.91)
TDEV = 3.67 × PM_NS^F × (SCED_pct / 100)
FSP = PM_Dev / TDEV
Horas = PM_Dev × horas_por_PM
Costo = Horas × tarifa_por_hora
```

`PM_NS` es el esfuerzo nominal antes de SCED y traducción automática. `PM_Dev`
es el esfuerzo total reportado. El cronograma usa `PM_NS` y se ajusta con el
porcentaje SCED; no se calcula a partir de `PM_Dev`. Los valores tabulados de
SCED son:

| Calificación | SCED_EM | Porcentaje de TDEV |
| --- | ---: | ---: |
| Muy bajo (VL) | 1.43 | 75 % |
| Bajo (L) | 1.14 | 85 % |
| Nominal (N) | 1.00 | 100 % |
| Alto (H) | 1.00 | 130 % |
| Muy alto (VH) | 1.00 | 160 % |

El proyecto inicia con 152 horas por PM y una tarifa de 50 por hora. Ambos
parámetros son configurables; la moneda también se puede seleccionar para
presentar los importes.

### 6. Distribución por fases y actividades

El resultado distribuye el esfuerzo y el cronograma base entre cuatro fases
IECT, aplicando los porcentajes directamente sobre `PM_Dev` y `TDEV`:

| Fase | Esfuerzo | Cronograma |
| --- | ---: | ---: |
| Inicio | 6 % | 12.5 % |
| Elaboración | 24 % | 37.5 % |
| Construcción | 76 % | 62.5 % |
| Transición | 12 % | 12.5 % |
| **Total** | **118 %** | **125 %** |

El 100 % de la estimación base corresponde al intervalo LCO–IOC (Elaboración y
Construcción). Inicio y Transición son porcentajes adicionales; por ello, el
total IECT supera 100 % y **no se renormaliza**.

El esfuerzo de cada fase se reparte entre Gestión, Entorno/CM, Requisitos,
Diseño, Implementación, Evaluación (Pruebas/V&V) y Despliegue. Los porcentajes
de actividades suman 100 % dentro de cada fase. La tabla WBS presenta esos
esfuerzos por fase y actividad.

## Uso de la aplicación

1. Abra la pestaña **Proyecto** para asignar el nombre, las horas por PM, la
   tarifa, la moneda y la calificación SCED.
2. En **Tamaño**, seleccione KSLOC o UFP e ingrese el tamaño y los conteos
   funcionales necesarios.
3. Configure los parámetros de adaptación y traducción en **Reutilización**.
4. Califique los cinco factores en **Escala**.
5. Asigne los drivers Post-Architecture en **Multiplicadores**. La aplicación
   muestra los productos por grupo, el EAF y las advertencias de consistencia
   entre ratings.
6. Consulte **Resultados** para ver métricas, memoria de cálculo, distribución
   por fases, matriz WBS y gráficos.

Los cambios recalculan los resultados en el navegador. El estado del proyecto
es temporal y no se conserva al recargar la página.

## Ejemplo de referencia: 8.434 KSLOC

Este caso permite contrastar la aplicación con la herramienta web USC COCOMO II.
En esa herramienta selecciona **Source Lines of Code (SLOC)** e introduce
**8434** líneas nuevas. En esta aplicación el campo está expresado en KSLOC, así
que introduce **8.434** (`8434 / 1000`). No uses puntos de función: la
conversión propia de la herramienta cambiaría el tamaño del ejemplo.

### Entradas

| Parámetro | Valor |
| --- | --- |
| Método de dimensionamiento | SLOC |
| SLOC nuevo | 8434 (en esta aplicación: 8.434 KSLOC) |
| Código reutilizado y modificado | 0 |
| Volatilidad de requerimientos (REVL) | 0 % |
| SCED | Nominal |

![Tamaño directo por SLOC con 8.434 KSLOC y reutilización en cero](./public/images/example-sizing.png)

| Factor de escala | Calificación |
| --- | --- |
| Precedentedness (PREC) | Nominal |
| Development Flexibility (FLEX) | Alto |
| Architecture / Risk Resolution (RESL) | Alto |
| Team Cohesion (TEAM) | Alto |
| Process Maturity (PMAT) | Nominal |

![Factores de escala del ejemplo y su exponente E](./public/images/example-scale.png)

Cambia únicamente estos cuatro conductores de costo; deja todos los demás en
Nominal:

| Conductor de costo | Calificación | Multiplicador |
| --- | --- | ---: |
| Required Software Reliability (RELY) | Alto | 1.10 |
| Developed for Reusability (RUSE) | Alto | 1.07 |
| Language and Toolset Experience (LTEX) | Alto | 0.91 |
| Use of Software Tools (TOOL) | Alto | 0.90 |

### Resultado

| Salida | Resultado de esta aplicación | Aproximación |
| --- | ---: | ---: |
| Esfuerzo | 27.43 PM | 27.4 PM |
| Cronograma | 10.3 meses | 10.3 meses |
| Personal promedio (FSP) | 2.67 personas | 2.7 personas |

![Resultados del caso de ejemplo: esfuerzo, cronograma y personal promedio](./public/images/example-results.png)

Puede haber diferencias de redondeo en el último decimal. Si el resultado es
muy distinto, confirma que el tamaño sea **8434 SLOC** (o **8.434 KSLOC** en
esta aplicación), que se eligió SLOC y que no se modificaron otros conductores.

Deja vacío el costo por persona-mes en USC si no tienes una tarifa que quieras
evaluar. En esta aplicación el costo se configura mediante una tarifa por hora;
la captura usa **0 USD/h** para no presentar un costo hipotético como si fuera
el presupuesto del proyecto. Del mismo modo, introducir Bs. 9.000 en USC puede
mostrar aproximadamente Bs. 246.870, pero ese cálculo no constituye un
presupuesto.

El esfuerzo resultante supera la línea base de **12,43 PM**. No ajustes los
niveles para acercar ambos valores: este ejemplo usa la constante genérica de
COCOMO II (**A = 2.94**) sin calibración con datos del equipo, mientras que la
línea base emplea la productividad de la cátedra (**12,8 PFA/PM**). Son
referencias con supuestos distintos.

## Validación y casos límite

El motor normaliza entradas no finitas, valores negativos y ratings fuera de
rango. Las entradas de porcentaje se limitan a 0–100; `AA` se ajusta al valor
permitido más cercano; `SU` se limita a 10–50 y `UNFM` a 0–1. Para ratings
inválidos, `TIME` y `STOR` se normalizan a Nominal y `DATA` VL a Bajo. También
se advierten combinaciones que requieren revisión entre RUSE, DOCU y RELY.

Si el tamaño efectivo es menor que 0.001 KSLOC, se muestra una advertencia
sobre la menor precisión del modelo en proyectos muy pequeños. Con tamaño cero,
el motor reporta en cero esfuerzo, cronograma, personal y costo.

## Desarrollo

### Requisitos

- Node.js `>= 22.23.4` (según `package.json`).
- npm.

### Instalación y comandos

```sh
npm ci
npm run dev
```

El servidor de desarrollo de Astro muestra en la terminal la dirección local
de la aplicación. Otros comandos disponibles:

| Comando | Uso |
| --- | --- |
| `npm test` | Ejecuta las pruebas con Vitest. |
| `npm run check` | Ejecuta las comprobaciones de Astro y TypeScript. |
| `npm run build` | Genera la versión de producción en `dist/`. |
| `npm run preview` | Sirve localmente la compilación de producción. |
| `npm run dev:desktop` | Abre la versión de escritorio en modo desarrollo (requiere Rust). |
| `npm run build:desktop` | Genera los instaladores de Windows (requiere Rust y MSVC). |
| `npm run check:version` | Verifica que las versiones de npm y Cargo coincidan. |

### Organización del código

```text
src/
├── components/
│   ├── islands/       # Aplicación interactiva Svelte
│   ├── results/       # Métricas, fases, WBS y gráficos
│   ├── tabs/          # Formularios de entrada y resultados
│   └── ui/            # Componentes de interfaz reutilizables
├── lib/
│   ├── engine/        # Cálculo, validación y tablas del modelo
│   ├── state/         # Estado reactivo del proyecto
│   └── format.ts      # Formato de números, moneda y etiquetas
├── pages/             # Rutas de Astro
└── styles/            # Estilos globales
tests/                 # Pruebas del motor
```

El motor está separado de la interfaz y se encuentra en `src/lib/engine/`.
`calculateProject` normaliza la entrada y devuelve las métricas, las tablas
derivadas, la distribución por fases y las advertencias. El código de ese motor
y sus tablas es la referencia de las ecuaciones implementadas en la aplicación.

## Licencia

Este proyecto se distribuye bajo la licencia MIT. Consulta el archivo
[LICENSE](./LICENSE) para ver el texto completo.

## Contribuir y reportar problemas

Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de enviar cambios. Los problemas
de seguridad deben reportarse de forma privada según [SECURITY.md](SECURITY.md);
los cambios publicados se registran en [CHANGELOG.md](CHANGELOG.md).
