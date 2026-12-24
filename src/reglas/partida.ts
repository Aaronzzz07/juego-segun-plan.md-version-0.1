// La partida: dinero, estante, mejoras y ruina. Solo datos y reglas; nada de dibujo.
import { PARTIDA, VERSION_JUEGO } from '../config.ts';
import { Azar, mezclar } from './azar.ts';
import { ESTADO_INICIAL, type Estado, type Golpe, golpear, repetir, terminada } from './golpe.ts';
import { MEJORAS, type Mejora, type Mejoras, SIN_MEJORAS } from './mejoras.ts';
import { type Piedra, crearPiedra, crecer, redondear } from './piedra.ts';
import { valorDe } from './valor.ts';

/** Lo que se ha hecho en la partida: es lo que cuenta el resumen de la ruina. */
export interface Cuenta {
  abiertas: number; vendidas: number; rotas: number;
  /** Lo máximo que se ha llegado a tener. */
  tope: number;
  /** La mejor venta y la semilla de esa piedra, solo si se llegó a abrir. */
  mejor: number; mejorPiedra: number | null;
}

export interface Partida {
  readonly version: string;
  readonly semilla: number;
  readonly dinero: number;
  readonly tanda: number;
  /** Huecos del estante que ya están vacíos. */
  readonly compradas: readonly number[];
  readonly mejoras: Mejoras;
  /** La piedra que está en la mesa y los golpes que lleva. */
  readonly mesa: { readonly hueco: number; readonly golpes: readonly Golpe[]; /** Lo que costó. */ readonly precio: number } | null;
  readonly cuenta: Cuenta;
}

export function nuevaPartida(semilla: number): Partida {
  return {
    version: VERSION_JUEGO, semilla: semilla >>> 0, dinero: PARTIDA.dinero, tanda: 1, compradas: [], mejoras: SIN_MEJORAS, mesa: null,
    cuenta: { abiertas: 0, vendidas: 0, rotas: 0, tope: PARTIDA.dinero, mejor: 0, mejorPiedra: null },
  };
}

/** Las 12 piedras de una tanda. Con la misma semilla de partida, siempre las mismas. */
export function estanteDe(semilla: number, tanda: number): readonly Piedra[] {
  const clave = `${semilla}/${tanda}`;
  let e = recientes.get(clave);
  if (!e) {
    const a = new Azar(mezclar(semilla, tanda), 'estante');
    e = Array.from({ length: PARTIDA.piedrasPorTanda }, () => crearPiedra(a.entero32(), {}, tanda));
    if (recientes.size > 7) recientes.delete(recientes.keys().next().value!);
    recientes.set(clave, e);
  }
  return e;
}
/** Los últimos estantes calculados, para no repetir la cuenta. */
const recientes = new Map<string, readonly Piedra[]>();

export const quedan = (p: Partida): number[] => Array.from({ length: PARTIDA.piedrasPorTanda }, (_, i) => i).filter((i) => !p.compradas.includes(i));
const barata = (piedras: readonly Piedra[]): number => piedras.reduce((m, x) => Math.min(m, x.precio), Infinity);
/** La piedra más barata que aún se puede comprar en esta tanda o pasando a la siguiente. */
export function masBarata(p: Partida, estante = estanteDe(p.semilla, p.tanda)): { aqui: number; luego: number } {
  return { aqui: barata(quedan(p).map((i) => estante[i]!)), luego: barata(estanteDe(p.semilla, p.tanda + 1)) };
}
/** No llega ni para la más barata, tampoco cambiando de tanda. */
export function arruinada(p: Partida): boolean {
  if (p.mesa) return false;
  const { aqui, luego } = masBarata(p);
  return p.dinero < Math.min(aqui, luego);
}

export const piedraEnMesa = (p: Partida): Piedra | null => (p.mesa ? estanteDe(p.semilla, p.tanda)[p.mesa.hueco]! : null);

export function comprar(p: Partida, hueco: number): Partida {
  const piedra = estanteDe(p.semilla, p.tanda)[hueco];
  if (p.mesa || !piedra || p.compradas.includes(hueco) || piedra.precio > p.dinero) return p;
  return { ...p, dinero: p.dinero - piedra.precio, compradas: [...p.compradas, hueco], mesa: { hueco, golpes: [], precio: piedra.precio } };
}

/** Quita la piedra de la mesa y, si el estante se ha quedado vacío, trae el siguiente. */
function recoger(p: Partida, dinero: number, cuenta: Cuenta): Partida {
  const vacio = p.compradas.length >= PARTIDA.piedrasPorTanda;
  return { ...p, dinero, mesa: null, tanda: vacio ? p.tanda + 1 : p.tanda, compradas: vacio ? [] : p.compradas, cuenta: { ...cuenta, tope: Math.max(cuenta.tope, dinero) } };
}

/** Un golpe a la piedra de la mesa. Si se rompe, se pierde en ese mismo momento. */
export function golpeEnMesa(p: Partida, g: Golpe): { partida: Partida; estado: Estado } {
  const piedra = piedraEnMesa(p);
  if (!p.mesa || !piedra) return { partida: p, estado: ESTADO_INICIAL };
  const antes = repetir(piedra, p.mesa.golpes, p.mejoras);
  if (terminada(antes)) return { partida: p, estado: antes };
  const { estado } = golpear(piedra, antes, g, p.mejoras);
  if (estado.rota) return { partida: recoger(p, p.dinero, { ...p.cuenta, rotas: p.cuenta.rotas + 1 }), estado };
  return { partida: { ...p, mesa: { ...p.mesa, golpes: estado.golpes } }, estado };
}

