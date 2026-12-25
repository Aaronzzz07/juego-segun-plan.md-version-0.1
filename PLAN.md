# Geoda: plan del juego

Geoda es un juego de navegador para PC y móvil en el que abres piedras a martillazos. Tras cada golpe eliges: vender para sobrevivir, guardar la pieza para siempre o golpear otra vez y arriesgarte a perderla. No tiene final: siempre quedan piedras que nadie ha visto.


## Cómo usar este plan (instrucciones para Claude Code)

1. Este archivo describe el juego completo. Haz solo la versión en curso: lo de versiones posteriores sirve para no cerrar puertas, no para adelantarlo.
2. El orden y el contenido de cada versión están en la tabla «Versiones». `ESTADO.md` dice cuál está en curso, qué está hecho y qué falla.
3. Cuando el usuario diga «siguiente versión», comprueba que la actual pasa su prueba («Se da por buena si…»). Esa prueba la decide él jugando, no tú: pregúntale.
4. Después lee la fila de la versión siguiente y las secciones del plan que la afectan. Escribe su encargo detallado, con lo que entra y lo que no, enséñaselo y espera el visto bueno.
5. Al terminar una versión, actualiza `ESTADO.md`, crea una etiqueta de git (`v0.1`, `v0.2`…) y explica cómo probarla en PC y en móvil.
6. Si el usuario cambia una decisión, actualiza este plan en el mismo momento.
7. El precio sube por tandas de 12 piedras, no poco a poco. Lo confirmó el usuario el 24-12-2026.

## La propuesta

El castigo duro y el museo se necesitan: el dinero se puede perder entero, pero lo que guardas en el museo es tuyo para siempre.

- **Vender:** cobras y puedes comprar la siguiente piedra.
- **Guardar:** no cobras nada, pero la pieza entra en el museo y sobrevive a la ruina.
- **Golpear:** el cristal crece y vale más. Si la piedra se rompe, lo pierdes todo, sin compensación.

Si no puedes pagar ni la piedra más barata, te arruinas y empieza una partida nueva. Pierdes el dinero y las herramientas. El museo sigue ahí y desbloquea minerales y ventajas de inicio, así que cada ruina deja algo.

### Sin final

Cada partida acaba en ruina, pero el juego no se acaba nunca. Lo que persigues es aguantar más tandas que la última vez y llenar un museo sin límite.

- **Minas:** además de las 20 hechas a mano, el juego inventa otras sin parar.
- **Mutaciones:** además de las 75 hechas a mano, el juego crea otras con las mismas piezas.
- **Reglas:** mina, temperamento y mutaciones se mezclan, así que cambia cómo se juega y no solo cómo se ve.
- **Progreso:** las mejoras y las ventajas del museo no tienen tope, pero cada nivel cuesta más y añade menos.
- **Récord:** cuántas tandas has aguantado en una sola partida.

### La piedra del día

Todos los amigos reciben la misma geoda, que cambia a medianoche según el reloj de cada uno. Hay un solo intento, con las mismas herramientas para todos, y no toca el dinero de tu partida. Al terminar, copias un resultado corto para el grupo.

El azar también es el mismo: si dos amigos dan los mismos golpes, en los mismos puntos y con la misma fuerza, obtienen lo mismo. Por eso nunca lleva un temperamento que dependa del reloj: Nerviosa, Viva o Explosiva. Gana quien mejor combina lectura, valor y saber parar a tiempo.

### Aspecto

Fondo oscuro, piedra mate y cristales que brillan. La única luz fuerte de la pantalla sale de la geoda: cuanto más la abres, más ilumina la mesa.

La belleza de las piedras es un objetivo principal del juego. Serán objetos 3D que se pueden girar, con cristales que refractan la luz, reflejos que cambian al moverlos y brillo real. Se harán con Three.js, una librería de código, sin modelos ni imágenes externas.

| Rareza | Cómo se ve | Cómo se presenta |
| --- | --- | --- |
| Normal | Bonita y sobria: buena forma, un color, brillo suave | Se abre y se ilumina la mesa |
| Poco rara | Un detalle que llama la atención | Destello breve |
| Rara | Dos o tres colores, reflejos vivos, partículas | Cambia la luz de la escena |
| Muy rara | Se mueve por dentro: galaxias, auroras, tormentas | Cámara lenta y sonido propio |
| Casi imposible | Rompe las reglas: dobla la luz o altera lo que la rodea | Escena única a pantalla completa |

Tres normas para que no salgan piedras feas ni parecidas:

- **Paletas elegidas a mano:** el azar escoge entre combinaciones de color que ya funcionan, nunca colores sueltos. Cada mineral tiene las suyas, para que no salgan amatistas verdes.
- **Una protagonista:** si hay varias mutaciones, la más rara manda y las demás acompañan.
- **Las normales no compiten:** si todo brilla, nada parece especial.

En cada versión, Claude Code generará una lámina con 100 piedras al azar, la mirará y corregirá las que no estén a la altura.

### En PC y en móvil

Es el mismo juego, con las mismas reglas, en los dos sitios. En el móvil se abre desde un enlace, sin instalar nada.

