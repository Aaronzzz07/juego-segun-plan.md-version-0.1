// Minerales y sus paletas, elegidas a mano. El azar escoge una paleta entera, nunca colores sueltos.

export type Habito = 'puntas' | 'laminas' | 'cubos' | 'colmillos' | 'prismas' | 'rombos' | 'agujas';

export interface Paleta {
  id: string;
  /** Color del cristal en su base y en la punta. */
  base: string; punta: string;
  /** Color de la luz que sale de la piedra. */
  luz: string;
  /** Bandas de la pared, de la corteza hacia el hueco. */
  bandas: [string, string, string, string];
}

export interface Mineral {
  id: string; nombre: string; habito: Habito;
  /** Tamaño medio de los cristales, cuántos hay y lo intenso que es su color. */
  talla: number; densidad: number; intensidad: number;
  /** Cuánto multiplica el precio. La media de todos es 1. */
  valor: number;
  paletas: [Paleta, Paleta, Paleta, Paleta];
}

export const MINERALES: Mineral[] = [
  {
    id: 'amatista', nombre: 'Amatista', habito: 'puntas', talla: 1, densidad: 1, intensidad: 1, valor: 1.1,
    paletas: [
      { id: 'violeta-profundo', base: '#dcb9f7', punta: '#701cb4', luz: '#b155ff', bandas: ['#6d6a78', '#cfc6dd', '#7a62ab', '#efe8fa'] },
      { id: 'lavanda', base: '#efe4ff', punta: '#b683e8', luz: '#c89cff', bandas: ['#8a8590', '#e6dff0', '#b7a3d6', '#f6f1fd'] },
      { id: 'siberiana', base: '#d9b0ee', punta: '#8f1894', luz: '#dc50ff', bandas: ['#5b5560', '#c9b5cf', '#8a4c9c', '#f1e2f5'] },
      { id: 'uva-y-niebla', base: '#c3bede', punta: '#5b2899', luz: '#9c6cff', bandas: ['#555a66', '#aab2c4', '#5c5590', '#e4e6f2'] },
    ],
  },
  {
    id: 'citrino', nombre: 'Citrino', habito: 'puntas', talla: 1.08, densidad: 0.92, intensidad: 0.9, valor: 0.8,
    paletas: [
      { id: 'miel', base: '#ffe9b8', punta: '#df7d08', luz: '#ff9b2e', bandas: ['#7b6a55', '#e6d3ae', '#b9803a', '#fbf0d8'] },
      { id: 'madeira', base: '#ffd3a0', punta: '#c2480c', luz: '#ff7a2a', bandas: ['#5f4a40', '#d8b08c', '#96502a', '#f7e2cd'] },
      { id: 'champan', base: '#fff6df', punta: '#dcb874', luz: '#ffdc9a', bandas: ['#8c8475', '#ece3cf', '#c4ab7f', '#fdf8ec'] },
      { id: 'sol-de-invierno', base: '#fff5c4', punta: '#eac11c', luz: '#ffdf55', bandas: ['#6e6c62', '#dcdac4', '#b59f3e', '#faf6de'] },
    ],
  },
  {
    id: 'cuarzo-ahumado', nombre: 'Cuarzo ahumado', habito: 'puntas', talla: 1.22, densidad: 0.78, intensidad: 1.05, valor: 0.5,
    paletas: [
      { id: 'cafe', base: '#d9c3a8', punta: '#4e2f1a', luz: '#e09a55', bandas: ['#59524c', '#c6b7a5', '#6d5341', '#efe6da'] },
      { id: 'morion', base: '#9b8f88', punta: '#1e1614', luz: '#ff8f3a', bandas: ['#3e3b3b', '#8f8781', '#3a2d28', '#d9d0c8'] },
      { id: 'topo-rosado', base: '#ecd3cb', punta: '#875347', luz: '#ff9d84', bandas: ['#6a5d5a', '#d7c2ba', '#94695f', '#f6e9e4'] },
      { id: 'ceniza-azul', base: '#d3dbe2', punta: '#4a5663', luz: '#9ec4ee', bandas: ['#50565d', '#b3bdc6', '#5e6b79', '#e9eef2'] },
    ],
  },
  {
    id: 'celestina', nombre: 'Celestina', habito: 'laminas', talla: 1.12, densidad: 0.85, intensidad: 0.62, valor: 1,
    paletas: [
      { id: 'cielo', base: '#eef7ff', punta: '#7fb6ea', luz: '#8fc8ff', bandas: ['#83878c', '#dfe8ef', '#9dbbd6', '#f6fafd'] },
      { id: 'hielo', base: '#f8fdff', punta: '#b5dcea', luz: '#c4efff', bandas: ['#8d9194', '#e8f0f2', '#b9d3da', '#fbfefe'] },
      { id: 'alta-mar', base: '#d5ecff', punta: '#2f7cc4', luz: '#4aa6ff', bandas: ['#5a646e', '#b8cddd', '#4d7ba3', '#e8f2f9'] },
      { id: 'lluvia', base: '#e3e9f2', punta: '#7489b4', luz: '#9db4f0', bandas: ['#6a6d76', '#c8cfdb', '#7f8db0', '#eff2f7'] },
    ],
  },
  {
    id: 'fluorita', nombre: 'Fluorita', habito: 'cubos', talla: 0.82, densidad: 1.05, intensidad: 0.85, valor: 0.8,
    paletas: [
      { id: 'menta-y-violeta', base: '#9a5fe6', punta: '#79e8b8', luz: '#7dffcb', bandas: ['#5f6664', '#c3dcd2', '#6f63a8', '#eaf7f1'] },
      { id: 'aguamarina', base: '#d9fff6', punta: '#28b3a6', luz: '#45ffe6', bandas: ['#59686a', '#bcdcd9', '#3f8f8c', '#e8f8f6'] },
      { id: 'anil', base: '#cfd6ff', punta: '#3f49c9', luz: '#6d7dff', bandas: ['#54566a', '#b9bfdc', '#5058a4', '#e9ebf8'] },
      { id: 'uva-verde', base: '#f0ffd2', punta: '#7dbb2e', luz: '#b8ff5a', bandas: ['#65695a', '#d5dfbd', '#7f9b48', '#f3f8e6'] },
    ],
  },
  {
    id: 'calcita', nombre: 'Calcita', habito: 'colmillos', talla: 1.1, densidad: 0.9, intensidad: 0.7, valor: 0.6,
    paletas: [
      { id: 'miel-clara', base: '#fff3d6', punta: '#e5a64a', luz: '#ffc56b', bandas: ['#857866', '#eadcc0', '#c39a5c', '#fcf5e6'] },
      { id: 'nieve', base: '#ffffff', punta: '#cfe6f5', luz: '#bfe4ff', bandas: ['#7f8386', '#e3e6e8', '#b0b8bd', '#fafbfc'] },
      { id: 'melocoton', base: '#fff0e4', punta: '#f0946a', luz: '#ffab80', bandas: ['#84716a', '#eed3c4', '#c9836a', '#fdf1ea'] },
      { id: 'cobalto', base: '#ffe3f3', punta: '#d2418f', luz: '#ff6fb8', bandas: ['#6c5d66', '#e0c0d1', '#a84d7f', '#faeaf3'] },
    ],
  },
  {
    id: 'dioptasa', nombre: 'Dioptasa', habito: 'prismas', talla: 0.86, densidad: 1.15, intensidad: 1.05, valor: 2,
    paletas: [
      { id: 'esmeralda', base: '#7ff0b8', punta: '#04794c', luz: '#1dff9a', bandas: ['#5e655f', '#c9d8cb', '#2f7d5c', '#e8f5ec'] },
      { id: 'bosque', base: '#9ad6a0', punta: '#0f5130', luz: '#4dea7c', bandas: ['#4c5148', '#b4c1a8', '#3a5f42', '#e3ecdf'] },
      { id: 'turquesa', base: '#a4fff0', punta: '#00808a', luz: '#1ff0ff', bandas: ['#5b6769', '#c2dbdc', '#1f7a85', '#e6f6f7'] },
      { id: 'cobre-y-jade', base: '#a9ecc4', punta: '#12805e', luz: '#3dffb0', bandas: ['#6b4a38', '#c98f63', '#2f7a5e', '#f1e3d2'] },
    ],
  },
  {
    id: 'rodocrosita', nombre: 'Rodocrosita', habito: 'rombos', talla: 0.8, densidad: 1.08, intensidad: 0.82, valor: 1.2,
    paletas: [
      { id: 'frambuesa', base: '#ffc4d0', punta: '#d01e4a', luz: '#ff4a72', bandas: ['#5f5557', '#e3bfc6', '#b8455f', '#fbe9ec'] },
      { id: 'coral', base: '#ffdcd0', punta: '#ee5a3c', luz: '#ff7a58', bandas: ['#6d5f5a', '#ebcabd', '#c96a50', '#fcefe9'] },
      { id: 'rosa-palo', base: '#fff0f1', punta: '#e896a4', luz: '#ffb0bd', bandas: ['#837779', '#f0dcdf', '#d39da7', '#fdf5f6'] },
      { id: 'granada', base: '#f3a6b2', punta: '#8f0f2c', luz: '#ff2f55', bandas: ['#453c3e', '#c49aa2', '#7d2338', '#f3dde0'] },
    ],
  },
];
