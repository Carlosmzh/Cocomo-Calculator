#import sys: inputs

#set page(
  paper: "a4",
  margin: (x: 17mm, y: 15mm),
  footer: context [
    #line(length: 100%, stroke: 0.5pt + luma(215))
    #v(4pt)
    #grid(columns: (1fr, auto), [Estimación COCOMO II.2000 · Informe local], [#counter(page).display()])
  ],
)
#set text(font: "Libertinus Serif", size: 9pt, lang: "es", fill: rgb("#243247"))
#set par(justify: false, leading: 0.68em)
#show heading.where(level: 1): set text(size: 21pt, weight: "bold", fill: rgb("#12233f"))
#show heading.where(level: 2): set text(size: 14pt, weight: "bold", fill: rgb("#185b8f"))

#let project = inputs.project
#let result = inputs.result
#let blue = rgb("#1769aa")
#let pale = rgb("#edf4fa")
#let muted = rgb("#637388")
#let palette = (
  rgb("#1769aa"), rgb("#20a39e"), rgb("#f2a541"), rgb("#7057a3"),
  rgb("#d45d79"), rgb("#557b55"), rgb("#6b7280"),
)
#let fmt = (number, digits: 2) => str(calc.round(number, digits: digits)).replace(".", ",")
#let pct = (number) => fmt(number, digits: 1) + " %"
#let phase-label = (phase) => {
  if phase.key == "inception" { "Inicio" }
  else if phase.key == "elaboration" { "Elaboración" }
  else if phase.key == "construction" { "Construcción" }
  else { "Transición" }
}
#let activity-label = (key, fallback) => {
  if key == "management" { "Gestión" }
  else if key == "environmentCm" { "Entorno / CM" }
  else if key == "requirements" { "Requisitos" }
  else if key == "design" { "Diseño" }
  else if key == "implementation" { "Implementación" }
  else if key == "assessment" { "Evaluación (Pruebas/V&V)" }
  else if key == "deployment" { "Despliegue" }
  else { fallback }
}
#let metric = (label, value) => block(
  fill: pale,
  inset: 9pt,
  radius: 4pt,
)[
  #text(size: 8pt, fill: muted)[#label] \
  #text(size: 15pt, weight: "bold", fill: blue)[#value]
]
#let section-title = (title, description) => [
  #heading(level: 1)[#title]
  #text(size: 9pt, fill: muted)[#description]
  #v(8pt)
]
#let phase-bars = (title, field, unit, color) => [
  == #title
  #let maximum = calc.max(..result.phases.map(phase => phase.at(field)))
  #for phase in result.phases [
    #let value = phase.at(field)
    #let fraction = if maximum > 0 { value / maximum } else { 0 }
    #grid(
      columns: (27%, 1fr, 18%),
      column-gutter: 7pt,
      row-gutter: 5pt,
      [#phase-label(phase)],
      box(width: 100%, height: 10pt, fill: pale, radius: 3pt)[
        #box(width: 100% * fraction, height: 10pt, fill: color, radius: 3pt)[]
      ],
      align(right)[#fmt(value) #unit],
    )
  ]
  #v(9pt)
]

#text(size: 9pt, weight: "bold", fill: blue)[COCOMO II.2000 · POST-ARCHITECTURE]
#v(8pt)
#heading(level: 1)[Informe de estimación]
#text(size: 16pt, weight: "bold")[#project.name]
#v(4pt)
#text(fill: muted)[Generado: #inputs.generatedAt · Método de tamaño: #project.sizingMethod]
#v(14pt)
#grid(
  columns: (1fr, 1fr, 1fr),
  column-gutter: 7pt,
  row-gutter: 7pt,
  metric("Tamaño efectivo", fmt(result.sizeKsloc) + " KSLOC"),
  metric("Esfuerzo total", fmt(result.totalEffortPM) + " PM"),
  metric("Duración", fmt(result.scheduleMonths, digits: 1) + " meses"),
  metric("Personal promedio", fmt(result.averageStaff) + " FSP"),
  metric("Horas estimadas", fmt(result.totalHours) + " h"),
  metric("Costo estimado", project.currency + " " + fmt(result.totalCost)),
)
#v(14pt)
== Resumen ejecutivo
El modelo estima #strong[#fmt(result.totalEffortPM) persona-mes] de esfuerzo y
#strong[#fmt(result.scheduleMonths, digits: 1) meses] de duración. El costo calculado es
#strong[#project.currency #fmt(result.totalCost)] con #fmt(project.hoursPerPM, digits: 0)
horas por persona-mes y una tarifa de #project.currency #fmt(project.laborRatePerHour) por hora.