| Acción | PC | Móvil |
| --- | --- | --- |
| Golpe flojo | Clic corto | Toque corto |
| Golpe fuerte | Mantener pulsado y soltar | Mantener el dedo y soltar |
| Girar la piedra | Arrastrar con el botón derecho | Arrastrar con un dedo |
| Acercar | Rueda | Pellizcar |

- **Puntería:** al mantener el dedo, una lupa enseña el punto de impacto, para que el dedo no tape la veta.
- **Pantalla:** en vertical, la piedra va arriba y los botones abajo, al alcance del pulgar.
- **Vibración:** acompaña a los golpes donde el móvil lo permita. Nunca es la única señal.
- **Rendimiento:** el juego elige la calidad gráfica según el aparato y se puede cambiar.
- **Guardado:** cada aparato tiene su partida. El museo pasa de uno a otro con la copia de seguridad.

### El museo, hecho para presumir

- **Vitrinas:** eliges pedestal, fondo y luz, y giras la pieza con el ratón o el dedo.
- **Pieza estrella:** una sala central para tu mejor piedra.
- **Ficha:** nombre, rareza, mina, golpes que costó, valor al que renunciaste y fecha.
- **Modo foto:** una imagen de la pieza con su ficha, lista para enviar al grupo.
- **Código de pieza:** tus amigos lo pegan en su juego y ven tu piedra en 3D, girándola. Queda como visita, no se suma a su colección. No necesita servidor, porque la piedra se reconstruye desde sus datos. Esos datos incluyen todos los rasgos y la versión del juego, así que una pieza guardada no cambia con las actualizaciones.
- **Salas sin límite:** el museo crece con cada pieza.
- **Copia de seguridad:** el museo se guarda en tu navegador. Puedes exportarlo a un archivo y recuperarlo si borras los datos o cambias de ordenador.

## Piedras infinitas: minas y mutaciones

Cada piedra se monta al azar con nueve rasgos. La mina inclina las probabilidades y el mineral decide qué colores son posibles. Solo con lo hecho a mano habrá unos 48.600 millones de combinaciones con nombre; a eso se suman las minas y mutaciones que inventa el juego.

| Rasgo | Opciones | ¿Cambia el valor? |
| --- | --- | --- |
| Mina | 20, más las inventadas | Sí |
| Mineral | 30 | Sí |
| Forma | 12 | No |
| Tamaño | 6 | Sí |
| Color | 4 paletas por mineral | No |
| Temperamento | 16 | No, cambia cómo se juega |
| Recubrimiento | 26 (normal y 25 mutaciones), más las inventadas | Sí |
| Interior | 26 (normal y 25 mutaciones), más las inventadas | Sí |
| Anomalía | 26 (normal y 25 mutaciones), más las inventadas | Sí |

Además, las vetas, el aguante, las grietas y el dibujo de los cristales nacen de una semilla. Dos piedras con el mismo nombre tampoco serán iguales.

Cada una recibe un nombre propio según sus rasgos, como «Amatista gigante de Tsumeb, siamesa, con vetas de oro y una galaxia dentro».

### Las capas aparecen sin avisar

Antes de golpear solo conoces la mina, la forma y el tamaño: una costra de barro tapa todo lo demás y salta con los golpes. El recubrimiento, el interior y la anomalía aparecen a una profundidad distinta en cada piedra: una galaxia puede salir en el segundo golpe o en el último. Si vendes pronto, nunca sabrás qué te perdiste.

Estas cifras sirven para programar el juego. El jugador nunca las ve.

| Rareza | Probabilidad por capa | Multiplica el valor por |
| --- | --- | --- |
| Normal | 80 % | 1 |
| Poco rara | 14 % | 1,5 |
| Rara | 5 % | 3 |
| Muy rara | 0,95 % | 10 |
| Casi imposible | 0,05 % | 100 |

Los multiplicadores se multiplican entre sí. Una piedra rara, muy rara y casi imposible a la vez vale 3.000 veces más que una normal.

| Lo que te puede salir | Frecuencia |
| --- | --- |
| Ninguna mutación | 1 de cada 2 piedras |
| Valor ×10 o más | 1 de cada 32 |
| Alguna capa casi imposible | 1 de cada 670 |
| Valor ×1.000 o más | 1 de cada 33.000 |
| Las tres capas casi imposibles: ×1.000.000 | 1 de cada 8.000 millones |

### Las 75 mutaciones

| Rareza | Recubrimiento | Interior | Anomalía |
| --- | --- | --- | --- |
| Poco rara (30) | Escarchada, musgosa, ahumada, salina, arcillosa, cenicienta, craquelada, rayada, arenosa, encerada | Bandeada, bicolor, lechosa, moteada, neblinosa, estriada, burbujeante, granulada, veteada, azucarada | Tibia, imantada, zumbante, pegajosa, pesada, ligera, perfumada, temblorosa, chispeante, goteante |
| Rara (24) | Cristales brillantes, vetas de oro, coral fósil, piel de cobre, nácar, púas de cuarzo, lava seca, terciopelo | Arcoíris, espejo, insecto en ámbar, bosque de agujas, flor de cristal, tricolor, miel, panal | Fluorescente, flotante, cantarina, con eco, camaleónica, giratoria, susurrante, helada |
| Muy rara (15) | Obsidiana viva, escamas de dragón, hielo eterno, jeroglíficos, metal líquido | Galaxia, agua milenaria, geoda dentro de geoda, aurora, esqueleto fósil | Tormenta encerrada, latido, sin sombra, gravedad invertida, duplicada |
| Casi imposible (6) | Piel de meteorito, invisible | Un sol diminuto, ciudad en miniatura | Tiempo detenido, agujero negro |

