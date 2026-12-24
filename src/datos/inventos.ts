// Las mutaciones que inventa el juego: un efecto, unos colores, unas partículas y un sonido, cada uno de su lista.
// Solo hay poco raras y raras; las demás se hacen siempre a mano. Ninguna añade efectos gráficos: usan los que ya hay.
// OJO: las listas solo pueden crecer por el final. Los códigos y el museo guardan el número de cada pieza.
import type { Azar } from '../reglas/azar.ts';
import { CAPAS, type Capa, LISTAS, type Mutacion, PALETAS_MUTACION, type Rareza, buscar } from './mutaciones.ts';

/** Colores: principal, secundario y luz, y cómo se dicen («musgo de cobalto»). */
const COLORES: readonly (readonly [nombre: string, principal: string, secundario: string, luz: string])[] = [
  ['cobalto', '#3f74ff', '#0a1a66', '#a4c0ff'],
  ['jade', '#4cd39a', '#0d4a3a', '#aef6d6'],
  ['rubí', '#ff2f55', '#5c0620', '#ff9cb0'],
  ['turquesa', '#2fdcd2', '#0b5563', '#a6fbf2'],
  ['lavanda', '#c3a6ff', '#4c3691', '#e0d2ff'],
  ['limón', '#f4ee3e', '#7d8a10', '#fdf9a8'],
  ['cereza', '#d81848', '#3a0618', '#ff88a8'],
  ['menta', '#b2ffdc', '#2f9b7c', '#d6fff0'],
  ['canela', '#c97a45', '#4b2212', '#ffc598'],
  ['cobre', '#f08a4c', '#5b2010', '#ffbd90'],
  ['plata', '#e2e8f0', '#5b6675', '#eef4ff'],
  ['oro viejo', '#e0b04a', '#4e3308', '#ffdf98'],
  ['uva', '#8c4be0', '#26094e', '#cfaaff'],
  ['fresa', '#ff6a80', '#ffd9c8', '#ffb6c0'],
  ['tinta', '#33408c', '#0a0c26', '#a9b6ff'],
  ['fuego', '#ff5a1e', '#ffd23a', '#ffb27a'],
  ['ocaso', '#ff7360', '#5a2a94', '#ffc0a4'],
  ['alta mar', '#1f9fd0', '#082f5e', '#98defc'],
  ['selva', '#3aa845', '#c4e23a', '#b4f29a'],
  ['pistacho', '#b9d977', '#56702c', '#e4f7ba'],
  ['melocotón', '#ffbd96', '#e0705c', '#ffdcc4'],
  ['chocolate', '#7c4a30', '#26120c', '#e6b492'],
  ['neón', '#ff3fcb', '#2ee6ff', '#ffa2ec'],
  ['veneno', '#a6ff36', '#56199a', '#d8ff98'],
  ['pavo real', '#18a7a0', '#3b2bb4', '#8ef2e6'],
  ['flamenco', '#ff8db8', '#c23a76', '#ffc6dc'],
  ['orquídea', '#e06ae8', '#5a1a78', '#f7b6ff'],
  ['azafrán', '#ffab1c', '#a62c10', '#ffd384'],
  ['esmeralda', '#18c06c', '#03402c', '#8ef6be'],
  ['perla', '#f6ece6', '#b69cb4', '#fff2ea'],
  ['carbón', '#4a4852', '#0c0b10', '#cbccdc'],
  ['óxido', '#b8512c', '#2f4c54', '#ffa884'],
  ['cielo', '#8fd0ff', '#3a70c4', '#cdeaff'],
  ['trigo', '#ecd08a', '#94682c', '#ffeabc'],
  ['vino', '#8f1f3e', '#22060f', '#ff94ac'],
  ['eclipse', '#ff9838', '#17131f', '#ffc68c'],
  ['caramelo', '#e8923c', '#6c2e0c', '#ffcb90'],
  ['arándano', '#5a62d8', '#1c1450', '#b8bcff'],
  ['mandarina', '#ff8a24', '#ffe08a', '#ffc68a'],
  ['medianoche', '#3346a4', '#070a1e', '#ffd68a'],
];
const idColor = (i: number): string => `inventada-${COLORES[i]![0].replace(/ /g, '-')}`;
COLORES.forEach(([, a, b, c], i) => { PALETAS_MUTACION[idColor(i)] = [a, b, c]; });

