# Estado de Geoda

**Versión en curso:** 1.0, El juego sin final.
**Fase:** plan aprobado el 24-12-2026, en tres entregas. 1.0.1, Mutaciones inventadas, entregada; a la espera del visto bueno del usuario.

**Versiones cerradas** (aprobadas por el usuario el 24-12-2026):

- 0.1, El golpe: commit `23e57b0`.
- 0.2, El riesgo: commit `5515101`.
- 0.3, La partida: commit `b5e10aa`.
- 0.4, Las mutaciones: commit `3ec791c`. Pidió un cambio: en el PC se quedaba pillada. Arreglado y aprobado.
- 0.5, El museo: commit `a3c2a98`.
- 0.6, La piedra del día: commit `d017f2d`.
- 0.7, La gran ampliación: commit `8a12cf7`. En cuatro entregas (0.7.1 a 0.7.4), aprobadas una a una.

**Cómo se juega:** enlace privado de claude.ai (PC y móvil) o el archivo único `geoda.html` con doble clic. Se genera con `npm install` y `npm run build`, que lo deja en `dist/index.html`.

## App para iPhone (pedida el 25-12-2026)

- Se añade desde Safari a la pantalla de inicio: icono propio, pantalla completa y sin conexión. Con internet abre la última versión; sin internet, la última guardada.
- `npm run app` la deja en `dist/app`. Los iconos y el trabajador que guarda el juego están en `app/`. `.github/workflows/app.yml` la pone en https://aaronzzz07.github.io/juego-segun-plan.md-version-0.1/ en cada subida.
- **Falta que el usuario encienda la página** en GitHub: Settings > Pages > Source > GitHub Actions. Será pública. Hasta entonces, el proceso no hace nada.
- La app lleva su propia partida. El museo se pasa con la copia; el dinero y las mejoras, no.
- Probado en un navegador que imita un móvil: instalable, sin internet y al actualizar. Sin probar en un iPhone de verdad.
- Descartado: una app de la App Store. Hace falta un Mac y una cuenta de Apple de pago.

## Hecho (1.0.1)

- Una de cada tres mutaciones poco raras y raras la inventa el juego: junta un efecto, un color, unas partículas y un sonido, y forma el nombre con ellos («Nácar de veneno y humo»). Todo está en `src/datos/inventos.ts`: 48 efectos, 40 colores, 14 partículas y 49 sonidos, con las parejas prohibidas al lado de cada efecto. Salen 197.606 posibles.
- Cerca de una de cada cinco piedras trae alguna. Las muy raras y casi imposibles siguen siendo solo las hechas a mano.
- No cambian el aguante, la dureza, el precio ni el valor: valen lo mismo que las de su rareza.
- En la mesa se anuncian con «Poco rara, inventada» o «Rara, inventada».
- Catálogo: apartado propio, con cuántas se han visto, las 24 últimas y un botón para verlas todas. Galería: tercer tramo, «Inventadas», con 48 nuevas cada vez.
- Los códigos de las piezas las llevan dentro. La 0.7.4 avisa de que el código es de una versión más nueva.
- Al actualizar se conservan museo, códigos, dinero y mejoras, y se devuelve la piedra a medias.
- Piedra del día: las inventadas entran el 29-12-2026. Hasta el 28 no cambia ninguna.
- Arreglado de paso: el insecto en ámbar podía no verse en el museo, porque quedaba en la mitad de atrás. También el texto del final, que en móviles pequeños se leía mal encima de los cristales.

## Comprobado (1.0.1)

