# Especificación Técnica Desglosada y Modelo Matemático Completo de COCOMO II.2000

El presente documento constituye la especificación técnica y matemática de referencia del modelo **COCOMO II (Constructive Cost Model II.2000)**, desarrollado por el Center for Software Engineering (CSE) de la Universidad del Sur de California (USC) bajo la dirección del Dr. Barry Boehm. Está diseñado específicamente para servir como guía de implementación directa en software para ingenieros, desarrolladores y arquitectos de sistemas.

---

## 1. Arquitectura General del Motor de Cálculo

El motor de cálculo COCOMO II procesa datos de entrada sobre el tamaño del software, la reutilización de código, las características exponenciales del entorno de desarrollo (Factores de Escala) y los multiplicadores de esfuerzo operacional (Generadores de Costo), produciendo estimaciones de esfuerzo humano, tiempo de desarrollo, perfil de personal y distribución presupuestaria por fases y actividades del ciclo de vida.

### 1.1 Hitos y Endpoints de Estimación
El modelo COCOMO II define dos marcos metodológicos principales de ciclo de vida con sus respectivos puntos de inicio y fin:

*   **Modelo MBASE / RUP (Model-Based Architecting and Software Engineering / Rational Unified Process):**
    *   **Punto Inicial:** Hito *Life Cycle Objectives (LCO)* (o *Inception Readiness Review (IRR)* si se incluye la fase de Inicio).
    *   **Punto Final:** Hito *Initial Operational Capability (IOC)* (o *Product Release Review (PRR)* si se incluye Transición).
    *   *Nota de alcance:* El 100% de la estimación base de desarrollo (\\(PM_{Dev}\\) y \\(TDEV\\)) abarca el tramo entre **LCO e IOC** (Fases de Elaboración y Construcción).
*   **Modelo Cascada (Waterfall):**
    *   **Punto Inicial:** Hito *Software Requirements Review (SRR)* (tras *Life Cycle Concept Review - LCR*).
    *   **Punto Final:** Hito *Software Acceptance Review (SAR)*.

### 1.2 Parámetros Globales de Calibración (COCOMO II.2000)
*   **Coeficiente de Esfuerzo Base (\\(A\\)):** \\(2.94\\)
*   **Exponente Base de Escala (\\(B\\)):** \\(0.91\\)
*   **Coeficiente de Cronograma Base (\\(C\\)):** \\(3.67\\)
*   **Exponente Base de Cronograma (\\(D\\)):** \\(0.28\\)
*   **Productividad de Traducción Automática (\\(ATPROD\\)):** \\(2400.0\\) \\(\text{SLOC / PM}\\)
*   **Horas de Trabajo por Persona-Mes (\\(PH/PM\\)):** \\(152.0\\) horas/mes (configurable por entorno)

---

## 2. Subsistema 1: Sizing e Ingeniería de Reutilización de Código

El tamaño del software es la variable independiente de mayor impacto en el modelo. El tamaño efectivo total (\\(Size\\)) se mide en **KSLOC** (miles de líneas de código fuente lógicas entregadas).

### 2.1 Conteo de Líneas de Código Fuente Lógicas (SLOC)
El modelo se basa en la definición de líneas lógicas de código según el estándar de la Software Engineering Institute (SEI).
*   **Incluye:** Sentencias ejecutables, declaraciones de datos terminadas en delimitador formal (ej. `;` en C/C++/Java), sentencias en código fuente entregado y mantenido bajo control de configuración.
*   **Excluye:** Comentarios, líneas en blanco, código soporte no entregado (salvo arneses de prueba desarrollados al mismo nivel de rigor), código COTS/GFS, macros expandidas automáticamente y encabezados/banners.

### 2.2 Conversión de Puntos de Función No Ajustados (UFP) a SLOC
Cuando los requerimientos se expresan en Puntos de Función No Ajustados (\\(UFP\\)), se utiliza el estándar IFPUG 4.0 ajustado por complejidad y se aplica el factor de conversión por lenguaje de programación (*backfiring*).