Para poder hacer 75, cada mutación combina piezas reutilizables: efecto, paleta, partículas y sonido. Solo las muy raras y casi imposibles llevan trabajo a medida.

Cada mutación cambia cómo se ve y suena la piedra, no solo su precio. Las muy raras y casi imposibles tienen su propia escena al aparecer.

### Mutaciones que inventa el juego

Una de cada tres mutaciones poco raras y raras la inventa el juego. Elige un efecto, una paleta, unas partículas y un sonido, y forma el nombre con ellos. Con 20 efectos, 40 paletas, 12 tipos de partículas y 12 sonidos salen 115.200 mutaciones. Una lista de parejas prohibidas descarta las que quedan feas.

Las muy raras y casi imposibles se hacen siempre a mano, pero la semilla las varía por dentro: no hay dos galaxias iguales.

### Minas

La mina es un rasgo más de cada geoda, como una mutación de origen. No es un nivel: no se desbloquea ni se baja a la siguiente. Cualquier piedra puede venir de cualquier mina desde la primera partida, y dos seguidas pueden no parecerse en nada.

Cada mina da una característica, una dificultad y un premio. Las hechas a mano son lugares reales o inspirados en ellos, con reglas inventadas para el juego.

| Rareza | Mina | Característica | Dificultad | Premio |
| --- | --- | --- | --- | --- |
| Común | Cantera del pueblo | Roca gris y sencilla | Ninguna | Barata |
| Común | Idar-Oberstein, Alemania | Ágatas con bandas | Las bandas tapan las grietas | Más interiores bandeados |
| Común | Panasqueira, Portugal | Vetas metálicas | Desvían los golpes flojos | Más vetas de oro |
| Común | Ouro Preto, Brasil | Tonos dorados y rosas | Aguante muy variable | Más tamaños grandes |
| Común | Broken Hill, Australia | Roca rojiza y pesada | Pide golpes fuertes | Perdona errores |
| Común | Midelt, Marruecos | Polvo del desierto | El polvo oculta señales | Más recubrimientos |
| Poco rara | Artigas, Uruguay | Amatistas profundas | Cáscara gruesa | Señales fáciles de leer |
| Poco rara | Chamonix, Francia | Escarcha y cuarzo ahumado | Los golpes fuertes la astillan | Cristales muy limpios |
| Poco rara | Dalnegorsk, Rusia | Cristales geométricos | Se parte por planos | Más formas extrañas |
| Poco rara | Potosí, Bolivia | Plata envejecida | Puede venir dañada | Doble o mitad de valor |
| Poco rara | Pulpí, España | Cristal transparente | Paredes finas | Se intuye el interior |
| Poco rara | Ilakaka, Madagascar | Zafiros de muchos colores | Muchas vetas pequeñas | Más interiores raros |
| Rara | Muzo, Colombia | Verde intenso | Grietas internas ocultas | Interior siempre mutado |
| Rara | Mogok, Birmania | Rojo encendido | Dos golpes fuertes seguidos la agrietan más | Valor ×3 si se abre entera |
| Rara | Naica, México | Cristales gigantes | Muy frágil | Tamaño siempre grande |
| Rara | Kimberley, Sudáfrica | Roca volcánica | Durísima, muchos golpes | Puede esconder un diamante |
| Muy rara | Tsumeb, Namibia | Colores imposibles juntos | Mezcla dos temperamentos | Al menos dos mutaciones raras |
| Muy rara | Cráter del meteorito | Metal extraterrestre | Desvía el martillo | Anomalía siempre mutada |
| Muy rara | Fosa oceánica | Luz propia en la oscuridad | La presión agranda las grietas | Recubrimiento siempre raro |
| Extremadamente rara | La Luna | Polvo plateado, casi sin gravedad | Cada golpe la desplaza | Alguna mutación muy rara segura |

Cada piedra tiene un 60 % de opciones de venir de una mina común, un 27 % de una poco rara, un 10 % de una rara, un 2,8 % de una muy rara y un 0,2 % de una extremadamente rara: 1 de cada 500.

El juego también inventa minas, de cualquier rareza. Cada una junta un nombre, una luz, una característica, una dificultad y un premio, como «más anomalías, pero piedras muy frágiles».

### Tandas: cómo sube la dificultad

La tienda trae las piedras en tandas de 12, cada una con su mina, su tamaño y su precio a la vista. Al agotar la tanda, o antes si quieres, llega otra: las piedras cuestan 1,5 veces más y aguantan un poco menos. La mezcla de minas es siempre al azar.

La mina rara encarece su piedra, porque el premio ya va incluido en el precio. Así una piedra de la Luna es una ocasión difícil de rechazar y no dinero gratis.

Un premio gigante te da margen para muchas tandas, pero no termina el juego. Si guardas la piedra millonaria en el museo, no la cobras.

La piedra del día siempre trae al menos una mutación rara y es idéntica para todos.

## Reglas de partida

No hay probabilidad de rotura por golpe. Cada geoda nace con un interior fijo y oculto, y se rompe cuando la castigas más de lo que aguanta. El jugador empieza con dinero para cinco piedras.

