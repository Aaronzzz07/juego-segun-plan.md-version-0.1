// Todos los números ajustables del juego viven aquí.

export const VERSION_JUEGO = '1.0.1';

export const REGLAS = {
  /** Ninguna piedra se abre antes de este golpe… */
  golpesMin: 3,
  /** …ni aguanta más que este. */
  golpesMax: 20,
  /** Lo máximo que puede avanzar una piedra con el primer y el segundo golpe (%). */
  topePorGolpe: [38, 72],
  /** Daño base de cada uno de los cinco niveles de fuerza. */
  potencia: [16, 22, 28, 34, 40],
  /** Cuánto cuenta el golpe según la zona: sana, cerca de una veta, sobre la veta (%). */
  porZona: [85, 118, 165],
  /** Premio por golpear junto a una grieta ya abierta (%). */
  bonoGrieta: 12,
  /** Cada golpe anterior cansa la piedra y hace que el siguiente cuente más (%). */
  cansancio: 6,
  dureza: { min: 110, max: 600 },
  /** Piedras largas: cuántas (sobre 1000) y cuánto más duras y resistentes son (%). */
  largas: { cuantas: 130, dureza: 185, aguante: 172 },

  // ── Castigo: lo que sufre la piedra. Si pasa de su aguante, se rompe. ──
  /** Lo que cansa cualquier golpe, por flojo que sea. */
  fatiga: 6,
  /** Lo que castiga cada nivel de fuerza en zona sana. */
  dolor: [3, 7, 13, 21, 31],
  /** Parte de ese castigo que llega según la zona: sana, cerca de una veta, sobre la veta (%). */
  dolorPorZona: [100, 55, 24],
  /** Cada golpe repetido en el mismo punto lo machaca y duele más (%). */
  machacar: 35,
  /** El primer golpe nunca rompe: como mucho gasta esta parte del aguante (%). */
  topePrimerCastigo: 60,
  aguante: { min: 44, max: 142 },
  /** Cuánto se parece el aguante a la dureza: 0 = nada, 100 = van juntos (%). */
  aguantePorDureza: 15,
  /** Las piedras con algo raro aguantan menos (%). */
  aguantePorRareza: { normal: 100, 'poco-rara': 94, rara: 73, 'muy-rara': 56, 'casi-imposible': 40 } as Record<string, number>,
  /** Cuánto se emborronan sus avisos (%). */
  confusion: { normal: 0, 'poco-rara': 8, rara: 22, 'muy-rara': 36, 'casi-imposible': 48 } as Record<string, number>,

  // ── Mala suerte ──
  /** Piedras con una fisura oculta que las rompe sin avisar (sobre 1000). */
  fisuras: 150,
  /** Lo abierta que está la piedra cuando cede la fisura (%). */
  fisuraEn: { min: 34, max: 96 },
};

/** Los temperamentos que piden otras cuentas. */
export const CARACTERES = {
  /** Segundos de cada latido del reloj: el tiempo se cuenta en latidos enteros. */
  latido: 0.5,
  /** Nerviosa: lo que se abre y lo que sufre en cada latido, y hasta dónde llega ella sola (%). */
  crece: { abre: 0.6, sufre: 0.8, hastaAbrir: 94, hastaSufrir: 92 },
  /** Viva: latidos que tarda en curarse, y qué parte del último golpe se cura y se cierra (%). Al acabar, las vetas se mueven. */
  cura: { latidos: 12, sana: 65, cierra: 15 },
  /** Explosiva: latidos desde el primer golpe hasta que revienta. */
  mecha: { min: 40, max: 72 },
  /** Cebolla: cuántas cáscaras, y lo que aguanta cada una respecto a su parte (%). */
  cascaras: { min: 2, max: 4, aguante: { min: 90, max: 190 } },
  /** Siamesa: lo que vale cada corazón y lo que duele de más un golpe si el otro ya está tocado (%). */
  corazones: { rico: 128, pobre: 78, dana: 45 },
  /** Dormilona: fuerza que hace falta para despertarla, lo que cuentan los golpes mientras tanto, y lo que pierde si la despierta un golpe fuerte (%). */
  sueno: { min: 5, max: 9, abre: 45, sufre: 45, susto: 24 },
  /** Caprichosa: lo abierta que está cuando cambia (%). */
  cambio: { min: 30, max: 55 },
  /** Piedras con dos caracteres (sobre 1000), si traen algo raro o si son caras. */
  dobles: { rara: 300, 'muy-rara': 500, 'casi-imposible': 500, cara: 250 } as Record<string, number>,
};

