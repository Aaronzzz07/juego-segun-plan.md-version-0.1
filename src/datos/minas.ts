// De dónde viene cada piedra. Es un rasgo más, no un nivel: cualquiera puede salir desde la primera tanda.
// Añadir una mina es añadir una entrada.
import { REGLAS } from '../config.ts';
import type { Rasgo } from './rasgos.ts';
import type { Capa, Rareza } from './mutaciones.ts';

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

  // ── Lo que solo tienen algunas ──
  /** Lo que se nota de la luz y de la queja (%): el resto lo tapan las bandas o el polvo. El buen oído lo recupera. */
  velo: { luz: number; queja: number };
  /** Lo que cuentan los golpes de fuerza 1 y 2 (%): el resto lo devuelve. */
  flojos: number;
  /** Lo que abre cada nivel de fuerza respecto a lo normal (%). */
  empuje: readonly [number, number, number, number, number];
  /** Lo que duele fallar la veta, y lo que duelen los golpes de fuerza 4 y 5 (%). */
  fallar: number; fuertes: number;
  /** Castigo de más por dar dos golpes fuertes seguidos. */
  seguidos: number;
  /** Los golpes caen en una zona de al lado (de cada 1000). */
  desvia: number;
  /** Entre cuánto y cuánto varía su aguante (%), y cuántas vienen dañadas y se quedan en `queda` (de cada 1000 y %). */
  vaiven: readonly [number, number]; danadas: { cuantas: number; queda: number };
  /** Fisuras ocultas (de cada 1000). */
  fisuras: number;
  /** Vetas pequeñas de más. */
  vetillas: number;
  /** Una de cada tres vale el doble y las otras dos, la mitad. */
  dobleOMitad: boolean;
  /** Lo que pagan de más si se abre entera (%). */
  entera: number;
  /** Diamantes dentro: de cada cuántas piedras (sobre 1000) y por cuánto multiplica, ya abierta. */
  diamante: { cuantos: number; vale: number };
  /** Capas que traen algo más a menudo: de cada 1000 que saldrían corrientes, cuántas suben al menos a esa rareza. */
  premia: Partial<Record<Capa, { al: Rareza; cuantas: number }>>;
  /** Mínimo de capas raras. */
  raras: number;
  /** Vetas de oro de más (de cada 1000). */
  oro: number;
  /** Formas que da. Vacío = todas. */
  formas: string[];
  /** Mezcla dos temperamentos. */
  dos: boolean;
  /** Corteza de ágata ancha o paredes finas. */
  corteza: '' | 'ancha' | 'fina';
  /** Lo de dentro asoma pronto. */
  transparente: boolean;
  /** Junta los colores de dos minerales. */
  colores: boolean;
}

const NOCHE: Ambiente = { principal: '#ffe6cb', fuerza: 2.3, contra: '#bcd2ff', fuerzaContra: 3.4, cielo: '#8fa0c8', suelo: '#2a1c14', fondo: '#151a2a', estrellas: 0 };
const base: Omit<Mina, 'id' | 'nombre' | 'de' | 'rareza' | 'peso' | 'frase'> = { precio: 100, paga: 100, dureza: 100, aguante: 100, claridad: 0, presion: 0, tamanos: {}, minerales: [], abundan: 0, cubierta: 'normal', alguna: 'normal', rocas: [], barro: '', cristal: 1, gravedad: 1, ambiente: NOCHE,
  velo: { luz: 100, queja: 100 }, flojos: 100, empuje: [100, 100, 100, 100, 100], fallar: 100, fuertes: 100, seguidos: 0, desvia: 0, vaiven: [100, 100], danadas: { cuantas: 0, queda: 100 }, fisuras: REGLAS.fisuras, vetillas: 0, dobleOMitad: false, entera: 100,
  diamante: { cuantos: 0, vale: 1 }, premia: {}, raras: 0, oro: 0, formas: [], dos: false, corteza: '', transparente: false, colores: false };

