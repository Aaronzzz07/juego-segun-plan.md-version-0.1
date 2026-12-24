// El código de pieza: un texto corto con todos los rasgos de la piedra y la versión del juego.
// No hace falta servidor: quien lo pega reconstruye la misma piedra.
import { REGLAS, VERSION_JUEGO } from '../config.ts';
import { type Receta, idDeReceta, recetaDe } from '../datos/inventos.ts';
import { CAPAS } from '../datos/mutaciones.ts';
import { diasDe, fechaDe } from './fechas.ts';
import type { Fuerza } from './golpe.ts';
import type { Marca, Pieza, Rasgos } from './pieza.ts';

/**
 * El número de cada rasgo dentro del código. SOLO SE PUEDE AÑADIR AL FINAL de cada lista: si se cambia el orden,
 * las piezas guardadas pasarían a ser otras.
 */
export const TABLAS: Record<keyof Rasgos | 'pedestal' | 'fondo' | 'luz', readonly string[]> = {
  mina: ['cantera', 'artigas', 'naica', 'fosa', 'luna', 'idar', 'panasqueira', 'ouro-preto', 'broken-hill', 'midelt', 'chamonix', 'dalnegorsk', 'potosi', 'pulpi', 'ilakaka', 'muzo', 'mogok', 'kimberley', 'tsumeb', 'crater'],
  mineral: ['amatista', 'citrino', 'cuarzo-ahumado', 'celestina', 'fluorita', 'calcita', 'dioptasa', 'rodocrosita', 'cuarzo-rosa', 'aguamarina', 'barita', 'pirita', 'granate', 'turmalina', 'apofilita', 'aragonito', 'vanadinita', 'azurita', 'selenita', 'topacio', 'wulfenita', 'epidota', 'peridoto', 'estibina', 'cinabrio', 'adamita', 'tanzanita', 'halita', 'cobaltocalcita', 'alejandrita'],
  // Las paletas de todos los minerales, seguidas.
  color: ['violeta-profundo', 'lavanda', 'siberiana', 'uva-y-niebla', 'miel', 'madeira', 'champan', 'sol-de-invierno', 'cafe', 'morion', 'topo-rosado', 'ceniza-azul', 'cielo', 'hielo', 'alta-mar', 'lluvia', 'menta-y-violeta', 'aguamarina', 'anil', 'uva-verde', 'miel-clara', 'nieve', 'melocoton', 'cobalto', 'esmeralda', 'bosque', 'turquesa', 'cobre-y-jade', 'frambuesa', 'coral', 'rosa-palo', 'granada', 'petalo', 'leche-y-rosa', 'malva', 'salmon', 'laguna', 'glaciar', 'costa', 'verde-mar', 'ambar-palido', 'azul-de-mina', 'hueso', 'rosa-del-desierto', 'oro-de-los-tontos', 'laton-viejo', 'oro-claro', 'pavonada', 'vino', 'brasa', 'mandarina', 'verde-uva', 'sandia', 'rubelita', 'verde-botella', 'indigolita', 'menta-helada', 'cristal-de-poona', 'verde-pera', 'rosa-de-hielo', 'canela', 'coral-blanco', 'nata-y-miel', 'azul-de-cueva', 'lacre', 'naranja-atlas', 'miel-roja', 'sangre-y-barita', 'ultramar', 'noche-de-chessy', 'azul-y-malaquita', 'pavo-real', 'luz-de-luna', 'miel-de-cueva', 'humo-claro', 'verde-agua', 'imperial', 'azul-suizo', 'jerez', 'rosa-de-ouro-preto', 'caramelo', 'yema', 'red-cloud', 'oliva-y-oro', 'pistacho', 'musgo-oscuro', 'oliva-tostada', 'verde-alpino', 'lima', 'oliva-viva', 'manzana', 'meteorito-verde', 'acero', 'acero-azul', 'plomo-y-violeta', 'plata-calida', 'bermellon', 'rojo-chino', 'cereza', 'rojo-sobre-dolomita', 'neon', 'limon-verde', 'cuproadamita', 'violeta-de-ojuela', 'crepusculo', 'azul-de-merelani', 'violeta-y-vino', 'lila-azulado', 'sal-azul', 'sal-rosa', 'salina', 'atardecer-en-la-sal', 'fucsia', 'chicle', 'magenta-y-cobre', 'orquidea', 'dia-y-noche', 'verde-a-purpura', 'esmeralda-y-vino', 'turquesa-y-frambuesa'],
  forma: ['redonda', 'alargada', 'achatada', 'angulosa', 'nudosa', 'arrinonada', 'ovoide', 'doble', 'gajosa', 'cuadrada', 'arracimada', 'apuntada'],
  tamano: ['diminuta', 'pequena', 'mediana', 'grande', 'enorme', 'gigante'],
  temperamento: ['terca', 'chillona', 'traicionera', 'hueca', 'rebotona', 'mentirosa', 'nerviosa', 'cebolla', 'siamesa', 'viva', 'dormilona', 'vengativa', 'caprichosa', 'explosiva', 'agradecida', 'fantasma'],
  roca: ['basalto', 'caliza', 'ferruginosa', 'granito', 'arenisca', 'pizarra', 'luna', 'kimberlita', 'meteorica'],
  expresion: ['clara', 'agrietada', 'luminosa', 'polvorienta', 'crujiente'],
  recubrimiento: ['normal', 'escarchada', 'musgosa', 'craquelada', 'cristales-brillantes', 'vetas-de-oro', 'obsidiana-viva', 'hielo-eterno', 'piel-de-meteorito', 'ahumada', 'salina', 'arcillosa', 'cenicienta', 'rayada', 'arenosa', 'encerada', 'coral-fosil', 'piel-de-cobre', 'nacar', 'puas-de-cuarzo', 'lava-seca', 'terciopelo', 'escamas-de-dragon', 'jeroglificos', 'metal-liquido', 'invisible'],
  interior: ['normal', 'bicolor', 'neblinosa', 'burbujeante', 'arcoiris', 'bosque-de-agujas', 'galaxia', 'aurora', 'sol-diminuto', 'bandeada', 'lechosa', 'moteada', 'estriada', 'granulada', 'veteada', 'azucarada', 'espejo', 'insecto-en-ambar', 'flor-de-cristal', 'tricolor', 'miel', 'panal', 'agua-milenaria', 'geoda-dentro-de-geoda', 'esqueleto-fosil', 'ciudad-en-miniatura'],
  anomalia: ['normal', 'tibia', 'chispeante', 'temblorosa', 'fluorescente', 'flotante', 'tormenta-encerrada', 'latido', 'agujero-negro', 'imantada', 'zumbante', 'pegajosa', 'pesada', 'ligera', 'perfumada', 'goteante', 'cantarina', 'con-eco', 'camaleonica', 'giratoria', 'susurrante', 'helada', 'sin-sombra', 'gravedad-invertida', 'duplicada', 'tiempo-detenido'],
  pedestal: ['nogal', 'marmol', 'basalto', 'laton', 'roca'],
  fondo: ['propio', 'terciopelo', 'medianoche', 'esmeralda', 'arena', 'ceniza'],
  luz: ['sala', 'atardecer', 'luna', 'dentro', 'teatro'],
};
/** Cuántos bits ocupa cada rasgo: deja sitio de sobra para lo que venga. */
const BITS: [keyof Rasgos, number][] = [['mina', 5], ['mineral', 6], ['color', 8], ['forma', 5], ['tamano', 4], ['temperamento', 5], ['roca', 5], ['expresion', 4], ['recubrimiento', 6], ['interior', 6], ['anomalia', 6]];
const VITRINA = ['pedestal', 'fondo', 'luz'] as const;
/** En una capa, este número quiere decir que la mutación la inventó el juego: sus cuatro piezas van al final del código. */
const INVENTADA = 63, BITS_RECETA = [6, 8, 6, 7] as const;