#### A. Identificación de los 5 Tipos de Función del Usuario
1.  **Entradas Externas (EI - External Inputs):** Procesos elementales que introducen datos o control a través de la frontera del sistema.
2.  **Salidas Externas (EO - External Outputs):** Procesos elementales que envían datos procesados fuera de la frontera.
3.  **Archivos Lógicos Internos (ILF - Internal Logical Files):** Grupos lógicos de datos mantenidos dentro del sistema.
4.  **Archivos de Interfaz Externa (EIF - External Interface Files):** Grupos lógicos de datos referenciados pero mantenidos por otros sistemas.
5.  **Consultas Externas (EQ - External Inquiries):** Combinaciones de entrada/salida donde la entrada genera un despliegue directo de salida sin actualizar ILFs.

#### B. Matriz de Pesos de Complejidad UFP
Cada elemento se clasifica como *Low*, *Average* o *High* según el número de Tipos de Elementos de Datos (DET), Tipos de Elementos de Registro (RET) o Archivos Referenciados (FTR):

| Tipo de Función | Complejidad Baja (Low) | Complejidad Media (Average) | Complejidad Alta (High) |
| :--- | :---: | :---: | :---: |
| **Internal Logical Files (ILF)** | 7 | 10 | 15 |
| **External Interface Files (EIF)** | 5 | 7 | 10 |
| **External Inputs (EI)** | 3 | 4 | 6 |
| **External Outputs (EO)** | 4 | 5 | 7 |
| **External Inquiries (EQ)** | 3 | 4 | 6 |

Fórmula de Puntos de Función No Ajustados:
\\[UFP = \sum_{k=1}^{5} \left( N_{low, k} \cdot W_{low, k} + N_{avg, k} \cdot W_{avg, k} + N_{high, k} \cdot W_{high, k} \right)\\]

#### C. Factores de Conversión de Lenguaje (SLOC / UFP)
\\[\text{SLOC} = UFP \cdot \text{Ratio}_{\text{Language}}\\]

| Lenguaje de Programación | SLOC / UFP (Default) | Lenguaje de Programación | SLOC / UFP (Default) |
| :--- | :---: | :--- | :---: |
| **Ada 83** | 71 | **HTML 3.0** | 15 |
| **Ada 95** | 49 | **Java** | 53 |
| **Assembly - Basic** | 320 | **JavaScript / Shell** | 107 |
| **Assembly - Macro** | 213 | **Pascal** | 91 |
| **C** | 128 | **Perl** | 27 |
| **C++** | 55 | **PowerBuilder** | 16 |
| **COBOL (ANSI 85)** | 91 | **SQL / Query Default** | 13 |
| **Database Default** | 40 | **Visual Basic 5.0 / 6.0** | 29 |
| **Fourth Generation (4GL)** | 20 | **Visual C++** | 34 |

---

### 2.3 Modelo Matemático de Reutilización No Lineal (ESLOC)

El código adaptado o reutilizado de sistemas previos no se suma en proporción 1:1, sino que se convierte a su equivalente en líneas de código nuevas (\\(ESLOC\\)) mediante el modificador de adaptación \\(AAM\\).

#### A. Factor de Ajuste de Adaptación (\\(AAF\\))
\\[AAF = (0.4 \cdot DM) + (0.3 \cdot CM) + (0.3 \cdot IM)\\]
*   \\(DM \in [0.0, 100.0]\\): Porcentaje de diseño modificado.
*   \\(CM \in [0.0, 100.0]\\): Porcentaje de código fuente modificado.
*   \\(IM \in [0.0, 100.0+]\\): Porcentaje de esfuerzo de integración y pruebas requerido en comparación con código completamente nuevo.

#### B. Modificador de Ajuste por Adaptación (\\(AAM\\)) — Función por Tramos
\\[\text{AAM} = \begin{cases} 
\dfrac{AA + AAF \cdot \left(1 + 0.02 \cdot SU \cdot UNFM\right)}{100}, & \text{si } AAF \le 50 \\[12pt]
\dfrac{AA + AAF + (SU \cdot UNFM)}{100}, & \text{si } AAF > 50 
\end{cases}\\]

#### C. Parámetros de Reutilización y Rangos de Evaluación

