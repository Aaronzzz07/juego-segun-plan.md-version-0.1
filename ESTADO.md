# Estado de Geoda

**Versión en curso:** 0.4, Las mutaciones.
**Fase:** el usuario la ha jugado («todo perfecto») pero en el PC se le quedaba pillada. Arreglado; falta que lo compruebe en su PC y diga si la da por buena. Se da por buena si alguien enseña su piedra rara a otro, y eso lo dice él. El encargo está al final de `PLAN.md`.

**Versiones cerradas** (las tres aprobadas por el usuario el 24-12-2026, sin pedir cambios):

- 0.1, El golpe: commit `23e57b0`.
- 0.2, El riesgo: commit `5515101`.
- 0.3, La partida: commit `b5e10aa`.

**Cómo se juega:** enlace privado de claude.ai (PC y móvil) o el archivo único `geoda.html` con doble clic. Se genera con `npm install` y `npm run build`, que lo deja en `dist/index.html`.

## Hecho (0.4)

- 24 mutaciones, ocho por capa (recubrimiento, interior y anomalía), con las frecuencias del plan. Cada una tiene su dibujo, sus partículas y su sonido.
- Sorpresas a destiempo: cada cosa rara asoma a una altura distinta en cada piedra, del segundo golpe al último, y ahí salta el precio. Si se rompe, se dice qué más escondía; si se vende antes, no.
- Cuanto más rara, menos aguanta y peor avisa. Hay piedras de hasta 20 golpes.
- Presentación según la rareza: destello, luz de la escena, cámara lenta con cielo propio (6 muy raras) y escena a pantalla completa (3 casi imposibles). Si coinciden varias, manda la más rara.
- Cinco minas a la vista en el estante, con su barro, su mesa, su fondo y su carácter: Cantera, Artigas, Naica, Fosa oceánica y la Luna (la piedra rueda con cada golpe).
- Tres temperamentos nuevos: Hueca, Rebotona y Mentirosa. Con los de antes, seis.
- Galería con dos láminas: 100 al azar, y las 24 mutaciones con las cinco minas. Las de esta segunda son de muestra: aguantan el doble y enseñan pronto lo raro.
- Archivos nuevos: `src/datos/minas.ts`, `src/reglas/capas.ts`, `src/espectaculo.ts`, `src/sonidos-raros.ts` y, en `src/dibujo/`, `ambiente`, `cielo`, `volumen`, `interiores`, `motas`, `pompas` y `rayos`.

## Comprobado (0.4)

- Pruebas de las reglas: 35 de 35.
- Dificultad sin contar la mala suerte (entre paréntesis, la del plan):

| Piedra | Atento | Experto |
| --- | --- | --- |
| Normal | 58,7 % (58) | 80,4 % (79) |
| Rara | 35,6 % (36) | 59,7 % (59) |
| Muy rara | 18,1 % (18) | 37,9 % (37) |
| Casi imposible | 5,8 % | 14,2 % |

- Partidas simuladas (mediana; entre paréntesis, el plan):

| Cómo juega | Tanda | Piedras |
| --- | --- | --- |
| Siempre 3 golpes | 2 (1) | 13 (8) |
| Quiere abrirlas todas | 3 (2) | 35 (20) |
| Lee mal | 2 (3) | 15 (30) |
| Lee bien | 6 (5) | 66 (60) |
| Experto | 11 (11) | 119 (125) |

- Las 24 mutaciones y las cinco minas miradas una a una, abiertas y cerradas, y las nueve escenas grandes en la partida. 100 piedras al azar miradas abiertas; cerradas, 24.
- Escenas miradas en 320, 390, 720, 844 (tumbado) y 1200 puntos de ancho. En calidad alta, solo una.
- Una partida guardada con la 0.3 se abre con su dinero, su tanda y sus mejoras.
- Partidas automáticas con los botones de verdad sobre el archivo único: sin errores, sin dinero negativo, sin pedir nada a internet y sin acumular memoria.
- Gestos de dedo y ratón, dos pestañas, navegador que no deja guardar y toques impacientes.
- Sin destellos, sin sacudida y con movimiento reducido: no hay fogonazos ni temblor y el nombre se lee igual.
- 24 voces distintas grabadas y medidas: ninguna satura. Nadie las ha escuchado.