### Lo que esconde cada geoda

- **Golpes para abrirla:** entre 3 y 20, según la piedra. Nunca se muestra el número.
- **Aguante:** cuánto daño soporta antes de romperse. Algunas perdonan muchos errores y otras casi ninguno.
- **Vetas:** zonas débiles y zonas sanas, repartidas de otra forma en cada piedra. El mismo golpe hace más o menos daño según dónde caiga.
- **Temperamento:** cómo reacciona y cómo te avisa.

El resultado de un golpe depende de dónde das y con qué fuerza, no de un dado. La fuerza tiene cinco niveles, para que un golpe se pueda repetir igual. En las piedras Nerviosas, Vivas y Explosivas cuenta también el tiempo. La información está en la piedra: color, grietas, polvo, vibración y sonido. Toda señal sonora tiene también una visual, para poder jugar en silencio.

### Temperamentos

| Temperamento | Cómo se comporta | Qué te obliga a hacer |
| --- | --- | --- |
| Terca | Muchos golpes sin resultado y luego cede de golpe | Tener paciencia sin confiarte |
| Chillona | Cruje desde el principio, pero aguanta | No asustarte |
| Traicionera | Casi no avisa | Fijarte en detalles mínimos |
| Nerviosa | Las grietas siguen creciendo entre golpes | Decidir deprisa |
| Cebolla | Varias cáscaras, cada una con su aguante | Empezar a leerla de nuevo |
| Siamesa | Dos corazones; abrir uno daña el otro | Elegir |
| Viva | Las grietas se curan si esperas, y las vetas se mueven | Esperar y seguirlas |
| Hueca | Se abre en pocos golpes y es finísima | Golpear flojo |
| Mentirosa | Sus señales dicen lo contrario | Descubrir que miente |
| Dormilona | No reacciona hasta que despierta | Despertarla con cuidado |
| Rebotona | Devuelve los golpes flojos | Atreverte con uno fuerte |
| Vengativa | Cada golpe fuerte le quita aguante para siempre | Contenerte |
| Caprichosa | Cambia de temperamento a mitad | Adaptarte |
| Explosiva | Al agrietarse empieza una cuenta atrás | Terminar o vender a tiempo |
| Agradecida | Los golpes precisos le devuelven aguante | Apuntar bien |
| Fantasma | Sus grietas no se ven, solo se oyen | Usar el oído (o la señal visual alternativa) |

Una piedra rara o cara puede mezclar dos temperamentos, siempre que sean compatibles: una Traicionera, que casi no avisa, no puede ser también Chillona. Los nombres se descubren jugando y quedan apuntados en el museo.

### Mejoras

Se compran con el dinero de la partida y se pierden con la ruina.

- **Martillo:** cada golpe abre más.
- **Pulso:** dañas menos la piedra cuando fallas la veta.
- **Oído:** los avisos llegan más claros.

### Más rara, más difícil

Cada mutación rara le quita aguante a la piedra y vuelve sus avisos más confusos. La mina añade su propia dificultad. Además, con cada tanda las piedras tienen menos aguante, y esa dificultad nunca deja de subir. Como pista, una piedra que se comporta raro puede esconder algo grande.

| Mutación más rara de la piedra | La abre entera un jugador atento | La abre entera un experto |
| --- | --- | --- |
| Ninguna | 58 % | 79 % |
| Rara | 36 % | 59 % |
| Muy rara | 18 % | 37 % |
| Casi imposible | 5 % | 17 % |

La tabla es de la primera tanda y no cuenta las minas ni las roturas sin aviso.

No hace falta abrirla entera para cobrar. El valor empieza en el 20 % del precio, sube con cada golpe hasta casi el 90 % y salta al 160 % cuando una piedra normal se abre. Las mutaciones descubiertas multiplican esa cifra. Así el último golpe es siempre el más tentador.

El precio sale de la tanda, la mina y el tamaño. El mineral no se conoce al comprar: multiplica el valor entre 0,5 y 2, con una media de 1.

### ¿Aguanta la economía?

Sí: premia saber leer la piedra y nadie se libra de la ruina, tampoco un experto. Una simulación de 20.000 partidas por tipo de jugador mide hasta dónde llega cada uno. Las cifras son la partida típica (mediana):

| Cómo juega | Tanda en la que se arruina | Piedras que abre o rompe |
| --- | --- | --- |
| Da siempre 3 golpes, sin mirar | 1.ª | 8 |
| Intenta abrirlas todas enteras | 2.ª | 20 |
| Lee mal las señales | 3.ª | 30 |
| Lee bien las señales | 5.ª | 60 |
| Experto | 11.ª | 125 |

No existe un número de golpes seguro que se pueda memorizar. La simulación es simplificada: usa de 3 a 20 golpes, tandas de 12 piedras y roturas sin aviso, pero no incluye los rasgos de las minas, temperamentos, mejoras ni ventajas del museo. Se ajustará en las versiones 0.3 y 0.4.

### La suerte también rompe piedras

Alrededor de 3 de cada 20 geodas se rompen sin dar ninguna señal, sea cual sea su temperamento. No hay forma de saber cuáles son antes de tiempo. Al romperse, el juego enseña la fisura oculta, para que sepas que fue mala suerte y no un error tuyo. Con esa proporción, quien lee bien las señales suele arruinarse en la tanda 5 en lugar de en la 9.