export function vender(p: Partida): Partida {
  const piedra = piedraEnMesa(p);
  if (!p.mesa || !piedra) return p;
  const e = repetir(piedra, p.mesa.golpes, p.mejoras), valor = valorDe(piedra, e), c = p.cuenta;
  if (!valor) return p;
  return recoger(p, p.dinero + valor, {
    ...c, abiertas: c.abiertas + (e.abierta ? 1 : 0), vendidas: c.vendidas + (e.abierta ? 0 : 1),
    ...(valor > c.mejor ? { mejor: valor, mejorPiedra: e.abierta ? piedra.semilla : null } : {}),
  });
}

/** Deja las piedras que queden y trae la tanda siguiente. */
export const pasarTanda = (p: Partida): Partida => (p.mesa ? p : { ...p, tanda: p.tanda + 1, compradas: [] });

export const costeMejora = (p: Partida, m: Mejora): number => redondear(crecer(PARTIDA.mejoras[m].coste, PARTIDA.mejoras[m].sube, p.mejoras[m]));
/** Por qué no se puede comprar una mejora: no llega, o dejaría sin dinero para otra piedra. */
export function pegaMejora(p: Partida, m: Mejora): 'dinero' | 'piedra' | null {
  const queda = p.dinero - costeMejora(p, m), { aqui, luego } = masBarata(p);
  return queda < 0 ? 'dinero' : queda < Math.min(aqui, luego) ? 'piedra' : null;
}
export function mejorar(p: Partida, m: Mejora): Partida {
  if (p.mesa || pegaMejora(p, m)) return p;
  return { ...p, dinero: p.dinero - costeMejora(p, m), mejoras: { ...p.mejoras, [m]: p.mejoras[m] + 1 } };
}

// ───────────── guardado ─────────────
const entero = (x: unknown, min = 0): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min;

/**
 * El juego ha cambiado desde que se guardó. Se conservan dinero, tanda y mejoras, pero las piedras son otras:
 * la que estuviera a medias se devuelve con lo que costó, y nadie se arruina por la actualización.
 */
function ponerAlDia(g: Partida): Partida {
  // Hasta la 0.3 no se apuntaba el precio: entonces todas eran de la cantera.
  const antes = (tanda: number): Piedra[] => estanteDe(g.semilla, tanda).map((p) => crearPiedra(p.semilla, { mina: 'cantera' }, tanda));
  const m = g.mesa, viejas = antes(g.tanda), compradas = m ? g.compradas.filter((i) => i !== m.hueco) : g.compradas;
  const p: Partida = { ...g, version: VERSION_JUEGO, mesa: null, compradas, dinero: g.dinero + (m ? (m.precio ?? viejas[m.hueco]!.precio) : 0), cuenta: { ...g.cuenta, mejorPiedra: null } };
  const { aqui, luego } = masBarata(p), hoy = Math.min(aqui, luego), ayer = Math.min(barata(quedan(p).map((i) => viejas[i]!)), barata(antes(g.tanda + 1)));
  return p.dinero < hoy && p.dinero >= ayer ? { ...p, dinero: hoy } : p;
}

/** Lee una partida guardada. Si algo no cuadra devuelve null, y se empieza otra. */
export function leerPartida(texto: string | null): Partida | null {
  try {
    const g = JSON.parse(texto ?? 'null') as Partida | null;
    if (!g || typeof g.version !== 'string' || !entero(g.semilla) || !entero(g.dinero) || !entero(g.tanda, 1) || g.tanda > 500) return null;
    if (!Array.isArray(g.compradas) || new Set(g.compradas).size !== g.compradas.length || !g.compradas.every((i) => entero(i) && i < PARTIDA.piedrasPorTanda)) return null;
    if (!g.mejoras || !MEJORAS.every((m) => entero(g.mejoras[m]))) return null;
    const c = g.cuenta;
    if (!c || ![c.abiertas, c.vendidas, c.rotas, c.tope, c.mejor].every((x) => entero(x)) || !(c.mejorPiedra === null || entero(c.mejorPiedra))) return null;
    const m = g.mesa;
    if (m && (!entero(m.hueco) || !g.compradas.includes(m.hueco) || !Array.isArray(m.golpes) || !m.golpes.every((x) => entero(x.zona) && x.zona < 162 && entero(x.fuerza, 1) && x.fuerza <= 5))) return null;
    if (g.version !== VERSION_JUEGO) return ponerAlDia(g);
    if (m && !entero(m.precio, 1)) return null;
    if (m && repetir(estanteDe(g.semilla, g.tanda)[m.hueco]!, m.golpes, g.mejoras).rota) return null;
    if (!m && g.compradas.length >= PARTIDA.piedrasPorTanda) return null;
    return { ...g, version: VERSION_JUEGO, mesa: m ?? null };
  } catch { return null; }
}
