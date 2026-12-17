# Construcción y releases

## Requisitos

### Aplicación web

- Node.js `>=22.23.4` (CI utiliza Node 24).
- npm.

### Aplicación de escritorio Windows

- Rust stable y Cargo, instalados mediante [rustup](https://rustup.rs).
- Visual Studio Build Tools con la carga **Desktop development with C++**
  (incluye MSVC y Windows SDK).
- WebView2 Runtime para ejecutar la aplicación; Windows 10/11 actuales suelen
  incluirlo. El instalador puede descargar el bootstrapper si no está presente.
- Si falta el runtime, puede instalarse desde el [sitio oficial de WebView2](https://developer.microsoft.com/microsoft-edge/webview2/).
- Para compilar MSI, la característica opcional VBScript debe estar habilitada
  en Windows.

## Desarrollo y builds locales

```sh
npm ci
npm run dev                 # Aplicación web
npm run check
npm run check:version
npm test
npm run build               # Salida web estática en dist/
npm run dev:desktop         # Ventana Tauri + servidor Astro
npm run build:desktop       # Instaladores Windows
```

El build de escritorio ejecuta `npm run build` antes de empaquetar. Los
instaladores se generan en `src-tauri/target/release/bundle/`. La app funciona
sin conexión **después de instalarla**; instalar WebView2 desde el
bootstrapper puede requerir conexión si el runtime no está en el equipo.

Los comandos `npm run check`, `npm test` y `npm run build` no requieren Rust.
Los comandos de Tauri sí.

## Versionado y publicación

`package.json` es la fuente de versión para Tauri (`src-tauri/tauri.conf.json`
apunta a ese archivo). `src-tauri/Cargo.toml` debe tener la misma versión. Antes
de publicar, actualiza ambos valores y el changelog; comprueba la sincronía y
que el tag coincide con la versión:

```sh
npm run check:version
```

En GitHub Actions también se valida que un tag `vX.Y.Z` corresponda a la
versión declarada como `X.Y.Z`.

La CI ejecuta comprobaciones, pruebas y build web en pull requests y cambios a
`main`. Para generar una release de escritorio:

1. Integra los cambios aprobados y actualiza la versión en `package.json` y
   `src-tauri/Cargo.toml` siguiendo SemVer.
2. Actualiza `CHANGELOG.md` y confirma que CI pasa.
3. Crea y publica el tag que corresponda exactamente a la versión, por ejemplo
   `v0.0.1` para la versión configurada actualmente.
4. El workflow `Release Desktop` valida el proyecto y publica los instaladores
   NSIS (`.exe`) y MSI en la GitHub Release asociada.

No publiques tags hasta haber probado el instalador en un Windows limpio. Los
instaladores actualmente no están firmados y pueden mostrar advertencias de
SmartScreen. Las descargas de GitHub Releases son la distribución binaria; el
código fuente se puede descargar desde **Code → Download ZIP** o clonando el
repositorio.

## Solución de problemas

- **Puerto 4321 ocupado:** cierra el proceso que lo usa o configura el mismo
  puerto en Astro y `src-tauri/tauri.conf.json`.
- **Error de linker/MSVC:** instala o repara la carga *Desktop development
  with C++* de Visual Studio Build Tools y Windows SDK.
- **Error al construir MSI (`light.exe`/VBScript):** habilita VBScript en las
  características opcionales de Windows.
- **La app no abre por falta de WebView2:** instala Microsoft Edge WebView2
  Runtime y vuelve a iniciar la aplicación.
- **Versiones distintas:** ejecuta `npm run check:version` y sincroniza
  `package.json` con `src-tauri/Cargo.toml`.
- **La ventana de desarrollo está en blanco:** verifica que Astro use
  `http://localhost:4321` y que no haya otro proceso ocupando el puerto.