## Arreglo para PC (0.4)

- **Qué pasaba:** en Windows el navegador traduce cada efecto con el compilador de Direct3D, que se atascaba con los nuestros. Un recubrimiento musgoso tardaba 57 segundos y la madera de la mesa, 22, con la página congelada. Además se tiraban al vender y se repetían con la piedra siguiente. En el móvil eso no existe. La calidad baja no lo cambiaba.
- **Los efectos se han reescrito** para que ese compilador no se atasque. Las imágenes de antes y de ahora son iguales. Medido con el compilador real de Windows en esta máquina: todos los del juego suman 20 segundos (antes, más de 190 sin poder terminarlos); los del arranque, 4,4; el peor, 3,4.
- **Se preparan en segundo plano**, varios a la vez y sin parar la página: los del arranque tras el telón, los de la piedra elegida mientras se mira el estante. Una vez hechos, no se tiran. Si se compra antes de que estén, la pantalla espera a oscuras y, si pasa de un segundo, dice «Limpiando la piedra…».
- **Tope de puntos por calidad** (1,1, 2,2 y 4,2 millones): en un monitor, la baja dibujaba cuatro veces más que en el móvil. Si aun así no llega, baja la nitidez también con la calidad elegida a mano.
- **Aviso en Opciones** si el navegador no usa la tarjeta gráfica, con cómo activarla.
- **Comprobado:** simulando un PC donde cada efecto tarda 0,8 segundos, tras el arranque el juego solo espera a dos efectos de sombras, que en Windows tardan milésimas. Casi 200 compras automáticas sin errores ni acumular memoria, 35 de 35 pruebas, gestos, dos pestañas, cambio de calidad y lámina.
- **Sin comprobar:** un PC con Windows y tarjeta gráfica de verdad.

## Hecho (0.3)

- Tienda: estante de madera en 3D con 12 piedras tapadas de barro, de las que se ve forma, tamaño y precio. Un toque elige y el botón grande compra; al volver queda elegida la primera que se puede pagar.
- Dinero: se empieza con 750 (900 desde la 0.4). Se paga al comprar, se cobra al vender y, si se rompe, se pierde lo que costó. Al vender dice cuánto se gana o se pierde.
- Tandas de 12: cada una cuesta la mitad más y aguanta un 8 % menos. Se pasa sola tras la última piedra, o antes con el botón «Tanda siguiente».
- Tres mejoras sin tope, cada vez más caras y con menos efecto: martillo (cada golpe abre más), pulso (fallar la veta duele menos) y oído (avisos más claros).
- Ruina: cuando no llega ni para la más barata de esta tanda ni de la siguiente. Resumen corto y botón «Empezar otra partida».
- Guardado automático en cada aparato tras cada compra, golpe, venta y mejora. Cerrar o recargar no deshace una rotura, y una piedra a medias sigue como estaba.
- Las piedras de la galería son de muestra: ni cuestan ni pagan.
- `src/reglas/partida.ts` y `mejoras.ts` (reglas), `src/tienda.ts` (botones y precios), `src/dibujo/estante.ts` (estante en 3D), `src/guardado.ts`.

## Comprobado (0.3)

- Pruebas de las reglas: 28 de 28.
- Partidas simuladas (mediana de la tanda en que se arruina y piedras jugadas; entre paréntesis, lo que pide el plan):

| Cómo juega | Tanda | Piedras |
| --- | --- | --- |
| Siempre 3 golpes | 2 (1) | 14 (8) |
| Quiere abrirlas todas | 2 (2) | 21 (20) |
| Lee mal | 2 (3) | 18 (30) |
| Lee bien | 4 (5) | 43 (60) |
| Experto | 11 (11) | 127 (125) |

