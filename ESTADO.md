# Estado de Geoda

**Versión en curso:** 0.2, El riesgo.
**Fase:** plan corto enseñado al usuario. **Esperando su visto bueno: no programar antes.**

**Versiones cerradas:** 0.1, El golpe (commit `23e57b0`). El usuario la dio por buena el 24-12-2026, sin pedir cambios.

**Cómo se juega:** enlace privado de claude.ai (PC y móvil) o el archivo único `geoda.html` con doble clic. Se genera con `npm install` y `npm run build`, que lo deja en `dist/index.html`.

## Hecho (0.1)

- Golpe flojo y fuerte con cinco niveles, martillo, pausa, sacudida, grietas que avanzan, esquirlas, polvo, destello, sonido y vibración.
- Reglas sin azar durante la partida: cuentan la dureza, las vetas, el sitio y la fuerza. Entre 3 y 12 golpes.
- Señales de que está cerca: luz por las grietas, polvo, crujidos y temblor, con distinta mezcla en cada piedra.
- Barro que salta, apertura en dos mitades, nombre de la piedra y piedra nueva.
- Ocho minerales con cuatro paletas, seis rocas, seis formas y seis tamaños. Por dentro cambian el ancho del ágata y cómo crecen los cristales (parejos, gigantes, finos, en corona, de fondo).
- Tres acabados especiales: cristales brillantes, vetas de oro y galaxia en movimiento.
- Girar, acercar, lupa y cancelar, con ratón y con dedos.
- Opciones: calidad (automática, baja, media, alta), sonido, sacudida, destellos y vibración.
- Galería de 100 piedras (`#galeria`) y enlace a una piedra concreta (`#piedra-N`).

## Comprobado (0.1)

- Pruebas de las reglas: 10 de 10.
- Gestos con ratón y con dedos simulados: 25 de 25.
- Las 100 piedras de la galería miradas una a una, abiertas. Cerradas, solo 14.
- Tamaños de 320, 390, 768, 844 (tumbado) y 1000 puntos de ancho.
- El archivo único se abre sin conexión y no pide nada a internet.
- El sonido se ha grabado y medido (no satura), pero nadie lo ha escuchado todavía.

## Qué falla

- La etiqueta `v0.1` no está en GitHub: rechaza las etiquetas enviadas desde esta sesión (error 403). Corresponde al commit `23e57b0` y hay que crearla a mano o desde otra sesión.
- En pantallas muy pequeñas (320 de ancho), la segunda línea del nombre roza la mitad de atrás.
- En algunas aperturas las mitades se rozan un instante al separarse.
- Con calidad baja se notan los bordes dentados.

## No se puede comprobar desde aquí

- Safari de iPhone, Chrome en un Android real, vibración, cómo suena de verdad y la fluidez (60 imágenes por segundo en PC, 30 en móvil): la máquina de trabajo no tiene tarjeta gráfica ni Safari. Lo tiene que probar el usuario.

## Decisiones tomadas

- El proyecto se guarda en el repositorio público `Aaronzzz07/juego-segun-plan.md-version-0.1` de GitHub, en la rama `main`. Se trabaja siempre desde ahí.
- Acabados especiales en 1 de cada 4 piedras, solo en la 0.1, para poder verlos. Las frecuencias del plan llegan en la 0.4.
- Ocho minerales de muestra con cuatro paletas cada uno: amatista, citrino, cuarzo ahumado, celestina, fluorita, calcita, dioptasa y rodocrosita.
- En el móvil, mover el dedo antes de que salga la lupa gira la piedra. Con la lupa fuera, mueve la puntería; sacar el dedo de la piedra cancela el golpe.
- Ninguna piedra se abre antes del golpe 3 ni pasa del 12.
- El golpe fuerte solo tiene ventajas por ahora. El riesgo llega con la rotura, en la 0.2.
- Se juega en un enlace privado de claude.ai y también con un único archivo HTML en el PC.
- `src/config.ts` reúne todos los números que se pueden ajustar.

## Tres ajustes propuestos en la 0.1

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. La fuerza de la sacudida y la duración de la pausa en cada golpe.
2. Cuánto avisa la piedra cuando está a punto de abrirse.
3. El tiempo de la apertura: tensión, caída y espera hasta poder pedir otra.

## Pendiente de decidir

- En la 0.2: qué enlace usarán los amigos. Propuesta hecha: el mismo enlace de claude.ai, compartido por el usuario desde su menú.
- Antes de la 0.3: si el precio sube por tandas de 12 piedras o poco a poco con cada piedra.
