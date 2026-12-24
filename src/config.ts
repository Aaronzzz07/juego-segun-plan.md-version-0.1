// Todos los números ajustables del juego viven aquí.

export const VERSION_JUEGO = '0.1.0';

export const REGLAS = {
  /** Ninguna piedra se abre antes de este golpe… */
  golpesMin: 3,
  /** …ni aguanta más que este. */
  golpesMax: 12,
  /** Lo máximo que puede avanzar una piedra con el primer y el segundo golpe (%). */
  topePorGolpe: [45, 86],
  /** Daño base de cada uno de los cinco niveles de fuerza. */
  potencia: [16, 22, 28, 34, 40],
  /** Cuánto cuenta el golpe según la zona: sana, cerca de una veta, sobre la veta (%). */
  porZona: [85, 118, 165],
  /** Premio por golpear junto a una grieta ya abierta (%). */
  bonoGrieta: 12,
  /** Cada golpe anterior cansa la piedra y hace que el siguiente cuente más (%). */
  cansancio: 6,
  dureza: { min: 80, max: 330 },
};

/** Frecuencia de los acabados especiales SOLO en la 0.1 (sobre 1000). */
export const MUESTRA = { recubrimientoEspecial: 170, interiorEspecial: 100 };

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
  /** Segundos desde el estallido durante los que no se puede pasar a otra piedra. */
  bloqueo: 2.4,
  camaraLenta: 0.45,
};

export const GRAVEDAD = 9.5;

export type Calidad = 'baja' | 'media' | 'alta';

export interface AjustesCalidad {
  dpr: number; muestras: number; bloom: boolean; sombras: number;
  caraRoca: number; caraGrieta: number; mallaRoca: number; cristales: number;
  /** 0 = refracción imitada, 1 = imitada con un rebote, 2 = refracción real por dentro del cristal. */
  refraccion: 0 | 1 | 2;
  pasosGalaxia: number; particulas: number;
}

export const CALIDADES: Record<Calidad, AjustesCalidad> = {
  baja: { dpr: 1.25, muestras: 0, bloom: false, sombras: 0, caraRoca: 256, caraGrieta: 256, mallaRoca: 80, cristales: 170, refraccion: 0, pasosGalaxia: 10, particulas: 0.5 },
  media: { dpr: 1.75, muestras: 4, bloom: true, sombras: 1024, caraRoca: 384, caraGrieta: 384, mallaRoca: 128, cristales: 300, refraccion: 1, pasosGalaxia: 18, particulas: 0.8 },
  alta: { dpr: 2, muestras: 4, bloom: true, sombras: 2048, caraRoca: 640, caraGrieta: 512, mallaRoca: 176, cristales: 460, refraccion: 2, pasosGalaxia: 32, particulas: 1 },
};

/** Si el aparato no llega a estos fotogramas, la calidad automática baja un escalón. */
export const FLUIDEZ = { minimoPC: 50, minimoMovil: 32, segundosDeMuestra: 2.5 };
