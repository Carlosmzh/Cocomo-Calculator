# Contribuir

Gracias por ayudar a mejorar CALCULATOR COCOMO II.2000. Las contribuciones
pequeñas y enfocadas son más fáciles de revisar y mantener.

## Antes de empezar

1. Revisa el [README](README.md), la [especificación técnica](especificacion-tecnica-cocomo2.md)
   y las issues abiertas para evitar trabajo duplicado.
2. Para cambios grandes, abre una issue primero y describe la necesidad y el
   enfoque propuesto.
3. No incluyas datos sensibles, credenciales ni datos de proyectos reales.

## Desarrollo local

Requiere Node.js `>=22.23.4` y npm. Para trabajar en la aplicación web:

```sh
npm ci
npm run dev
```

Antes de enviar un pull request, ejecuta:

```sh
npm run check
npm run check:version
npm test
npm run build
```

Los cambios en `src/lib/engine/` deben conservar el comportamiento matemático
esperado y agregar o actualizar pruebas enfocadas. No cambies tablas o
ecuaciones sin documentar su justificación y fuente.

Para compilar la aplicación de escritorio, sigue [docs/BUILDING.md](docs/BUILDING.md).

## Pull requests

- Explica el problema, la solución y cualquier efecto visible para usuarios.
- Mantén cada PR centrado en un solo cambio funcional.
- Actualiza README, especificación o changelog si cambia el comportamiento o
  el proceso de uso.
- No subas `node_modules/`, `dist/`, `src-tauri/target/` ni secretos.
- Usa mensajes descriptivos y solicita revisión antes de fusionar.

## Versiones y releases

Seguimos versionado semántico (`MAJOR.MINOR.PATCH`) y registramos cambios en
[CHANGELOG.md](CHANGELOG.md). Los instaladores se generan al publicar un tag
`vX.Y.Z`; consulta [docs/BUILDING.md](docs/BUILDING.md).