- Más de 150 compras y 20 ruinas seguidas pulsando los botones de verdad, también en el archivo único: sin errores, sin dinero negativo, sin pedir nada a internet y sin acumular memoria.
- Con toques simulados: comprar, mejorar, vender, pulsar cuatro veces seguidas, dos pestañas abiertas, un navegador que no deja guardar, cambio de calidad, giro de pantalla y galería.
- Recargar con la piedra a medias, abierta, justo tras romperse y arruinado.
- Tienda mirada en 320, 390, 768, 844 (tumbado), 1200 y 1920 puntos de ancho, y en las tres calidades.
- Sonidos nuevos (elegir, comprar, mejorar, estante nuevo y ruina) grabados y medidos: ninguno satura.

## Hecho (0.2)

- Vender o golpear: botón «Vender por N» desde el primer golpe; la cifra sube con cada golpe y salta al abrirse. Al vender llega otra piedra sola.
- Castigo y aguante, separados de la apertura. En la veta se abre más y sufre menos; lejos de ella, un golpe fuerte duele mucho. Repetir en el mismo punto también castiga más.
- Rotura: la luz parpadea y se apaga, la piedra se parte en 17 trozos macizos con sus cristales, que caen y ruedan. Un segundo después del golpe ya se puede pedir otra.
- Al romperse explica por qué y dice por cuánto se podía haber vendido.
- Fisura oculta en 3 de cada 20: al saltar se enseña en rojo por dónde corría.
- Dos avisos separados: luz en las grietas (se abre) y polvo, lascas, temblor y crujido seco (se rompe).
- Terca, Chillona y Traicionera. El nombre sale al terminar la piedra.
- Pistas en las primeras piedras y explicación en el panel de opciones.
- `src/reglas/`: `golpe.ts` (reglas), `avisos.ts` (lo que se deja ver), `valor.ts` (precio). `src/dibujo/rotura.ts`: los trozos.

## Comprobado (0.2)

- Pruebas de las reglas: 16 de 16. Incluyen partidas simuladas con jugadores que apuntan mejor o peor (`tests/jugadores.ts`).
- Dificultad sin contar la mala suerte (entre paréntesis, la del plan):

| Piedra | Atento | Experto |
| --- | --- | --- |
| Normal | 58,5 % (58) | 79,7 % (79) |
| Rara | 36,8 % (36) | 61,2 % (59) |
| Muy rara | 18,4 % (18) | 38,2 % (37) |

- Leer los avisos compensa: quien los lee cobra de media un 9 % más que quien intenta abrirlas todas, y no hay un número fijo de golpes que gane a leer.
- Gestos de dedo (14 de 14) y de ratón; venta y rotura con toques impacientes, dos dedos, cambio de calidad y giro de pantalla.
- Rotura mirada en 320, 390, 768, 844 (tumbado) y 1000 puntos de ancho.
- 14 piedras seguidas en el archivo único: sin errores, sin pedir nada a internet y sin acumular memoria.
- Sonidos nuevos grabados y medidos: ninguno satura.

## Hecho (0.1)

- Golpe flojo y fuerte con cinco niveles, martillo, pausa, sacudida, grietas que avanzan, esquirlas, polvo, destello, sonido y vibración.
- Reglas sin azar durante la partida: cuentan la dureza, las vetas, el sitio y la fuerza. Entre 3 y 12 golpes (en la 0.2, hasta 20).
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

- Las etiquetas `v0.1` (commit `23e57b0`), `v0.2` (commit `5515101`) y `v0.3` (commit `b5e10aa`) no están en GitHub, solo en la copia de trabajo. GitHub rechazó dos veces la `v0.1` (error 403), así que las otras dos ni se han intentado subir. Hay que crearlas a mano o desde otra sesión.
- En pantallas muy pequeñas (320 de ancho), la segunda línea del nombre roza la mitad de atrás.
- En algunas aperturas las mitades se rozan un instante al separarse.
- Con calidad baja se notan los bordes dentados.

## No se puede comprobar desde aquí

- Safari de iPhone, Chrome en un Android real, vibración, cómo suena de verdad y la fluidez (60 imágenes por segundo en PC, 30 en móvil): la máquina de trabajo no tiene tarjeta gráfica ni Safari. Lo tiene que probar el usuario.

