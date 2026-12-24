// Una mutación son cuatro piezas comunes (efecto, paleta, partículas y sonido) más sus datos.
// Para añadir otra: una línea aquí y, si su efecto es nuevo, su pieza en dibujo/efectos.ts.

export type Capa = 'recubrimiento' | 'interior' | 'anomalia';
export type Rareza = 'normal' | 'poco-rara' | 'rara' | 'muy-rara' | 'casi-imposible';

export interface Mutacion {
  id: string; capa: Capa; rareza: Rareza;
  /** Cómo se añade al nombre de la piedra. */
  nombre: string;
  efecto: string;
  /** Varias paletas elegidas a mano: la semilla escoge una. */
  paletas: string[];
  particulas: string;
  sonido: string;
}

const normal = (capa: Capa): Mutacion => ({ id: 'normal', capa, rareza: 'normal', nombre: '', efecto: 'ninguno', paletas: [], particulas: 'ninguna', sonido: 'ninguno' });

export const RECUBRIMIENTOS: Mutacion[] = [
  normal('recubrimiento'),
  { id: 'cristales-brillantes', capa: 'recubrimiento', rareza: 'rara', nombre: 'cubierta de cristales brillantes', efecto: 'drusa', paletas: ['hielo', 'rosa-perla', 'aguamarina'], particulas: 'destellos', sonido: 'campanillas' },
  { id: 'vetas-de-oro', capa: 'recubrimiento', rareza: 'rara', nombre: 'con vetas de oro', efecto: 'filones', paletas: ['oro'], particulas: 'escamas', sonido: 'gong' },
];

export const INTERIORES: Mutacion[] = [
  normal('interior'),
  { id: 'galaxia', capa: 'interior', rareza: 'muy-rara', nombre: 'con una galaxia dentro', efecto: 'galaxia', paletas: ['nebulosa', 'rosa-y-oro', 'polar'], particulas: 'estrellas', sonido: 'cosmos' },
];

export const ANOMALIAS: Mutacion[] = [normal('anomalia')];

/** Colores de las mutaciones: principal, secundario y luz. */
export const PALETAS_MUTACION: Record<string, [string, string, string]> = {
  hielo: ['#dfeeff', '#9fc4ef', '#bfe0ff'],
  'rosa-perla': ['#ffe4ea', '#eeb0c4', '#ffc9d8'],
  aguamarina: ['#d8fff6', '#83d8cc', '#a8fff0'],
  oro: ['#ffc860', '#b8781c', '#ffb43c'],
  nebulosa: ['#8a4dff', '#27c8ff', '#ff5fc8'],
  'rosa-y-oro': ['#ff5c8f', '#ffb454', '#ffe1b0'],
  polar: ['#2f7dff', '#3dffc8', '#e6f6ff'],
};

export const buscar = (lista: Mutacion[], id: string): Mutacion => lista.find((m) => m.id === id) ?? lista[0]!;
