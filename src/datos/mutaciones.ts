// Una mutación son cuatro piezas comunes (efecto, paleta, partículas y sonido) más sus datos.
// Para añadir otra: una línea aquí y, si su efecto es nuevo, su pieza en el dibujo.

export type Capa = 'recubrimiento' | 'interior' | 'anomalia';
export type Rareza = 'normal' | 'poco-rara' | 'rara' | 'muy-rara' | 'casi-imposible';
export const CAPAS: readonly Capa[] = ['recubrimiento', 'interior', 'anomalia'];
export const RAREZAS: readonly Rareza[] = ['normal', 'poco-rara', 'rara', 'muy-rara', 'casi-imposible'];
/** Cómo se anuncia cada una, en el mismo orden. */
export const NOMBRE_RAREZA = ['', 'Poco rara', 'Rara', 'Muy rara', 'Casi imposible'] as const;

export interface Mutacion {
  id: string; capa: Capa; rareza: Rareza;
  /** Cómo se anuncia al aparecer. */
  titulo: string;
  /** Cómo se añade al nombre de la piedra: «con vetas de oro», «tibia». */
  nombre: string;
  /** Si el nombre es una sola palabra, concuerda con el mineral: «citrino tibio». */
  adjetivo: boolean;
  efecto: string;
  /** Varias paletas elegidas a mano: la semilla escoge una. */
  paletas: string[];
  particulas: string;
  sonido: string;
}

type Datos = [id: string, rareza: Rareza, titulo: string, nombre: string, efecto: string, paletas: string[], particulas: string, sonido: string];
const capa = (cual: Capa, lista: Datos[]): Mutacion[] => [
  { id: 'normal', capa: cual, rareza: 'normal', titulo: '', nombre: '', adjetivo: false, efecto: 'ninguno', paletas: [], particulas: 'ninguna', sonido: 'ninguno' },
  ...lista.map(([id, rareza, titulo, nombre, efecto, paletas, particulas, sonido]) => ({ id, capa: cual, rareza, titulo, nombre, adjetivo: !nombre.includes(' '), efecto, paletas, particulas, sonido })),
];

export const RECUBRIMIENTOS = capa('recubrimiento', [
  ['escarchada', 'poco-rara', 'Escarchada', 'escarchada', 'escarcha', ['escarcha', 'escarcha-azul'], 'copos', 'escarcha'],
  ['musgosa', 'poco-rara', 'Musgosa', 'musgosa', 'musgo', ['musgo', 'liquen'], 'esporas', 'musgo'],
  ['craquelada', 'poco-rara', 'Craquelada', 'craquelada', 'craquelado', ['celadon', 'marfil', 'sangre-de-buey'], 'lascas', 'ceramica'],
  ['cristales-brillantes', 'rara', 'Cristales brillantes', 'cubierta de cristales brillantes', 'drusa', ['hielo', 'rosa-perla', 'aguamarina'], 'destellos', 'campanillas'],
  ['vetas-de-oro', 'rara', 'Vetas de oro', 'con vetas de oro', 'filones', ['oro'], 'escamas', 'gong'],
  ['obsidiana-viva', 'muy-rara', 'Obsidiana viva', 'de obsidiana viva', 'obsidiana', ['lava', 'lava-violeta'], 'ascuas', 'lava'],
  ['hielo-eterno', 'muy-rara', 'Hielo eterno', 'de hielo eterno', 'hielo', ['glaciar', 'glaciar-verde'], 'copos', 'glaciar'],
  ['piel-de-meteorito', 'casi-imposible', 'Piel de meteorito', 'con piel de meteorito', 'meteorito', ['meteorito'], 'ascuas', 'meteoro'],
]);

export const INTERIORES = capa('interior', [
  ['bicolor', 'poco-rara', 'Bicolor', 'bicolor', 'bicolor', ['dos-tonos'], 'ninguna', 'doble'],
  ['neblinosa', 'poco-rara', 'Neblinosa', 'neblinosa', 'niebla', ['niebla', 'niebla-lila'], 'niebla', 'niebla'],
  ['burbujeante', 'poco-rara', 'Burbujeante', 'burbujeante', 'burbujas', ['pompa', 'pompa-dorada'], 'pompas', 'burbujas'],
  ['arcoiris', 'rara', 'Arcoíris', 'con un arcoíris dentro', 'arcoiris', ['arcoiris'], 'arcoiris', 'arpa'],
  ['bosque-de-agujas', 'rara', 'Bosque de agujas', 'con un bosque de agujas dentro', 'agujas', ['rutilo', 'escarcha-azul'], 'destellos', 'agujas'],
  ['galaxia', 'muy-rara', 'Una galaxia', 'con una galaxia dentro', 'galaxia', ['nebulosa', 'rosa-y-oro', 'polar'], 'estrellas', 'cosmos'],
  ['aurora', 'muy-rara', 'Una aurora', 'con una aurora dentro', 'aurora', ['boreal', 'austral'], 'velos', 'aurora'],
  ['sol-diminuto', 'casi-imposible', 'Un sol diminuto', 'con un sol diminuto dentro', 'sol', ['sol'], 'ascuas', 'sol'],
]);