- Pruebas de las reglas: 85 de 85. 6.000 piedras y 1.000 piezas de la 0.7.4, y las piedras del día hasta el 28-12, no cambian. Los retratos antiguos, idénticos punto por punto.
- Tarjeta gráfica: 48 inventadas de los distintos efectos no piden ningún programa que no pidieran ya las hechas a mano. En el PC lento simulado, mismos programas y mismos parones que la 0.7.4, también con inventadas en la mesa.
- Novedad (60 series simuladas): tras 1.000 piedras, de las 20 siguientes traen algo nunca visto 4,2 de media; sin inventadas eran 0,1.
- Los 48 efectos mirados con los 40 colores, y tandas al azar con su nombre. Cuatro inventadas y una piedra con tres a la vez, jugadas en PC o móvil simulados, en calidad baja. Galería, catálogo con 60 inventadas, museo, foto, código de un amigo y copia de seguridad. Lámina de 100.
- Partidas y 14 días automáticos en el archivo único, gestos con dedo y ratón, y paso de la 0.7.4 a la 1.0.1 con una piedra a medias: sin errores.
- Sin probar: Safari y Android de verdad, cómo suenan las mezclas y la fluidez en un PC real.

## Hecho (0.7.4)

- Las 75 mutaciones del plan (51 nuevas, 17 por capa). La lista está en `src/datos/mutaciones.ts`, siempre añadiendo por el final. Las frecuencias y los multiplicadores por rareza no cambian.
- Doce escenas propias nuevas para las muy raras y casi imposibles (`src/dibujo/escenas.ts`): dragón, templo, metal, prisma, lago, geoda gigante, dinosaurio, ciudad, ventana, mundo del revés, espejos y relojería. Buscan el hueco libre: encima de la piedra en vertical, a la izquierda en horizontal.
- Las anomalías hacen cosas en la mesa: atraer las esquirlas, girar sola, repetir el golpe, no tener sombra, caer hacia arriba, tener una gemela o parar los trozos en el aire (`auras.ts`, `gotas.ts`, `gemela.ts` y `espectaculo.ts`). Ninguna cambia las reglas del golpe.
- Una voz por mutación y, en las anomalías, un sonido muy bajo mientras están (`-vivo` en `src/sonidos-raros.ts`).
- La galería («Una de cada») y el catálogo del museo tienen las 75, de menos a más raras. Enlaces directos: `#rara-duplicada`, `#rara-tiempo-detenido`, etc.
- Al actualizar se conservan museo, códigos, dinero y mejoras, y se devuelve la piedra a medias.
- Piedra del día: lo nuevo entra el 28-12-2026. Hasta el 27 no cambia ninguna.
- Arreglado de paso: en la ficha del museo, el nombre largo de una mina pisaba el número de golpes en ventanas estrechas.

## Comprobado (0.7.4)

- Pruebas de las reglas: 78 de 78. 6.000 piedras de la 0.7.3 y las piedras del día hasta el 27-12 no cambian. Las 24 mutaciones antiguas, abiertas o cerradas, idénticas punto por punto.
- Compilador de Windows, efecto por efecto: las escenas, auras y figuras nuevas, entre 0,02 y 0,42 s; los recubrimientos, entre 0,5 y 2,1 s, como los de antes. Todo se prepara antes de que la piedra salga.
- PC lento simulado con diez mutaciones nuevas, compras y museo: ningún parón que no estuviera ya en la 0.7.3.
- Las 75 miradas en la galería; las 17 anomalías y ocho de las otras jugadas hasta abrirse o romperse, en PC y móvil simulados y en las tres calidades; 16 expuestas en el museo, con su foto. Lámina de 100.
- Tras 100 piedras, en las 20 siguientes sale algo nuevo en el 100 % de los casos (300 series simuladas), unas seis cosas de media.
- Tres partidas y 25 días automáticos en el archivo único, gestos con dedo y ratón, y paso de la 0.7.3 a la 0.7.4 con una piedra a medias: sin errores.
- Sin probar: Safari y Android de verdad, cómo suenan las voces nuevas y la fluidez en un PC real.

## Hecho (0.7.3)