1.  **Evaluación y Asimilación (\\(AA\\)):** Esfuerzo de evaluación e integración del componente reutilizable (valores discretos):
    *   \\(AA = 0\\): Ninguno
    *   \\(AA = 2\\): Búsqueda básica de módulos y documentación
    *   \\(AA = 4\\): Pruebas y evaluación (T&E) de módulo leve, documentación
    *   \\(AA = 6\\): Pruebas y evaluación (T&E) considerable, documentación
    *   \\(AA = 8\\): Pruebas y evaluación (T&E) extensas, documentación
2.  **Comprensión del Software (\\(SU\\)):** Incremento porcentual por dificultad de entendimiento del código (rango \\(10\\) a \\(50\\)):
    *   Se obtiene mediante la media ponderada subjetiva de 3 dimensiones:
        *   *Estructura del Código:* \\(50\\) (código espagueti/acoplamiento alto) a \\(10\\) (modularidad fuerte/ocultamiento de información).
        *   *Claridad de la Aplicación:* \\(50\\) (sin correspondencia con el mundo real) a \\(10\\) (correspondencia clara).
        *   *Autodescripción:* \\(50\\) (código oscuro, sin documentación) a \\(10\\) (documentación actualizada y auto-explicativa).
3.  **Desconocimiento del Programador (\\(UNFM\\)):** Factor multiplicativo de familiaridad del desarrollador (rango continuo \\(0.0\\) a \\(1.0\\)):
    *   \\(0.0\\): Completamente familiarizado (trabaja a diario con el código).
    *   \\(0.2\\): Mayormente familiarizado.
    *   \\(0.4\\): Algo familiarizado.
    *   \\(0.6\\): Considerablemente familiarizado.
    *   \\(0.8\\): Mayormente no familiarizado.
    *   \\(1.0\\): Completamente desconocido (nunca ha visto el código).

#### D. Caso Especial: Reutilización de Caja Negra / COTS (Black-Box Reuse)
Cuando un componente preexistente se integra **sin modificar ni el diseño ni el código** (\\(DM = 0\\) y \\(CM = 0\\)):
*   Los factores \\(SU\\) y \\(UNFM\\) se anulan automáticamente (\\(SU \cdot UNFM = 0\\)).
*   La fórmula se simplifica a: \\(AAM = \frac{AA + 0.3 \cdot IM}{100}\\).

#### E. Ecuación Final de Lineas Equivalentes (\\(ESLOC\\))
\\[\text{Equivalent\_KSLOC} = \text{Adapted\_KSLOC} \cdot \left(1 - \frac{AT}{100}\right) \cdot AAM\\]

---

### 2.4 Traducción Automática de Código (\\(PM_{Auto}\\))
Cuando se emplean herramientas automáticas de conversión/traducción de lenguaje:
*   \\(AT \in [0.0, 100.0]\\): Porcentaje de código traducido automáticamente.
*   \\(ATPROD = 2400.0\\) \\(\text{SLOC / PM}\\) (productividad constante por defecto).

Esfuerzo en Personas-Mes por traducción automática:
\\[PM_{Auto} = \frac{\text{Adapted\_SLOC} \cdot \left(\frac{AT}{100}\right)}{ATPROD}\\]

---

### 2.5 Ajuste por Volatilidad de Requerimientos (\\(REVL\\))
\\[REVL \in [0.0, 100.0+]\]: Porcentaje acumulado de código entregado que fue desechado durante el desarrollo debido a cambios evolutivos en requerimientos o interfaces.

Ecuación global de tamaño del producto (\\(Size\\)):
\\[Size = \left(1 + \frac{REVL}{100}\right) \cdot \left( \text{New\_KSLOC} + \text{Equivalent\_KSLOC} \right)\\]

---

## 3. Subsistema 2: Exponente de Escala (\\(E\\)) y Factores de Escala (\\(SF\\))

El exponente \\(E\\) determina si el proyecto experimenta economías (\\(E < 1.0\\)) o deseconomías de escala (\\(E > 1.0\\)).

\\[E = B + 0.01 \cdot \sum_{j=1}^{5} SF_j = 0.91 + 0.01 \cdot \left( PREC + FLEX + RESL + TEAM + PMAT \right)\\]

### 3.1 Tabla de Valores para Factores de Escala (\\(SF_j\\))