// SOLO SE PUEDE AÑADIR AL FINAL. De las que ya han salido como piedra del día no se pueden cambiar los números, salvo `peso`.
export const MINAS: Mina[] = [
  { ...base, id: 'cantera', nombre: 'Cantera', de: '', rareza: 'comun', peso: 100, frase: 'Cantera del pueblo: barata y sencilla.' },
  {
    ...base, id: 'artigas', nombre: 'Artigas', de: 'de Artigas', rareza: 'poco-rara', peso: 45, frase: 'Artigas, Uruguay: cáscara gruesa, pero avisa claro.',
    precio: 115, dureza: 135, aguante: 124, claridad: 55, minerales: ['amatista'], abundan: 650, rocas: ['basalto', 'ferruginosa'], barro: '#7d4a35',
    ambiente: { ...NOCHE, principal: '#ffd9b0', contra: '#c9b2ff', fuerzaContra: 3.8, cielo: '#9d8cc8', fondo: '#1c1630' },
  },
  {
    ...base, id: 'naica', nombre: 'Naica', de: 'de Naica', rareza: 'rara', peso: 25, frase: 'Naica, México: cristales gigantes que se pagan mejor, muy frágil.',
    precio: 115, paga: 150, aguante: 82, tamanos: { grande: 50, enorme: 33, gigante: 17 }, minerales: ['calcita', 'celestina', 'cuarzo-ahumado'], abundan: 700, rocas: ['caliza'], barro: '#b8a58c', cristal: 1.75,
    ambiente: { ...NOCHE, principal: '#fff0d2', fuerza: 2.7, contra: '#d8ecff', fuerzaContra: 3.9, cielo: '#b9b8b0', suelo: '#3a2c1c', fondo: '#26211a' },
  },
  {
    ...base, id: 'fosa', nombre: 'Fosa', de: 'de la fosa oceánica', rareza: 'muy-rara', peso: 10, frase: 'Fosa oceánica: brilla a oscuras y la presión agranda sus grietas.',
    precio: 350, aguante: 112, presion: 4, cubierta: 'rara', minerales: ['dioptasa', 'fluorita', 'celestina'], abundan: 750, rocas: ['pizarra', 'basalto'], barro: '#2b4a52',
    ambiente: { principal: '#7fd8ff', fuerza: 1.1, contra: '#3f8fd8', fuerzaContra: 3.2, cielo: '#1f6a88', suelo: '#04141c', fondo: '#04222e', estrellas: 0 },
  },
  {
    ...base, id: 'luna', nombre: 'La Luna', de: 'de la Luna', rareza: 'extrema', peso: 2, frase: 'La Luna: casi no pesa y cada golpe la desplaza. Trae algo muy raro.',
    precio: 600, aguante: 104, alguna: 'muy-rara', rocas: ['luna'], barro: '#9a9ca3', gravedad: 0.17,
    ambiente: { principal: '#ffffff', fuerza: 3.3, contra: '#9fb4d8', fuerzaContra: 1.5, cielo: '#39404e', suelo: '#0c0d10', fondo: '#020306', estrellas: 1 },
  },
  {
    ...base, id: 'idar', nombre: 'Idar-Oberstein', de: 'de Idar-Oberstein', rareza: 'comun', peso: 100, frase: 'Idar-Oberstein, Alemania: sus bandas tapan las grietas, y dentro suele traer algo.',
    precio: 110, corteza: 'ancha', velo: { luz: 45, queja: 100 }, premia: { interior: { al: 'poco-rara', cuantas: 260 } }, rocas: ['basalto', 'arenisca'], barro: '#6a5a4c',
    ambiente: { principal: '#ffe2c4', fuerza: 2.2, contra: '#cfe0ff', fuerzaContra: 3.3, cielo: '#8a9ab8', suelo: '#2a1e16', fondo: '#1a1c26', estrellas: 0 },
  },
  {
    ...base, id: 'panasqueira', nombre: 'Panasqueira', de: 'de Panasqueira', rareza: 'comun', peso: 100, frase: 'Panasqueira, Portugal: el metal devuelve los golpes flojos. Abunda el oro.',
    precio: 110, flojos: 25, oro: 90, rocas: ['pizarra', 'granito'], barro: '#5d5348', minerales: ['pirita', 'apofilita', 'fluorita'], abundan: 350,
    ambiente: { principal: '#ffe0b4', fuerza: 2.4, contra: '#c4d0e0', fuerzaContra: 3.6, cielo: '#8a94a4', suelo: '#241c14', fondo: '#171a20', estrellas: 0 },
  },
  {
    ...base, id: 'ouro-preto', nombre: 'Ouro Preto', de: 'de Ouro Preto', rareza: 'comun', peso: 100, frase: 'Ouro Preto, Brasil: grandes y doradas, unas durísimas y otras de cristal.',
    precio: 100, vaiven: [52, 152], tamanos: { mediana: 25, grande: 38, enorme: 26, gigante: 11 }, minerales: ['topacio', 'citrino', 'cuarzo-rosa'], abundan: 450, rocas: ['arenisca', 'ferruginosa'], barro: '#94623c',
    ambiente: { principal: '#ffd49a', fuerza: 2.5, contra: '#ffc4cc', fuerzaContra: 3.5, cielo: '#b89880', suelo: '#33200f', fondo: '#2a1a1c', estrellas: 0 },
  },
  {
    ...base, id: 'broken-hill', nombre: 'Broken Hill', de: 'de Broken Hill', rareza: 'comun', peso: 100, frase: 'Broken Hill, Australia: pide golpes fuertes, pero perdona los fallos.',
    precio: 115, empuje: [40, 55, 80, 108, 120], fallar: 62, minerales: ['rodocrosita', 'vanadinita', 'granate'], abundan: 350, rocas: ['ferruginosa'], barro: '#8a4022',
    ambiente: { principal: '#ffc9a0', fuerza: 2.5, contra: '#ffd8b0', fuerzaContra: 3.2, cielo: '#b07a60', suelo: '#34180c', fondo: '#2a1412', estrellas: 0 },
  },
  {
    ...base, id: 'midelt', nombre: 'Midelt', de: 'de Midelt', rareza: 'comun', peso: 100, frase: 'Midelt, Marruecos: el polvo oculta sus quejas. Suele llevar algo por fuera.',
    precio: 110, velo: { luz: 85, queja: 35 }, premia: { recubrimiento: { al: 'poco-rara', cuantas: 260 } }, minerales: ['vanadinita', 'barita', 'aragonito'], abundan: 400, rocas: ['arenisca', 'caliza'], barro: '#c08a58',
    ambiente: { principal: '#ffdca4', fuerza: 2.7, contra: '#ffe8c8', fuerzaContra: 3.2, cielo: '#c0a078', suelo: '#3a2814', fondo: '#2c2218', estrellas: 0 },
  },
  {
    ...base, id: 'chamonix', nombre: 'Chamonix', de: 'de Chamonix', rareza: 'poco-rara', peso: 45, frase: 'Chamonix, Francia: cristales limpios que se pagan bien. Los golpes fuertes la astillan.',
    precio: 125, paga: 130, fuertes: 145, minerales: ['cuarzo-ahumado', 'fluorita', 'cuarzo-rosa'], abundan: 650, rocas: ['granito'], barro: '#c3ced8', cristal: 1.2,
    ambiente: { principal: '#e8f2ff', fuerza: 2.6, contra: '#a8ccff', fuerzaContra: 4, cielo: '#a4bcd8', suelo: '#18202a', fondo: '#142030', estrellas: 0 },
  },
  {
    ...base, id: 'dalnegorsk', nombre: 'Dalnegorsk', de: 'de Dalnegorsk', rareza: 'poco-rara', peso: 45, frase: 'Dalnegorsk, Rusia: formas extrañas que se parten por planos. Fallar la veta duele más.',
    precio: 125, paga: 110, fallar: 135, empuje: [112, 112, 112, 112, 112], formas: ['angulosa', 'cuadrada', 'doble', 'arracimada', 'apuntada'], minerales: ['fluorita', 'calcita', 'pirita', 'apofilita'], abundan: 600, rocas: ['pizarra', 'caliza'], barro: '#66706c',
    ambiente: { principal: '#e4ecf0', fuerza: 2.2, contra: '#b4f0e0', fuerzaContra: 3.6, cielo: '#7c9c9c', suelo: '#161e1e', fondo: '#12201f', estrellas: 0 },
  },
  {
    ...base, id: 'potosi', nombre: 'Potosí', de: 'de Potosí', rareza: 'poco-rara', peso: 45, frase: 'Potosí, Bolivia: vale el doble o la mitad, y puede venir dañada.',
    precio: 115, dobleOMitad: true, danadas: { cuantas: 300, queda: 72 }, minerales: ['pirita', 'barita', 'cuarzo-ahumado'], abundan: 400, rocas: ['ferruginosa', 'granito'], barro: '#7b7470',
    ambiente: { principal: '#eceff4', fuerza: 2.4, contra: '#d4dcec', fuerzaContra: 4.1, cielo: '#9298a8', suelo: '#1c1a1c', fondo: '#1b1b24', estrellas: 0 },
  },
  {
    ...base, id: 'pulpi', nombre: 'Pulpí', de: 'de Pulpí', rareza: 'poco-rara', peso: 45, frase: 'Pulpí, España: tan transparente que lo de dentro se intuye pronto. Paredes finas.',
    precio: 125, dureza: 84, aguante: 94, corteza: 'fina', transparente: true, minerales: ['selenita', 'celestina', 'halita'], abundan: 750, rocas: ['caliza'], barro: '#b59a7a', cristal: 0.8,
    ambiente: { principal: '#fff6e4', fuerza: 2.8, contra: '#e4f4ff', fuerzaContra: 4, cielo: '#c0c8cc', suelo: '#2c241c', fondo: '#20242a', estrellas: 0 },
  },
  {
    ...base, id: 'ilakaka', nombre: 'Ilakaka', de: 'de Ilakaka', rareza: 'poco-rara', peso: 45, frase: 'Ilakaka, Madagascar: muchas vetas pequeñas, y por dentro sale lo más raro.',
    precio: 145, dureza: 110, aguante: 88, vetillas: 6, premia: { interior: { al: 'rara', cuantas: 170 } }, minerales: ['aguamarina', 'topacio', 'turmalina', 'granate', 'tanzanita', 'alejandrita'], abundan: 700, rocas: ['ferruginosa', 'arenisca'], barro: '#a8552c',
    ambiente: { principal: '#ffe0b8', fuerza: 2.4, contra: '#c8b4ff', fuerzaContra: 3.8, cielo: '#a088b0', suelo: '#30180e', fondo: '#221730', estrellas: 0 },
  },
  {
    ...base, id: 'muzo', nombre: 'Muzo', de: 'de Muzo', rareza: 'rara', peso: 25, frase: 'Muzo, Colombia: dentro siempre hay algo. Esconde más fisuras que ninguna.',
    precio: 225, fisuras: 330, premia: { interior: { al: 'poco-rara', cuantas: 1000 } }, minerales: ['dioptasa', 'turmalina', 'apofilita', 'peridoto', 'epidota'], abundan: 850, rocas: ['pizarra', 'basalto'], barro: '#3c4a38',
    ambiente: { principal: '#e8ffd8', fuerza: 2.1, contra: '#7dffb4', fuerzaContra: 3.8, cielo: '#5c9470', suelo: '#0e1c12', fondo: '#0a2016', estrellas: 0 },
  },
  {
    ...base, id: 'mogok', nombre: 'Mogok', de: 'de Mogok', rareza: 'rara', peso: 25, frase: 'Mogok, Birmania: vale el triple si la abres entera. No le des dos golpes fuertes seguidos.',
    precio: 190, paga: 62, entera: 300, seguidos: 9, minerales: ['granate', 'rodocrosita', 'vanadinita', 'cinabrio', 'cobaltocalcita'], abundan: 850, rocas: ['caliza', 'ferruginosa'], barro: '#7c3230',
    ambiente: { principal: '#ffc8b0', fuerza: 2.3, contra: '#ff7a8c', fuerzaContra: 3.7, cielo: '#a05058', suelo: '#280c0c', fondo: '#2a0a14', estrellas: 0 },
  },
  {
    ...base, id: 'kimberley', nombre: 'Kimberley', de: 'de Kimberley', rareza: 'rara', peso: 25, frase: 'Kimberley, Sudáfrica: durísima. Una de cada doce esconde un diamante.',
    precio: 160, dureza: 185, aguante: 158, diamante: { cuantos: 83, vale: 9 }, minerales: ['granate', 'peridoto', 'calcita', 'cuarzo-ahumado'], abundan: 600, rocas: ['kimberlita'], barro: '#4c5450',
    ambiente: { principal: '#fff0d8', fuerza: 2.4, contra: '#a8dcff', fuerzaContra: 3.8, cielo: '#6c8494', suelo: '#161a18', fondo: '#101a22', estrellas: 0 },
  },
  {
    ...base, id: 'tsumeb', nombre: 'Tsumeb', de: 'de Tsumeb', rareza: 'muy-rara', peso: 9, frase: 'Tsumeb, Namibia: colores imposibles, dos mutaciones raras y dos caracteres a la vez.',
    precio: 650, raras: 2, dos: true, colores: true, minerales: ['azurita', 'dioptasa', 'vanadinita', 'calcita', 'wulfenita', 'adamita'], abundan: 900, rocas: ['arenisca', 'pizarra'], barro: '#6c5c30',
    ambiente: { principal: '#ffe6a8', fuerza: 2, contra: '#58e0ff', fuerzaContra: 4, cielo: '#a06cc0', suelo: '#1c1408', fondo: '#201038', estrellas: 0 },
  },
  {
    ...base, id: 'crater', nombre: 'El cráter', de: 'del cráter del meteorito', rareza: 'muy-rara', peso: 9, frase: 'Cráter del meteorito: su metal desvía el martillo. Siempre trae una anomalía.',
    precio: 215, desvia: 450, fallar: 85, premia: { anomalia: { al: 'poco-rara', cuantas: 1000 } }, minerales: ['peridoto', 'pirita', 'estibina'], abundan: 600, rocas: ['meteorica'], barro: '#4a3c34',
    ambiente: { principal: '#ffb070', fuerza: 1.7, contra: '#ff6a34', fuerzaContra: 3.4, cielo: '#6c4438', suelo: '#160a06', fondo: '#1a0c0c', estrellas: 0 },
  },
];
export const minaDe = (id: string): Mina => MINAS.find((m) => m.id === id) ?? MINAS[0]!;
/** Las cinco de la 0.4 a la 0.7.0, con la frecuencia que tenían. */
export const CINCO_MINAS: readonly { mina: Mina; peso: number }[] = [600, 270, 100, 28, 2].map((peso, i) => ({ mina: MINAS[i]!, peso }));
export const VEINTE_MINAS: readonly { mina: Mina; peso: number }[] = MINAS.slice(0, 20).map((mina) => ({ mina, peso: mina.peso }));