El tamaño efectivo de entrada es #strong[#fmt(result.sizeKsloc) KSLOC]. La estimación distingue
esfuerzo de desarrollo, esfuerzo por traducción automática y el ajuste de calendario de SCED.
El personal promedio representa esfuerzo total dividido entre duración; no representa una curva
mensual de personal ni una distribución de Rayleigh.

#if result.warnings.len() > 0 [
  #v(8pt)
  #block(fill: rgb("#fff4e5"), inset: 9pt, radius: 4pt)[
    #text(weight: "bold", fill: rgb("#925600"))[Advertencias del cálculo]
    #for warning in result.warnings [
      #linebreak()
      • #warning.message
    ]
  ]
]

#pagebreak()
#section-title("Entradas y tamaño", "Datos del proyecto, conversión funcional y tratamiento de reutilización.")

== Datos del proyecto
#table(
  columns: (1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Proyecto], [#project.name],
  [Método de sizing], [#project.sizingMethod],
  [KSLOC directo configurado (si aplica)], [#fmt(project.newKsloc) KSLOC],
  [Ratio del lenguaje], [#fmt(project.languageRatio) SLOC/UFP],
  [Volatilidad de requisitos (REVL)], [#pct(project.revlPct)],
  [Horas por persona-mes], [#fmt(project.hoursPerPM, digits: 0) h/PM],
  [Tarifa laboral], [#project.currency #fmt(project.laborRatePerHour) / h],
  [Moneda], [#project.currency],
)

== Conteos de puntos de función no ajustados
#table(
  columns: (1.3fr, 1fr, 1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Tipo], [Bajo], [Promedio], [Alto],
  [ILF · archivos lógicos internos], [#fmt(project.ufpCounts.ilf.low, digits: 0)], [#fmt(project.ufpCounts.ilf.avg, digits: 0)], [#fmt(project.ufpCounts.ilf.high, digits: 0)],
  [EIF · archivos externos], [#fmt(project.ufpCounts.eif.low, digits: 0)], [#fmt(project.ufpCounts.eif.avg, digits: 0)], [#fmt(project.ufpCounts.eif.high, digits: 0)],
  [EI · entradas], [#fmt(project.ufpCounts.ei.low, digits: 0)], [#fmt(project.ufpCounts.ei.avg, digits: 0)], [#fmt(project.ufpCounts.ei.high, digits: 0)],
  [EO · salidas], [#fmt(project.ufpCounts.eo.low, digits: 0)], [#fmt(project.ufpCounts.eo.avg, digits: 0)], [#fmt(project.ufpCounts.eo.high, digits: 0)],
  [EQ · consultas], [#fmt(project.ufpCounts.eq.low, digits: 0)], [#fmt(project.ufpCounts.eq.avg, digits: 0)], [#fmt(project.ufpCounts.eq.high, digits: 0)],
)
#text(size: 8pt, fill: muted)[Pesos aplicados por complejidad: ILF 7/10/15; EIF 5/7/10; EI 3/4/6; EO 4/5/7; EQ 3/4/6.]

== Reutilización y tamaño resultante
#table(
  columns: (1.35fr, 1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Concepto], [Entrada / fórmula], [Resultado],
  [Puntos de función no ajustados (UFP)], [Suma ponderada de conteos], [#fmt(result.ufp)],
  [Conversión a SLOC], [UFP × ratio del lenguaje], [#fmt(result.slocFromUfp) SLOC],
  [Código nuevo], [KSLOC directo o SLOC convertido / 1.000], [#fmt(result.newKsloc) KSLOC],
  [Adaptado], [Entrada de reutilización], [#fmt(project.reuse.adaptedKsloc) KSLOC],
  [AAF], [0,4·DM + 0,3·CM + 0,3·IM], [#fmt(result.aaf) %],
  [AAM], [Factor de adaptación ajustado], [#fmt(result.aam)],
  [Equivalente reutilizado], [Adaptado × (1 − AT/100) × AAM], [#fmt(result.equivalentKsloc) KSLOC],
  [REVL], [REVL/100 × (nuevo + equivalente)], [#fmt(result.revlKsloc) KSLOC],
  [Tamaño efectivo], [(1 + REVL%) × (nuevo + equivalente)], [#fmt(result.sizeKsloc) KSLOC],
  [Esfuerzo de traducción automática], [Adaptado × 1.000 × AT% / 2.400], [#fmt(result.autoEffortPM) PM],
)
#v(5pt)
Para la reutilización: DM = #fmt(project.reuse.dm) %, CM = #fmt(project.reuse.cm) %,
IM = #fmt(project.reuse.im) %, AA = #fmt(project.reuse.aa) %, SU = #fmt(project.reuse.su),
UNFM = #fmt(project.reuse.unfm) y AT = #fmt(project.reuse.at) %.
#let reuse = project.reuse
#let su-unfm = if reuse.dm == 0 and reuse.cm == 0 { 0 } else { reuse.su * reuse.unfm }

#text(size: 8pt)[
  AAF = 0,4 × DM + 0,3 × CM + 0,3 × IM
  = 0,4 × #fmt(reuse.dm) + 0,3 × #fmt(reuse.cm) + 0,3 × #fmt(reuse.im)
  = #fmt(result.aaf) %.
]
#text(size: 8pt)[
  AAM = #if result.aaf <= 50 [(AA + AAF × (1 + 0,02 × SU × UNFM)) / 100] else [(AA + AAF + SU × UNFM) / 100]
  = #if result.aaf <= 50 [
    (#fmt(reuse.aa) + #fmt(result.aaf) × (1 + 0,02 × #fmt(su-unfm))) / 100
  ] else [
    (#fmt(reuse.aa) + #fmt(result.aaf) + #fmt(su-unfm)) / 100
  ]
  = #strong[#fmt(result.aam)].
]
#text(size: 8pt)[
  KSLOC equivalente = Adaptado × (1 − AT/100) × AAM
  = #fmt(reuse.adaptedKsloc) × (1 − #fmt(reuse.at) / 100) × #fmt(result.aam)
  = #fmt(result.equivalentKsloc) KSLOC.
]
#text(size: 8pt)[
  KSLOC efectivo = (1 + REVL/100) × (KSLOC nuevo + KSLOC equivalente)
  = (1 + #fmt(project.revlPct) / 100) × (#fmt(result.newKsloc) + #fmt(result.equivalentKsloc))
  = #strong[#fmt(result.sizeKsloc) KSLOC].
]
#text(size: 8pt)[
  Esfuerzo automático = Adaptado × 1.000 × AT/100 / 2.400
  = #fmt(reuse.adaptedKsloc) × 1.000 × #fmt(reuse.at) / 100 / 2.400
  = #fmt(result.autoEffortPM) PM.
]

#pagebreak()
#section-title("Factores y fórmulas COCOMO II", "Calificaciones recibidas y valores numéricos utilizados en los resultados centrales.")

== Factores de escala
#table(
  columns: (1fr, 1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Factor], [Calificación], [Valor numérico],
  [PREC · precedencia], [#project.scaleFactors.PREC], [#fmt(result.scaleFactorValues.PREC)],
  [FLEX · flexibilidad], [#project.scaleFactors.FLEX], [#fmt(result.scaleFactorValues.FLEX)],
  [RESL · arquitectura / resolución de riesgos], [#project.scaleFactors.RESL], [#fmt(result.scaleFactorValues.RESL)],
  [TEAM · cohesión del equipo], [#project.scaleFactors.TEAM], [#fmt(result.scaleFactorValues.TEAM)],
  [PMAT · madurez del proceso], [#project.scaleFactors.PMAT], [#fmt(result.scaleFactorValues.PMAT)],
)
El exponente de escala E = 0,91 + 0,01 × Σ(SF) = 0,91 + 0,01 ×
#fmt(result.scaleFactorValues.PREC + result.scaleFactorValues.FLEX + result.scaleFactorValues.RESL + result.scaleFactorValues.TEAM + result.scaleFactorValues.PMAT)
= #strong[#fmt(result.exponentE)].

== Multiplicadores de esfuerzo
#table(
  columns: (1fr, 1fr, 1fr),
  inset: 4pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Driver], [Calificación], [Multiplicador aplicado],
  [RELY · confiabilidad], [#project.costDrivers.RELY], [#fmt(result.driverMultipliers.RELY)],
  [DATA · tamaño de base de datos], [#project.costDrivers.DATA], [#fmt(result.driverMultipliers.DATA)],
  [CPLX · complejidad], [#project.costDrivers.CPLX], [#fmt(result.driverMultipliers.CPLX)],
  [RUSE · reutilización requerida], [#project.costDrivers.RUSE], [#fmt(result.driverMultipliers.RUSE)],
  [DOCU · documentación], [#project.costDrivers.DOCU], [#fmt(result.driverMultipliers.DOCU)],
  [TIME · restricción de tiempo], [#project.costDrivers.TIME], [#fmt(result.driverMultipliers.TIME)],
  [STOR · restricción de almacenamiento], [#project.costDrivers.STOR], [#fmt(result.driverMultipliers.STOR)],
  [PVOL · volatilidad de plataforma], [#project.costDrivers.PVOL], [#fmt(result.driverMultipliers.PVOL)],
  [ACAP · capacidad de analistas], [#project.costDrivers.ACAP], [#fmt(result.driverMultipliers.ACAP)],
  [PCAP · capacidad de programadores], [#project.costDrivers.PCAP], [#fmt(result.driverMultipliers.PCAP)],
  [PCON · continuidad del personal], [#project.costDrivers.PCON], [#fmt(result.driverMultipliers.PCON)],
  [APEX · experiencia en aplicaciones], [#project.costDrivers.APEX], [#fmt(result.driverMultipliers.APEX)],
  [PLEX · experiencia en plataforma], [#project.costDrivers.PLEX], [#fmt(result.driverMultipliers.PLEX)],
  [LTEX · experiencia en lenguaje], [#project.costDrivers.LTEX], [#fmt(result.driverMultipliers.LTEX)],
  [TOOL · soporte de herramientas], [#project.costDrivers.TOOL], [#fmt(result.driverMultipliers.TOOL)],
  [SITE · desarrollo multisede], [#project.costDrivers.SITE], [#fmt(result.driverMultipliers.SITE)],
)
#text(size: 8pt, fill: muted)[EAF = producto de los 16 multiplicadores anteriores. SCED no se incluye en el EAF.]

== SCED: calendario separado del EAF
Calificación SCED: #strong[#project.costDrivers.SCED (#result.sced.rating)]. Su multiplicador de esfuerzo
es #strong[#fmt(result.sced.multiplier)] y su ajuste de calendario es #strong[#pct(result.sced.schedulePct)].
Este factor es distinto: multiplica el esfuerzo nominal y ajusta TDEV, pero se excluye del producto EAF.

#pagebreak()
#section-title("Resultados centrales", "Fórmulas del modelo con sustitución de los valores calculados para este proyecto.")

== Esfuerzo
Sea Size = #fmt(result.sizeKsloc) KSLOC, E = #fmt(result.exponentE) y EAF = #fmt(result.eaf).

#block(fill: pale, inset: 9pt, radius: 4pt)[
  Esfuerzo nominal = 2,94 × Size^E × EAF \
  = 2,94 × #fmt(result.sizeKsloc)^#fmt(result.exponentE) × #fmt(result.eaf) \
  = #strong[#fmt(result.nominalEffortPM) PM]
]
#v(7pt)
#block(fill: pale, inset: 9pt, radius: 4pt)[
  Esfuerzo total = Esfuerzo nominal × SCED + esfuerzo de traducción automática \
  = #fmt(result.nominalEffortPM) × #fmt(result.sced.multiplier) + #fmt(result.autoEffortPM) \
  = #strong[#fmt(result.totalEffortPM) PM]
]

== Cronograma, personal, horas y costo
F = 0,28 + 0,2 × (E − 0,91) = #fmt(result.exponentF).
#block(fill: pale, inset: 9pt, radius: 4pt)[
  TDEV = 3,67 × Esfuerzo nominal^F × SCED% \
  = 3,67 × #fmt(result.nominalEffortPM)^#fmt(result.exponentF) × (#fmt(result.sced.schedulePct) / 100) \
  = #strong[#fmt(result.scheduleMonths) meses]
]
#v(7pt)
#table(
  columns: (1.4fr, 1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Resultado], [Sustitución], [Valor central],
  [Personal promedio], [Esfuerzo total / TDEV], [#fmt(result.averageStaff) FSP],
  [Horas totales], [Esfuerzo total × #fmt(project.hoursPerPM) h/PM], [#fmt(result.totalHours) h],
  [Costo total], [Horas × #project.currency #fmt(project.laborRatePerHour) / h], [#project.currency #fmt(result.totalCost)],
)
#text(size: 8pt, fill: muted)[El esfuerzo de fases se distribuye con porcentajes del modelo (la suma de esfuerzo por fases es 118 %); la duración de fase usa su propia distribución porcentual.]

#pagebreak()
#section-title("Fases del proyecto", "Distribución independiente de esfuerzo, calendario y promedio de personal por fase.")

#table(
  columns: (1fr, 1fr, 1fr, 1fr, 1fr),
  inset: 5pt,
  stroke: (x, y) => if y == 0 { 0.6pt + luma(205) } else { none },
  [Fase], [% esfuerzo], [Esfuerzo PM], [% calendario], [Duración],
  [Inicio], [#pct(result.phases.at(0).effortPct)], [#fmt(result.phases.at(0).effortPM)], [#pct(result.phases.at(0).schedulePct)], [#fmt(result.phases.at(0).scheduleMonths) meses],
  [Elaboración], [#pct(result.phases.at(1).effortPct)], [#fmt(result.phases.at(1).effortPM)], [#pct(result.phases.at(1).schedulePct)], [#fmt(result.phases.at(1).scheduleMonths) meses],
  [Construcción], [#pct(result.phases.at(2).effortPct)], [#fmt(result.phases.at(2).effortPM)], [#pct(result.phases.at(2).schedulePct)], [#fmt(result.phases.at(2).scheduleMonths) meses],
  [Transición], [#pct(result.phases.at(3).effortPct)], [#fmt(result.phases.at(3).effortPM)], [#pct(result.phases.at(3).schedulePct)], [#fmt(result.phases.at(3).scheduleMonths) meses],
)
#phase-bars("Esfuerzo por fase", "effortPM", "PM", blue)
#phase-bars("Duración de fase", "scheduleMonths", "meses", rgb("#20a39e"))

#pagebreak()
#section-title("Personal promedio y actividades", "Gráficos generados desde los valores del resultado; los segmentos muestran esfuerzo en persona-mes.")

#text(size: 13pt, weight: "bold", fill: rgb("#185b8f"))[Personal promedio por fase (FSP)]
#text(size: 8pt, fill: muted)[Promedio fase = esfuerzo de la fase / duración de la fase. No es personal mensual ni una curva de Rayleigh.]
#v(7pt)
#phase-bars("Promedio de personal por fase", "avgStaff", "FSP", rgb("#7057a3"))

== Esfuerzo apilado por actividad y fase
#let maximum-phase-effort = calc.max(..result.phases.map(phase => phase.effortPM))
#for phase in result.phases [
  #let phase-name = phase-label(phase)
  #let total = phase.effortPM
  #grid(
    columns: (27%, 1fr, 18%),
    column-gutter: 7pt,
    row-gutter: 4pt,
    [#phase-name],
    box(width: 100%, height: 13pt, fill: pale, radius: 3pt)[
      #for (index, activity) in phase.activities.enumerate() [
        #let fraction = if maximum-phase-effort > 0 { activity.effortPM / maximum-phase-effort } else { 0 }
        #box(width: 100% * fraction, height: 13pt, fill: palette.at(index), radius: 1pt)[]
      ]
    ],
    align(right)[#fmt(total) PM],
  )
]
#v(8pt)
#for (index, activity) in result.phases.at(0).activities.enumerate() [
  #box(width: 8pt, height: 8pt, fill: palette.at(index), radius: 1pt)[]
  #text(size: 8pt)[#activity-label(activity.key, activity.name)]
  #h(7pt)
]
#v(4pt)
#text(size: 8pt, fill: muted)[Los valores de cada segmento son la distribución de WBS aplicada al esfuerzo de su fase; la longitud total de cada barra representa el esfuerzo de esa fase.]

#pagebreak()
#section-title("Actividades por fase", "Desglose tabular completo y observaciones conservadas en este informe.")

#for phase in result.phases [
  == #phase-label(phase)
  #table(
    columns: (1.6fr, 0.8fr, 1fr),
    inset: 4pt,
    stroke: (x, y) => if y == 0 { 0.5pt + luma(210) } else { none },
    [Actividad], [% de fase], [Esfuerzo (PM)],
    ..phase.activities.map(activity => (
      [#activity-label(activity.key, activity.name)],
      [#pct(activity.pct)],
      [#fmt(activity.effortPM)],
    )).flatten(),
  )
  #text(size: 8pt, fill: muted)[Esfuerzo de fase: #fmt(phase.effortPM) PM · Duración: #fmt(phase.scheduleMonths) meses · Promedio: #fmt(phase.avgStaff) FSP · Costo: #project.currency #fmt(phase.cost)]
  #v(8pt)
]

== Advertencias
#if result.warnings.len() == 0 [
  No se reportaron advertencias de validación.
] else [
  #for warning in result.warnings [
    • #warning.severity · #warning.field: #warning.message \
  ]
]

== Notas del proyecto
#if inputs.notes == "" [
  No se agregaron notas.
] else [
  #block(fill: rgb("#f5f7fa"), inset: 9pt, radius: 4pt)[#text(inputs.notes)]
]

#v(12pt)
#text(size: 8pt, fill: muted)[Informe calculado y compilado localmente. No se requiere conexión a internet para generar el PDF.]