| Factor de Escala (\\(SF_j\\)) | Símbolo | Very Low (0) | Low (1) | Nominal (2) | High (3) | Very High (4) | Extra High (5) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Precedentedness** | \\(PREC\\) | 6.20 | 4.96 | 3.72 | 2.48 | 1.24 | 0.00 |
| **Development Flexibility** | \\(FLEX\\) | 5.07 | 4.05 | 3.04 | 2.03 | 1.01 | 0.00 |
| **Architecture / Risk Resolution** | \\(RESL\\) | 7.07 | 5.65 | 4.24 | 2.83 | 1.41 | 0.00 |
| **Team Cohesion** | \\(TEAM\\) | 5.48 | 4.38 | 3.29 | 2.19 | 1.10 | 0.00 |
| **Process Maturity** | \\(PMAT\\) | 7.80 | 6.24 | 4.68 | 3.12 | 1.56 | 0.00 |

### 3.2 Cálculo Alternativo de \\(PMAT\\) vía CMM / KPA (18 Key Process Areas)
Si la madurez de proceso se evalúa mediante las 18 Áreas Clave de Proceso del SEI CMM:
1.  Cada KPA se califica en porcentaje de cumplimiento \\(KPA\%_i \in [0, 100]\\) (usando la escala Likert: *Almost Always* = 100%, *Frequently* = 75%, *About Half* = 50%, *Occasionally* = 25%, *Rarely If Ever* = 1%).
2.  Se calcula el Nivel Equivalente de Madurez de Proceso (\\(EPML\\)):
    \\[EPML = 5 \cdot \frac{\sum_{i=1}^{n} KPA\%_i}{100 \cdot n} \quad (\text{para } n \le 18 \text{ KPAs válidas})\\]
3.  El valor numérico del factor de escala \\(PMAT\\) es:
    \\[PMAT = 7.80 - (1.56 \cdot EPML)\\]

---

## 4. Subsistema 3: Multiplicadores de Esfuerzo (Post-Architecture y Early Design)

### 4.1 Modelo Post-Architecture (17 Multiplicadores de Esfuerzo - \\(EM_i\\))

El Factor de Ajuste de Esfuerzo (\\(EAF\\)) se obtiene mediante el producto de los 17 multiplicadores:
\\[EAF = \prod_{i=1}^{17} EM_i\\]

#### Tabla Oficial de Valores \\(EM_i\\) (COCOMO II.2000)

| Categoría | Generador de Costo | Símbolo | Very Low | Low | Nominal | High | Very High | Extra High |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Producto** | Required Reliability | `RELY` | 0.82 | 0.92 | 1.00 | 1.10 | 1.26 | - |
| | Database Size (D/P ratio) | `DATA` | - | 0.90 | 1.00 | 1.14 | 1.28 | - |
| | Product Complexity | `CPLX` | 0.73 | 0.87 | 1.00 | 1.17 | 1.34 | 1.74 |
| | Developed for Reusability | `RUSE` | - | 0.95 | 1.00 | 1.07 | 1.15 | 1.24 |
| | Documentation Match | `DOCU` | 0.81 | 0.91 | 1.00 | 1.11 | 1.23 | - |
| **Plataforma** | Execution Time Constraint | `TIME` | - | - | 1.00 | 1.11 | 1.29 | 1.63 |
| | Main Storage Constraint | `STOR` | - | - | 1.00 | 1.05 | 1.17 | 1.46 |
| | Platform Volatility | `PVOL` | - | 0.87 | 1.00 | 1.15 | 1.30 | - |
| **Personal** | Analyst Capability | `ACAP` | 1.42 | 1.19 | 1.00 | 0.85 | 0.71 | - |
| | Programmer Capability | `PCAP` | 1.34 | 1.15 | 1.00 | 0.88 | 0.76 | - |
| | Personnel Continuity | `PCON` | 1.29 | 1.12 | 1.00 | 0.90 | 0.81 | - |
| | Applications Experience | `APEX` | 1.22 | 1.10 | 1.00 | 0.88 | 0.81 | - |
| | Platform Experience | `PLEX` | 1.19 | 1.09 | 1.00 | 0.91 | 0.85 | - |
| | Language & Tool Exp. | `LTEX` | 1.20 | 1.09 | 1.00 | 0.91 | 0.84 | - |
| **Proyecto** | Use of Software Tools | `TOOL` | 1.17 | 1.09 | 1.00 | 0.90 | 0.78 | - |
| | Multisite Development | `SITE` | 1.22 | 1.09 | 1.00 | 0.93 | 0.86 | 0.80 |
| | Required Schedule | `SCED` | 1.43 | 1.14 | 1.00 | 1.00 | 1.00 | - |

