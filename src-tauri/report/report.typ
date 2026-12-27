#import sys: inputs

#let project = inputs.project
#let result = inputs.result
#let fonts = ("Times New Roman", "Libertinus Serif")
#let navy = rgb("#1b2a41")
#let muted-ink = luma(45)
#let rule-strong = 0.8pt + black
#let rule-header = 0.5pt + luma(90)
#let rule-light = 0.5pt + luma(110)

#let report-date = (
  inputs.generatedAt.slice(8, 10) + "/" +
  inputs.generatedAt.slice(5, 7) + "/" +
  inputs.generatedAt.slice(0, 4)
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
#let severity-label = (severity) => if severity == "error" { "Error" } else { "Advertencia" }
#let warning-count-label = (count) => if count == 1 { "1 advertencia" } else { str(count) + " advertencias" }

// Paleta monocromática: azul marino oscuro y escala de grises.
#let palette = (
  navy,
  luma(165),
  luma(45),
  luma(120),
  luma(70),
  luma(195),
  luma(95),
)

#let keep(body) = block(
  above: 6pt,
  below: 8pt,
  breakable: false,
  width: 100%,
)[
  #body
]

#let caption-note(body) = block(
  above: 4pt,
  below: 0pt,
  width: 100%,
)[
  #set text(size: 10.5pt, fill: muted-ink)
  #set par(justify: false, leading: 0.55em, spacing: 4pt)
  #body
]

#let formula-block(body) = block(
  above: 6pt,
  below: 8pt,
  inset: (left: 10pt, y: 2pt),
  stroke: (left: 0.6pt + luma(120)),
  breakable: false,
  width: 100%,
)[
  #set text(size: 12pt)
  #set par(justify: false, leading: 0.65em, spacing: 4pt)
  #body
]

#let phase-bars(field, unit, bar-fill) = [
  #let maximum = calc.max(..result.phases.map(phase => phase.at(field)))
  #set text(size: 11pt)
  #for phase in result.phases [
    #let value = phase.at(field)
    #let fraction = if maximum > 0 { value / maximum } else { 0 }
    #grid(
      columns: (27%, 1fr, 18%),
      column-gutter: 8pt,
      row-gutter: 6pt,
      align: (left + horizon, left + horizon, right + horizon),
      [#phase-label(phase)],
      box(width: 100%, height: 11pt, fill: luma(232), inset: 0pt)[
        #box(width: 100% * fraction, height: 11pt, fill: bar-fill, inset: 0pt)[]
      ],
      [#fmt(value) #unit],
    )
  ]
]

#set document(title: "Informe de estimación COCOMO II.2000 — " + project.name)
#set page(
  paper: "us-letter",
  margin: 2.5cm,
  fill: white,
  footer: context [
    #set text(font: fonts, size: 9pt, fill: luma(45), lang: "es")
    #line(length: 100%, stroke: rule-light)
    #v(4pt)
    #grid(
      columns: (1fr, auto),
      column-gutter: 12pt,
      align: (left, right),
      text(size: 9pt, fill: luma(45))[Informe de estimación COCOMO II.2000],
      text(size: 9pt, fill: luma(45))[Página #counter(page).display() de #counter(page).final().first()],
    )
  ],
)
#set text(font: fonts, size: 12pt, fill: black, lang: "es", overhang: false)
#set par(
  justify: true,
  leading: 0.85em,
  spacing: 12pt,
  first-line-indent: 0pt,
)
#show heading.where(level: 1): it => block(above: 16pt, below: 8pt, sticky: true)[
  #set text(size: 14pt, weight: "bold", fill: navy)
  #it.body
]
#show heading.where(level: 2): it => block(above: 13pt, below: 6pt, sticky: true)[
  #set text(size: 12pt, weight: "bold", fill: navy)
  #it.body
]
#show table: set text(size: 10.5pt)
#show table: set par(justify: false, leading: 0.5em, spacing: 0pt)

// Portada
#align(center)[
  #set text(hyphenate: false)
  #v(4.2cm)
  #text(size: 17pt, weight: "bold", fill: navy)[
    Informe de estimación de esfuerzo, cronograma y costo
  ]
  #v(12pt)
  #text(size: 12pt, weight: "bold")[Modelo COCOMO II.2000 Post-Architecture]
  #v(34pt)
  #line(length: 55%, stroke: 0.6pt + luma(90))
  #v(24pt)
  #text(size: 12pt)[Proyecto]
  #v(6pt)
  #text(size: 15pt, weight: "bold")[#project.name]
  #v(24pt)
  #line(length: 55%, stroke: 0.6pt + luma(90))
  #v(26pt)
  #text(size: 12pt)[Fecha de elaboración: #report-date]
]
#pagebreak()