const FORMATO = 1, LETRAS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', PREFIJO = 'GEODA-';
/** Las fechas se cuentan en días desde el 1 de enero de 2026. */
const DIA_CERO = 739922;

class Escribe {
  /** Empieza por un 1 para que no se pierdan los ceros del principio. */
  n = 1n;
  poner(valor: number, bits: number): void { this.n = (this.n << BigInt(bits)) | BigInt(Math.min(Number((1n << BigInt(bits)) - 1n), Math.max(0, Math.floor(valor)))); }
}
class Lee {
  private s: string; private i = 1;
  constructor(n: bigint) { this.s = n.toString(2); }
  tomar(bits: number): number { const t = this.s.slice(this.i, this.i += bits); if (t.length < bits) throw new Error('corto'); return bits ? parseInt(t, 2) : 0; }
  get quedan(): number { return this.s.length - this.i; }
}
/** Suma de control: un código mal copiado se nota. */
function control(n: bigint): number { let h = 2166136261; for (const c of n.toString(36)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 16) ^ h) & 0xffff; }
const deVersion = (v: string): number[] => { const [a = 0, b = 0, c = 0] = v.split('.').map(Number); return [a, b, c]; };
const numero = (lista: readonly string[], id: string): number => { const i = lista.indexOf(id); if (i < 0) throw new Error(`sin número: ${id}`); return i; };

function escribir(x: Pieza, conVitrina: boolean): bigint {
  const w = new Escribe();
  w.poner(FORMATO, 4);
  deVersion(x.version).forEach((n, i) => w.poner(n, [4, 6, 6][i]!));
  w.poner(Math.floor(x.semilla / 65536), 16); w.poner(x.semilla % 65536, 16);
  const recetas = CAPAS.flatMap((c) => recetaDe(c, x.rasgos[c]) ?? []), inventada = (r: keyof Rasgos): boolean => CAPAS.some((c) => c === r && recetaDe(c, x.rasgos[c]));
  for (const [r, bits] of BITS) w.poner(inventada(r) ? INVENTADA : numero(TABLAS[r], x.rasgos[r]), bits);
  w.poner(x.abierta ? 1 : 0, 1);
  for (const c of CAPAS) w.poner(x.vistas.includes(c) ? 1 : 0, 1);
  w.poner(x.golpes.length, 5);
  for (const g of x.golpes) { w.poner(g.zona, 8); w.poner(g.fuerza, 3); w.poner(g.luz, 5); }
  const largo = x.valor.toString(2).length; w.poner(largo, 6); w.n = (w.n << BigInt(largo)) | BigInt(x.valor);
  w.poner(diasDe(x.fecha) - DIA_CERO, 15);
  if (conVitrina) for (const k of VITRINA) w.poner(numero(TABLAS[k], x.vitrina[k]), 5);
  recetas.forEach((n, i) => w.poner(n, BITS_RECETA[i % 4]!));
  return w.n;
}
function aTexto(n: bigint): string { let s = ''; for (; n > 0n; n /= 62n) s = LETRAS[Number(n % 62n)]! + s; return s; }

