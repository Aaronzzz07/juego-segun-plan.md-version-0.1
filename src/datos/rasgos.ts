// Listas de rasgos. Añadir uno es añadir una línea.

export interface Rasgo { id: string; nombre: string }

/** Cómo reacciona la piedra y cómo se queja. Añadir uno es añadir una entrada. */
export interface Temperamento extends Rasgo {
  /** Una frase que lo explica cuando se descubre. */
  frase: string;
  peso: number;
  /** Cuánto cuenta un golpe al principio y al final (%). Iguales = avanza siempre igual. */
  arranque: number; remate: number;
  /** Lo que cuesta abrirla y lo que aguanta respecto a lo normal (%). */
  dureza: number; aguante: number;
  /** Lo que cuentan los golpes flojos, de fuerza 1 y 2 (%). */
  flojos: number;
  /** Enseña lo contrario de lo que le pasa. */
  miente: boolean;
  /** Su rareza está en cómo se queja y no en cómo se abre. Al mezclar dos, se coge uno de cada. */
  voz: boolean;
  /** Cómo se queja: suelo, pendiente hasta la mitad y a partir de ahí (de 0 a 1). */
  queja: { suelo: number; media: number; tope: number };
}
export const TEMPERAMENTOS: Temperamento[] = [
  { id: 'terca', nombre: 'Terca', frase: 'parece que no avanza y cede de golpe', peso: 20, arranque: 52, remate: 205, dureza: 100, aguante: 100, flojos: 100, miente: false, voz: false, queja: { suelo: 0, media: 0.42, tope: 1 } },
  { id: 'chillona', nombre: 'Chillona', frase: 'se queja mucho, pero aguanta', peso: 20, arranque: 100, remate: 100, dureza: 100, aguante: 128, flojos: 100, miente: false, voz: true, queja: { suelo: 0.5, media: 0.74, tope: 1 } },
  { id: 'traicionera', nombre: 'Traicionera', frase: 'casi no avisa', peso: 20, arranque: 100, remate: 100, dureza: 100, aguante: 96, flojos: 100, miente: false, voz: true, queja: { suelo: 0, media: 0.07, tope: 0.36 } },
  { id: 'hueca', nombre: 'Hueca', frase: 'se abre en pocos golpes, pero es finísima', peso: 14, arranque: 100, remate: 100, dureza: 58, aguante: 60, flojos: 100, miente: false, voz: false, queja: { suelo: 0.06, media: 0.5, tope: 1 } },
  { id: 'rebotona', nombre: 'Rebotona', frase: 'devuelve los golpes flojos', peso: 13, arranque: 100, remate: 100, dureza: 92, aguante: 108, flojos: 12, miente: false, voz: false, queja: { suelo: 0, media: 0.42, tope: 1 } },
  { id: 'mentirosa', nombre: 'Mentirosa', frase: 'sus señales dicen lo contrario', peso: 13, arranque: 100, remate: 100, dureza: 100, aguante: 112, flojos: 100, miente: true, voz: true, queja: { suelo: 0.92, media: 0.5, tope: 0.05 } },
];

export interface Forma extends Rasgo {
  escala: [number, number, number];
  /** Bultos grandes, caras planas, nódulos y hendidura: de 0 a 1. */
  bultos: number; planos: number; nodulos: number; hendidura: number;
  /** Un extremo más fino que el otro, cintura en medio, gajos alrededor, lados rectos y racimo de bolas: de 0 a 1. */
  punta?: number; cintura?: number; gajos?: number; lados?: number; racimo?: number;
}
// SOLO SE PUEDE AÑADIR AL FINAL, como los minerales.
export const FORMAS: Forma[] = [
  { id: 'redonda', nombre: 'redonda', escala: [1.04, 0.94, 1.0], bultos: 0.35, planos: 0, nodulos: 0, hendidura: 0 },
  { id: 'alargada', nombre: 'alargada', escala: [1.3, 0.84, 0.9], bultos: 0.5, planos: 0, nodulos: 0, hendidura: 0 },
  { id: 'achatada', nombre: 'achatada', escala: [1.18, 0.74, 1.12], bultos: 0.5, planos: 0.15, nodulos: 0, hendidura: 0 },
  { id: 'angulosa', nombre: 'angulosa', escala: [1.1, 0.95, 1.04], bultos: 0.3, planos: 1, nodulos: 0, hendidura: 0 },
  { id: 'nudosa', nombre: 'nudosa', escala: [1.05, 0.92, 1.0], bultos: 0.4, planos: 0, nodulos: 1, hendidura: 0 },
  { id: 'arrinonada', nombre: 'arriñonada', escala: [1.24, 0.86, 1.0], bultos: 0.4, planos: 0, nodulos: 0.25, hendidura: 1 },
  { id: 'ovoide', nombre: 'ovoide', escala: [1.24, 0.92, 0.94], bultos: 0.12, planos: 0, nodulos: 0, hendidura: 0, punta: 0.45 },
  { id: 'doble', nombre: 'doble', escala: [1.42, 0.9, 0.94], bultos: 0.25, planos: 0, nodulos: 0, hendidura: 0, cintura: 1 },
  { id: 'gajosa', nombre: 'gajosa', escala: [1.12, 0.84, 1.12], bultos: 0.15, planos: 0, nodulos: 0, hendidura: 0, gajos: 1 },
  { id: 'cuadrada', nombre: 'cuadrada', escala: [1.0, 0.86, 0.96], bultos: 0.15, planos: 0, nodulos: 0, hendidura: 0, lados: 1 },
  { id: 'arracimada', nombre: 'arracimada', escala: [1.1, 0.9, 1.04], bultos: 0.15, planos: 0, nodulos: 0, hendidura: 0, racimo: 1 },
  { id: 'apuntada', nombre: 'apuntada', escala: [1.22, 0.86, 0.92], bultos: 0.3, planos: 0.12, nodulos: 0, hendidura: 0, punta: 1 },
];