#### Matriz de Evaluación de Complejidad del Producto (`CPLX`)
Para calificar `CPLX` objetivamente, se evalúa el promedio ponderado de 5 áreas operacionales:

1.  **Operaciones de Control:** Código estructurado simple (VL) \\(\rightarrow\\) Algoritmos recursivos/paralelos (VH) \\(\rightarrow\\) Programación de recursos múltiples en tiempo real duro distribuido (XH).
2.  **Operaciones de Cálculo:** Expresiones simples (VL) \\(\rightarrow\\) Evaluación matricial/vectorial (N) \\(\rightarrow\\) Ecuaciones diferenciales estocásticas (XH).
3.  **Operaciones de Dispositivo:** E/S simple con formato (VL) \\(\rightarrow\\) Manejo directo de interrupciones de hardware y líneas de comunicación (VH/XH).
4.  **Gestión de Datos:** Arreglos simples en memoria (VL) \\(\rightarrow\\) Triggers complejos y coordinación de BD distribuidas (VH/XH).
5.  **Interfaz de Usuario:** Formularios simples (VL) \\(\rightarrow\\) GUI avanzada (N) \\(\rightarrow\\) Multimedia dinámica 3D / Realidad Virtual (XH).

#### Reglas de Validación Inter-Factor
*   Si `RUSE` se califica como **High**, `DOCU` debe ser al menos **Nominal**.
*   Si `RUSE` se califica como **Very High** o **Extra High**, `DOCU` debe ser al menos **High** y `RELY` no debe estar más de un nivel por debajo de `RUSE`.

#### Reglas de Interpolación Intermedia
Para calificaciones continuas o intermedias (ej. \\(Nominal + 0.50\\)):
*   Se aplica interpolación lineal entre los índices tabulados vecinos:
    \\[EM(r) = EM_k + (r - k) \cdot (EM_{k+1} - EM_k) \quad \text{donde } k = \lfloor r \rfloor\\]
*   *Excepción de redondeo:* Si una calificación cae exactamente a medio camino entre incrementos de un cuarto (ej. entre \\(Low+0.50\\) y \\(Low+0.75\\)), se redondea automáticamente hacia la calificación Nominal.

---

### 4.2 Modelo Early Design (7 Multiplicadores Combinados)

En fases muy tempranas donde no hay detalle suficiente para calificar 17 factores, se emplean 7 multiplicadores aglomerados:

\\[EAF_{\text{Early}} = \prod_{i=1}^{7} EM_i\\]

| Cost Driver | Combinación de Origen (Post-Arch) | Extra Low | Very Low | Low | Nominal | High | Very High | Extra High |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **PERS** | `ACAP` + `PCAP` + `PCON` | 2.12 | 1.62 | 1.26 | 1.00 | 0.83 | 0.63 | 0.50 |
| **RCPX** | `RELY` + `DATA` + `CPLX` + `DOCU` | 0.49 | 0.60 | 0.83 | 1.00 | 1.33 | 1.91 | 2.72 |
| **PDIF** | `TIME` + `STOR` + `PVOL` | - | - | 0.87 | 1.00 | 1.29 | 1.81 | 2.61 |
| **PREX** | `APEX` + `PLEX` + `LTEX` | 1.59 | 1.33 | 1.12 | 1.00 | 0.87 | 0.74 | 0.62 |
| **FCIL** | `TOOL` + `SITE` | 1.43 | 1.30 | 1.10 | 1.00 | 0.87 | 0.73 | 0.62 |
| **RUSE** | `RUSE` | - | - | 0.95 | 1.00 | 1.07 | 1.15 | 1.24 |
| **SCED** | `SCED` | - | 1.43 | 1.14 | 1.00 | 1.00 | 1.00 | - |

---

## 5. Subsistema 4: Motor de Cálculo Principal

### 5.1 Ecuación de Esfuerzo Nominal (\\(PM_{NS}\\))
El esfuerzo nominal de desarrollo excluye el generador de costo de restricción de cronograma `SCED`:
\\[PM_{NS} = A \cdot Size^E \cdot \left( \prod_{i=1}^{16} EM_i \right) \quad (\text{para } A = 2.94)\\]