La piedra del día sigue la misma regla: también puede romperse sin avisar, y ese día lo hará para todos.

## Versiones

Cada versión se puede jugar y tiene una prueba para pasar a la siguiente. Si no la pasa, se mejora antes de añadir nada.

| Versión | Qué incluye | Se da por buena si… |
| --- | --- | --- |
| 0.1 El golpe | Un martillo, fuerza variable, grietas, esquirlas, brillo, sonido y piedras que se abren en 3–12 golpes | Abres 20 piedras por gusto y harías captura de alguna |
| 0.2 El riesgo | Vender o golpear, aguante oculto, vetas, señales, roturas sin aviso y 3 temperamentos | Pides otra piedra justo después de romper una |
| 0.3 La partida | Dinero, tandas de piedras cada vez más caras, mejoras y ruina | Te arruinas y vuelves a empezar enseguida |
| 0.4 Las mutaciones | Los nueve rasgos, 24 mutaciones, 5 minas (una por rareza), 6 temperamentos y piedras de hasta 20 golpes | Alguien enseña su piedra rara a otro |
| 0.5 El museo | Guardar, vitrinas, pieza estrella, modo foto, códigos de pieza, catálogo, ventajas y copia de seguridad | Alguien manda una foto de su pieza sin que se lo pidas |
| 0.6 La piedra del día | Misma geoda para todos y resultado para copiar | Tus amigos la juegan tres días seguidos |
| 0.7 La gran ampliación | 75 mutaciones, 20 minas, 30 minerales y 16 temperamentos | Tras 100 piedras aún aparece algo nuevo |
| 1.0 El juego sin final | Minas y mutaciones inventadas por el juego, récord, equilibrio y pulido | Alguien lo juega dos semanas sin que le expliques nada y aún le sale algo nuevo |

El juego se abre desde un enlace ya en la 0.1, sin instalar nada. Desde la 0.2 lo prueban tus amigos.

### Fuera de la 1.0

No entran cuentas, clasificación en línea, mercado negro ni ayudante automático. Si la 1.0 engancha, son las primeras candidatas para después.

## Decisiones tomadas por defecto

Estas no las has elegido tú y puedes cambiarlas antes de empezar:

- En el móvil se juega en vertical y desde el navegador, sin tienda de aplicaciones. En el iPhone, además, como app: se añade a la pantalla de inicio desde Safari (pedido por el usuario el 25-12-2026).
- Una partida dura unos 30–45 minutos; la de un experto puede llegar a una hora.
- El idioma es español.
- El nombre provisional es Geoda.
- Las piedras llegan en tandas de 12 y cada tanda cuesta 1,5 veces más.
- Las mejoras son tres: martillo, pulso y oído.
- El juego inventa una de cada tres mutaciones poco raras y raras.

## Encargo de la versión 0.1

Este es el alcance de la 0.1.