- Los 16 temperamentos del plan (10 nuevos): Nerviosa, Cebolla, Siamesa, Viva, Dormilona, Vengativa, Caprichosa, Explosiva, Agradecida y Fantasma. Sus números están en `src/datos/rasgos.ts` y en `CARACTERES` (`src/config.ts`).
- Las piedras raras o caras pueden mezclar dos compatibles: 30 % las raras, 50 % las muy raras y casi imposibles, 25 % las de minas caras.
- Cada aviso sonoro nuevo tiene su aviso visual: ondas para la Fantasma, barra de la mecha para la Explosiva, sacudidas y latidos para el resto.
- Reloj del juego en `src/reglas/golpe.ts` (`pasar`): va por latidos de medio segundo contados desde el último golpe, y cada golpe guarda cuánto se esperó. Así la piedra se repite igual desde sus golpes. Se para con las opciones abiertas, con la pestaña oculta y durante una escena.
- La galería tiene en «Una de cada» los 16 caracteres para probarlos sin tocar la partida. También se entra con `#caracter-nerviosa`, `#caracter-explosiva`, etc.
- Al actualizar se conservan museo, códigos, dinero y mejoras, y se devuelve la piedra a medias.
- Piedra del día: lo nuevo entra el 27-12-2026, sin Nerviosa, Viva ni Explosiva. Los días 25 y 26 se quedan como estaban prometidos.

## Comprobado (0.7.3)

- Pruebas de las reglas: 78 de 78. 4.000 piedras de la 0.7.2, golpe a golpe, y las piedras del día hasta el 26-12 no cambian. Siete retratos antiguos, idénticos punto por punto.
- Partidas simuladas: duran casi lo mismo que en la 0.7.2 (leyendo bien, tanda media 6,3 frente a 5,9; experto, 10,2 frente a 9,6). La piedra del día la abre un jugador atento el 39 % de los días y un experto el 89 %.
- Tras 100 piedras, en las 20 siguientes sale algo nuevo en el 95 % de los casos (300 series simuladas).
- PC lento simulado con cuatro temperamentos nuevos: los mismos efectos que preparar que en la 0.7.2 y ningún parón más. La 0.7.3 no añade efectos gráficos.
- Los 10 nuevos jugados y mirados en el navegador, también en móvil pequeño y apaisado; recarga a medias, opciones abiertas, pestaña oculta y cambio de calidad. Lámina de 100, catálogo y galería mirados. Partidas y días automáticos en el archivo único: sin errores.
- Sin probar: Safari y Android de verdad, cómo suenan los avisos nuevos y la fluidez en un PC real.

## Hecho (0.7.2)

- Las 20 minas del plan (15 nuevas), cada una con su roca, su luz, sus minerales, su dificultad y su premio. Todo son datos en `src/datos/minas.ts`; no hay efectos gráficos nuevos.
- Reglas nuevas: golpes flojos que rebotan, golpes que piden fuerza, golpes fuertes que astillan o que castigan si van seguidos, golpes desviados (`dondeCae`), avisos tapados, piedras dañadas, doble o mitad de valor, triple si se abre entera, diamante escondido y dos caracteres a la vez.
- El segundo carácter y el diamante salen de la semilla y la mina: no se guardan en las piezas ni en los códigos. Por eso los seis primeros temperamentos no pueden cambiar de orden, ni sus `voz`.
- Se empieza con 1050 monedas en vez de 900, para que sigan siendo cinco piedras: de media cuestan un 12 % más.
- Artigas pasa del 27 % al 4,5 % de las piedras, y con ella la amatista.
- Al actualizar se devuelve la piedra a medias y se completa el dinero a quien se arruinaría solo por los precios nuevos.
- Piedra del día: las minas nuevas entran el 26-12-2026. La del 25 se queda como la de la 0.7.1, por si alguien la juega sin haber recargado.

## Comprobado (0.7.2)

- Pruebas de las reglas: 65 de 65. 4.000 piedras de la 0.7.1, golpe a golpe, y las piedras del día hasta el 25-12 no cambian. Seis retratos antiguos, idénticos punto por punto.
- 900 partidas simuladas por tipo de jugador: leyendo bien, tanda 6 y 59 piedras; experto, tanda 10 y 116.
- PC lento simulado: los mismos efectos que preparar que en la 0.7.1 y ningún parón nuevo al comprar. También con seis minas nuevas.
- Miradas las 15 minas, la lámina de 100, y la tienda, la ayuda y el catálogo en PC y móvil. Partidas automáticas en el archivo único: sin errores.
- Sin probar: Safari y Android de verdad, el sonido y la fluidez en un PC real.