### 5.2 Ecuación de Esfuerzo Total de Desarrollo (\\(PM_{Dev}\\))
\\[PM_{Dev} = (PM_{NS} \cdot SCED\_EM) + PM_{Auto}\\]

### 5.3 Tiempo de Desarrollo / Cronograma (\\(TDEV\\))
El exponente del cronograma (\\(F\\)) se deriva linealmente del exponente de escala (\\(E\\)):
\\[F = D + 0.2 \cdot (E - B) = 0.28 + 0.2 \cdot (E - 0.91)\\]

La duración en meses de calendario (\\(TDEV\\)) es:
\\[TDEV = \left[ C \cdot (PM_{NS})^F \right] \cdot \frac{SCED\%}{100} \quad (\text{para } C = 3.67)\\]

Donde los valores de porcentaje de compresión/expansión de `SCED%` son:
*   *Very Low (75% de nominal)* \\(\implies EM = 1.43\\)
*   *Low (85% de nominal)* \\(\implies EM = 1.14\\)
*   *Nominal (100% de nominal)* \\(\implies EM = 1.00\\)
*   *High (130% de nominal)* \\(\implies EM = 1.00\\)
*   *Very High (160% de nominal)* \\(\implies EM = 1.00\\)

### 5.4 Personal Promedio (\\(FSP\\)) y Esfuerzo en Horas
*   **Personal Promedio a Tiempo Completo (Full-time Software Personnel):**
    \\[FSP = \frac{PM_{Dev}}{TDEV}\\]
*   **Total de Horas Laborales Estimadas:**
    \\[\text{Total\_Hours} = PM_{Dev} \cdot PH\_per\_PM \quad (\text{donde } PH\_per\_PM = 152.0)\\]

---

## 6. Subsistema 5: Algoritmo Completo para Proyectos Multimódulo

Para proyectos compuestos por \\(N\\) submódulos independientes donde cada módulo tiene su propio tamaño y sus propios multiplicadores de esfuerzo (\\(EM_{j, m}\\)), pero comparten los factores de escala del proyecto (\\(SF\\)) y la restricción de cronograma (`SCED`):

1.  **Agregación de tamaño:** \\(Size_{\text{Agg}} = \sum_{m=1}^{N} Size_m\\).
2.  **Esfuerzo básico global:** \\(PM_{\text{Basic}} = A \cdot (Size_{\text{Agg}})^E \cdot SCED\_EM\\).
3.  **Prorrateo de esfuerzo básico por módulo:**
    \\[PM_{\text{Basic}}(m) = PM_{\text{Basic}} \cdot \left( \frac{Size_m}{Size_{\text{Agg}}} \right)\\]
4.  **Aplicación de multiplicadores de módulo:**
    \\[PM_m = PM_{\text{Basic}}(m) \cdot \prod_{j=1}^{16} EM_{j, m}\\]
5.  **Esfuerzo agregado total:** \\(PM_{\text{Agg}} = \sum_{m=1}^{N} PM_m + \sum_{m=1}^{N} PM_{Auto, m}\\).
6.  **Duración global (\\(TDEV\\)):** Recalcular los pasos 2 a 5 omitiendo \\(SCED\_EM\\) para obtener \\(PM'_{\text{Agg}}\\), y aplicar \\(TDEV = C \cdot (PM'_{\text{Agg}})^F \cdot \left(\frac{SCED\%}{100}\right)\\).

---

## 7. Subsistema 6: Modelo de Mantenimiento de Software

El mantenimiento incluye corrección de errores, adaptaciones del entorno y mejoras menores (modificaciones \\(\le 50\%\\) de la base instalada).

### 7.1 Tamaño Ajustado de Mantenimiento (\\((Size)_M\\))
\\[(Size)_M = (Size_{\text{Added}} + Size_{\text{Modified}}) \cdot MAF\\]

Donde el Factor de Ajuste de Mantenimiento (\\(MAF\\)) evalúa la degradación por comprensión del código heredado y desconocimiento del programador:
\\[MAF = 1 + \left( \frac{SU}{100} \cdot UNFM \right)\\]