export interface Tamano extends Rasgo { escala: number; dureza: number; peso: number; /** Precio respecto a una mediana. */ precio: number }
export const TAMANOS: Tamano[] = [
  { id: 'diminuta', nombre: 'diminuta', escala: 0.74, dureza: 0.8, peso: 6, precio: 0.6 },
  { id: 'pequena', nombre: 'pequeña', escala: 0.85, dureza: 0.9, peso: 18, precio: 0.8 },
  { id: 'mediana', nombre: 'mediana', escala: 0.95, dureza: 1, peso: 36, precio: 1 },
  { id: 'grande', nombre: 'grande', escala: 1.04, dureza: 1.05, peso: 24, precio: 1.2 },
  { id: 'enorme', nombre: 'enorme', escala: 1.13, dureza: 1.1, peso: 12, precio: 1.5 },
  { id: 'gigante', nombre: 'gigante', escala: 1.22, dureza: 1.15, peso: 4, precio: 2 },
];

export interface Roca extends Rasgo {
  /** Tres tonos elegidos a mano: fondo, claros y manchas. */
  colores: [string, string, string];
  barro: string;
  poros: number; estratos: number; motas: number; aristas: number; rugosidad: number;
}
export const ROCAS: Roca[] = [
  { id: 'basalto', nombre: 'basalto', colores: ['#4b4a4f', '#76747a', '#2c2b30'], barro: '#6f5a45', poros: 1, estratos: 0, motas: 0.15, aristas: 0.35, rugosidad: 0.86 },
  { id: 'caliza', nombre: 'caliza', colores: ['#a79b86', '#cdc3ad', '#7d7160'], barro: '#7c5f44', poros: 0.35, estratos: 0.3, motas: 0.1, aristas: 0.25, rugosidad: 0.92 },
  { id: 'ferruginosa', nombre: 'roca ferruginosa', colores: ['#8a4f35', '#b57a52', '#4a2a22'], barro: '#8b6a4c', poros: 0.55, estratos: 0.15, motas: 0.25, aristas: 0.5, rugosidad: 0.84 },
  { id: 'granito', nombre: 'granito', colores: ['#8d8885', '#c4bdb6', '#3a383a'], barro: '#66523f', poros: 0.12, estratos: 0, motas: 1, aristas: 0.4, rugosidad: 0.76 },
  { id: 'arenisca', nombre: 'arenisca', colores: ['#b0865c', '#d6b184', '#80583a'], barro: '#775a46', poros: 0.2, estratos: 1, motas: 0.05, aristas: 0.2, rugosidad: 0.95 },
  { id: 'pizarra', nombre: 'pizarra', colores: ['#4d5a62', '#7b8a90', '#2b343b'], barro: '#7a6450', poros: 0.1, estratos: 0.7, motas: 0.05, aristas: 0.9, rugosidad: 0.72 },
];
/** Rocas que solo salen de una mina. */
export const ROCAS_DE_MINA: Roca[] = [
  { id: 'luna', nombre: 'roca lunar', colores: ['#8d8f96', '#c6c8ce', '#4b4d55'], barro: '#9a9ca3', poros: 1.5, estratos: 0, motas: 0.35, aristas: 0.15, rugosidad: 0.95 },
  { id: 'kimberlita', nombre: 'kimberlita', colores: ['#3f5452', '#6d8580', '#1f2c30'], barro: '#4c5450', poros: 0.3, estratos: 0, motas: 1.1, aristas: 0.6, rugosidad: 0.8 },
  { id: 'meteorica', nombre: 'hierro del meteorito', colores: ['#4a4340', '#8a7f78', '#231c1b'], barro: '#4a3c34', poros: 1.3, estratos: 0, motas: 0.2, aristas: 0.75, rugosidad: 0.55 },
];
export const rocaDe = (id: string): Roca | undefined => [...ROCAS, ...ROCAS_DE_MINA].find((r) => r.id === id);

/** Cada piedra avisa a su manera, pero ninguna calla ni la luz (se abre) ni la queja (se rompe). */
export interface Expresion extends Rasgo { grietas: number; luz: number; polvo: number; sonido: number; temblor: number }
export const EXPRESIONES: Expresion[] = [
  { id: 'clara', nombre: 'clara', grietas: 1, luz: 1, polvo: 1, sonido: 1, temblor: 1 },
  { id: 'agrietada', nombre: 'agrietada', grietas: 1.5, luz: 0.85, polvo: 0.9, sonido: 0.9, temblor: 0.9 },
  { id: 'luminosa', nombre: 'luminosa', grietas: 0.8, luz: 1.35, polvo: 0.8, sonido: 0.9, temblor: 0.9 },
  { id: 'polvorienta', nombre: 'polvorienta', grietas: 0.8, luz: 0.9, polvo: 1.6, sonido: 0.8, temblor: 0.8 },
  { id: 'crujiente', nombre: 'crujiente', grietas: 0.9, luz: 0.9, polvo: 0.8, sonido: 1.4, temblor: 1.4 },
];