## Hecho (0.7.1)

- 30 minerales (22 nuevos), cada uno con cuatro paletas, su sonido y cinco formas de cristal nuevas: barras, tablas, octaedros, dodecaedros y astillas. Pirita y estibina son metálicas.
- 12 formas (6 nuevas): ovoide, doble, gajosa, cuadrada, arracimada y apuntada.
- 20 minerales salen desde el principio. Los otros 10 se desbloquean con el nivel del museo (del 1 al 7) y entran en la partida siguiente, no en la que está en curso. El catálogo dice qué nivel pide cada uno, y al guardar una pieza se avisa si el museo sube.
- `Surtido` en `src/reglas/piedra.ts` dice con cuántos minerales y formas se sortea. La partida guarda `desbloqueados`.
- Piedra del día: lo nuevo entra el 25-12-2026 (`EPOCAS` en `src/reglas/dia.ts`). Al añadir más cosas hay que poner otra línea, nunca cambiar las que han empezado.
- Las piedras bicolores toman el segundo color solo de los 8 minerales antiguos, para no cambiar las que ya están en un museo.

## Comprobado (0.7.1)

- Pruebas de las reglas: 62 de 62. Las piedras de los días hasta el 24-12-2026, las piezas y los códigos antiguos no cambian.
- Retratos de piedras antiguas idénticos punto por punto a los de antes.
- Compilador de Windows: el cristal tarda lo mismo que antes. PC lento simulado: sin parones nuevos. En el arranque, con la pantalla de carga puesta, hay cuatro, los mismos que en la 0.6.
- 900 partidas simuladas por tipo de jugador con 8, 20, 23 y 30 minerales: duran lo mismo.
- 88 paletas, 6 formas y la lámina de 100 piedras, miradas. En 100 piedras salen casi 20 minerales.
- Partidas y días automáticos en el archivo único: sin errores.
- Sin probar: Safari y Android de verdad, el sonido y la fluidez en un PC real.

## Hecho (0.6)

- La misma geoda para todos cada día. Cambia a medianoche según el reloj de cada aparato y siempre trae al menos una mutación rara. Los mismos golpes dan lo mismo a todos.
- Botón «Piedra del día» en la tienda: «Por jugar», «A medias», o la marca y cuánto queda para la siguiente.
- Un solo intento, guardado en cada golpe: recargar, cerrar o abrir otra pestaña no lo repite. A medias, sigue donde estaba.
- Sin mejoras ni ventajas del museo. No toca el dinero ni la partida.
- «Plantarse con N» desde el primer golpe. La marca es lo que vale la piedra al plantarse o al abrirse; si se rompe, cero.
- Tarjeta final con fecha, un cuadrado por golpe y marca, y botón «Copiar resultado». Se puede volver a ver y copiar desde la tienda. No dice qué había dentro.
- Si no se rompe, va sola al museo con su fecha y «Marca» en la ficha y en la foto. No cuenta para la ventaja.
- Archivos nuevos: `src/reglas/dia.ts` y `fechas.ts` (reglas), `src/dia.ts` (botón y resultado), `src/hoja.ts` (la hoja que sube desde abajo, compartida con el museo) y `src/reloj.ts`.
- Arreglado de paso: al vender una piedra tras recargar, la tienda podía pararse un instante en un PC lento porque la sombra del estante no estaba preparada.

## Comprobado (0.6)

- Pruebas de las reglas: 58 de 58. Una fija las piedras de 400 días para que ninguna cambie sin querer (`tests/huella-dia.txt`).
- Dificultad de la piedra del día, simulada: quien juega atento abre 32 de cada 100; quien juega muy bien, 75.
- Jugada entera en 320, 390, 640 y 844 (tumbados), 768 y 1280 puntos de ancho: abrir, plantarse y romper.
- Recargar a medias y tras romperla, medianoche con la piedra empezada y sin empezar, dos pestañas, navegador que no deja guardar, teclado, atrás del navegador y copiar cuando el navegador no deja (deja el texto seleccionado).
- Días seguidos jugados solos con los botones de verdad, también en el archivo único: sin errores, sin tocar la partida, el museo suma lo que debe y no se acumula memoria.
- **PC lento simulado:** entrar, abrirla, volver a la tienda y comprar no para la página por culpa de los efectos. No hay efectos nuevos.
- Lo de la 0.5 sigue igual: gestos, tienda, museo, copia y partidas automáticas. Las piedras se ven idénticas, comparadas punto por punto.
- Las piedras de los próximos 100 días, miradas abiertas.

