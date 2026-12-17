# Plan para generar un binario multiplataforma de la Calculadora COCOMO II.2000

> **Alcance de este documento:** plan de ejecución y registro de estado para
> preparar primero un MVP Windows y, después, ampliar a macOS/Linux. La descarga
> de instaladores publicados y la descarga del código fuente son flujos
> distintos; este plan no implica que exista ya una release publicada.

## 1. Objetivo general, contexto y resultado esperado

### 1.1 Objetivo general

Generar primero un ejecutable instalable para **Windows** y, después, binarios
para **macOS** y **Linux**, de modo que toda la suite de herramientas COCOMO
disponible hoy en el navegador pueda descargarse desde el repositorio
(GitHub Releases), instalarse en el equipo del usuario y usarse **sin**
`npm run dev`, sin Node y sin clonar el proyecto.

Al clonar el repositorio, la documentación debe permitir a cualquier
contribuyente: (a) descargar la última versión compilada, (b) ejecutar la
aplicación web en desarrollo y (c) recompilar el binario localmente.

### 1.2 Contexto y estado actual

| Aspecto | Estado actual |
| --- | --- |
| Stack | Astro 7 + Svelte 5 + TypeScript |
| Aplicación | Calculadora COCOMO II.2000 (modelo Post-Architecture), UI retro Win95/98 (`98.css`) |
| Nombre en `package.json` | `calculator-cocomo-ii`, versión `0.0.1` |
| Desarrollo | `npm run dev` (Astro sirve en `http://localhost:4321` por defecto) |
| Producción web | `npm run build` genera `dist/` estático |
| Motor de cálculo | Puro, en `src/lib/engine/`; **no hay que reescribirlo** |
| Pruebas / chequeos | `npm test` (Vitest) y `npm run check` (`astro check`) |
| Node requerido | `>=22.23.4` (campo `engines` de `package.json`) |
| Binario de escritorio | Tauri v2 compilado localmente; MSI y NSIS generados y ejecutable iniciado. Aún no hay release publicada. |

### 1.3 Principio rector: Windows primero, multiplataforma después

1. **Windows primero.** Es la plataforma del entorno de desarrollo actual y la
   del público objetivo inmediato (equipos docentes/administrativos con
   Windows). Se valida el MVP completo —configuración, build, instalador,
   descarga desde Releases— antes de pagar el costo de las otras plataformas.
2. **Multiplataforma después.** Una vez estabilizado el pipeline de Windows,
   se amplía la matriz de CI a Linux y macOS (Objetivo futuro, §4), sin tocar
   el motor ni la UI.
3. **Tauri v2 como tecnología de empaquetado.** Tauri empaqueta el `dist/`
   estático existente dentro de un WebView nativo del sistema operativo. No
   exige reescribir la app: Astro/Svelte siguen siendo el frontend, y Rust
   solo aporta la cáscara nativa y el instalador. Resultado: binarios pequeños
   (orden de pocos MB) frente a alternativas basadas en Chromium embebido.

### 1.4 Resultado esperado

Al terminar los Objetivos 1 y 2:

- Un tag `vX.Y.Z` en el repositorio genera automáticamente, en GitHub
  Releases, un instalador de Windows (`.msi` y/o `.exe`/NSIS) listo para
  descargar, instalar y ejecutar sin herramientas de desarrollo.
- La Calculadora COCOMO completa (tamaño, reutilización, factores de escala,
  16 multiplicadores, SCED, resultados, fases, WBS y gráficos) funciona
  dentro del binario, **offline**, reutilizando sin cambios el motor de
  `src/lib/engine/` y la UI actual.
- El flujo web no se rompe: `npm run dev` y `npm run build` siguen funcionando
  igual que hoy.
- `README.md` y `docs/BUILDING.md` documentan descarga, ejecución y
  compilación local. El código fuente también se obtiene desde GitHub con
  **Code → Download ZIP** o clonando el repositorio; eso no equivale a un
  instalador precompilado.

Al terminar el Objetivo futuro (§4), lo mismo aplica a macOS (`.dmg`) y
Linux (`.AppImage` / `.deb`), con una matriz de artefactos por sistema
operativo publicada en cada release.

## 2. Objetivo 1 — Instalar dependencias y generar la configuración correcta para los releases

Objetivo de esta fase: dejar **toda la infraestructura lista** (dependencias,
configuración de Tauri, pipeline de CI) para que compilar un release sea un
solo comando / un solo tag. Todavía no es el MVP funcional probado por el
usuario final.

### 2.1 Dependencias a instalar

#### Entorno común (todas las plataformas)