export function codigoDe(x: Pieza): string { const n = escribir(x, true); return PREFIJO + aTexto((n << 16n) | BigInt(control(n))); }
/** Distingue una pieza de otra, esté como esté expuesta. */
export function idDe(x: Pieza): string { let id = ids.get(x); if (!id) ids.set(x, id = huella(x)); return id; }
const ids = new WeakMap<Pieza, string>();
function huella(x: Pieza): string { let h = 2166136261, k = 5381; for (const c of escribir(x, false).toString(36)) { h = Math.imul(h ^ c.charCodeAt(0), 16777619); k = (Math.imul(k, 33) + c.charCodeAt(0)) >>> 0; } return (h >>> 0).toString(36) + k.toString(36); }

/** `mal`: no es un código o está incompleto. `nueva`: viene de una versión posterior del juego. */
export type Fallo = 'mal' | 'nueva';

/** Lee el primer código que haya en un texto, aunque venga dentro de un mensaje. */
export function leerCodigo(texto: string): Pieza | Fallo {
  const limpio = texto.replace(/[\u200b-\u200f\u2060\ufeff]/g, ''), i = limpio.search(/geoda-/i);
  if (i < 0) return 'mal';
  const resto = limpio.slice(i + PREFIJO.length);
  // Algunos programas parten las líneas largas: si no cuadra, se prueba sin espacios.
  const a = desde(/^[0-9A-Za-z]*/.exec(resto)![0]);
  return a === 'mal' ? desde(/^[0-9A-Za-z]*/.exec(resto.replace(/\s+/g, ''))![0]) : a;
}
function desde(letras: string): Pieza | Fallo {
  if (letras.length < 20 || letras.length > 200) return 'mal';
  let n = 0n; for (const c of letras) n = n * 62n + BigInt(LETRAS.indexOf(c));
  const cuerpo = n >> 16n; if (Number(n & 0xffffn) !== control(cuerpo)) return 'mal';
  try {
    const r = new Lee(cuerpo);
    if (r.tomar(4) !== FORMATO) return 'nueva';
    const v = [r.tomar(4), r.tomar(6), r.tomar(6)], version = v.join('.'), hoy = deVersion(VERSION_JUEGO), posterior = (v[0]! - hoy[0]! || v[1]! - hoy[1]! || v[2]! - hoy[2]!) > 0;
    const semilla = r.tomar(16) * 65536 + r.tomar(16);
    let falta = false; const cual = (lista: readonly string[], k: number): string => { if (k >= lista.length) falta = true; return lista[k] ?? ''; };
    const inventadas = new Set<string>(), rasgos = Object.fromEntries(BITS.map(([x, bits]) => { const k = r.tomar(bits); if (k !== INVENTADA || !(CAPAS as readonly string[]).includes(x)) return [x, cual(TABLAS[x], k)]; inventadas.add(x); return [x, '']; })) as unknown as Rasgos;
    const abierta = r.tomar(1) === 1, vistas = CAPAS.filter(() => r.tomar(1) === 1).filter((c) => rasgos[c] !== 'normal');
    const golpes = Array.from({ length: r.tomar(5) }, (): Marca => ({ zona: r.tomar(8), fuerza: r.tomar(3) as Fuerza, luz: r.tomar(5) }));
    const largo = r.tomar(6); if (largo > 53) return 'mal';
    const valor = r.tomar(largo), fecha = fechaDe(DIA_CERO + r.tomar(15));
    // Un adorno que aquí no existe se cambia por el primero: la piedra es lo que importa.
    const [pedestal, fondo, luz] = VITRINA.map((k) => TABLAS[k][r.tomar(5)] ?? TABLAS[k][0]!) as [string, string, string];
    for (const c of CAPAS) if (inventadas.has(c)) { const id = idDeReceta(c, BITS_RECETA.map((b) => r.tomar(b)) as unknown as Receta); if (recetaDe(c, id)) rasgos[c] = id; else falta = true; }
    if (falta) return posterior ? 'nueva' : 'mal';
    if (r.quedan || !golpes.length || golpes.length > REGLAS.golpesMax || golpes.some((g) => g.zona >= 162 || g.fuerza < 1 || g.fuerza > 5)) return 'mal';
    return { version, semilla, rasgos, abierta, vistas, golpes, valor, fecha, vitrina: { pedestal, fondo, luz } };
  } catch { return 'mal'; }
}
