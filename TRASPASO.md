# Traspaso a otra sesión

Resumen para que otra sesión de Claude siga con Geoda. Leer antes `PLAN.md` y `ESTADO.md` enteros: mandan sobre este archivo.

## Dónde estamos (24-12-2026)

- Versiones 0.1 a 0.5 cerradas por el usuario.
- **0.6, La piedra del día:** programada, probada y entregada. El usuario respondió «Vale perfecto, pero antes de seguir…» y pidió este traspaso. No ha dicho expresamente que la dé por buena: preguntárselo antes de cerrarla. El criterio del plan es que sus amigos la jueguen tres días seguidos.
- **0.7:** sin empezar y sin plan enseñado.
- El usuario quiere seguir en otra sesión para conectarla con Obsidian. No ha explicado aún para qué quiere usarlo.

## Lo que ha pedido el usuario

- No toca código. Se le habla en español y sin jerga; Claude programa, prueba y explica cómo abrirlo.
- Solo la versión en curso. Antes de programar cada una, plan corto y esperar su visto bueno.
- La versión la da por buena él, tras jugarla.
- En la 0.4 avisó de que en el PC se quedaba pillada aunque estuviera en calidad baja; en el móvil iba perfecta. Se arregló y no debe volver: reglas en `ESTADO.md`, «Efectos nuevos» y «Arreglo para PC».
- Guardar el trabajo en este repositorio, en `main`, sin pull request. No subir claves, contraseñas, archivos `.env`, lo construido ni paquetes instalados. Si hay duda de si algo es secreto, preguntarle antes de subirlo.
- De los ajustes propuestos en cada versión no ha pedido ninguno.

## Enlace del juego

- https://claude.ai/artifact/Pcp2Vi3KDsqTaWvJKkwBgd (identificador `b7291029-8289-4fe2-be21-0eb3c74d3d82`, versión `1798133807-71d5`, un solo `index.html`).
- Al entregarlo solo podía abrirlo el usuario; lo comparte él desde el menú de la página.
- Para actualizarlo: `npm run build` y sustituir su `index.html` por `dist/index.html`, en el mismo enlace, no en uno nuevo.

## Poner en marcha

- `npm install`; `npx vite --port 5173 --strictPort` para probar; `npx tsc --noEmit`; `npm run build`.
- Pruebas: `node --test --test-timeout=60000 tests/<dia|museo|partida|reglas>.test.ts`. En la entrega pasaban 58 de 58.

## Herramientas de prueba (`herramientas/`)

Guiones de trabajo que manejan el juego con Playwright; no forman parte de él. Se copiaron tal cual: muchos llevan escrita la ruta de la carpeta temporal de la sesión anterior (`/tmp/claude-0/s/989215842917/scratchpad`), que hay que cambiar. Casi todos necesitan el servidor en el puerto 5173. El uso va en la primera línea de la mayoría.

- `dia.cjs`: juega la piedra del día paso a paso, con fecha fingida y capturas.
- `diasauto.cjs` y `partidas5.cjs`: juegan solos muchos días o partidas y comprueban las cuentas.
- `lento5.cjs`: imita un PC lento preparando efectos. Pasarlo siempre que se toque el dibujo. Los tres avisos `PMREM` del arranque ya se conocían.
- `gestos.cjs`, `tocar.cjs`, `copia.cjs`, `cla.cjs`: gestos, tienda, museo y página como la de claude.ai. En `gestos.cjs`, «reading 'giro'» y «no se asienta» son fallos del guion.
- `ref.cjs` y `compara.py`: comparan imágenes de antes y después. Las de referencia no se han guardado: hay que sacarlas antes de cambiar nada.
- `lamina.cjs` y `lamina-dias.cjs`: 100 piedras al azar, o las de los próximos días.

## Pendiente

- Preguntar si la 0.6 queda aprobada. Si lo está: anotar el cierre en `ESTADO.md`, etiqueta `v0.6` y plan corto de la 0.7.
- Las etiquetas `v0.1` a `v0.5` no están en GitHub (error 403) y se pierden con la sesión anterior. Los commits a los que apuntan están en `ESTADO.md`.
- Sin probar: iPhone y Android reales, sonido, vibración, fluidez y copiar el resultado dentro del enlace.