/** Partículas: su tipo y cómo se dicen («y pétalos»). */
const MOTAS: readonly (readonly [tipo: string, nombre: string])[] = [
  ['copos', 'nieve'], ['esporas', 'esporas'], ['destellos', 'destellos'], ['pompas', 'pompas'], ['ascuas', 'ascuas'], ['petalos', 'pétalos'], ['plumas', 'plumas'],
  ['luciernagas', 'luciérnagas'], ['escamas', 'purpurina'], ['estrellas', 'estrellas'], ['humo', 'humo'], ['gotitas', 'rocío'], ['arcoiris', 'confeti'], ['ceniza', 'ceniza'],
];

/** Sonidos, por de qué están hechos: a cada efecto le pegan unos. */
const VOCES: readonly (readonly [sonido: string, familia: Familia])[] = [
  ['escarcha', 'cristal'], ['campanillas', 'cristal'], ['arpa', 'cristal'], ['agujas', 'cristal'], ['puas', 'cristal'], ['espejo', 'cristal'], ['flor', 'cristal'], ['tricolor', 'cristal'], ['azucar', 'cristal'],
  ['musgo', 'tierra'], ['ceramica', 'tierra'], ['sal', 'tierra'], ['arcilla', 'tierra'], ['arena', 'tierra'], ['granos', 'tierra'], ['motas', 'tierra'],
  ['gong', 'metal'], ['cobre', 'metal'], ['rayas', 'metal'], ['vetas', 'metal'], ['estrias', 'metal'],
  ['niebla', 'aire'], ['humo', 'aire'], ['ceniza', 'aire'], ['leche', 'aire'], ['terciopelo', 'aire'], ['perfume', 'aire'], ['flotar', 'aire'],
  ['burbujas', 'agua'], ['coral', 'agua'], ['cera', 'agua'], ['miel', 'agua'], ['nacar', 'agua'], ['goteo', 'agua'],
  // Estas solo le pegan a su efecto: si zumba, canta o tiembla, tiene que oírse.
  ['iman', 'propia'], ['zumbido', 'propia'], ['pegajosa', 'propia'], ['pesada', 'propia'], ['canto', 'propia'], ['eco', 'propia'], ['giro', 'propia'], ['susurro', 'propia'], ['chispas', 'propia'], ['temblor', 'propia'], ['ambar', 'propia'],
  ['bandas', 'propia'], ['calor', 'propia'], ['neon', 'propia'], ['ligera', 'propia'],
];
type Familia = 'cristal' | 'tierra' | 'metal' | 'aire' | 'agua' | 'propia';