= 1. Introducción

El presente informe documenta la estimación paramétrica de esfuerzo, duración, personal, horas y costo del proyecto #strong[#project.name], realizada mediante el modelo COCOMO II.2000 en su etapa Post-Architecture. El propósito es presentar de forma trazable los datos de entrada, las fórmulas aplicadas y los resultados obtenidos, de modo que las cifras puedan revisarse y reproducirse.

La estimación parte del tamaño del proyecto declarado por el usuario, incorpora el tratamiento de reutilización y volatilidad de requisitos y aplica los factores de escala y los multiplicadores de esfuerzo del modelo. Los resultados se expresan en persona-mes (PM), meses, personas equivalentes a tiempo completo (FSP), horas y la moneda configurada (#strong[#project.currency]). El informe se apoya en la especificación metodológica de COCOMO II (Boehm et al., 2000).

= 2. Desarrollo

El desarrollo de la estimación se presenta en el mismo orden lógico del cálculo: datos de entrada y tamaño, factores del modelo, resultados centrales, distribución por fases y actividades, y observaciones registradas.

== Datos del proyecto

#keep[
  #table(
    columns: (1.35fr, 1fr),
    align: (left, left),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Campo*], [*Valor*]),
    table.hline(stroke: rule-header),
    [Proyecto], [#project.name],
    [Método de dimensionamiento (sizing)], [#project.sizingMethod],
    [KSLOC directo configurado (si aplica)], [#fmt(project.newKsloc) KSLOC],
    [Ratio del lenguaje], [#fmt(project.languageRatio) SLOC/UFP],
    [Volatilidad de requisitos (REVL)], [#pct(project.revlPct)],
    [Horas por persona-mes], [#fmt(project.hoursPerPM, digits: 0) h/PM],
    [Tarifa laboral], [#project.currency #fmt(project.laborRatePerHour) / h],
    [Moneda], [#project.currency],
    table.hline(stroke: rule-strong),
  )
]

== Conteos de puntos de función no ajustados

#keep[
  #table(
    columns: (1.6fr, 0.8fr, 0.9fr, 0.8fr),
    align: (left, right, right, right),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Tipo*], [*Bajo*], [*Promedio*], [*Alto*]),
    table.hline(stroke: rule-header),
    [ILF · archivos lógicos internos], [#fmt(project.ufpCounts.ilf.low, digits: 0)], [#fmt(project.ufpCounts.ilf.avg, digits: 0)], [#fmt(project.ufpCounts.ilf.high, digits: 0)],
    [EIF · archivos externos], [#fmt(project.ufpCounts.eif.low, digits: 0)], [#fmt(project.ufpCounts.eif.avg, digits: 0)], [#fmt(project.ufpCounts.eif.high, digits: 0)],
    [EI · entradas], [#fmt(project.ufpCounts.ei.low, digits: 0)], [#fmt(project.ufpCounts.ei.avg, digits: 0)], [#fmt(project.ufpCounts.ei.high, digits: 0)],
    [EO · salidas], [#fmt(project.ufpCounts.eo.low, digits: 0)], [#fmt(project.ufpCounts.eo.avg, digits: 0)], [#fmt(project.ufpCounts.eo.high, digits: 0)],
    [EQ · consultas], [#fmt(project.ufpCounts.eq.low, digits: 0)], [#fmt(project.ufpCounts.eq.avg, digits: 0)], [#fmt(project.ufpCounts.eq.high, digits: 0)],
    table.hline(stroke: rule-strong),
  )
  #caption-note[Pesos aplicados por complejidad: ILF 7/10/15; EIF 5/7/10; EI 3/4/6; EO 4/5/7; EQ 3/4/6.]
]

== Reutilización y tamaño resultante

#keep[
  #table(
    columns: (1.3fr, 1.55fr, 0.65fr),
    align: (left, left, right),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Concepto*], [*Entrada o fórmula*], [*Resultado*]),
    table.hline(stroke: rule-header),
    [Puntos de función no ajustados (UFP)], [Suma ponderada de conteos], [#fmt(result.ufp)],
    [Conversión a SLOC], [UFP × ratio del lenguaje], [#fmt(result.slocFromUfp) SLOC],
    [Código nuevo], [KSLOC directo o SLOC convertido / 1.000], [#fmt(result.newKsloc) KSLOC],
    [Adaptado], [Entrada de reutilización], [#fmt(project.reuse.adaptedKsloc) KSLOC],
    [AAF], [0,4 × DM + 0,3 × CM + 0,3 × IM], [#fmt(result.aaf) %],
    [AAM], [Factor de adaptación ajustado], [#fmt(result.aam)],
    [Equivalente reutilizado], [Adaptado × (1 − AT/100) × AAM], [#fmt(result.equivalentKsloc) KSLOC],
    [REVL], [(REVL/100) × (nuevo + equivalente)], [#fmt(result.revlKsloc) KSLOC],
    [Tamaño efectivo], [(1 + REVL/100) × (nuevo + equivalente)], [#fmt(result.sizeKsloc) KSLOC],
    [Esfuerzo de traducción automática], [Adaptado × 1.000 × AT/100 / 2.400], [#fmt(result.autoEffortPM) PM],
    table.hline(stroke: rule-strong),
  )
]

Los parámetros de reutilización registrados son DM = #fmt(project.reuse.dm) %, CM = #fmt(project.reuse.cm) %, IM = #fmt(project.reuse.im) %, AA = #fmt(project.reuse.aa) %, SU = #fmt(project.reuse.su), UNFM = #fmt(project.reuse.unfm) y AT = #fmt(project.reuse.at) %. La sustitución numérica en las fórmulas del modelo se detalla a continuación.

#let reuse = project.reuse
#let su-unfm = if reuse.dm == 0 and reuse.cm == 0 { 0 } else { reuse.su * reuse.unfm }

#formula-block[
  AAF = 0,4 × DM + 0,3 × CM + 0,3 × IM \
  #h(1.2em)= 0,4 × #fmt(reuse.dm) + 0,3 × #fmt(reuse.cm) + 0,3 × #fmt(reuse.im) = #strong[#fmt(result.aaf) %]

  #if result.aaf <= 50 [
    AAM = (AA + AAF × (1 + 0,02 × SU × UNFM)) / 100 \
    #h(1.2em)= (#fmt(reuse.aa) + #fmt(result.aaf) × (1 + 0,02 × #fmt(su-unfm))) / 100 \
    #h(1.2em)= #strong[#fmt(result.aam)]
  ] else [
    AAM = (AA + AAF + SU × UNFM) / 100 \
    #h(1.2em)= (#fmt(reuse.aa) + #fmt(result.aaf) + #fmt(su-unfm)) / 100 \
    #h(1.2em)= #strong[#fmt(result.aam)]
  ]
]

#formula-block[
  KSLOC equivalente = Adaptado × (1 − AT/100) × AAM \
  #h(1.2em)= #fmt(reuse.adaptedKsloc) × (1 − #fmt(reuse.at) / 100) × #fmt(result.aam) \
  #h(1.2em)= #strong[#fmt(result.equivalentKsloc) KSLOC]

  KSLOC efectivo = (1 + REVL/100) × (KSLOC nuevo + KSLOC equivalente) \
  #h(1.2em)= (1 + #fmt(project.revlPct) / 100) × (#fmt(result.newKsloc) + #fmt(result.equivalentKsloc)) \
  #h(1.2em)= #strong[#fmt(result.sizeKsloc) KSLOC]

  Esfuerzo automático = Adaptado × 1.000 × AT/100 / 2.400 \
  #h(1.2em)= #fmt(reuse.adaptedKsloc) × 1.000 × #fmt(reuse.at) / 100 / 2.400 \
  #h(1.2em)= #strong[#fmt(result.autoEffortPM) PM]
]

== Factores de escala

#keep[
  #table(
    columns: (1.7fr, 0.7fr, 1fr),
    align: (left, center, right),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Factor*], [*Calificación*], [*Valor numérico*]),
    table.hline(stroke: rule-header),
    [PREC · precedencia], [#project.scaleFactors.PREC], [#fmt(result.scaleFactorValues.PREC)],
    [FLEX · flexibilidad], [#project.scaleFactors.FLEX], [#fmt(result.scaleFactorValues.FLEX)],
    [RESL · arquitectura / resolución de riesgos], [#project.scaleFactors.RESL], [#fmt(result.scaleFactorValues.RESL)],
    [TEAM · cohesión del equipo], [#project.scaleFactors.TEAM], [#fmt(result.scaleFactorValues.TEAM)],
    [PMAT · madurez del proceso], [#project.scaleFactors.PMAT], [#fmt(result.scaleFactorValues.PMAT)],
    table.hline(stroke: rule-strong),
  )
]

El exponente de escala se calcula como E = 0,91 + 0,01 × Σ(SF) = 0,91 + 0,01 × #fmt(result.scaleFactorValues.PREC + result.scaleFactorValues.FLEX + result.scaleFactorValues.RESL + result.scaleFactorValues.TEAM + result.scaleFactorValues.PMAT) = #strong[#fmt(result.exponentE)].

== Multiplicadores de esfuerzo

#keep[
  #table(
    columns: (1.6fr, 0.7fr, 1.1fr),
    align: (left, center, right),
    inset: (x: 6pt, y: 4pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Driver*], [*Calificación*], [*Multiplicador aplicado*]),
    table.hline(stroke: rule-header),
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
    table.hline(stroke: rule-strong),
  )
  #caption-note[EAF = producto de los 16 multiplicadores anteriores = #fmt(result.eaf). SCED no se incluye en el EAF.]
]

== SCED: calendario separado del EAF

La calificación de SCED es #strong[#project.costDrivers.SCED]. Su multiplicador de esfuerzo es #strong[#fmt(result.sced.multiplier)] y su ajuste de calendario es #strong[#pct(result.sced.schedulePct)]. Este factor multiplica el esfuerzo nominal y ajusta la duración (TDEV), pero se excluye del producto del EAF.

== Esfuerzo

Sean #strong[Size = #fmt(result.sizeKsloc) KSLOC], #strong[E = #fmt(result.exponentE)] y #strong[EAF = #fmt(result.eaf)]. El esfuerzo nominal y el esfuerzo total se obtienen mediante las siguientes expresiones.

#formula-block[
  Esfuerzo nominal = 2,94 × Size#super[E] × EAF \
  #h(1.2em)= 2,94 × #fmt(result.sizeKsloc)#super[#fmt(result.exponentE)] × #fmt(result.eaf) \
  #h(1.2em)= #strong[#fmt(result.nominalEffortPM) PM]
]

#formula-block[
  Esfuerzo total = Esfuerzo nominal × SCED + esfuerzo de traducción automática \
  #h(1.2em)= #fmt(result.nominalEffortPM) × #fmt(result.sced.multiplier) + #fmt(result.autoEffortPM) \
  #h(1.2em)= #strong[#fmt(result.totalEffortPM) PM]
]

== Cronograma, personal, horas y costo

El exponente de duración es F = 0,28 + 0,2 × (E − 0,91) = #strong[#fmt(result.exponentF)]. La duración se obtiene a partir del esfuerzo nominal y del ajuste porcentual de SCED.

#formula-block[
  TDEV = 3,67 × Esfuerzo nominal#super[F] × (SCED% / 100) \
  #h(1.2em)= 3,67 × #fmt(result.nominalEffortPM)#super[#fmt(result.exponentF)] × (#fmt(result.sced.schedulePct) / 100) \
  #h(1.2em)= #strong[#fmt(result.scheduleMonths) meses]
]

#keep[
  #table(
    columns: (1.3fr, 1.5fr, 1fr),
    align: (left, left, right),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Resultado*], [*Sustitución*], [*Valor central*]),
    table.hline(stroke: rule-header),
    [Personal promedio], [Esfuerzo total / TDEV], [#fmt(result.averageStaff) FSP],
    [Horas totales], [Esfuerzo total × #fmt(project.hoursPerPM) h/PM], [#fmt(result.totalHours) h],
    [Costo total], [Horas × #project.currency #fmt(project.laborRatePerHour) / h], [#project.currency #fmt(result.totalCost)],
    table.hline(stroke: rule-strong),
  )
  #caption-note[El esfuerzo de fases se distribuye con porcentajes del modelo (la suma del esfuerzo por fases es 118 %); la duración de cada fase utiliza su propia distribución porcentual.]
]

== Fases del proyecto

La distribución independiente de esfuerzo, calendario y personal promedio por fase se resume en la siguiente tabla.

#keep[
  #table(
    columns: (1.15fr, 0.95fr, 1fr, 1.05fr, 1.05fr),
    align: (left, right, right, right, right),
    inset: (x: 6pt, y: 4.5pt),
    stroke: none,
    table.hline(stroke: rule-strong),
    table.header([*Fase*], [*% de esfuerzo*], [*Esfuerzo (PM)*], [*% de calendario*], [*Duración*]),
    table.hline(stroke: rule-header),
    [#phase-label(result.phases.at(0))], [#pct(result.phases.at(0).effortPct)], [#fmt(result.phases.at(0).effortPM)], [#pct(result.phases.at(0).schedulePct)], [#fmt(result.phases.at(0).scheduleMonths) meses],
    [#phase-label(result.phases.at(1))], [#pct(result.phases.at(1).effortPct)], [#fmt(result.phases.at(1).effortPM)], [#pct(result.phases.at(1).schedulePct)], [#fmt(result.phases.at(1).scheduleMonths) meses],
    [#phase-label(result.phases.at(2))], [#pct(result.phases.at(2).effortPct)], [#fmt(result.phases.at(2).effortPM)], [#pct(result.phases.at(2).schedulePct)], [#fmt(result.phases.at(2).scheduleMonths) meses],
    [#phase-label(result.phases.at(3))], [#pct(result.phases.at(3).effortPct)], [#fmt(result.phases.at(3).effortPM)], [#pct(result.phases.at(3).schedulePct)], [#fmt(result.phases.at(3).scheduleMonths) meses],
    table.hline(stroke: rule-strong),
  )
]

== Esfuerzo por fase

#keep[
  #phase-bars("effortPM", "PM", navy)
  #caption-note[Esfuerzo de cada fase en persona-mes (PM).]
]

== Duración de fase

#keep[
  #phase-bars("scheduleMonths", "meses", luma(70))
  #caption-note[Duración de cada fase en meses.]
]

== Personal promedio por fase

El personal promedio de una fase corresponde al cociente entre el esfuerzo de la fase y su duración; no representa una plantilla mensual ni una curva de Rayleigh.

#keep[
  #phase-bars("avgStaff", "FSP", luma(45))
  #caption-note[Personal promedio por fase en personas equivalentes a tiempo completo (FSP): esfuerzo de la fase / duración de la fase.]
]

== Esfuerzo apilado por actividad y fase

#keep[
  #set text(size: 11pt)
  #let maximum-phase-effort = calc.max(..result.phases.map(phase => phase.effortPM))
  #for phase in result.phases [
    #let total = phase.effortPM
    #grid(
      columns: (27%, 1fr, 18%),
      column-gutter: 8pt,
      row-gutter: 6pt,
      align: (left + horizon, left + horizon, right + horizon),
      [#phase-label(phase)],
      box(width: 100%, height: 14pt, fill: luma(235), inset: 0pt)[
        #for (index, activity) in phase.activities.enumerate() [
          #let fraction = if maximum-phase-effort > 0 { activity.effortPM / maximum-phase-effort } else { 0 }
          #box(width: 100% * fraction, height: 14pt, fill: palette.at(index), inset: 0pt)[]
        ]
      ],
      [#fmt(total) PM],
    )
  ]
  #block(above: 6pt, below: 0pt, width: 100%)[
    #set text(size: 10.5pt)
    #let legend-items = result.phases.at(0).activities.enumerate().map(pair => [
      #box(width: 9pt, height: 9pt, fill: palette.at(pair.at(0)), stroke: 0.3pt + luma(110), inset: 0pt) #h(3pt) #activity-label(pair.at(1).key, pair.at(1).name)
    ])
    #grid(
      columns: (1fr, 1fr),
      column-gutter: 14pt,
      row-gutter: 5pt,
      ..legend-items,
    )
  ]
  #caption-note[La longitud total de cada barra representa el esfuerzo de la fase, proporcional al máximo entre fases; cada segmento corresponde a la distribución WBS de actividades aplicada a dicho esfuerzo.]
]