```text
Vamos a crear Geoda, un juego de navegador para PC y móvil en español.
Yo no toco código: tú programas, pruebas y me explicas cómo abrirlo.

IDEA GENERAL
Abres geodas a martillazos. Más adelante, tras cada golpe se podrá
vender, guardar en un museo o golpear otra vez y arriesgarse a perderlo
todo. Habrá una piedra del día igual para todos los jugadores.
No tendrá final: además de lo hecho a mano, el propio juego inventará
minas y mutaciones nuevas sin parar. La mina es un rasgo de cada
piedra, como una mutación de origen, nunca un nivel.

AHORA HAZ SOLO LA VERSIÓN 0.1: EL GOLPE
- Una geoda en el centro, sobre una mesa oscura. La luz sale del cristal.
- Hago clic en un punto de la piedra y el martillo golpea ahí. Un clic
  corto es un golpe flojo; si mantengo pulsado, carga un golpe fuerte.
  La carga se redondea a cinco niveles de fuerza.
- Cada golpe: pausa de unos 60 ms, sacudida breve, grieta que avanza
  desde el punto de impacto, esquirlas con física, sonido y destello.
- Cada geoda se abre con un número distinto de golpes, de 3 a 12, que
  nunca se muestra. Depende de su dureza, de sus vetas débiles, de dónde
  doy y con qué fuerza. Nada de probabilidades por golpe.
- Se nota lo cerca que está de abrirse por las grietas, el polvo y el
  sonido, y cada piedra lo expresa a su manera.
- Cuando se abre, enseña el cristal. Que sea el mejor momento del juego.
- La piedra empieza tapada por una costra de barro que salta con los
  golpes y deja ver el recubrimiento.
- Al hacer clic otra vez aparece una piedra nueva, con otra forma, color,
  textura y cristal. Incluye tres acabados especiales de muestra:
  cristales brillantes, vetas de oro e interior de galaxia.
- Cada piedra es una lista de datos (mina, mineral, recubrimiento,
  interior, anomalía, forma, tamaño, color, temperamento, dureza, vetas
  y semilla) y el dibujo sale de esa lista. Guarda también la
  versión del juego, para que una piedra antigua no cambie al actualizar. Más
  adelante habrá 75 mutaciones combinables, hechas con piezas comunes
  (efecto, paleta, partículas y sonido), y otras que inventará el
  juego con esas mismas piezas: añadir una debe ser
  añadir datos y su efecto, sin tocar el resto.
- Todavía NO: dinero, tienda, rotura, menús, guardado ni mutaciones
  inventadas por el juego.

BELLEZA (tan importante como el golpe)
- Geodas en 3D que puedo girar (botón derecho o arrastrar el dedo). Roca con relieve
  creíble y cristales facetados que refractan, reflejan y brillan.
- Luz cuidada: mesa oscura, contraluz suave y resplandor del cristal.
- Colores solo de paletas elegidas a mano, nunca al azar puro. Cada
  mineral tiene las suyas.
- Las normales, bonitas y sobrias. Los tres acabados especiales,
  claramente más extravagantes; la galaxia tiene que moverse por dentro.
- Haz una página de galería que muestre 100 piedras al azar. Mírala,
  busca las feas, repetidas o de aspecto plástico y corrígelas.

MÓVIL (desde esta versión, no después)
- Toque corto: golpe flojo. Mantener y soltar: golpe fuerte. Arrastrar:
  girar, sin golpear nunca por error. Pellizcar: acercar.
- Al mantener el dedo, una lupa enseña el punto de impacto.
- Pensado en vertical, con botones grandes abajo y respetando la muesca.
  Sin zoom ni desplazamiento accidental de la página.
- Elige la calidad según el aparato: 60 fotogramas en PC y al menos 30
  estables en un móvil de gama media.
- El sonido arranca con el primer toque. Vibración solo si existe.
- Debe funcionar en Safari de iPhone y Chrome de Android. Pruébalo con
  tamaños de móvil y dime cómo abrirlo en el mío para probarlo de verdad.

TÉCNICA
- TypeScript, Vite y Three.js. Sonido sintetizado con Web Audio.
- Sin imágenes, sonidos ni otros recursos externos: todo por código.
- Todo el azar sale de un generador con semilla. La misma semilla y los
  mismos golpes dan siempre el mismo resultado, en cualquier navegador.
- Separa las reglas del dibujo. Los números ajustables van en un
  único archivo de configuración.
- 60 fotogramas por segundo en un portátil normal. Calidad gráfica
  ajustable: baja, media y alta. Refracción real solo en alta; en
  baja y media, imitada.
- Opciones para silenciar y para quitar sacudida y destellos.
- Toda señal sonora tiene también una visual.
- Se abre con doble clic o desde un enlace, sin instalar nada.

CÓMO TRABAJAR
1. Enséñame primero un plan corto y espera mi visto bueno.
2. Crea un CLAUDE.md con la idea, estas normas y la versión actual.
3. Usa git y guarda un commit por cada avance que funcione.
4. Ábrelo y míralo tú mismo antes de decir que está terminado.
5. Al acabar, dime cómo jugarlo y qué tres cosas ajustarías.
```

## Encargo de la versión 0.2

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.2.

```text
AHORA HAZ SOLO LA VERSIÓN 0.2: EL RIESGO
Se da por buena si, al romper una piedra, pides otra enseguida.

ENTRA
- Vender o golpear. Tras el primer golpe sale un botón grande, «Vender
  por N». La cifra empieza baja, sube con cada golpe y da un salto si
  la piedra se abre entera.
- La piedra se puede romper. Cada una aguanta un castigo distinto, que
  nunca se muestra. Si te pasas, la pierdes entera.
- Dónde y con qué fuerza. En la veta se abre más y sufre menos. Fuera
  de ella, un golpe fuerte la castiga mucho.
- Dos avisos distintos. La luz por las grietas dice que está cerca de
  abrirse. El polvo, las lascas, el temblor y un crujido seco dicen que
  está cerca de romperse. Toda señal sonora tiene también una visual.
- Tres temperamentos: Terca (parece que no avanza y cede de golpe),
  Chillona (se queja mucho, pero aguanta) y Traicionera (casi no avisa).
  El nombre se descubre al terminar la piedra.
- Mala suerte: unas 3 de cada 20 se rompen sin avisar. Al romperse, el
  juego enseña la fisura oculta.
- Una rotura que duela y dure poco: la luz se apaga, la piedra se
  deshace y enseguida puedes pedir otra.

NO ENTRA
- Dinero acumulado, tienda, mejoras, ruina, museo, más minerales ni más
  mutaciones.

DECIDIDO
- Lo que vendes no se acumula: ves cuánto te dan y ya está.
- Los tres acabados especiales siguen en 1 de cada 4 piedras hasta la 0.4.
- Dificultad: sin contar la mala suerte, un jugador atento abre enteras
  unas 6 de cada 10 piedras normales y un experto unas 8. Se ajusta
  simulando miles de partidas.
- El enlace para los amigos es el mismo de claude.ai: lo comparte el
  usuario desde el menú de esa página.
```

## Encargo de la versión 0.3

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.3.