interface Base {
  /** De qué mutación toma el efecto y la rareza. */
  readonly de: string;
  /** Cómo se anuncia y cómo se añade al nombre de la piedra. `$` es el color. */
  readonly titulo: string; readonly nombre: string;
  /** Sonidos que le pegan: familias enteras o uno suyo. */
  readonly suena: string;
  /** PAREJAS PROHIBIDAS: colores y partículas con los que queda feo o no se distingue. */
  readonly sin: string;
}
type Datos = readonly [de: string, titulo: string, nombre: string, suena: string, sin?: string];
const bases = (l: readonly Datos[]): readonly Base[] => l.map(([de, titulo, nombre, suena, sin = '']) => ({ de, titulo, nombre, suena, sin }));
const BASES: Record<Capa, readonly Base[]> = {
  recubrimiento: bases([
    ['escarchada', 'Escarcha de $', 'con escarcha de $', 'cristal aire', 'chocolate carbón óxido ascuas humo'],
    ['musgosa', 'Musgo de $', 'con musgo de $', 'tierra agua', 'chocolate canela'],
    ['craquelada', 'Esmalte de $', 'con esmalte de $', 'tierra cristal'],
    ['ahumada', 'Hollín de $', 'con hollín de $', 'aire', 'chocolate canela fresa fuego selva mandarina óxido'],
    ['salina', 'Sal de $', 'con sal de $', 'tierra cristal', 'chocolate canela'],
    ['arcillosa', 'Barro de $', 'con barro de $', 'tierra', 'chocolate'],
    ['cenicienta', 'Ceniza de $', 'con ceniza de $', 'aire tierra', 'chocolate ceniza'],
    ['rayada', 'Rayas de $', 'con rayas de $', 'metal tierra', 'chocolate'],
    ['arenosa', 'Dunas de $', 'con dunas de $', 'tierra aire', 'chocolate'],
    ['encerada', 'Cera de $', 'con cera de $', 'agua', 'nieve'],
    ['cristales-brillantes', 'Costra de $', 'con una costra de $', 'cristal', 'chocolate'],
    ['vetas-de-oro', 'Filones de $', 'con filones de $', 'metal cristal', 'chocolate canela melocotón caramelo trigo carbón óxido oro-viejo'],
    ['coral-fosil', 'Coral de $', 'con coral de $', 'agua tierra', 'chocolate'],
    ['piel-de-cobre', 'Chapa de $', 'con chapa de $', 'metal', 'cobre'],
    ['nacar', 'Nácar de $', 'con nácar de $', 'agua cristal', 'chocolate perla'],
    ['puas-de-cuarzo', 'Púas de $', 'con púas de $', 'cristal', 'chocolate canela óxido'],
    ['terciopelo', 'Terciopelo de $', 'con terciopelo de $', 'aire'],
  ]),
  interior: bases([
    ['neblinosa', 'Niebla de $', 'con niebla de $ dentro', 'aire', 'chocolate canela humo'],
    ['burbujeante', 'Burbujas de $', 'con burbujas de $ dentro', 'agua', 'chocolate pompas'],
    ['bandeada', 'Bandas de $', 'con bandas de $ dentro', 'bandas metal', 'chocolate'],
    ['lechosa', 'Leche de $', 'con leche de $ dentro', 'aire agua'],
    ['moteada', 'Motas de $', 'con motas de $ dentro', 'tierra cristal', 'chocolate'],
    ['estriada', 'Rayos de $', 'con rayos de $ dentro', 'metal cristal', 'chocolate'],
    ['granulada', 'Granos de $', 'con granos de $ dentro', 'tierra', 'chocolate'],
    ['veteada', 'Vetas de $', 'con vetas de $ dentro', 'metal tierra', 'chocolate'],
    ['azucarada', 'Azúcar de $', 'con azúcar de $ dentro', 'cristal', 'chocolate'],
    ['bosque-de-agujas', 'Agujas de $', 'con agujas de $ dentro', 'cristal', 'chocolate'],
    ['espejo', 'Espejo de $', 'con un espejo de $ dentro', 'cristal metal', 'chocolate'],
    ['insecto-en-ambar', 'Insecto en resina de $', 'con un insecto en resina de $ dentro', 'ambar', 'chocolate'],
    ['flor-de-cristal', 'Flor de $', 'con una flor de $ dentro', 'cristal', 'chocolate'],
    ['tricolor', 'Tres tonos de $', 'con tres tonos de $ dentro', 'cristal'],
    ['miel', 'Miel de $', 'con miel de $ dentro', 'agua', 'chocolate'],
  ]),
  anomalia: bases([
    ['tibia', 'Rescoldo de $', 'con un rescoldo de $', 'calor aire', 'nieve rocío'],
    ['chispeante', 'Chispas de $', 'con chispas de $', 'chispas'],
    ['temblorosa', 'Temblor de $', 'con un temblor de $', 'temblor'],
    ['imantada', 'Imán de $', 'con un imán de $', 'iman metal'],
    ['zumbante', 'Zumbido de $', 'con un zumbido de $', 'zumbido'],
    ['pegajosa', 'Baba de $', 'con baba de $', 'pegajosa'],
    ['pesada', 'Peso de $', 'con un peso de $', 'pesada'],
    ['ligera', 'Brinco de $', 'con un brinco de $', 'ligera'],
    ['perfumada', 'Perfume de $', 'con perfume de $', 'aire'],
    ['goteante', 'Goteo de $', 'con un goteo de $', 'agua', 'rocío'],
    ['fluorescente', 'Resplandor de $', 'con un resplandor de $', 'neon cristal'],
    ['flotante', 'Vuelo de $', 'con un vuelo de $', 'aire'],
    ['cantarina', 'Canto de $', 'con un canto de $', 'canto'],
    ['con-eco', 'Eco de $', 'con un eco de $', 'eco'],
    ['giratoria', 'Remolino de $', 'con un remolino de $', 'giro'],
    ['susurrante', 'Susurro de $', 'con un susurro de $', 'susurro'],
  ]),
};
/** Las anomalías son de luz: con un color casi negro no se verían. */
const SIN_CAPA: Partial<Record<Capa, string>> = { anomalia: 'chocolate carbón tinta vino medianoche' };
/** Colores con los que no pega una partícula, se ponga donde se ponga. */
const SIN_MOTA: Record<string, string> = { nieve: 'fuego eclipse ocaso', ascuas: 'menta cielo pistacho perla', ceniza: 'neón limón menta' };