## Hecho (0.5)

- Tras cada golpe se puede vender, guardar o seguir. Guardar pide un segundo toque, no paga nada y la pieza se queda para siempre, también tras la ruina. Una piedra sin abrir se guarda como esté, sin decir qué esconde.
- Museo (botón «Museo» del estante): sala central con la pieza estrella y salas de doce piezas, sin límite.
- Vitrina de cada pieza: se gira y se acerca, con cinco pedestales, seis fondos y cinco luces a elegir, y su ficha (nombre, rareza, mina, golpes, dinero al que renunciaste, fecha y carácter).
- Foto de la pieza con su ficha (1080 × 1350) para mandar al grupo: copiar, descargar, compartir o mantener el dedo.
- Código de pieza: un texto de unas 50 letras. Quien lo pega ve la piedra en 3D, tal como está puesta, sin que se sume a su museo.
- Catálogo de minerales, mutaciones, minas y caracteres vistos. Lo que falta sale como «Sin descubrir».
- Ventaja del museo: cuanto mejores y más variadas las piezas abiertas, más nivel. Se elige entre más dinero, martillo, pulso u oído ya mejorados, o piedras rebajadas en la primera tanda. Se pregunta al empezar cada partida nueva.
- Copia de seguridad en archivo o como texto. Al traerla se suma a lo que haya y no duplica.
- Archivos nuevos: `src/museo.ts`, `museo-partes.ts`, `museo.css`, `foto.ts`, `miniaturas.ts`, `llevarse.ts`; `src/datos/vitrinas.ts`; `src/reglas/pieza.ts`, `codigo.ts`, `museo.ts`, `ficha.ts`; `src/dibujo/sala.ts` y `vitrina.ts`.

## Comprobado (0.5)

- Pruebas de las reglas: 49 de 49.
- 300 partidas simuladas con cada ventaja: todas ayudan y todas las partidas acaban en ruina.
- Las piedras se ven exactamente igual que en la 0.4, comparadas punto por punto. 100 piedras al azar miradas abiertas.
- **PC con Windows:** los tres efectos nuevos (pedestal, su textura y el fondo) suman 0,6 segundos con el compilador real de Windows. Simulando un PC lento en calidad baja, entrar al museo, abrir piezas, decorar, hacer la foto, volver y jugar no para la página por culpa de los efectos. En media quedan los mismos avisos de sombras que ya tenía la 0.4.
- Partidas automáticas con los botones de verdad, guardando, entrando al museo a mitad y eligiendo ventaja, también en el archivo único: sin errores, sin perder dinero ni piezas y sin acumular memoria.
- Copia: texto malo, texto cortado (avisa de cuántas faltan), texto entero, archivo repetido y archivo en un navegador vacío.
- Dos pestañas a la vez, navegador que no deja guardar, atrás del navegador, giro del móvil, gestos de dedo, ratón y teclado.
- Museo mirado en 320, 390, 640, 844 (tumbado), 1280 y 1920 puntos de ancho.
- Imitando claude.ai con y sin permiso de descarga: si no lo hay, el botón no sale.
- Sonido de guardar grabado y medido: no satura. Nadie lo ha escuchado.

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
- El usuario dio la versión por buena después de recibir el arreglo.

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