/** Lo que cuesta y lo que pagan por una piedra. */
export const VALOR = {
  /** Precio de una mediana en la primera tanda. */
  precio: 150,
  /** Parte del precio que vale nada más tocarla, lo que suma irse abriendo y lo que suman los golpes (%). */
  salida: 20, porApertura: 60, porGolpes: 10,
  /** Lo que vale abierta entera (%). */
  abierta: 160,
  porRareza: { normal: 1, 'poco-rara': 1.5, rara: 3, 'muy-rara': 10, 'casi-imposible': 100 } as Record<string, number>,
  /** Cada piedra tiene además su propia tasación, para que la cifra no delate lo que falta (%). */
  tasacion: { min: 90, max: 134 },
};

/** La partida: dinero, tandas y mejoras. */
export const PARTIDA = {
  /** Lo justo para cinco piedras medias, contando las minas. */
  dinero: 1050,
  piedrasPorTanda: 12,
  /** Cada tanda: lo que cuestan las piedras y lo que aguantan respecto a la anterior (%). */
  encarece: 150, aguantan: 92,
  /** Los precios se redondean a este múltiplo; a partir de mil, a diez veces más, y así. */
  redondeo: 5,
  /**
   * Mejoras. `coste` es el del primer nivel y `sube`, cuánto se encarece cada uno (%).
   * El efecto se acerca a `tope` sin llegar nunca: con `mitad` niveles se tiene la mitad (%).
   */
  mejoras: {
    martillo: { coste: 100, sube: 170, tope: 45, mitad: 2 },
    pulso: { coste: 60, sube: 170, tope: 80, mitad: 1.5 },
    oido: { coste: 60, sube: 170, tope: 100, mitad: 2 },
  },
};

/** El museo: la fama que da cada pieza abierta y la ayuda con la que se empieza cada partida. */
export const MUSEO = {
  fama: { normal: 10, 'poco-rara': 20, rara: 60, 'muy-rara': 250, 'casi-imposible': 2000 } as Record<string, number>,
  /** Fama del primer nivel y cuánto más pide cada uno (%). */
  nivel: { primero: 30, sube: 160 },
  /** Dinero de más al empezar: se acerca a `tope` (%) sin llegar nunca. */
  dinero: { tope: 120, mitad: 6 },
  /** Piedras rebajadas en la primera tanda y cuánto. */
  rebaja: { piedras: { tope: 12, mitad: 5 }, pct: { tope: 70, salida: 3, mitad: 3 } },
  /** Piezas de cada sala. */
  sala: 12,
};

/** Lo raro que trae una piedra. */
export const CAPAS_RARAS = {
  /** De cada 10.000 piedras, cuántas llevan en cada capa algo de cada rareza. El resto son normales. */
  frecuencia: { 'poco-rara': 1400, rara: 500, 'muy-rara': 95, 'casi-imposible': 5 },
  /** De cada mil poco raras y raras, cuántas se inventa el juego. Las demás son de las hechas a mano. */
  inventadas: 333,
  /** Golpe a partir del cual puede asomar algo, y lo abierta que está la piedra cuando sale cada capa (%). A partir de 100, solo al abrirla. */
  golpe: 2,
  asoma: { recubrimiento: { min: 8, max: 78 }, interior: { min: 22, max: 128 }, anomalia: { min: 12, max: 108 } },
};

/** La piedra del día. */
export const DIA = {
  /** Con otra palabra saldrían otras piedras. Esta da un buen reparto en las primeras semanas. NO CAMBIAR: cambiaría la piedra de hoy. */
  sal: 'la piedra del día 274',
  /** Lo que aguanta, como poco, respecto a lo que sufre si se abre sin un solo fallo (%). */
  holgura: 115,
  /** Y las que castigan más un descuido, porque no hay forma de saberlo antes (veces). */
  margen: { vengativa: 1.35, dormilona: 1.3, siamesa: 1.25, cebolla: 1.1 } as Record<string, number>,
};

export const CARGA = {
  /** Milisegundos que hay que mantener pulsado para cada nivel de fuerza. */
  umbrales: [0, 210, 470, 780, 1120],
};

export const GESTOS = {
  /** Píxeles que hay que mover el dedo para que cuente como arrastre. */
  margenArrastre: 9,
  /** Milisegundos hasta que sale la lupa y ya no se puede girar. */
  esperaLupa: 200,
  /** Radianes de giro por píxel. */
  giro: 0.0085,
  inercia: 0.93,
  zoom: { min: 0.62, max: 1.35 },
};