== Actividades por fase

El desglose siguiente presenta la participación porcentual y el esfuerzo en persona-mes de cada actividad WBS en las cuatro fases del modelo.

#for phase in result.phases [
  == #phase-label(phase)
  #keep[
    #table(
      columns: (1.7fr, 0.8fr, 1fr),
      align: (left, right, right),
      inset: (x: 6pt, y: 4.5pt),
      stroke: none,
      table.hline(stroke: rule-strong),
      table.header([*Actividad*], [*% de fase*], [*Esfuerzo (PM)*]),
      table.hline(stroke: rule-header),
      ..phase.activities.map(activity => (
        [#activity-label(activity.key, activity.name)],
        [#pct(activity.pct)],
        [#fmt(activity.effortPM)],
      )).flatten(),
      table.hline(stroke: rule-strong),
    )
    #caption-note[Esfuerzo de fase: #fmt(phase.effortPM) PM · Duración: #fmt(phase.scheduleMonths) meses · Promedio: #fmt(phase.avgStaff) FSP · Costo: #project.currency #fmt(phase.cost).]
  ]
]

== Advertencias del cálculo

#if result.warnings.len() == 0 [
  El cálculo no registró advertencias de validación.
] else [
  A continuación se relacionan las advertencias de validación registradas (#warning-count-label(result.warnings.len())):
  #let warning-items = result.warnings.map(warning => [
    #strong[#severity-label(warning.severity)] (#warning.field): #warning.message
  ])
  #list(..warning-items)
]

