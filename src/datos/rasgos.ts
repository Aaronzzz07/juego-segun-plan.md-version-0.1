// Listas de rasgos. Añadir uno es añadir una línea.

export interface Rasgo { id: string; nombre: string }

/** En la 0.1 solo hay una mina; las demás llegan en la 0.4 y la 0.7. */
export const MINAS: Rasgo[] = [{ id: 'cantera', nombre: 'Cantera del pueblo' }];
/** Los temperamentos llegan en la 0.2. */
export const TEMPERAMENTOS: Rasgo[] = [{ id: 'ninguno', nombre: '' }];

export interface Forma extends Rasgo {
  escala: [number, number, number];
  /** Bultos grandes, caras planas, nódulos y hendidura: de 0 a 1. */
  bultos: number; planos: number; nodulos: number; hendidura: number;
}
export const FORMAS: Forma[] = [
  { id: 'redonda', nombre: 'redonda', escala: [1.04, 0.94, 1.0], bultos: 0.35, planos: 0, nodulos: 0, hendidura: 0 },
  { id: 'alargada', nombre: 'alargada', escala: [1.3, 0.84, 0.9], bultos: 0.5, planos: 0, nodulos: 0, hendidura: 0 },
  { id: 'achatada', nombre: 'achatada', escala: [1.18, 0.74, 1.12], bultos: 0.5, planos: 0.15, nodulos: 0, hendidura: 0 },
  { id: 'angulosa', nombre: 'angulosa', escala: [1.1, 0.95, 1.04], bultos: 0.3, planos: 1, nodulos: 0, hendidura: 0 },
  { id: 'nudosa', nombre: 'nudosa', escala: [1.05, 0.92, 1.0], bultos: 0.4, planos: 0, nodulos: 1, hendidura: 0 },
  { id: 'arrinonada', nombre: 'arriñonada', escala: [1.24, 0.86, 1.0], bultos: 0.4, planos: 0, nodulos: 0.25, hendidura: 1 },
];

export interface Tamano extends Rasgo { escala: number; dureza: number; peso: number }
export const TAMANOS: Tamano[] = [
  { id: 'diminuta', nombre: 'diminuta', escala: 0.74, dureza: 0.8, peso: 6 },
  { id: 'pequena', nombre: 'pequeña', escala: 0.85, dureza: 0.9, peso: 18 },
  { id: 'mediana', nombre: 'mediana', escala: 0.95, dureza: 1, peso: 36 },
  { id: 'grande', nombre: 'grande', escala: 1.04, dureza: 1.05, peso: 24 },
  { id: 'enorme', nombre: 'enorme', escala: 1.13, dureza: 1.1, peso: 12 },
  { id: 'gigante', nombre: 'gigante', escala: 1.22, dureza: 1.15, peso: 4 },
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

/** Cada piedra avisa a su manera: lo que una dice con grietas, otra lo dice con polvo. */
export interface Expresion extends Rasgo { grietas: number; luz: number; polvo: number; sonido: number; temblor: number }
export const EXPRESIONES: Expresion[] = [
  { id: 'clara', nombre: 'clara', grietas: 1, luz: 1, polvo: 1, sonido: 1, temblor: 0.5 },
  { id: 'agrietada', nombre: 'agrietada', grietas: 1.5, luz: 0.6, polvo: 0.7, sonido: 0.8, temblor: 0.2 },
  { id: 'luminosa', nombre: 'luminosa', grietas: 0.8, luz: 1.6, polvo: 0.5, sonido: 0.7, temblor: 0.2 },
  { id: 'polvorienta', nombre: 'polvorienta', grietas: 0.8, luz: 0.6, polvo: 2, sonido: 0.7, temblor: 0.4 },
  { id: 'crujiente', nombre: 'crujiente', grietas: 0.9, luz: 0.7, polvo: 0.7, sonido: 1.7, temblor: 1.5 },
];