### 7.2 Multiplicadores Específicos para Mantenimiento (\\(EM_{M, i}\\))
1.  Se excluyen los multiplicadores `SCED` y `RUSE` (se fijan en \\(1.00\\)).
2.  El multiplicador `RELY` utiliza una tabla invertida para mantenimiento:

| Rating `RELY` | Very Low | Low | Nominal | High | Very High |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Multiplicador Mantenimiento (`RELY_M`)** | 1.23 | 1.10 | 1.00 | 0.99 | 1.07 |

### 7.3 Esfuerzo y Personal de Mantenimiento
\\[PM_M = A \cdot ((Size)_M)^E \cdot \left( \prod_{i=1}^{15} EM_{M, i} \right)\\]
\\[FSP_M = \frac{PM_M}{T_M} \quad (\text{para una duración de mantenimiento } T_M \text{ en meses})\\]

---

## 8. Subsistema 7: Desglose por Fases del Ciclo de Vida y WBS (MBASE / RUP y Cascada)

### 8.1 Distribución Porcentual por Fases en MBASE / RUP

El 100% del esfuerzo y cronograma estimado por COCOMO II corresponde al rango entre LCO e IOC (Elaboración + Construcción). Inicio y Transición se calculan como porcentajes adicionales sobre esa base:

| Fase RUP / MBASE | Puntos Extremos de la Fase | Porcentaje de Esfuerzo (% PM) | Porcentaje de Cronograma (% TDEV) |
| :--- | :--- | :---: | :---: |
| **Inception (Inicio)** | IRR \\(\rightarrow\\) LCO | 6% (rango: 2% - 15%) | 12.5% (rango: 2% - 30%) |
| **Elaboration (Elaboración)** | LCO \\(\rightarrow\\) LCA | 24% (rango: 20% - 28%) | 37.5% (rango: 33% - 42%) |
| **Construction (Construcción)** | LCA \\(\rightarrow\\) IOC | 76% (rango: 72% - 80%) | 62.5% (rango: 58% - 67%) |
| **Transition (Transición)** | IOC \\(\rightarrow\\) PRR | 12% (rango: 0% - 20%) | 12.5% (rango: 0% - 20%) |
| **Total Ciclo IECT** | IRR \\(\rightarrow\\) PRR | **118%** | **125%** |

### 8.2 Matriz de Distribución de Esfuerzo por Actividades en RUP / MBASE (%)

| Actividad WBS RUP | Inception (6% PM) | Elaboration (24% PM) | Construction (76% PM) | Transition (12% PM) | Promedio Total IECT |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Management** | 14% | 12% | 10% | 14% | 13% |
| **Environment / CM** | 10% | 8% | 5% | 5% | 7% |
| **Requirements** | 38% | 18% | 8% | 4% | 13% |
| **Design** | 19% | 36% | 16% | 4% | 22% |
| **Implementation** | 8% | 13% | 34% | 19% | 32% |
| **Assessment (Pruebas/V&V)**| 8% | 10% | 24% | 24% | 24% |
| **Deployment** | 3% | 3% | 3% | 30% | 7% |
| **Total Fase** | **100%** | **100%** | **100%** | **100%** | **100%** |

---

## 9. Especificación de Implementación para Desarrolladores

### 9.1 Estructura de Objetos de Entrada/Salida (TypeScript / JSON Schema)