## Decisiones tomadas

- Efectos nuevos: con `GLSL_RUIDO` y `enrollado()` (`src/dibujo/ruido.ts`), bucles hasta `UNO` y sin llamar varias veces a la misma receta. Los materiales de una piedra se sueltan con `soltar()` (`src/dibujo/programas.ts`), nunca con `dispose()`, y lo que cambie las luces va antes de preparar los efectos. Si no, Windows vuelve a atascarse.
- El proyecto se guarda en el repositorio público `Aaronzzz07/juego-segun-plan.md-version-0.1` de GitHub, en la rama `main`. Se trabaja siempre desde ahí.
- Desde la 0.4 mandan las frecuencias del plan. Las rarezas se pueden ver sin esperar en la lámina «Mutaciones y minas» de la galería.
- Economía reajustada en la 0.4: se empieza con 900, las mejoras hacen algo menos y las piedras de Naica se pagan mejor. El precio de compra incluye la mina.
- Al actualizar de versión se conservan dinero, tanda y mejoras. Si había una piedra a medias, se devuelve lo que costó.
- Mientras dura una escena muy rara no se puede golpear ni vender (1,7 segundos; 3,5 en las casi imposibles).
- Ocho minerales de muestra con cuatro paletas cada uno: amatista, citrino, cuarzo ahumado, celestina, fluorita, calcita, dioptasa y rodocrosita.
- En el móvil, mover el dedo antes de que salga la lupa gira la piedra. Con la lupa fuera, mueve la puntería; sacar el dedo de la piedra cancela el golpe.
- Ninguna piedra se abre antes del golpe 3. El máximo pasa de 12 a 20 en la 0.2, como dice el plan; lo normal son 5 o 6.
- El primer golpe nunca rompe la piedra, y la fisura solo puede saltar a partir del segundo.
- Si un mismo golpe abre la piedra y la rompería, se abre: en la duda, gana el jugador.
- Al vender sin abrir no se dice qué había dentro.
- Las piedras conservan el aspecto que tenían en la 0.1: el riesgo usa su propio azar.
- Los amigos usarán el mismo enlace de claude.ai: lo comparte el usuario desde el menú de esa página.
- Se juega en un enlace privado de claude.ai y también con un único archivo HTML en el PC.
- El precio sube por tandas de 12 piedras, no poco a poco.
- `src/config.ts` reúne todos los números que se pueden ajustar.

- Hay ruina cuando no se puede pagar ninguna piedra ni aquí ni en la tanda siguiente. Una mejora no se puede comprar si deja sin dinero para otra piedra.
- La tasación media de una piedra sube de 102 a 112 (0.3), para que leer bien dé para comprar mejoras.
- La partida se guarda en cada navegador: el PC y el móvil llevan partidas distintas.

## Tres ajustes propuestos en la 0.4

1. Cada cuánto sale algo raro.
2. Lo que duran las escenas grandes y lo que tapan.
3. Cuánto rueda la piedra de la Luna y cuánto engaña la Mentirosa.

## Tres ajustes propuestos en la 0.3

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. Lo que dura una partida: dinero inicial y cuánto se encarece cada tanda.
2. El precio y el efecto de las mejoras.
3. El tiempo que tarda en volver al estante y en salir el resumen de la ruina.

## Tres ajustes propuestos en la 0.2

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. Cuánto se nota el aviso de rotura (polvo, temblor y crujidos).
2. La dificultad: cuántas se rompen.
3. Lo que dura la rotura hasta poder pedir otra.

## Tres ajustes propuestos en la 0.1

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. La fuerza de la sacudida y la duración de la pausa en cada golpe.
2. Cuánto avisa la piedra cuando está a punto de abrirse.
3. El tiempo de la apertura: tensión, caída y espera hasta poder pedir otra.

## Pendiente de decidir

Nada por ahora.

## Para más adelante

- 1.0: si el récord cuenta solo tandas, se puede «correr» pasando de tanda sin jugar. Contar también piedras.