== Notas del proyecto

#if inputs.notes == "" [
  No se registraron notas para este proyecto.
] else [
  #block(
    width: 100%,
    inset: (left: 10pt, y: 2pt),
    stroke: (left: 0.6pt + luma(120)),
    breakable: true,
  )[
    #text(inputs.notes)
  ]
]

= 3. Conclusiones

El modelo COCOMO II.2000 Post-Architecture, aplicado a los datos registrados del proyecto #strong[#project.name], estima un tamaño efectivo de #strong[#fmt(result.sizeKsloc) KSLOC], un esfuerzo total de #strong[#fmt(result.totalEffortPM) PM], una duración de #strong[#fmt(result.scheduleMonths, digits: 1) meses], un personal promedio de #strong[#fmt(result.averageStaff) FSP], #strong[#fmt(result.totalHours) horas] de trabajo y un costo total de #strong[#project.currency #fmt(result.totalCost)].

La estimación resulta de un esfuerzo nominal de #fmt(result.nominalEffortPM) PM, calculado con un exponente de escala E = #fmt(result.exponentE) y un EAF = #fmt(result.eaf), ajustado por el multiplicador de SCED (#fmt(result.sced.multiplier)) y complementado con #fmt(result.autoEffortPM) PM de esfuerzo de traducción automática. El personal promedio expresa la relación entre el esfuerzo total y la duración, por lo que no constituye una curva mensual de dotación.