```typescript
// Interface de entrada para un componente de software
interface ComponentInput {
  id: string;
  name: string;
  sizingMethod: 'SLOC' | 'UFP';
  newKsloc?: number;
  
  // Parámetros UFP (si sizingMethod == 'UFP')
  ufpCounts?: {
    ilf: { low: number; avg: number; high: number };
    eif: { low: number; avg: number; high: number };
    ei:  { low: number; avg: number; high: number };
    eo:  { low: number; avg: number; high: number };
    eq:  { low: number; avg: number; high: number };
  };
  languageRatio?: number; // SLOC/UFP ratio

  // Parámetros de reutilización
  reuse?: {
    adaptedKsloc: number;
    dm: number;      // 0..100 %
    cm: number;      // 0..100 %
    im: number;      // 0..100+ %
    aa: 0 | 2 | 4 | 6 | 8;
    su: number;      // 10..50
    unfm: number;    // 0.0..1.0
    at: number;      // 0..100 %
  };

  revlPct: number; // 0..100 % Volatilidad de requerimientos

  // 16 Multiplicadores del módulo (excluyendo SCED)
  costDrivers: {
    RELY: number; DATA: number; CPLX: number; RUSE: number; DOCU: number;
    TIME: number; STOR: number; PVOL: number; ACAP: number; PCAP: number;
    PCON: number; APEX: number; PLEX: number; LTEX: number; TOOL: number;
    SITE: number;
  };
}

// Interface para el proyecto global
interface ProjectInput {
  id: string;
  name: string;
  components: ComponentInput[];
  
  // 5 Factores de escala globales (0.0..7.80)
  scaleFactors: {
    PREC: number;
    FLEX: number;
    RESL: number;
    TEAM: number;
    PMAT: number;
  };

  // Restricción de cronograma global
  scedDriver: {
    multiplier: number; // 1.00, 1.14, 1.43, etc.
    schedulePct: number; // 75, 85, 100, 130, 160
  };

  laborRatePerHour: number; // Costo por hora por defecto ($/hora)
  hoursPerPM: number;       // Horas laborales por PM (def: 152)
}

// Interface de salida consolidada
interface CalculationResult {
  aggregateSizeKsloc: number;
  exponentE: number;
  exponentF: number;
  totalEffortPM: number;
  nominalEffortPM: number;
  autoTranslationEffortPM: number;
  scheduleMonths: number;
  averageStaffFSP: number;
  totalCost: number;
  totalHours: number;

  phaseBreakdown: Array<{
    phaseName: string;
    effortPM: number;
    scheduleMonths: number;
    avgStaff: number;
    cost: number;
    activityEffortPM: Record<string, number>;
  }>;
}
```

### 9.2 Reglas de Validación Defensiva y Casos de Borde

1.  **División por Cero en Cronograma:** Si \\(TDEV \le 0.0\\) (debido a un tamaño de entrada igual a cero), el sistema debe retornar \\(FSP = 0.0\\) sin lanzar excepción.
2.  **Límites de Tamaño:** Si el tamaño total del proyecto \\(Size < 0.001\\) KSLOC (menos de 1 línea de código), emitir una advertencia de que la precisión del modelo COCOMO II disminuye en proyectos ultra pequeños.
3.  **Restricciones en Multiplicadores:**
    *   `TIME` y `STOR` no poseen valores para *Very Low* or *Low*. Si el usuario intenta pasarlos, forzar valor por defecto a Nominal (\\(1.00\\)).
    *   `DATA` no posee valor para *Very Low*. Forzar a Low (\\(0.90\\)).
4.  **Validación AAF / AAM:** Si \\(DM = 0\\) y \\(CM = 0\\), forzar \\(SU = 0\\) independientemente de la entrada del usuario.

---

## 10. Conclusión y Resumen de Fórmulas

| Métrica | Ecuación Principal | Parámetros por Defecto |
| :--- | :--- | :--- |
| **Tamaño Ajustado (Size)** | \\(Size = (1 + REVL/100) \cdot (\text{New\_KSLOC} + ESLOC)\\) | \\(ATPROD = 2400\\) |
| **Exponente de Escala (E)** | \\(E = 0.91 + 0.01 \cdot \sum_{j=1}^{5} SF_j\\) | \\(B = 0.91\\) |
| **Esfuerzo Nominal (PM_NS)**| \\(PM_{NS} = 2.94 \cdot Size^E \cdot \prod_{i=1}^{16} EM_i\\) | \\(A = 2.94\\) |
| **Esfuerzo Total (PM_Dev)** | \\(PM_{Dev} = (PM_{NS} \cdot SCED\_EM) + PM_{Auto}\\) | - |
| **Exponente Cronograma (F)**| \\(F = 0.28 + 0.2 \cdot (E - 0.91)\\) | \\(D = 0.28\\) |
| **Cronograma (TDEV)** | \\(TDEV = 3.67 \cdot (PM_{NS})^F \cdot \frac{SCED\%}{100}\\) | \\(C = 3.67\\) |
| **Personal Promedio (FSP)** | \\(FSP = PM_{Dev} / TDEV\\) | \\(PH/PM = 152.0\\) |