```text
AHORA HAZ SOLO LA VERSIÓN 0.3: LA PARTIDA
Se da por buena si te arruinas y vuelves a empezar enseguida.

ENTRA
- Dinero. Empiezas con lo justo para unas cinco piedras. Cada piedra se
  compra antes de golpearla. Si la vendes, cobras; si se rompe, pierdes
  lo que te costó.
- Tienda. Un estante con 12 piedras tapadas de barro. De cada una ves la
  forma, el tamaño y el precio, y eliges cuál comprar.
- Tandas. Al agotar las 12, o antes si quieres, llega un estante nuevo:
  las piedras cuestan 1,5 veces más y aguantan un poco menos.
- Tres mejoras. El martillo abre más con cada golpe, el pulso hace menos
  daño cuando fallas la veta y el oído aclara los avisos. No tienen
  tope, pero cada nivel cuesta más y añade menos.
- Ruina. Si no puedes pagar ni la piedra más barata, se acaba la partida
  y pierdes el dinero y las mejoras. Un resumen corto y un botón grande
  para empezar otra.
- Guardado automático en cada aparato. Cerrar la página no deshace una
  rotura.

NO ENTRA
- El museo y guardar piezas, las minas, más mutaciones, la piedra del día
  y el récord.

DECIDIDO
- El precio sube por tandas, no poco a poco.
- Los acabados especiales siguen en 1 de cada 4 piedras hasta la 0.4.
- Lo que dura una partida se ajusta simulando, para acercarse a la tabla
  de «¿Aguanta la economía?»: quien lee bien se arruina hacia la tanda 5
  y un experto hacia la 11.
```

## Encargo de la versión 0.4

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.4.

```text
AHORA HAZ SOLO LA VERSIÓN 0.4: LAS MUTACIONES
Se da por buena si alguien enseña su piedra rara a otro.

ENTRA
- Sorpresas a destiempo. El recubrimiento, el interior y la anomalía
  asoman a una profundidad distinta en cada piedra, del segundo golpe
  al último, y el precio salta en ese momento.
- Más rara, más difícil: menos aguante y avisos más confusos.
- Piedras de hasta 20 golpes.
- 24 mutaciones, ocho por capa:
  · Recubrimiento: escarchada, musgosa, craquelada (poco raras);
    cristales brillantes, vetas de oro (raras); obsidiana viva, hielo
    eterno (muy raras); piel de meteorito (casi imposible).
  · Interior: bicolor, neblinosa, burbujeante (poco raras); arcoíris,
    bosque de agujas (raras); galaxia, aurora (muy raras); un sol
    diminuto (casi imposible).
  · Anomalía: tibia, chispeante, temblorosa (poco raras); fluorescente,
    flotante (raras); tormenta encerrada, latido (muy raras); agujero
    negro (casi imposible).
- Las muy raras y casi imposibles tienen su propia escena al aparecer.
- Cinco minas, una por rareza, a la vista en el estante y ya incluidas en
  el precio: Cantera del pueblo, Artigas, Naica, Fosa oceánica y La Luna.
- Tres temperamentos más: Hueca, Rebotona y Mentirosa (seis en total).
- Una lámina en la galería con las 24 mutaciones y las cinco minas.
- Economía reajustada simulando partidas.

NO ENTRA
- Guardar piezas, museo, modo foto, códigos de pieza, piedra del día ni
  récord. Una piedra se enseña con una captura de pantalla.
- Más minerales ni más formas.

DECIDIDO
- Las frecuencias son las del plan: la mitad de las piedras trae algo,
  algo raro sale en 1 de cada 6 y algo muy raro en 1 de cada 34.
- La partida a medias se conserva (dinero, tanda y mejoras), pero cambian
  las piedras del estante.
```

## Encargo de la versión 0.5

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.5.

```text
AHORA HAZ SOLO LA VERSIÓN 0.5: EL MUSEO
Se da por buena si alguien manda una foto de su pieza sin que se lo pidas.

ENTRA
- Guardar. Tras cada golpe se puede vender, guardar o seguir golpeando.
  Si guardas, no cobras, pero la pieza es tuya para siempre y sobrevive a
  la ruina.
- Vitrinas. Cada pieza tiene pedestal, fondo y luz a elegir, y se puede
  girar. El museo crece sin límite.
- Pieza estrella. Una sala central para la mejor.
- Ficha. Nombre, rareza, mina, golpes, dinero al que renunciaste y fecha.
- Modo foto. Una imagen de la pieza con su ficha, para enviar al grupo.
- Código de pieza. Un texto corto que se copia. Quien lo pega en su juego
  ve la piedra en 3D, como visita: no se suma a su museo.
- Catálogo. Minerales, mutaciones, minas y temperamentos que has visto,
  aunque vendieras o rompieras la piedra. El resto sale como «?».
- Ventajas. Cuanto mejor es el museo, mejor empieza cada partida. Se elige
  entre más dinero, una herramienta ya mejorada o alguna piedra rebajada.
- Copia de seguridad, para no perder el museo y pasarlo del PC al móvil.

NO ENTRA
- La piedra del día, el récord, ni más mutaciones, minas o minerales.
- Los minerales que se desbloquean con el museo: llegan en la 0.7, cuando
  haya 30.

DECIDIDO
- Una piedra sin abrir también se guarda, tal como esté, pero no se dice
  qué esconde. Para las ventajas solo cuentan las abiertas.
- La partida en curso se conserva.
- Las ventajas se ajustan simulando partidas: ayudan sin quitar la ruina.
- Cada efecto nuevo se mide con el compilador de Windows antes de darlo
  por terminado.
- La foto sale como una imagen normal, que se guarda con el dedo o con el
  botón derecho: en el enlace, claude.ai solo deja descargar al dueño. La
  copia de seguridad también se puede copiar como texto.
```

