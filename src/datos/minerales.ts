// Minerales y sus paletas, elegidas a mano. El azar escoge una paleta entera, nunca colores sueltos.

export type Habito = 'puntas' | 'laminas' | 'cubos' | 'colmillos' | 'prismas' | 'rombos' | 'agujas' | 'barras' | 'tablas' | 'octaedros' | 'dodecaedros' | 'astillas';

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
  /** Nivel del museo con el que empieza a salir en la tienda. Sin nivel, desde el principio. */
  nivel?: number;
  /** El nombre es masculino: «Granate pequeño». */
  masculino?: true;
  /** Lo turbio que es (0 = transparente) y lo metálico (de 0 a 1). */
  lechoso?: number; metal?: number;
  paletas: [Paleta, Paleta, Paleta, Paleta];
}

// SOLO SE PUEDE AÑADIR AL FINAL: los códigos de pieza y las piedras de días pasados dependen del orden.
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
    id: 'citrino', nombre: 'Citrino', masculino: true, habito: 'puntas', talla: 1.08, densidad: 0.92, intensidad: 0.9, valor: 0.8,
    paletas: [
      { id: 'miel', base: '#ffe9b8', punta: '#df7d08', luz: '#ff9b2e', bandas: ['#7b6a55', '#e6d3ae', '#b9803a', '#fbf0d8'] },
      { id: 'madeira', base: '#ffd3a0', punta: '#c2480c', luz: '#ff7a2a', bandas: ['#5f4a40', '#d8b08c', '#96502a', '#f7e2cd'] },
      { id: 'champan', base: '#fff6df', punta: '#dcb874', luz: '#ffdc9a', bandas: ['#8c8475', '#ece3cf', '#c4ab7f', '#fdf8ec'] },
      { id: 'sol-de-invierno', base: '#fff5c4', punta: '#eac11c', luz: '#ffdf55', bandas: ['#6e6c62', '#dcdac4', '#b59f3e', '#faf6de'] },
    ],
  },
  {
    id: 'cuarzo-ahumado', nombre: 'Cuarzo ahumado', masculino: true, habito: 'puntas', talla: 1.22, densidad: 0.78, intensidad: 1.05, valor: 0.5,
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
  {
    id: 'cuarzo-rosa', nombre: 'Cuarzo rosa', habito: 'puntas', talla: 1.05, densidad: 0.95, intensidad: 0.62, valor: 0.7, masculino: true, lechoso: 1.25,
    paletas: [
      { id: 'petalo', base: '#fff0f3', punta: '#f2a3b8', luz: '#ff9fba', bandas: ['#857a7c', '#ecd9dc', '#d59aa9', '#fdf3f5'] },
      { id: 'leche-y-rosa', base: '#fffafa', punta: '#f7cdd2', luz: '#ffc4cf', bandas: ['#8c8685', '#efe6e5', '#dfbcc0', '#fefaf9'] },
      { id: 'malva', base: '#f4e2f2', punta: '#c98bc0', luz: '#eb9fe0', bandas: ['#6f6670', '#d8c8d8', '#a77ba4', '#f6ecf5'] },
      { id: 'salmon', base: '#ffe9e0', punta: '#ee9a86', luz: '#ffa48c', bandas: ['#7f716b', '#e8d2c8', '#c78775', '#fbf0eb'] },
    ],
  },
  {
    id: 'aguamarina', nombre: 'Aguamarina', habito: 'barras', talla: 1.02, densidad: 0.85, intensidad: 0.7, valor: 1.5,
    paletas: [
      { id: 'laguna', base: '#e6fbff', punta: '#58c3d8', luz: '#6fe6ff', bandas: ['#6f7a7d', '#cfe0e3', '#6fa9b5', '#f0f9fa'] },
      { id: 'glaciar', base: '#f3feff', punta: '#9fdbe6', luz: '#b0f2ff', bandas: ['#868e90', '#e2ecee', '#a9cdd4', '#f9fdfd'] },
      { id: 'costa', base: '#d3f1f4', punta: '#2b8fae', luz: '#38c3ee', bandas: ['#566468', '#b2cdd3', '#3f7e91', '#e4f1f4'] },
      { id: 'verde-mar', base: '#e0fbf0', punta: '#53b99c', luz: '#72f0cc', bandas: ['#66736e', '#c6dcd3', '#63a38f', '#edf8f3'] },
    ],
  },
  {
    id: 'barita', nombre: 'Barita', habito: 'tablas', talla: 1.05, densidad: 0.95, intensidad: 0.7, valor: 0.6, lechoso: 0.9,
    paletas: [
      { id: 'ambar-palido', base: '#fff4d8', punta: '#e0a83e', luz: '#ffc257', bandas: ['#776c5b', '#e0d1b2', '#b3893f', '#faf3e2'] },
      { id: 'azul-de-mina', base: '#e4f0fb', punta: '#5f93c2', luz: '#7fbfff', bandas: ['#5f6972', '#c1d0dc', '#6487a8', '#ecf3f8'] },
      { id: 'hueso', base: '#fffdf6', punta: '#dfd3ba', luz: '#ffeccb', bandas: ['#868076', '#e8e2d4', '#c2b496', '#fcfaf4'] },
      { id: 'rosa-del-desierto', base: '#fbe3d2', punta: '#b9694a', luz: '#ff9c70', bandas: ['#6d574b', '#d6b8a4', '#99593f', '#f6e8df'] },
    ],
  },
  {
    id: 'pirita', nombre: 'Pirita', habito: 'cubos', talla: 0.9, densidad: 0.95, intensidad: 2.2, valor: 0.7, lechoso: 0.85, metal: 1,
    paletas: [
      { id: 'oro-de-los-tontos', base: '#e8cd7a', punta: '#b8923a', luz: '#ffc84f', bandas: ['#45433f', '#8f8a7c', '#8a7136', '#d9d2bd'] },
      { id: 'laton-viejo', base: '#cfb878', punta: '#8f7434', luz: '#ffb347', bandas: ['#3c3a37', '#7d776a', '#6f5c32', '#cfc7b3'] },
      { id: 'oro-claro', base: '#f3e2a4', punta: '#d1b058', luz: '#ffe08a', bandas: ['#5a5850', '#b0aa95', '#a28a4c', '#ebe5d2'] },
      { id: 'pavonada', base: '#c9a24e', punta: '#7a5a86', luz: '#ff9d5c', bandas: ['#3b3840', '#7a7380', '#6a4f6e', '#cdc4cf'] },
    ],
  },
  {
    id: 'granate', nombre: 'Granate', habito: 'dodecaedros', talla: 0.86, densidad: 1.05, intensidad: 1.05, valor: 1.2, masculino: true,
    paletas: [
      { id: 'vino', base: '#e0455a', punta: '#7a0d22', luz: '#ff3550', bandas: ['#4f4644', '#b9a39c', '#6e2a31', '#e9dcd7'] },
      { id: 'brasa', base: '#ff8a4a', punta: '#a82a0c', luz: '#ff6a2a', bandas: ['#584a43', '#c9ac9a', '#8c3d22', '#efe1d7'] },
      { id: 'mandarina', base: '#ffc27a', punta: '#e2690f', luz: '#ff9a33', bandas: ['#6a5b4d', '#d9c2a5', '#ad6728', '#f6eadb'] },
      { id: 'verde-uva', base: '#cdf08a', punta: '#3f8f1e', luz: '#9dff4f', bandas: ['#4f5646', '#b8c4a2', '#4b7a34', '#e6eedb'] },
    ],
  },
  {
    id: 'turmalina', nombre: 'Turmalina', habito: 'barras', talla: 0.9, densidad: 1.05, intensidad: 0.95, valor: 1.5,
    paletas: [
      { id: 'sandia', base: '#5fd08a', punta: '#f0508c', luz: '#ff7aa8', bandas: ['#565e58', '#bfd0c2', '#4f8f69', '#f5dfe6'] },
      { id: 'rubelita', base: '#ffb4d0', punta: '#cc1c5c', luz: '#ff4a8c', bandas: ['#64525a', '#d8bcc6', '#97365a', '#f6e6ec'] },
      { id: 'verde-botella', base: '#9fe3b0', punta: '#136b46', luz: '#38e58d', bandas: ['#4a544d', '#afc2b3', '#2f6b4d', '#e1ece4'] },
      { id: 'indigolita', base: '#a5d8f5', punta: '#13528f', luz: '#36a6ff', bandas: ['#4c5660', '#b2c2d0', '#2c5c88', '#e3ebf2'] },
    ],
  },
  {
    id: 'apofilita', nombre: 'Apofilita', habito: 'prismas', talla: 1.12, densidad: 0.8, intensidad: 0.6, valor: 1.1,
    paletas: [
      { id: 'menta-helada', base: '#eafff4', punta: '#7bd9a9', luz: '#8dffc9', bandas: ['#72807a', '#d0e2d9', '#85bfa2', '#f1faf5'] },
      { id: 'cristal-de-poona', base: '#fbfffd', punta: '#cdeadf', luz: '#c8fff0', bandas: ['#84908c', '#e2ece8', '#b2d1c7', '#fafdfc'] },
      { id: 'verde-pera', base: '#f4ffd9', punta: '#a3cf55', luz: '#caff70', bandas: ['#717766', '#dbe3c4', '#98b663', '#f5f9ea'] },
      { id: 'rosa-de-hielo', base: '#fff2f4', punta: '#eda9b5', luz: '#ffb6c6', bandas: ['#83797b', '#ebdcdf', '#cda0a9', '#fcf5f6'] },
    ],
  },
  {
    id: 'aragonito', nombre: 'Aragonito', habito: 'astillas', talla: 1.05, densidad: 0.9, intensidad: 0.7, valor: 0.6, masculino: true, lechoso: 1,
    paletas: [
      { id: 'canela', base: '#ffe6cc', punta: '#c06a2c', luz: '#ff9648', bandas: ['#6b5a4d', '#d9c0a8', '#a0633a', '#f5e9dd'] },
      { id: 'coral-blanco', base: '#ffffff', punta: '#eee6da', luz: '#fff0dc', bandas: ['#8b8781', '#ece8e1', '#cdc4b6', '#fdfcfa'] },
      { id: 'nata-y-miel', base: '#fff8e2', punta: '#e6bd6b', luz: '#ffd484', bandas: ['#7d7463', '#e6dabd', '#bf9d5b', '#fbf6e8'] },
      { id: 'azul-de-cueva', base: '#e2f8ff', punta: '#5fb7d6', luz: '#7be0ff', bandas: ['#66757c', '#c6dbe3', '#6aa5ba', '#eef7fa'] },
    ],
  },
  {
    id: 'vanadinita', nombre: 'Vanadinita', habito: 'barras', talla: 0.8, densidad: 1.15, intensidad: 1.1, valor: 1.3,
    paletas: [
      { id: 'lacre', base: '#ff7a4a', punta: '#b81a08', luz: '#ff4a22', bandas: ['#5a4c44', '#cbb29f', '#95392a', '#efe3d9'] },
      { id: 'naranja-atlas', base: '#ffb05e', punta: '#d9480a', luz: '#ff7c24', bandas: ['#665646', '#d8c0a0', '#a85524', '#f5e9d8'] },
      { id: 'miel-roja', base: '#ffcf8a', punta: '#b5540f', luz: '#ff9434', bandas: ['#5e5145', '#cfb898', '#8f5524', '#f2e6d5'] },
      { id: 'sangre-y-barita', base: '#f26a62', punta: '#8c0c18', luz: '#ff4348', bandas: ['#6f6a66', '#e2dcd6', '#8a2e32', '#fbf8f5'] },
    ],
  },
  {
    id: 'azurita', nombre: 'Azurita', habito: 'laminas', talla: 0.84, densidad: 1.12, intensidad: 1.1, valor: 1.2, lechoso: 0.7,
    paletas: [
      { id: 'ultramar', base: '#7fa8ff', punta: '#0c2ca8', luz: '#3a66ff', bandas: ['#4d5160', '#b1b7cc', '#2b429a', '#e2e5f1'] },
      { id: 'noche-de-chessy', base: '#6f86e0', punta: '#0d1a6a', luz: '#4a5cff', bandas: ['#43444f', '#a0a3b8', '#2a3170', '#d9dbe8'] },
      { id: 'azul-y-malaquita', base: '#5fd6a0', punta: '#1a49c4', luz: '#39a0ff', bandas: ['#515b54', '#b4c8b8', '#2f8266', '#e2eee6'] },
      { id: 'pavo-real', base: '#7fd6f0', punta: '#0a5aa6', luz: '#1cb0ff', bandas: ['#4a5860', '#aac4d0', '#1f6494', '#e0ecf2'] },
    ],
  },
  {
    id: 'selenita', nombre: 'Selenita', habito: 'laminas', talla: 1.35, densidad: 0.75, intensidad: 0.42, valor: 0.5, lechoso: 1.2,
    paletas: [
      { id: 'luz-de-luna', base: '#ffffff', punta: '#e6ecf4', luz: '#e6f0ff', bandas: ['#8d9095', '#eceef1', '#ccd2da', '#fcfdfe'] },
      { id: 'miel-de-cueva', base: '#fff9ea', punta: '#efd49a', luz: '#ffe0a0', bandas: ['#8a8272', '#ece2cb', '#d0b683', '#fdf9ef'] },
      { id: 'humo-claro', base: '#f4f2ee', punta: '#b9b0a4', luz: '#ffe2bc', bandas: ['#76726c', '#d8d3cb', '#a59c8f', '#f6f4f0'] },
      { id: 'verde-agua', base: '#f2fff8', punta: '#b4e2cc', luz: '#b8ffdf', bandas: ['#7f8b85', '#dee9e3', '#a9cbbb', '#f8fcfa'] },
    ],
  },
  {
    id: 'topacio', nombre: 'Topacio', habito: 'prismas', talla: 1.08, densidad: 0.85, intensidad: 0.8, valor: 1.1, masculino: true,
    paletas: [
      { id: 'imperial', base: '#ffe0b0', punta: '#e07a24', luz: '#ffa348', bandas: ['#74644f', '#dfcaa8', '#b67a3c', '#f9efdf'] },
      { id: 'azul-suizo', base: '#d6f3ff', punta: '#1f9ad8', luz: '#3cc4ff', bandas: ['#5b6972', '#bfd4de', '#3b89b0', '#eaf4f8'] },
      { id: 'jerez', base: '#fbe6cb', punta: '#a8652c', luz: '#ffa75c', bandas: ['#665848', '#d3bfa3', '#8b6038', '#f3e9dc'] },
      { id: 'rosa-de-ouro-preto', base: '#ffe3e6', punta: '#e2708a', luz: '#ff8fa8', bandas: ['#7a6a6b', '#e4cfcf', '#bf7482', '#faf0f0'] },
    ],
  },
  // ───────────── se desbloquean con el museo: en orden de nivel, y siempre al final ─────────────
  {
    id: 'wulfenita', nombre: 'Wulfenita', habito: 'tablas', talla: 1, densidad: 1, intensidad: 1, valor: 1.2, nivel: 1,
    paletas: [
      { id: 'caramelo', base: '#ffd27a', punta: '#e8660a', luz: '#ff9320', bandas: ['#64574a', '#d5c0a0', '#ad6424', '#f5ead9'] },
      { id: 'yema', base: '#fff0a0', punta: '#f0a800', luz: '#ffcb2e', bandas: ['#6e6756', '#ddd0aa', '#ba9434', '#f9f3df'] },
      { id: 'red-cloud', base: '#ff9a5c', punta: '#cf2a0a', luz: '#ff5a26', bandas: ['#594b43', '#c9ae9c', '#9c3c22', '#efe2d9'] },
      { id: 'oliva-y-oro', base: '#f1f0a0', punta: '#9a9a1c', luz: '#e6e640', bandas: ['#5f5f4b', '#cccba8', '#86863a', '#f0f0dd'] },
    ],
  },
  {
    id: 'epidota', nombre: 'Epidota', habito: 'astillas', talla: 1.12, densidad: 0.9, intensidad: 1.05, valor: 0.7, nivel: 1,
    paletas: [
      { id: 'pistacho', base: '#d5e88a', punta: '#5c7a12', luz: '#b8e63c', bandas: ['#50533f', '#b9bd99', '#60702c', '#e6e9d5'] },
      { id: 'musgo-oscuro', base: '#a8bd6a', punta: '#2f4710', luz: '#93c22e', bandas: ['#42463a', '#a0a78a', '#43551f', '#dadfcc'] },
      { id: 'oliva-tostada', base: '#d8cf80', punta: '#6f5f14', luz: '#e2c93e', bandas: ['#54503f', '#bdb596', '#736532', '#e9e5d3'] },
      { id: 'verde-alpino', base: '#c6f0b4', punta: '#2f7f38', luz: '#74f078', bandas: ['#525c50', '#bacbb5', '#437a46', '#e6efe3'] },
    ],
  },
  {
    id: 'peridoto', nombre: 'Peridoto', habito: 'prismas', talla: 0.9, densidad: 1.05, intensidad: 0.85, valor: 1.3, masculino: true, nivel: 2,
    paletas: [
      { id: 'lima', base: '#edffb0', punta: '#8cc21a', luz: '#c8ff3c', bandas: ['#4c4f47', '#b9bea9', '#7a9a35', '#eaf0da'] },
      { id: 'oliva-viva', base: '#e2ee94', punta: '#7a9210', luz: '#d2ea36', bandas: ['#45463f', '#aeb09b', '#6d7c2c', '#e5e8d4'] },
      { id: 'manzana', base: '#dcffc2', punta: '#55b53a', luz: '#92ff62', bandas: ['#4d554b', '#b8c6b2', '#54944a', '#e6f1e1'] },
      { id: 'meteorito-verde', base: '#f4f7a8', punta: '#a3a81a', luz: '#f2f04a', bandas: ['#3f3f3d', '#8f8f88', '#83852f', '#d9dacb'] },
    ],
  },
  {
    id: 'estibina', nombre: 'Estibina', habito: 'astillas', talla: 1.3, densidad: 0.85, intensidad: 2.2, valor: 0.6, nivel: 2, lechoso: 0.7, metal: 1,
    paletas: [
      { id: 'acero', base: '#c3ccd6', punta: '#6d7885', luz: '#a9ceff', bandas: ['#3d4044', '#8a9097', '#5c6570', '#cfd4d9'] },
      { id: 'acero-azul', base: '#a9bfe0', punta: '#475a85', luz: '#6f9cff', bandas: ['#3a3d47', '#818899', '#48547a', '#c9cedb'] },
      { id: 'plomo-y-violeta', base: '#c4bcd6', punta: '#5f5478', luz: '#b494ff', bandas: ['#3e3b45', '#8c8796', '#5a5070', '#d2cedb'] },
      { id: 'plata-calida', base: '#dcd6cc', punta: '#8a8174', luz: '#ffd9a0', bandas: ['#45423e', '#989289', '#756d61', '#dcd8d1'] },
    ],
  },
  {
    id: 'cinabrio', nombre: 'Cinabrio', habito: 'rombos', talla: 0.84, densidad: 1.05, intensidad: 1.15, valor: 1.1, masculino: true, nivel: 3,
    paletas: [
      { id: 'bermellon', base: '#ff6a5a', punta: '#b80a14', luz: '#ff2e30', bandas: ['#6c6662', '#dcd4cd', '#a2302e', '#f8f3ef'] },
      { id: 'rojo-chino', base: '#ff8a62', punta: '#c41e08', luz: '#ff4a1e', bandas: ['#5c4f49', '#ccb7aa', '#9f3a28', '#f0e5de'] },
      { id: 'cereza', base: '#ff7a90', punta: '#990a32', luz: '#ff2f62', bandas: ['#584b4f', '#c7b2b8', '#852842', '#eee2e6'] },
      { id: 'rojo-sobre-dolomita', base: '#ff9c8c', punta: '#d6281c', luz: '#ff5548', bandas: ['#8a8682', '#efebe6', '#c25a4c', '#fdfcfa'] },
    ],
  },
  {
    id: 'adamita', nombre: 'Adamita', habito: 'octaedros', talla: 0.86, densidad: 1.05, intensidad: 0.8, valor: 0.8, nivel: 3,
    paletas: [
      { id: 'neon', base: '#f4ffb0', punta: '#a8dc18', luz: '#d4ff2a', bandas: ['#6a5844', '#cdb592', '#92a83a', '#f4f3dd'] },
      { id: 'limon-verde', base: '#fbffc4', punta: '#d3dc2e', luz: '#f4ff52', bandas: ['#6e5c46', '#d6c09c', '#adac44', '#f9f8e4'] },
      { id: 'cuproadamita', base: '#c8ffd6', punta: '#22b26a', luz: '#3cff9c', bandas: ['#634f3d', '#c6a985', '#3f9668', '#e9f5ec'] },
      { id: 'violeta-de-ojuela', base: '#f3dcff', punta: '#b05cd2', luz: '#dd86ff', bandas: ['#665043', '#cbae93', '#93609f', '#f3e9f5'] },
    ],
  },
  {
    id: 'tanzanita', nombre: 'Tanzanita', habito: 'barras', talla: 0.98, densidad: 0.9, intensidad: 0.95, valor: 1.5, nivel: 4,
    paletas: [
      { id: 'crepusculo', base: '#b9b4ff', punta: '#3a24c0', luz: '#6a5cff', bandas: ['#565462', '#b9b7cc', '#4a42a0', '#e8e7f3'] },
      { id: 'azul-de-merelani', base: '#a8c6ff', punta: '#1c3fc4', luz: '#3f7cff', bandas: ['#50545f', '#b1b9ca', '#34509f', '#e4e8f1'] },
      { id: 'violeta-y-vino', base: '#a99cff', punta: '#a01c78', luz: '#d25cff', bandas: ['#59505c', '#bdb2c2', '#6c3a80', '#ece5ee'] },
      { id: 'lila-azulado', base: '#e2ddff', punta: '#8478e0', luz: '#a49cff', bandas: ['#74727f', '#d5d3e2', '#8881c0', '#f3f2fa'] },
    ],
  },
  {
    id: 'halita', nombre: 'Halita', habito: 'cubos', talla: 1, densidad: 0.88, intensidad: 0.6, valor: 0.5, nivel: 5,
    paletas: [
      { id: 'sal-azul', base: '#eef4ff', punta: '#2c48d0', luz: '#5c82ff', bandas: ['#7f828c', '#e0e3ec', '#6a7cc4', '#f8f9fd'] },
      { id: 'sal-rosa', base: '#fff4f2', punta: '#f58a9a', luz: '#ff9cac', bandas: ['#8a8080', '#eee2e0', '#dc9aa2', '#fdf7f6'] },
      { id: 'salina', base: '#ffffff', punta: '#dfe9ec', luz: '#dff6ff', bandas: ['#8f9293', '#eff1f1', '#cfd7d9', '#fefefe'] },
      { id: 'atardecer-en-la-sal', base: '#fff0d6', punta: '#f0805c', luz: '#ffa070', bandas: ['#867c76', '#ebdfd2', '#d39478', '#fcf6ef'] },
    ],
  },
  {
    id: 'cobaltocalcita', nombre: 'Cobaltocalcita', habito: 'rombos', talla: 0.92, densidad: 1.05, intensidad: 0.95, valor: 0.7, nivel: 6,
    paletas: [
      { id: 'fucsia', base: '#ffb0e0', punta: '#d0108a', luz: '#ff3cb4', bandas: ['#5f5159', '#d0b6c5', '#a52a78', '#f3e3ec'] },
      { id: 'chicle', base: '#ffd6ee', punta: '#f45cb0', luz: '#ff7cc8', bandas: ['#786a72', '#e4ced9', '#ce6ca0', '#faeff5'] },
      { id: 'magenta-y-cobre', base: '#ff9ccc', punta: '#b00c5c', luz: '#ff3a86', bandas: ['#6a4a3a', '#c8946e', '#9c2c60', '#f0dcd4'] },
      { id: 'orquidea', base: '#f8c4ff', punta: '#b030c8', luz: '#ea5cff', bandas: ['#5e5262', '#cbb8d0', '#8e3fa0', '#f1e5f4'] },
    ],
  },
  {
    id: 'alejandrita', nombre: 'Alejandrita', habito: 'dodecaedros', talla: 0.92, densidad: 1, intensidad: 0.95, valor: 1.6, nivel: 7,
    paletas: [
      { id: 'dia-y-noche', base: '#2fd8a0', punta: '#c01c94', luz: '#5affc4', bandas: ['#4c5450', '#b2c0b9', '#4a7a74', '#e6e2e6'] },
      { id: 'verde-a-purpura', base: '#7fe85a', punta: '#8a1cb0', luz: '#b27cff', bandas: ['#50534f', '#b9beb5', '#63606f', '#e9e6ec'] },
      { id: 'esmeralda-y-vino', base: '#22d0b4', punta: '#b0106c', luz: '#ff5cb0', bandas: ['#454a47', '#a6b0aa', '#40635a', '#dfdcdb'] },
      { id: 'turquesa-y-frambuesa', base: '#4fe6e0', punta: '#e0287c', luz: '#ff7cc0', bandas: ['#565d60', '#bfcacc', '#4c8a90', '#efe6eb'] },
    ],
  },
];
/** Los que salen en la tienda desde la primera partida. */
export const LIBRES = MINERALES.filter((m) => !m.nivel).length;
/** Cuántos ha desbloqueado un museo de ese nivel. */
export const desbloqueadosCon = (nivel: number): number => MINERALES.filter((m) => m.nivel && m.nivel <= nivel).length;