- Las etiquetas `v0.1` (commit `23e57b0`), `v0.2` (commit `5515101`), `v0.3` (commit `b5e10aa`), `v0.4` (commit `3ec791c`) `v0.5` (commit `a3c2a98`) y `v0.6` (commit `d017f2d`) no están en GitHub, solo en la copia de trabajo. GitHub rechazó dos veces la `v0.1` (error 403), así que las otras ni se han intentado subir. Hay que crearlas a mano o desde otra sesión.
- En la 0.5, al mirar una copia de seguridad cortada solo se recuperan las piezas que han llegado enteras.
- En pantallas muy pequeñas (320 de ancho), la segunda línea del nombre roza la mitad de atrás.
- En algunas aperturas las mitades se rozan un instante al separarse.
- Con calidad baja se notan los bordes dentados.

## No se puede comprobar desde aquí

- Safari de iPhone, Chrome en un Android real, vibración, cómo suena de verdad y la fluidez (60 imágenes por segundo en PC, 30 en móvil): la máquina de trabajo no tiene tarjeta gráfica ni Safari. Lo tiene que probar el usuario.

## Decisiones tomadas

- Las mutaciones inventadas (1.0.1) reutilizan efectos que ya existían: solo cambian color, partículas y sonido, para no añadir esperas en el PC. Las listas de `src/datos/inventos.ts` solo crecen por el final, porque los códigos y el museo guardan su posición.
- En las inventadas, las anomalías llevan un halo de su color y la niebla, las burbujas y el azúcar tiñen los cristales; si no, el color del nombre no se veía. La lava seca y el panal no se inventan: el color apenas se notaba.
- Piedra del día: se puede abrir siempre, menos cuando esconde una fisura (más o menos un día de cada siete). Los premios se reparten para que no se repitan seguidos.
- Si el reloj vuelve al día anterior (un viaje), no se puede repetir la piedra. Una piedra sin empezar no ata: a medianoche cambia sola.
- **Para la 0.7:** los minerales, minas y mutaciones nuevos solo pueden entrar en la piedra del día a partir del día siguiente a la actualización. Si cambia la de algún día anterior, `tests/huella-dia.txt` lo avisa.
- Tocar la piedra abierta ya no la vende: hay que pulsar «Vender» o «Guardar». Así no se vende sin querer una que se quería guardar.
- Una pieza guarda la semilla y los golpes, no la imagen. Lo que decide el aspecto y las grietas de una piedra a partir de su semilla no se puede cambiar sin estropear museos y códigos; las listas de minerales, mutaciones, minas y vitrinas solo crecen por el final.
- Para la ventaja solo cuentan las piezas abiertas. Las repetidas cuentan menos.
- En claude.ai solo puede descargar quien es dueño de la página; los demás guardan la foto manteniendo el dedo o con el botón derecho, y la copia como texto.
- El museo, como la partida, vive en cada navegador. Se lleva de uno a otro con la copia.
- Efectos nuevos: con `GLSL_RUIDO` y `enrollado()` (`src/dibujo/ruido.ts`), bucles hasta `UNO` y sin llamar varias veces a la misma receta. Los materiales de una piedra se sueltan con `soltar()` (`src/dibujo/programas.ts`), nunca con `dispose()`, y lo que cambie las luces va antes de preparar los efectos. Si no, Windows vuelve a atascarse.
- El proyecto se guarda en el repositorio público `Aaronzzz07/juego-segun-plan.md-version-0.1` de GitHub, en la rama `main`. Se trabaja siempre desde ahí.
- Desde la 0.4 mandan las frecuencias del plan. Las rarezas se pueden ver sin esperar en la lámina «Una de cada» de la galería.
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

## Tres ajustes propuestos en la 0.6

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. La dificultad de la piedra del día.
2. Qué enseña el texto que se copia: dibujos, cuántas líneas y si lleva el enlace del juego.
3. Lo a la vista que está el botón en la tienda.

## Tres ajustes propuestos en la 0.5

El usuario la aprobó sin pedir ninguno: se quedan como están.

1. Cuánto ayuda el museo: lo rápido que sube de nivel y lo que da cada ventaja.
2. Qué enseña la foto: tamaño de la piedra, de las letras y qué datos lleva.
3. Que «Guardar» pida o no un segundo toque.

## Tres ajustes propuestos en la 0.4

El usuario la aprobó sin pedir ninguno: se quedan como están.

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