export const GOLPE = {
  /** Pausa al impactar, en segundos. */
  pausa: 0.06,
  pausaFinal: 0.14,
  /** Lo que tarda el martillo en bajar. */
  bajada: 0.075,
  sacudida: [0.018, 0.028, 0.042, 0.06, 0.085],
  crecimientoGrieta: 0.34,
  esquirlas: [5, 8, 12, 17, 23],
  barro: [7, 10, 14, 18, 24],
  polvo: [5, 7, 10, 14, 18],
};

export const APERTURA = {
  /** Segundos de tensión entre el último golpe y el estallido. */
  tension: 0.85,
  /** Segundos que tardan las mitades en caer. */
  caida: 1.25,
  camaraLenta: 0.45,
};

export const ROTURA = {
  /** Segundos entre el último golpe y el derrumbe. Con fisura dura más, para que dé tiempo a verla. */
  agonia: 0.42, agoniaFisura: 1.15,
  /** Segundos desde el derrumbe hasta que se puede pedir otra. */
  espera: 0.55,
  trozos: 17, cerca: 5,
  /** Radio de la mesa en el que quedan los trozos. */
  alcance: 1.7,
};
export const VENTA = {
  /** Segundos que se ve lo que te dan antes de traer la siguiente. */
  espera: 1.25,
};
export const RUINA = {
  /** Segundos desde que se pierde o se vende la última piedra hasta que sale el resumen. */
  espera: 1.6,
};
export const GRAVEDAD = 9.5;

/**
 * Cómo se presenta algo raro, de normal a casi imposible. Segundos que dura, segundos sin poder golpear,
 * velocidad a la que corre el tiempo, cuánto se acerca la cámara, fuerza de la onda, partículas
 * y qué parte de la escena se queda de fondo después.
 */
export const SORPRESA = [
  { dura: 0, bloqueo: 0, lenta: 1, acerca: 1, onda: 0, motas: 0, queda: 0 },
  { dura: 1.5, bloqueo: 0, lenta: 1, acerca: 1, onda: 0.3, motas: 26, queda: 0 },
  { dura: 2, bloqueo: 0.35, lenta: 1, acerca: 0.94, onda: 0.6, motas: 40, queda: 0.4 },
  { dura: 3.4, bloqueo: 1.7, lenta: 0.28, acerca: 1.1, onda: 1, motas: 60, queda: 0.46 },
  { dura: 5.2, bloqueo: 3.5, lenta: 0.14, acerca: 1.34, onda: 1.6, motas: 90, queda: 0.5 },
];
/** La Luna: impulso de lado y hacia arriba que da cada golpe, y hasta dónde se puede ir. */
export const RODAR = { lado: 0.3, porFuerza: 0.13, salto: 0.42, saltoPorFuerza: 0.13, limite: 0.55 };

export type Calidad = 'baja' | 'media' | 'alta';

export interface AjustesCalidad {
  /** Puntos por cada punto de la pantalla y tope en total, en millones. */
  dpr: number; puntos: number; muestras: number; bloom: boolean; sombras: number;
  caraRoca: number; caraGrieta: number; mallaRoca: number; cristales: number;
  /** 0 = refracción imitada, 1 = imitada con un rebote, 2 = refracción real por dentro del cristal. */
  refraccion: 0 | 1 | 2;
  pasosGalaxia: number; particulas: number;
}

export const CALIDADES: Record<Calidad, AjustesCalidad> = {
  baja: { dpr: 1.25, puntos: 1.1, muestras: 0, bloom: false, sombras: 0, caraRoca: 256, caraGrieta: 256, mallaRoca: 80, cristales: 170, refraccion: 0, pasosGalaxia: 10, particulas: 0.5 },
  media: { dpr: 1.75, puntos: 2.2, muestras: 4, bloom: true, sombras: 1024, caraRoca: 384, caraGrieta: 384, mallaRoca: 128, cristales: 300, refraccion: 1, pasosGalaxia: 18, particulas: 0.8 },
  alta: { dpr: 2, puntos: 4.2, muestras: 4, bloom: true, sombras: 2048, caraRoca: 640, caraGrieta: 512, mallaRoca: 176, cristales: 460, refraccion: 2, pasosGalaxia: 32, particulas: 1 },
};

/** Si el aparato no llega a estos fotogramas, la calidad automática baja un escalón. */
export const FLUIDEZ = { minimoPC: 50, minimoMovil: 32, segundosDeMuestra: 2 };