#if result.warnings.len() == 0 [
  El cálculo no registró advertencias de validación. Aun así, la estimación debe considerarse un resultado paramétrico dependiente de los supuestos ingresados y de la calidad de los datos de entrada.
] else [
  El cálculo registró #warning-count-label(result.warnings.len()) de validación (véase la sección «Advertencias del cálculo»). Se recomienda revisar los campos señalados y recalcular el informe antes de utilizar estas cifras como base para compromisos de alcance, plazo o presupuesto.
]

De forma prudente, se recomienda validar los datos de entrada con los responsables técnicos y de negocio, mantener registrados los supuestos utilizados y actualizar la estimación ante cambios en el alcance, los requisitos o las condiciones del proyecto. Asimismo, conviene recalibrar el modelo con mediciones históricas propias cuando estén disponibles y utilizar la distribución por fases, y no el personal promedio, como referencia para la planificación de la dotación. La estimación es un instrumento de apoyo y no sustituye el juicio experto.

= 4. Referencias

#set par(hanging-indent: 1.2em, spacing: 6pt)

Boehm, B. W., Abts, C., Brown, A. W., Chulani, S., Clark, B. K., Horowitz, E., Madachy, R., Reifer, D., & Steece, B. (2000). #emph[Software Cost Estimation with COCOMO II]. Prentice Hall.

Boehm, B. W., et al. (2000). #emph[COCOMO II Model Definition Manual] (Version 2.1). University of Southern California, Center for Software Engineering.

Boehm, B. W. (1981). #emph[Software Engineering Economics]. Prentice Hall.