/** Cuántas piezas hay de cada, para los códigos. */
export const PIEZAS = { colores: COLORES.length, motas: MOTAS.length, voces: VOCES.length } as const;
export type Receta = readonly [base: number, color: number, mota: number, voz: number];
const LETRA: Record<Capa, string> = { recubrimiento: 'r', interior: 'i', anomalia: 'a' };

export const esInventada = (id: string): boolean => /^[ria]~/.test(id);
/** La receta de una inventada, o null si no lo es o le falta alguna pieza. */
export function recetaDe(c: Capa, id: string): Receta | null {
  const m = /^([ria])~(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(id); if (!m || m[1] !== LETRA[c]) return null;
  const r = m.slice(2).map(Number) as unknown as Receta;
  return r[0] < BASES[c].length && r[1] < COLORES.length && r[2] < MOTAS.length && r[3] < VOCES.length ? r : null;
}
export const idDeReceta = (c: Capa, r: Receta): string => `${LETRA[c]}~${r.join('.')}`;
/** De qué capa es una inventada, por su nombre. */
export const capaDe = (id: string): Capa => CAPAS.find((c) => id.startsWith(`${LETRA[c]}~`)) ?? 'recubrimiento';

const hechas = new Map<string, Mutacion>();
/** Una mutación por su nombre, esté hecha a mano o inventada. */
export function mutacion(c: Capa, id: string): Mutacion {
  const r = recetaDe(c, id); if (!r) return buscar(LISTAS[c], id);
  let m = hechas.get(id); if (m) return m;
  const b = BASES[c][r[0]]!, base = buscar(LISTAS[c], b.de), [color] = COLORES[r[1]]!, [tipo, motas] = MOTAS[r[2]]!;
  m = { id, capa: c, rareza: base.rareza, titulo: `${b.titulo.replace('$', color)} y ${motas}`, nombre: b.nombre.replace('$', color), adjetivo: false, efecto: base.efecto, paletas: [idColor(r[1])], particulas: tipo, sonido: VOCES[r[3]]![0] };
  hechas.set(id, m); return m;
}

const lleva = (lista: string, x: string): boolean => ` ${lista} `.includes(` ${x} `);
/** Si dos piezas se pueden juntar. Los colores de dos palabras van con guion. */
const pegan = (capa: Capa, b: Base, color: number, mota: number): boolean => {
  const c = COLORES[color]![0].replace(/ /g, '-'), m = MOTAS[mota]![1];
  return !lleva(SIN_CAPA[capa] ?? '', c) && !lleva(b.sin, c) && !lleva(b.sin, m) && !lleva(SIN_MOTA[m] ?? '', c);
};
const suenan = (b: Base): number[] => VOCES.flatMap(([v, f], i) => (lleva(b.suena, v) || lleva(b.suena, f) ? [i] : []));
const POSIBLES = Object.fromEntries(CAPAS.map((c) => [c, BASES[c].map((b) => ({
  rareza: buscar(LISTAS[c], b.de).rareza, voces: suenan(b), colores: COLORES.flatMap((_, k) => { const motas = MOTAS.flatMap((_m, m) => (pegan(c, b, k, m) ? [m] : [])); return motas.length ? [{ k, motas }] : []; }),
}))])) as unknown as Record<Capa, { rareza: Rareza; voces: number[]; colores: { k: number; motas: number[] }[] }[]>;

/** Cuántas mutaciones distintas puede inventar en cada capa. */
export const cuantasInventa = (c: Capa): number => POSIBLES[c].reduce((s, b) => s + b.voces.length * b.colores.reduce((t, x) => t + x.motas.length, 0), 0);
/** Las piezas de una inventada pegan entre sí. */
export const esPosible = (c: Capa, r: Receta): boolean => { const b = POSIBLES[c][r[0]]; return !!b && b.voces.includes(r[3]) && b.colores.some((x) => x.k === r[1] && x.motas.includes(r[2])); };
/** Inventa una mutación de esa capa y esa rareza. */
export function inventar(c: Capa, rareza: Rareza, a: Azar): string {
  const n = a.elegir(POSIBLES[c].flatMap((b, i) => (b.rareza === rareza ? [i] : []))), b = POSIBLES[c][n]!, { k, motas } = a.elegir(b.colores);
  return idDeReceta(c, [n, k, a.elegir(motas), a.elegir(b.voces)]);
}