## Encargo de la versión 0.6

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.6.

```text
AHORA HAZ SOLO LA VERSIÓN 0.6: LA PIEDRA DEL DÍA
Se da por buena si tus amigos la juegan tres días seguidos.

ENTRA
- La misma geoda para todos. Cambia a medianoche según el reloj de cada
  uno y siempre trae al menos una mutación rara. Los mismos golpes, en
  los mismos puntos y con la misma fuerza, dan lo mismo a todos.
- Un botón en la tienda. Dice si falta jugarla, o qué marca se hizo y
  cuánto queda para la siguiente.
- Un solo intento. Recargar o cerrar no lo repite: si se deja a medias,
  sigue donde estaba.
- Condiciones iguales. Sin mejoras ni ventajas del museo, y no toca el
  dinero ni la partida.
- Golpear o plantarse. La marca es lo que vale la piedra al plantarse o
  al abrirla entera. Si se rompe, cero. También puede romperse sin
  avisar, y le pasa igual a quien dé los mismos golpes.
- Resultado para copiar. Un texto corto que no cuenta qué había dentro:
  la fecha, un cuadrado por golpe (verde en la veta, amarillo cerca, rojo
  lejos) y la marca.

NO ENTRA
- Clasificación en línea, rachas ni récord.
- Más minas, minerales o mutaciones: llegan en la 0.7.

DECIDIDO
- Si no se rompe, se queda en el museo con su fecha. No cuenta para la
  ventaja de inicio.
- Si llega la medianoche a medias, se termina la empezada y después sale
  la nueva.
- Si se actualiza el juego, la piedra de ese día no cambia: lo nuevo
  empieza al día siguiente.
- Usa los efectos que ya están preparados. Si hace falta alguno nuevo, se
  mide antes con el compilador de Windows.
- Sin cuentas ni servidor se puede hacer trampa. Entre amigos basta con
  la confianza.
```

## Encargo de la versión 0.7

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 0.7.

```text
AHORA HAZ SOLO LA VERSIÓN 0.7: LA GRAN AMPLIACIÓN
Se da por buena si tras 100 piedras aún aparece algo nuevo.

CUATRO ENTREGAS, cada una jugable en el mismo enlace
- 0.7.1 Minerales y formas: 30 minerales y 12 formas. 20 minerales salen
  desde el principio y 10 se desbloquean al mejorar el museo. Los 8 de la
  0.6 están siempre disponibles.
- 0.7.2 Minas: las 20, con su dificultad y su premio.
- 0.7.3 Temperamentos: los 16. Las piedras raras o caras pueden mezclar
  dos que sean compatibles.
- 0.7.4 Mutaciones: las 75, con escena propia para las muy raras y casi
  imposibles.

NO ENTRA
- Minas y mutaciones inventadas por el juego, ni el récord: son de la 1.0.

DECIDIDO
- Se respetan museo, códigos, dinero y mejoras. Si hay una piedra a
  medias, se devuelve lo que costó.
- Piedra del día: lo nuevo entra al día siguiente de cada entrega. Es igual
  para todos aunque no hayan desbloqueado ese mineral, y nunca lleva
  temperamentos que dependan del reloj. Hay que recargar el enlace para
  recibir la misma que los demás.
- Cada efecto nuevo se mide con el compilador de Windows antes de
  entregarlo.
- La dificultad y el dinero se reajustan simulando partidas, para que siga
  costando lo mismo.
```

## Encargo de la versión 1.0

Aprobado por el usuario el 24-12-2026. Este es el alcance de la 1.0.

```text
AHORA HAZ SOLO LA VERSIÓN 1.0: EL JUEGO SIN FINAL
Se da por buena si alguien lo juega dos semanas sin que le expliques
nada y aún le sale algo nuevo.

TRES ENTREGAS, cada una jugable en el mismo enlace
- 1.0.1 Mutaciones inventadas: una de cada tres poco raras y raras la
  inventa el juego con un efecto, una paleta, unas partículas y un
  sonido, y forma su nombre con ellos. Una lista de parejas prohibidas
  descarta las feas. Valen lo mismo que las de su rareza y tienen su
  apartado en el catálogo.
- 1.0.2 Minas inventadas: nombre, luz, característica, dificultad y
  premio propios, de cualquier rareza. Una de cada cuatro piedras viene
  de una de ellas. El precio sale de su dificultad y de su premio,
  comprobado con partidas simuladas.
- 1.0.3 Récord (tandas aguantadas en una partida; se ve en la tienda, en
  el museo y al arruinarse), equilibrio también en partidas muy largas,
  pistas de los primeros minutos y prueba de dos semanas de juego.

NO ENTRA
- Cuentas, clasificación en línea, mercado negro ni ayudante automático.
- Muy raras y casi imposibles inventadas: se hacen siempre a mano.

DECIDIDO
- Se respetan museo, códigos, dinero y mejoras. Si hay una piedra a
  medias al actualizar, se devuelve lo que costó.
- Lo inventado usa efectos que ya existen, para no añadir esperas en el
  PC. Se mide igualmente antes de cada entrega.
- Piedra del día: lo nuevo entra al día siguiente de cada entrega, igual
  para todos.
```