| Dependencia | Versión / uso |
| --- | --- |
| Node.js | `>=22.23.4` (el mínimo declarado en `package.json`); local usa Node 24.22.3 y CI usa Node 24 |
| npm | El incluido con la versión de Node compatible; gestor de paquetes del frontend (`npm ci` en CI) |
| Rust stable | Cadena `stable` vía [rustup](https://rustup.rs), con el target de la plataforma anfitriona (`x86_64-pc-windows-msvc` en Windows) |

#### Tauri CLI v2

```sh
npm install --save-dev @tauri-apps/cli@^2
```

- El CLI se instala como **devDependency** y se invoca con `npx tauri …` o
  vía los scripts de `package.json` (§2.2). En CI `npm ci` instala esa
  dependencia; `tauri-apps/tauri-action` ejecuta el build/publicación, no
  sustituye la instalación de la CLI.
- La primera inicialización (`npx tauri init`) genera la carpeta `src-tauri/`
  con `Cargo.toml`, `build.rs`, `src/main.rs` / `src/lib.rs` y
  `tauri.conf.json`. El scaffolding se revisa y se ajusta a los valores de
  §2.3 antes de dar el objetivo por cumplido.

#### Prerrequisitos específicos de Windows (entorno del desarrollador)

| Componente | Para qué |
| --- | --- |
| **Microsoft Edge WebView2 Runtime** | Es el WebView que renderiza la app dentro de la ventana nativa. Ya viene preinstalado en Windows 11 y en la mayoría de Windows 10 actuales; el instalador debe poder descargar/bootstrapear el runtime si falta (ver §6). |
| **Visual Studio Build Tools** (con la carga *Desktop development with C++* y el toolchain MSVC) | Rust compila con el linker de MSVC y Tauri lo necesita para enlazar el binario y generar el instalador. |
| (Opcional) Windows SDK | Incluido normalmente con las Build Tools; necesario para el instalador MSI. |

> En CI (`windows-latest`) estos prerrequisitos ya vienen preinstalados en la
> imagen de GitHub, salvo Rust, que el workflow instala expresamente (§2.5).

### 2.2 Scripts en `package.json`

Se añaden tres scripts, **sin tocar** los existentes (`dev`, `build`,
`preview`, `check`, `test`):

```json
{
  "scripts": {
    "tauri": "tauri",
    "dev:desktop": "tauri dev",
    "build:desktop": "tauri build"
  }
}
```

| Script | Uso |
| --- | --- |
| `npm run tauri -- <subcomando>` | Pasarela directa al CLI (p. ej. `npm run tauri -- icon …`, `npm run tauri add …`) |
| `npm run dev:desktop` | Abre la app en ventana nativa sirviéndose del servidor de Astro en desarrollo |
| `npm run build:desktop` | Compila el frontend (`dist/`) y genera instalador + ejecutable en `src-tauri/target/release/` |

### 2.3 Configuración `src-tauri/tauri.conf.json`

Archivo central de la configuración. Valores fijados para el MVP Windows; las
decisiones de macOS/Linux se mantienen pendientes hasta ejecutar la fase futura
(§4):

| Campo | Valor requerido | Nota |
| --- | --- | --- |
| `build.beforeDevCommand` | `npm run dev` | Comando que levanta el frontend antes de abrir la ventana en desarrollo |
| `build.devUrl` | `http://localhost:4321` | Puerto por defecto de Astro (`astro dev`) |
| `build.beforeBuildCommand` | `npm run build` | Genera el `dist/` estático que Tauri empaqueta |
| `build.frontendDist` | `../dist` | Ruta relativa desde `src-tauri/` a la salida de Astro |
| `identifier` | `io.github.carlosmzh.cocomo-calculator` | Decisión confirmada; no cambiar tras la primera release |
| `productName` | `CALCULATOR COCOMO II.2000` | Nombre visible e instalador, confirmado |
| `version` | `../package.json`; `Cargo.toml` debe coincidir | `package.json` es la fuente usada por Tauri; `npm run check:version` verifica la versión de Cargo |
| `app.windows[]` | Una ventana principal | `title`, `width`/`height` iniciales (referencia: 1280×800) y `minWidth`/`minHeight` razonables para que la UI retro no se rompa; `resizable: true` |
| `app.security.csp` | Política explícita de recursos locales e IPC | CSP restrictiva configurada; probarla en el build de escritorio antes de la primera release |
| `bundle.active` | `true` | Habilita la generación de instaladores |
| `bundle.targets` | `["msi", "nsis"]` | Se publican ambos formatos; MSI requiere la característica opcional VBScript para compilar en Windows |
| `bundle.icon` | Set generado desde `src-tauri/icons/app-icon.svg` | Se incluyen los iconos para los bundles desktop de Tauri |
| `bundle.category` / `bundle.shortDescription` / `bundle.longDescription` | Textos de la Calculadora COCOMO II.2000 | Aparecen en el instalador y en metadatos del sistema |

#### 2.3.1 Iconos

- Se parte del SVG `src-tauri/icons/app-icon.svg` (512×512) como fuente del icono.
- Se genera el set con la herramienta de Tauri:
  `npm run tauri -- icon src-tauri/icons/app-icon.svg --output src-tauri/icons` → produce `.ico` (Windows),
  `.icns` (macOS) y los `.png` en los tamaños anteriores.
- Los iconos de Windows (`.ico`) ya se necesitan en la fase 1; `.icns` y el
  resto del set se completan del todo en el Objetivo futuro (§4).

#### 2.3.2 Nota sobre `Cargo.toml` y `Cargo.lock`

- `src-tauri/Cargo.toml` declara la dependencia `tauri` v2 (con las features
  mínimas necesarias; por defecto ninguna *bundle feature* extra).
- `src-tauri/Cargo.lock` **sí se versiona** en git (es una aplicación, no una
  librería): garantiza builds reproducibles en CI.

### 2.4 `.gitignore`

Añadir a la sección de salidas de herramientas:

```gitignore
# Tauri / Rust
src-tauri/target/
```

- `src-tauri/target/` puede pesar GBs y nunca debe entrar en el repositorio.
- **No** ignorar `src-tauri/Cargo.lock` ni `src-tauri/tauri.conf.json`.
- El `dist/` de Astro ya está ignorado y el instalador final se publica como
  artefacto del release, no como archivo del repo.

### 2.5 Pipeline GitHub Actions: `.github/workflows/release-desktop.yml`

Un único workflow de releases, disparado por tag:

```yaml
name: Release Desktop
on:
  push:
    tags:
      - "v*"
# … (resto de pasos según el detalle siguiente)
```

**Primera fase: un solo runner (`windows-latest`).**

| Paso del job | Detalle |
| --- | --- |
| Runner | `windows-latest` (único elemento de la matriz en esta fase) |
| Checkout | `actions/checkout@v7` |
| Node | `actions/setup-node` con Node 24 y caché de npm; instalación con `npm ci` |
| Rust | `actions-rust-lang/setup-rust-toolchain@v1` (o `dtolnay/rust-toolchain@stable`), con caché de Cargo |
| Dependencias del frontend | `npm ci` (instala también `@tauri-apps/cli`) |
| Build + publicación | `tauri-apps/tauri-action@v1` con `GITHUB_TOKEN`, configurado con tag/nombre de release y `args: --bundles msi,nsis` |
| Resultado | El instalador `.msi`/`.exe` queda adjunto a la GitHub Release creada para el tag `vX.Y.Z` |

**Versionado sincronizado (regla obligatoria).** `package.json` es la fuente de
versión que consume Tauri mediante `../package.json`. `Cargo.toml` debe tener la
misma versión y `npm run check:version` falla si hay desajuste. Antes de crear
cada tag se debe ejecutar esta comprobación:

- `package.json` → `"version"` (fuente de verdad recomendada).
- `src-tauri/tauri.conf.json` → `"version": "../package.json"`.
- `src-tauri/Cargo.toml` → `package.version`.

**Flujo de release resultante:**

1. Se actualiza la versión en `package.json` y `src-tauri/Cargo.toml`, y se
   verifica con `npm run check:version`.
2. `git tag vX.Y.Z && git push origin vX.Y.Z`.
3. El workflow valida que el tag coincida con la versión, compila en
   `windows-latest` y adjunta los instaladores a la
   GitHub Release del tag.

> Opcional pero recomendado: añadir `workflow_dispatch` para poder lanzar una
> compilación de prueba sin crear tag, con el artefacto solo como *build
> artifact* de la corrida (no publicado en Releases).

### 2.6 Checklist de entregables — Objetivo 1

- [x] Node `>=22.23.4` y npm verificados en local (`node -v`, `npm -v`); CI usa Node 24.
- [x] Rust stable instalado y verificable (`rustc --version`, `cargo --version`).
- [x] `@tauri-apps/cli` v2 instalado como devDependency (`npm i -D @tauri-apps/cli@^2`).
- [x] En Windows: WebView2 comprobado y Visual Studio Build Tools (C++) detectadas por Tauri.
- [x] Scripts `tauri`, `dev:desktop`, `build:desktop` y `check:version` añadidos a `package.json` sin alterar los comandos web existentes.
- [x] Carpeta `src-tauri/` generada y configurada con `beforeDevCommand`, `devUrl` (puerto 4321), `beforeBuildCommand`, `frontendDist`, identificador, ventana e instaladores.
- [x] Iconos generados desde `src-tauri/icons/app-icon.svg` para Windows/macOS/Linux.
- [x] `src-tauri/target/` añadido a `.gitignore`.
- [x] `src-tauri/Cargo.lock` generado y versionado como lockfile de la aplicación.
- [x] `.github/workflows/release-desktop.yml` creado, disparado por tag `v*`, con `windows-latest` y `tauri-apps/tauri-action@v1`.
- [x] Versionado verificado por `npm run check:version` (`package.json` ↔ `Cargo.toml`; Tauri lee `package.json`).

### 2.7 Criterios de aceptación — Objetivo 1

- [x] El build `npm run build:desktop` completa en el entorno Windows con
  Rust/MSVC instalado.
- [x] `npm run tauri -- --version` responde con la v2 del CLI.
- [ ] Crear y empujar un tag de prueba que coincida exactamente con la versión
  declarada (p. ej. `v0.0.1` en un fork/rama controlada) ejecuta el workflow en
  `windows-latest` y adjunta al menos un
  artefacto instalable a la Release correspondiente.
- [x] La validación local rechaza un tag cuyo nombre no coincide con la versión.
- [ ] Si las versiones no coinciden, el workflow falla **antes** de publicar
  nada (no se acepta una release con versiones cruzadas).

## 3. Objetivo 2 — Desarrollo e integración para tener todo funcionando (MVP Windows)

Objetivo de esta fase: que la Calculadora COCOMO completa funcione dentro del
binario de Windows, compilado localmente y en CI, lista para descargar y usar.
El build local está comprobado; falta verificar el workflow remoto y la
instalación en un Windows limpio antes de anunciar la primera release.

### 3.1 Verificar el build estático: offline y sin CDN

Antes de empaquetar, confirmar que `dist/` es autocontenido:

- [x] `npm run build` termina sin errores y genera `dist/`.
- [x] Inspeccionar `dist/index.html`: ninguna referencia remota de script,
      estilo o media; los recursos de ejecución están en el bundle.
- [ ] Servir `dist/` sin red (o con `npm run preview` y red desactivada) y
      comprobar que la UI carga completa: pestañas, gráficos y recálculo al
      cambiar entradas.
- [x] La app empaquetada carga con los assets locales bajo el protocolo de
      Tauri; el binario iniciado mostró una ventana responsiva.

> Si este paso destapa un recurso externo, se corrige **solo el empaquetado**
> (import local, asset en `public/`), sin tocar el motor de cálculo.

### 3.2 Integrar Tauri dev/build reutilizando motor y UI intactos

- **Sin reescribir** la app: el frontend sigue siendo Astro + Svelte tal cual,
  y el motor sigue viviendo en `src/lib/engine/`. Tauri solo añade la cáscara
  nativa (`src-tauri/`) y abre `dist/` en un WebView2.
- Desarrollo de escritorio:

  ```sh
  npm run dev:desktop   # tauri dev: levanta Astro en :4321 y abre la ventana
  ```

- Build de escritorio:

  ```sh
  npm run build:desktop # tauri build: ejecuta antesBuildCommand y empaqueta
  ```

  Salidas esperadas en `src-tauri/target/release/`: el ejecutable
  (`<productName>.exe`) y, según `bundle.targets`, el instalador
  (`.msi` y/o bundle NSIS `-setup.exe`).

- El código Rust de la cáscara (`src-tauri/src/`) se mantiene **mínimo**: una
  ventana, sin comandos propios salvo que una funcionalidad futura lo exija.
  Nada de lógica COCOMO en Rust: el cálculo sigue en TypeScript.

### 3.3 Mantener intacto el flujo web

- `npm run dev` (web en navegador) debe seguir funcionando exactamente como
  hoy; Tauri es una envoltura adicional, no un reemplazo del modo web.
- `npm run build` sigue generando el `dist/` desplegable en cualquier
  hosting estático.
- Ningún cambio en `src/lib/engine/`, componentes Svelte ni estilos salvo, en
  su caso, el ajuste mínimo de assets de §3.1.

### 3.4 Smoke test funcional con el caso de referencia (8.434 KSLOC)

El caso ya documentado en el `README.md` sirve como prueba de humo dentro del
binario. Entradas:

| Parámetro | Valor |
| --- | --- |
| Método de dimensionamiento | SLOC directo → **8.434 KSLOC** |
| Código reutilizado / adaptado | 0 |
| REVL (volatilidad) | 0 % |
| SCED | Nominal |
| Factores de escala | PREC Nominal, FLEX Alto, RESL Alto, TEAM Alto, PMAT Nominal |
| Drivers en Alto (resto Nominal) | RELY 1.10, RUSE 1.07, LTEX 0.91, TOOL 0.90 |

Resultado esperado en la ventana de escritorio (idéntico al modo web):

| Salida | Valor esperado |
| --- | --- |
| Esfuerzo | **27.43 PM** |
| Cronograma | **10.3 meses** |
| Personal promedio | **2.67 personas** |

### 3.5 Verificación de calidad (en verde antes de compilar el release)

- [x] `npm run check` — `astro check` + TypeScript sin errores.
- [x] `npm test` — Vitest en verde (el motor no se ha tocado).
- [x] `npm run build` — build web sin errores.
- [x] `npm run build:desktop` — build de escritorio sin errores; genera MSI y NSIS.
- Los artefactos generados son `CALCULATOR COCOMO II.2000_0.0.1_x64_en-US.msi`
  (2.87 MiB) y `CALCULATOR COCOMO II.2000_0.0.1_x64-setup.exe` (1.98 MiB);
  quedan en `src-tauri/target/release/bundle/` y no se versionan.

### 3.6 Generación y prueba del instalador Windows

- [x] Generar los instaladores con `npm run build:desktop` y localizarlos en
      `.msi` / `.exe` en `src-tauri/target/release/bundle/`.
- [x] Ejecutar el binario generado y verificar que abre una ventana receptiva
      con el título CALCULATOR COCOMO II.2000.
- [ ] Instalar en una máquina limpia o máquina virtual con Windows 10/11 sin
      herramientas de desarrollo: la app debe funcionar sin Node ni Rust.
- [ ] Comprobar que el acceso directo / entrada en «Aplicaciones» usa el
      nombre e icono correctos, que la ventana abre la Calculadora con la UI
      retro completa y que el smoke test de §3.4 pasa **dentro del binario**.
- [ ] Desinstalar desde el panel de Windows y verificar que no quedan
      residuos anómalos.
- [ ] Publicar vía tag `v*`: el workflow de CI reproduce el mismo artefacto y
      lo adjunta a GitHub Releases (§2.5).

### 3.7 Documentación para el usuario y para quien compila

#### `README.md` (sección nueva o actualizada: «Descargar y ejecutar»)

- [x] Enlace a GitHub Releases y qué archivo descargar según el sistema
      (Windows en esta fase; macOS/Linux cuando lleguen, §4).
- [x] Requisitos: Windows 10/11 con WebView2 (preinstalado en Windows 11;
      cómo instalarlo si falta).
- [x] Aviso de **SmartScreen**: al no estar firmado el binario (decisión
      pendiente, §6), Windows mostrará «Windows protegió su PC» → *Más
      información → Ejecutar de todas formas*.
- [x] Cómo compilar localmente (resumen enlazando a `docs/BUILDING.md`):
      Node ≥22.23.4, Rust stable, Build Tools y `npm run build:desktop`.

#### `docs/BUILDING.md` (nuevo)

- [x] Requisitos completos por plataforma (Node, Rust, WebView2, VS Build
      Tools en Windows; en el futuro, dependencias de Linux/macOS de §4).
- [x] Comandos: web (`dev`/`build`) y escritorio (`dev:desktop`/
      `build:desktop`), scripts disponibles y qué hace cada uno.
- [x] Cómo generar una release: sincronizar versión en los archivos fuente,
      crear el tag `vX.Y.Z`, qué hace el workflow y dónde quedan los
      artefactos.
- [x] Solución de problemas frecuentes: puerto 4321 ocupado, WebView2 ausente,
      error de linker MSVC, mismatch de versiones.

### 3.8 Checklist de entregables — Objetivo 2 (MVP Windows)

- [ ] Build estático verificado offline y sin CDN (§3.1).
- [ ] `npm run dev:desktop` abre la Calculadora en ventana nativa con el
      motor y la UI intactos (§3.2).
- [x] Flujo web (`dev`/`build`/`preview`) sin cambios (§3.3).
- [ ] Smoke test 8.434 KSLOC superado en el binario: 27.43 PM, 10.3 meses,
      2.67 personas (§3.4).
- [x] El caso de referencia de 8.434 KSLOC tiene prueba automatizada en Vitest;
      falta comprobarlo visualmente en la aplicación empaquetada (§3.4).
- [x] `npm run check` y `npm test` en verde (§3.5).
- [ ] Instalador `.msi`/`.exe` generado, instalado, usado y desinstalado en
      una máquina limpia (§3.6).
- [ ] Release `v*` en GitHub con el instalador adjunto, descargable (§3.6).
- [x] `README.md` con descarga/ejecución/compilación y avisos WebView2 y
      SmartScreen; `docs/BUILDING.md` creado (§3.7).

### 3.9 Criterios de aceptación — Objetivo 2 (MVP Windows listo)

El MVP Windows se considera listo para descargar y usar cuando se cumplen
**todos** estos puntos:

1. Un usuario sin herramientas de desarrollo descarga el instalador desde
   GitHub Releases, lo instala y abre la Calculadora COCOMO completa en una
   ventana nativa, sin ejecutar `npm run dev`.
2. La app funciona **sin conexión** (sin CDN ni assets externos) y el caso
   8.434 KSLOC reproduce 27.43 PM / 10.3 meses / 2.67 personas.
3. `npm run check` y `npm test` pasan; el motor de `src/lib/engine/` no ha
   sido modificado.
4. El modo web sigue funcionando igual que antes de la integración.
5. La documentación (`README.md` + `docs/BUILDING.md`) permite repetir tanto
   la descarga como la compilación local desde cero.

## 4. Objetivo futuro — Pasar a ser multiplataforma (macOS y Linux)

> Esta fase **no** empieza hasta que el MVP Windows (§3.9) esté aceptado. El
> cambio principal es ampliar la matriz de CI; el código de la app no debería
> necesitar cambios.

### 4.1 Tabla resumen por sistema operativo

| Plataforma | Runner CI | Artefactos | WebView nativo | Dependencias extra en CI |
| --- | --- | --- | --- | --- |
| Windows | `windows-latest` | `.msi` y/o `.exe` (NSIS) | WebView2 (Edge) | VS Build Tools (preinstaladas en la imagen) |
| Linux | `ubuntu-latest` | `.AppImage`, `.deb` (`.rpm` opcional) | WebKitGTK | `libwebkit2gtk-4.1-dev`, `build-essential`, `curl`, `wget`, `file`, `libxdo-dev`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf` |
| macOS | `macos-latest` | `.app` empaquetado en `.dmg` | WKWebView (del sistema) | Xcode CLT (preinstaladas en la imagen); firma/notarización opcionales (§4.4) |

### 4.2 Linux (`ubuntu-latest`)

- Añadir el runner a la matriz del workflow (§2.5) con un paso previo de
  instalación de dependencias del sistema:

  ```sh
  sudo apt-get update && sudo apt-get install -y \
    libwebkit2gtk-4.1-dev build-essential curl wget file \
    libxdo-dev libssl-dev libayatana-appindicator3-dev \
    librsvg2-dev patchelf
  ```

- `bundle.targets` para Linux: `["appimage", "deb"]` (y `"rpm"` solo si hay
  demanda / infraestructura para probarlo).
- Ojo: la AppImage necesita FUSE (o `--appimage-extract-and-run`) en algunos
  entornos; documentarlo en el `README.md` cuando se publique.
- Probar el `.AppImage` y el `.deb` en una máquina/VM Ubuntu limpia (o
  contenedor) antes de anunciar soporte.

### 4.3 macOS (`macos-latest`)

- Añadir `macos-latest` a la matriz; artefactos `.app` distribuidos dentro de
  un `.dmg` (`bundle.targets: ["dmg"]`).
- Arquitectura: decidir si se compila el target del runner (`aarch64` en los
  runners Apple Silicon actuales) o un binario *universal*
  (`universal-apple-darwin`, requiere ambos targets de Rust instalados).
  Documentar la decisión (§6).
- Sin firmar, macOS bloqueará la app con Gatekeeper («no se puede abrir
  porque procede de un desarrollador no identificado» → clic derecho →
  *Abrir*). Documentar ese camino hasta que exista firma (§4.4).
- La **notarización** (subir el `.dmg` a Apple para escaneo y *stapling*)
  exige: cuenta de Apple Developer Program, certificado *Developer ID
  Application*, y secretos en GitHub Actions (`APPLE_CERTIFICATE`,
  `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD`,
  `APPLE_TEAM_ID`, `KEYCHAIN_PASSWORD`). Solo entonces `tauri-action` firma y
  notariza automáticamente el bundle.

### 4.4 Iconos, firma de código (opcional) e identidad por plataforma

- **Iconos completos:** el set generado con `tauri icon` (§2.3.1) se revisa en
  los tres sistemas: `.ico` (Windows), `.icns` (macOS) y `.png`
  32/128/256/512 (Linux). Un mismo maestro, tres contenedores.
- **Firma Windows (opcional):** un certificado de firma de código (OV/EV)
  elimina el aviso de SmartScreen. Se configuraría con los secretos
  correspondientes (thumbprint/importación del PFX) en el job de Windows.
  Hasta entonces, el aviso queda documentado (§3.7).
- **Firma macOS (opcional):** ver §4.3 (Developer ID + notarización).
- Linux, en principio, no requiere firma para AppImage/`.deb` en este
  contexto de distribución por GitHub Releases.

### 4.5 Pruebas por plataforma y versionado

- Repetir, **en cada SO**, la batería mínima: instalar/ejecutar, smoke test
  8.434 KSLOC (§3.4), comprobar offline, desinstalar.
- Un solo tag `vX.Y.Z` debe publicar los artefactos de los tres SO en la
  misma GitHub Release, todos con la **misma versión** sincronizada
  (`package.json` ↔ `tauri.conf.json` ↔ `Cargo.toml`, §2.5).
- Matriz de artefactos por release (ejemplo con versión `X.Y.Z`):

  | SO | Artefactos esperados |
  | --- | --- |
  | Windows | `CalculadoraCOCOMO_X.Y.Z_x64-setup.exe` y/o `CalculadoraCOCOMO_X.Y.Z_x64.msi` |
  | macOS | `CalculadoraCOCOMO_X.Y.Z.dmg` (contiene el `.app`) |
  | Linux | `Calculadora_COCOMO_X.Y.Z_amd64.AppImage`, `Calculadora_COCOMO_X.Y.Z_amd64.deb` |

  (Los nombres exactos los fija Tauri a partir de `productName`/`version`;
  esta tabla es la referencia de qué debe contener cada release.)

### 4.6 Checklist — Objetivo futuro (multiplataforma)

- [ ] Matriz de CI ampliada a `ubuntu-latest` y `macos-latest` con sus dependencias (§4.1–§4.3).
- [ ] Linux: `.AppImage` y `.deb` generados, probados en Ubuntu limpia y documentados (incl. nota FUSE).
- [ ] macOS: `.dmg` generado y probado; decisión de arquitectura (target del runner vs. universal) tomada y documentada.
- [ ] Set de iconos completo verificado en los tres SO (`.ico`, `.icns`, `.png`).
- [ ] Firma de código Windows y/o notarización macOS: implementadas **o** el aviso al usuario documentado expresamente en el `README.md`.
- [ ] Smoke test 8.434 KSLOC superado en las tres plataformas.
- [ ] `README.md` y `docs/BUILDING.md` actualizados con artefactos, requisitos y avisos por SO.
- [ ] Una única release `vX.Y.Z` contiene los artefactos de los tres sistemas con versión sincronizada.

## 5. Orden de ejecución y dependencias entre objetivos

| Orden | Fase | Depende de | Bloquea a |
| --- | --- | --- | --- |
| 1 | **Objetivo 1** — Dependencias y configuración de releases (§2) | Nada | Todo lo demás; falta compilar y validar con Rust/MSVC |
| 2 | **Objetivo 2** — MVP Windows funcionando y documentado (§3) | Build de escritorio y smoke test Windows (§3.5–§3.6) | Objetivo futuro |
| 3 | **Objetivo futuro** — macOS y Linux (§4) | MVP Windows aceptado (§3.9): solo entonces se amplía la matriz | Releases multiplataforma |

Notas de orden:

- Dentro del Objetivo 1, el orden seguro es: dependencias → scripts →
  `src-tauri/`/`tauri.conf.json` e iconos → `.gitignore` → workflow → prueba
  con tag de prueba.
- Dentro del Objetivo 2, §3.1 (offline/sin CDN) va **antes** de integrar Tauri:
  empaquetar un frontend con recursos externos solo traslada el problema al
  binario. «Offline» significa una vez que la app está instalada; el bootstrapper
  de WebView2 puede necesitar Internet durante la instalación.
- Las decisiones de §6 (formato de instalador y nombre/branding) ya se tomaron
  y están aplicadas en `tauri.conf.json`, workflow y documentación.

## 6. Riesgos y decisiones resueltas/pendientes

### 6.1 Decisiones del MVP y pendientes de la fase futura

| Decisión | Opción adoptada o pendiente | Estado |
| --- | --- | --- |
| **Formato de instalador Windows** | `.msi` y NSIS `.exe` | Decisión confirmada: publicar ambos. MSI para compatibilidad empresarial; NSIS como instalador adicional. |
| **Ejecutable portable** | `.exe` suelto fuera del instalador | No se publica en el MVP: no equivale a instalador portable y puede depender del WebView2 instalado en el equipo. |
| **Nombre / branding** | Paquete npm `calculator-cocomo-ii`; app `CALCULATOR COCOMO II.2000` | Decisión confirmada; identificador estable `io.github.carlosmzh.cocomo-calculator`. |
| **Firma de código** | Sin firma vs. certificados Windows/macOS | Sin firma en MVP, con aviso documentado; firma/notarización como mejora (§4.4). |
| **WebView2 en equipos sin él** | Bootstrapper online, bootstrapper embebido o instalador offline grande | Se mantiene el bootstrapper online por defecto. La app queda offline tras instalarse, pero la primera instalación puede requerir Internet si falta WebView2. |
| **Arquitectura macOS** | Target del runner vs. binario universal (§4.3) | Decidir al llegar al Objetivo futuro; registrar aquí la elección |
| **Idioma del instalador y textos** | Español (público actual) | Español en MVP; revisar si NSIS/MSI permiten elegir idioma |

### 6.2 Riesgos principales

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Build Tools / linker MSVC mal instalados en local | `tauri build` falla con errores crípticos de enlace | Documentar la carga *Desktop development with C++*; CI (`windows-latest`) sirve de referencia reproducible |
| Recursos web externos (CDN) no detectados | Binario que se ve bien con red y se rompe offline | Verificación explícita §3.1 antes de empaquetar |
| Desajuste de versión entre npm y Cargo | Releases con artefactos «X.Y.Z» que contienen otra versión | `npm run check:version` en local y CI (§2.5) + checklist previa al tag |
| Avisos transitivos de npm | `npm audit --omit=dev` reporta 5 vulnerabilidades moderadas en la cadena Astro → SVGO → css-select → css-what | Revisar cuando haya actualización compatible; `npm audit fix --force` propone un downgrade major de Astro y no debe ejecutarse sin evaluar impacto |
| Usuario bloqueado por SmartScreen/Gatekeeper al no firmar | Percepción de «el instalador no funciona» | Avisos claros en `README.md` (§3.7, §4.3); firma como ítem futuro, no bloqueante del MVP |
| Puerto 4321 ocupado en `dev:desktop` | La ventana abre en blanco o error de conexión | Documentado en `docs/BUILDING.md`; Astro permite cambiar puerto con `--port` si se ajusta `devUrl` en consecuencia |
| `src-tauri/target/` versionado por accidente | Repo gigante e ingobernable | `.gitignore` desde el primer commit de la fase (§2.4) |
| WebView2 ausente en Windows | La app no puede abrir hasta instalar el runtime | Bootstrapper del instalador (requiere Internet si falta WebView2) + instrucción manual (§6.1); probar en VM con Windows 10/11 |

## 7. Preparación open source y control de cambios

La distribución distingue entre el código fuente descargable desde el
repositorio público y los instaladores publicados en GitHub Releases. Para que
las contribuciones y futuras mejoras sean trazables, el repositorio incluye:

- CI para pull requests y cambios a `main` (`check`, sincronía de versiones,
  pruebas y build web).
- Releases Windows disparadas por tags `vX.Y.Z`, con validación del tag contra
  la versión de `package.json`/`Cargo.toml`.
- `CHANGELOG.md` y SemVer (`MAJOR.MINOR.PATCH`).
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, plantilla de PR y
  formularios de issues.
- Actualizaciones semanales agrupadas con Dependabot para npm y GitHub Actions.

El repositorio se verificó como público. Antes de anunciar la distribución,
confirmar que Actions esté permitido y el workflow de release tenga permiso
`contents: write`. La primera release binaria sigue pendiente de compilar y
probar.

## 8. Fuera de alcance

- **No reescribir el motor COCOMO.** `src/lib/engine/` es código puro y
  probado (`npm test`); la integración con Tauri no lo toca. Tampoco se
  rehace la UI Svelte ni el estilo retro Win95/98: se reutilizan tal cual.
- **No Electron como primera opción.** Electron empaqueta un Chromium
  completo (≈100+ MB, duplicando el navegador que el usuario ya tiene),
  mientras que Tauri v2 usa el WebView nativo del sistema (WebView2/WKWebView/
  WebKitGTK), produce binarios mucho más pequeños y encaja de forma natural
  con un frontend que ya es `dist/` estático. Si en el futuro apareciera una
  necesidad que solo Electron cubra, se reevaluaría entonces.
- **Estado de ejecución:** la infraestructura inicial y la documentación open
  source están implementadas. El build Tauri, las pruebas en Windows limpio y
  una primera release siguen pendientes; los checklists reflejan ese estado.
- **Sin auto-actualización** (`tauri-plugin-updater`) en el MVP: las versiones
  se distribuyen descargando el instalador de GitHub Releases, como pide el
  objetivo. Añadir updater es una mejora posterior, si se desea.
- **Sin firma de código en el MVP** (ver §6.1): se aceptan y documentan los
  avisos de SmartScreen en Windows (y Gatekeeper en macOS, en su fase).
- **Sin versión móvil** (Android/iOS): fuera del alcance «Windows primero,
  multiplataforma después» entendido como escritorio (Windows/macOS/Linux).

## Apéndice A — Secuencia de comandos para desarrollo y release

```sh
# Instalación (una sola vez por entorno)
node -v                       # >= 22.23.4 (CI usa Node 24)
rustup default stable         # Rust stable
npm ci
npm run tauri -- icon src-tauri/icons/app-icon.svg --output src-tauri/icons

# Desarrollo
npm run dev                   # web (sin cambios)
npm run dev:desktop           # ventana nativa + Astro en :4321

# Verificación y build
npm run check && npm test
npm run check:version
npm run build                 # dist/ web
npm run build:desktop         # instalador en src-tauri/target/release/bundle/

# Release (tras sincronizar versiones, §2.5)
git tag vX.Y.Z && git push origin vX.Y.Z
```

## Apéndice B — Resumen de artefactos por fase

| Fase | Plataforma | Artefacto en GitHub Releases | Estado |
| --- | --- | --- | --- |
| MVP (Objetivo 2) | Windows | `.msi` y/o `.exe` (NSIS) [+ `.exe` portable si se decide, §6.1] | Descargable y usable sin firma (con aviso SmartScreen) |
| Futuro (§4) | macOS | `.dmg` con la `.app` | Gatekeeper hasta firmar/notarizar |
| Futuro (§4) | Linux | `.AppImage`, `.deb` | Listos para descargar y ejecutar |
