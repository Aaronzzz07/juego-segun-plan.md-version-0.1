// De dónde viene cada piedra. Es un rasgo más, no un nivel: cualquiera puede salir desde la primera tanda.
// Añadir una mina es añadir una entrada.
import type { Rasgo } from './rasgos.ts';
import type { Rareza } from './mutaciones.ts';

/** Luz y fondo de la mesa mientras se abre una piedra de esa mina. */
export interface Ambiente { principal: string; fuerza: number; contra: string; fuerzaContra: number; cielo: string; suelo: string; fondo: string; estrellas: number }

export interface Mina extends Rasgo {
  rareza: 'comun' | 'poco-rara' | 'rara' | 'muy-rara' | 'extrema';
  /** Cómo se añade al nombre de la piedra. */
  de: string;
  /** Lo que se sabe de ella antes de comprar. */
  frase: string;
  /** De cada 1000 piedras. */
  peso: number;
  /** Lo que cuestan sus piedras: el premio ya va incluido (%). */
  precio: number;
  /** Lo que pagan por ellas respecto a su precio (%). */
  paga: number;
  dureza: number; aguante: number;
  /** Cuánto se acercan sus avisos a la verdad (%). */
  claridad: number;
  /** Castigo de más en cada golpe: las grietas crecen solas. */
  presion: number;
  /** Tamaños que da, con su peso. Vacío = los de siempre. */
  tamanos: Record<string, number>;
  /** Minerales que abundan y de cada cuántas piedras lo son (sobre 1000). */
  minerales: string[]; abundan: number;
  /** Rareza mínima del recubrimiento y de la mejor de las tres capas. */
  cubierta: Rareza; alguna: Rareza;
  /** Texturas de roca y color del barro. Vacío = los de siempre. */
  rocas: string[]; barro: string;
  /** Grosor de los cristales y peso con el que caen las cosas (1 = lo normal). */
  cristal: number; gravedad: number;
  ambiente: Ambiente;
}

const NOCHE: Ambiente = { principal: '#ffe6cb', fuerza: 2.3, contra: '#bcd2ff', fuerzaContra: 3.4, cielo: '#8fa0c8', suelo: '#2a1c14', fondo: '#151a2a', estrellas: 0 };
const base: Omit<Mina, 'id' | 'nombre' | 'de' | 'rareza' | 'peso' | 'frase'> = { precio: 100, paga: 100, dureza: 100, aguante: 100, claridad: 0, presion: 0, tamanos: {}, minerales: [], abundan: 0, cubierta: 'normal', alguna: 'normal', rocas: [], barro: '', cristal: 1, gravedad: 1, ambiente: NOCHE };

export const MINAS: Mina[] = [
  { ...base, id: 'cantera', nombre: 'Cantera', de: '', rareza: 'comun', peso: 600, frase: 'Cantera del pueblo: barata y sencilla.' },
  {
    ...base, id: 'artigas', nombre: 'Artigas', de: 'de Artigas', rareza: 'poco-rara', peso: 270, frase: 'Artigas, Uruguay: cáscara gruesa, pero avisa claro.',
    precio: 115, dureza: 135, aguante: 124, claridad: 55, minerales: ['amatista'], abundan: 650, rocas: ['basalto', 'ferruginosa'], barro: '#7d4a35',
    ambiente: { ...NOCHE, principal: '#ffd9b0', contra: '#c9b2ff', fuerzaContra: 3.8, cielo: '#9d8cc8', fondo: '#1c1630' },
  },
  {
    ...base, id: 'naica', nombre: 'Naica', de: 'de Naica', rareza: 'rara', peso: 100, frase: 'Naica, México: cristales gigantes que se pagan mejor, muy frágil.',
    precio: 115, paga: 150, aguante: 82, tamanos: { grande: 50, enorme: 33, gigante: 17 }, minerales: ['calcita', 'celestina', 'cuarzo-ahumado'], abundan: 700, rocas: ['caliza'], barro: '#b8a58c', cristal: 1.75,
    ambiente: { ...NOCHE, principal: '#fff0d2', fuerza: 2.7, contra: '#d8ecff', fuerzaContra: 3.9, cielo: '#b9b8b0', suelo: '#3a2c1c', fondo: '#26211a' },
  },
  {
    ...base, id: 'fosa', nombre: 'Fosa', de: 'de la fosa oceánica', rareza: 'muy-rara', peso: 28, frase: 'Fosa oceánica: brilla a oscuras y la presión agranda sus grietas.',
    precio: 350, aguante: 112, presion: 4, cubierta: 'rara', minerales: ['dioptasa', 'fluorita', 'celestina'], abundan: 750, rocas: ['pizarra', 'basalto'], barro: '#2b4a52',
    ambiente: { principal: '#7fd8ff', fuerza: 1.1, contra: '#3f8fd8', fuerzaContra: 3.2, cielo: '#1f6a88', suelo: '#04141c', fondo: '#04222e', estrellas: 0 },
  },
  {
    ...base, id: 'luna', nombre: 'La Luna', de: 'de la Luna', rareza: 'extrema', peso: 2, frase: 'La Luna: casi no pesa y cada golpe la desplaza. Trae algo muy raro.',
    precio: 600, aguante: 104, alguna: 'muy-rara', rocas: ['luna'], barro: '#9a9ca3', gravedad: 0.17,
    ambiente: { principal: '#ffffff', fuerza: 3.3, contra: '#9fb4d8', fuerzaContra: 1.5, cielo: '#39404e', suelo: '#0c0d10', fondo: '#020306', estrellas: 1 },
  },
];
export const minaDe = (id: string): Mina => MINAS.find((m) => m.id === id) ?? MINAS[0]!;