export const ANOMALIAS = capa('anomalia', [
  ['tibia', 'poco-rara', 'Tibia', 'tibia', 'tibia', ['rescoldo'], 'vaho', 'calor'],
  ['chispeante', 'poco-rara', 'Chispeante', 'chispeante', 'chispeante', ['chispa'], 'chispazos', 'chispas'],
  ['temblorosa', 'poco-rara', 'Temblorosa', 'temblorosa', 'temblorosa', ['polvareda'], 'polvillo', 'temblor'],
  ['fluorescente', 'rara', 'Fluorescente', 'fluorescente', 'fluorescente', ['neon-verde', 'neon-rosa', 'neon-azul'], 'neon', 'neon'],
  ['flotante', 'rara', 'Flotante', 'flotante', 'flotante', ['vuelo'], 'vuelo', 'flotar'],
  ['tormenta-encerrada', 'muy-rara', 'Tormenta encerrada', 'con una tormenta encerrada', 'tormenta', ['tormenta'], 'chispazos', 'trueno'],
  ['latido', 'muy-rara', 'Latido', 'con latido', 'latido', ['corazon'], 'latido', 'latido'],
  ['agujero-negro', 'casi-imposible', 'Agujero negro', 'con un agujero negro', 'agujero', ['horizonte'], 'caida', 'abismo'],
]);

export const LISTAS: Record<Capa, Mutacion[]> = { recubrimiento: RECUBRIMIENTOS, interior: INTERIORES, anomalia: ANOMALIAS };

/** Colores de las mutaciones: principal, secundario y luz. */
export const PALETAS_MUTACION: Record<string, [string, string, string]> = {
  hielo: ['#dfeeff', '#9fc4ef', '#bfe0ff'],
  'rosa-perla': ['#ffe4ea', '#eeb0c4', '#ffc9d8'],
  aguamarina: ['#d8fff6', '#83d8cc', '#a8fff0'],
  oro: ['#ffc860', '#b8781c', '#ffb43c'],
  nebulosa: ['#8a4dff', '#27c8ff', '#ff5fc8'],
  'rosa-y-oro': ['#ff5c8f', '#ffb454', '#ffe1b0'],
  polar: ['#2f7dff', '#3dffc8', '#e6f6ff'],
  escarcha: ['#f4f8fb', '#b9cbd8', '#dcefff'],
  'escarcha-azul': ['#e6f3ff', '#7fb2dc', '#a8d8ff'],
  musgo: ['#7f9a3c', '#2f4a1c', '#b8e06a'],
  liquen: ['#a9b06a', '#4d6a4a', '#dce88a'],
  celadon: ['#9cc2ae', '#2b3a34', '#c8f0dc'],
  marfil: ['#e2d6ba', '#4a3a2c', '#fff0cc'],
  'sangre-de-buey': ['#8e2f2a', '#1f0f10', '#ff9a80'],
  lava: ['#ff6a1c', '#1a1518', '#ff7a28'],
  'lava-violeta': ['#c34dff', '#15121c', '#b45cff'],
  glaciar: ['#cfeeff', '#1f6fae', '#7fd0ff'],
  'glaciar-verde': ['#d6fff4', '#1a8a86', '#7dffe6'],
  meteorito: ['#c9c4bc', '#4b4650', '#ffb27a'],
  'dos-tonos': ['#ffffff', '#ffffff', '#ffffff'],
  niebla: ['#dfe8f4', '#8fa6c4', '#e6f0ff'],
  'niebla-lila': ['#ecdff6', '#a58fc4', '#f2e2ff'],
  pompa: ['#bfeaff', '#ff9ad8', '#d8f6ff'],
  'pompa-dorada': ['#ffe6a8', '#8fd8ff', '#fff2cc'],
  arcoiris: ['#ff6a8a', '#5ad8ff', '#fff0d8'],
  rutilo: ['#ffd98a', '#a85a1c', '#ffcf7a'],
  boreal: ['#3dffa0', '#7a5cff', '#7dffc8'],
  austral: ['#ff5cae', '#3dd8ff', '#ff9ad0'],
  sol: ['#ffd23c', '#ff5a10', '#ffb040'],
  rescoldo: ['#ff9a4a', '#c2451a', '#ffa860'],
  chispa: ['#d8e8ff', '#6fa0ff', '#cfe2ff'],
  polvareda: ['#cbb393', '#7a6248', '#ffe2b8'],
  'neon-verde': ['#66ff5c', '#b8ff3c', '#7dff6a'],
  'neon-rosa': ['#ff4ad0', '#ff8a5c', '#ff6ae0'],
  'neon-azul': ['#3cd0ff', '#6a5cff', '#5cd8ff'],
  vuelo: ['#d8c8ff', '#8fb8ff', '#e2d8ff'],
  tormenta: ['#b8c8ff', '#4a5470', '#cfdcff'],
  corazon: ['#ff2a3c', '#7a0a1c', '#ff4a50'],
  horizonte: ['#ffb060', '#ff5a20', '#ffd8a0'],
};

export const buscar = (lista: Mutacion[], id: string): Mutacion => lista.find((m) => m.id === id) ?? lista[0]!;
