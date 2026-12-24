// La partida: dinero, estante, mejoras y ruina. Solo datos y reglas; nada de dibujo.
import { PARTIDA, VERSION_JUEGO } from '../config.ts';
import { CINCO_MINAS } from '../datos/minas.ts';
import { LIBRES, MINERALES, desbloqueadosCon } from '../datos/minerales.ts';
import { Azar, mezclar } from './azar.ts';
import { ESTADO_INICIAL, type Estado, type Golpe, golpear, pasar, repetir, terminada } from './golpe.ts';
import { MEJORAS, type Mejora, type Mejoras } from './mejoras.ts';
import { type Ventaja, ayudaDe } from './museo.ts';
import { type Piedra, type Surtido, TODO, crearPiedra, crecer, redondear } from './piedra.ts';
import { valorDe } from './valor.ts';

/** Lo que se ha hecho en la partida: es lo que cuenta el resumen de la ruina. */
export interface Cuenta {
  abiertas: number; vendidas: number; rotas: number; guardadas: number;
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
  /** Minerales que el museo había desbloqueado al empezarla. Si sube de nivel, los nuevos entran en la siguiente. */
  readonly desbloqueados: number;
  /** Huecos del estante que ya están vacíos. */
  readonly compradas: readonly number[];
  readonly mejoras: Mejoras;
  /** La piedra que está en la mesa y los golpes que lleva. */
  readonly mesa: { readonly hueco: number; readonly golpes: readonly Golpe[]; /** Lo que costó. */ readonly precio: number; /** Latidos desde el último golpe, si a la piedra le importan. */ readonly espera?: number } | null;
  readonly cuenta: Cuenta;
  /** Piedras que el museo ha rebajado en la primera tanda. */
  readonly rebaja: { readonly huecos: readonly number[]; readonly pct: number } | null;
}

/** Empieza de cero, con lo que ayude el museo según su nivel. */
export function nuevaPartida(semilla: number, ventaja: Ventaja = 'dinero', nivel = 0, desbloqueados = desbloqueadosCon(nivel)): Partida {
  semilla = semilla >>> 0;
  const a = ayudaDe(semilla, ventaja, nivel), dinero = PARTIDA.dinero + a.dinero;
  return {
    version: VERSION_JUEGO, semilla, dinero, tanda: 1, desbloqueados, compradas: [], mejoras: a.mejoras, mesa: null, rebaja: a.rebaja,
    cuenta: { abiertas: 0, vendidas: 0, rotas: 0, guardadas: 0, tope: dinero, mejor: 0, mejorPiedra: null },
  };
}
/** Lo que hay que pagar por una piedra del estante. La rebaja no cambia lo que vale luego. */
export function precioDe(p: Partida, hueco: number): number {
  const precio = estanteAhora(p)[hueco]!.precio;
  return p.tanda === 1 && p.rebaja?.huecos.includes(hueco) ? redondear((precio * (100 - p.rebaja.pct)) / 100) : precio;
}

/** Lo que puede salir en una partida. */
export const surtidoDe = (desbloqueados: number): Surtido => ({ ...TODO, minerales: LIBRES + desbloqueados });
/** Las 12 piedras de una tanda. Con la misma semilla de partida y los mismos minerales, siempre las mismas. */
export function estanteDe(semilla: number, tanda: number, desbloqueados = 0): readonly Piedra[] {
  const clave = `${semilla}/${tanda}/${desbloqueados}`;
  let e = recientes.get(clave);
  if (!e) {
    const a = new Azar(mezclar(semilla, tanda), 'estante');
    e = Array.from({ length: PARTIDA.piedrasPorTanda }, () => crearPiedra(a.entero32(), {}, tanda, surtidoDe(desbloqueados)));
    if (recientes.size > 7) recientes.delete(recientes.keys().next().value!);
    recientes.set(clave, e);
  }
  return e;
}
/** El estante que se está viendo. */
export const estanteAhora = (p: Partida): readonly Piedra[] => estanteDe(p.semilla, p.tanda, p.desbloqueados);
/** Los últimos estantes calculados, para no repetir la cuenta. */
const recientes = new Map<string, readonly Piedra[]>();

export const quedan = (p: Partida): number[] => Array.from({ length: PARTIDA.piedrasPorTanda }, (_, i) => i).filter((i) => !p.compradas.includes(i));
const barata = (piedras: readonly Piedra[]): number => piedras.reduce((m, x) => Math.min(m, x.precio), Infinity);
/** La piedra más barata que aún se puede comprar en esta tanda o pasando a la siguiente. */
export function masBarata(p: Partida): { aqui: number; luego: number } {
  return { aqui: Math.min(Infinity, ...quedan(p).map((i) => precioDe(p, i))), luego: barata(estanteDe(p.semilla, p.tanda + 1, p.desbloqueados)) };
}
/** No llega ni para la más barata, tampoco cambiando de tanda. */
export function arruinada(p: Partida): boolean {
  if (p.mesa) return false;
  const { aqui, luego } = masBarata(p);
  return p.dinero < Math.min(aqui, luego);
}

export const piedraEnMesa = (p: Partida): Piedra | null => (p.mesa ? estanteAhora(p)[p.mesa.hueco]! : null);

export function comprar(p: Partida, hueco: number): Partida {
  if (p.mesa || !estanteAhora(p)[hueco] || p.compradas.includes(hueco)) return p;
  const precio = precioDe(p, hueco); if (precio > p.dinero) return p;
  return { ...p, dinero: p.dinero - precio, compradas: [...p.compradas, hueco], mesa: { hueco, golpes: [], precio } };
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
  const { espera: _, ...mesa } = p.mesa; return { partida: { ...p, mesa: { ...mesa, golpes: estado.golpes } }, estado };
}
/** Ha pasado tiempo sin golpear: tantos latidos desde el último golpe. Si se acaba la mecha, se pierde como con un golpe. */
export function esperarEnMesa(p: Partida, latidos: number): Partida {
  const piedra = piedraEnMesa(p); if (!p.mesa?.golpes.length || !piedra) return p;
  const { rota } = pasar(piedra, repetir(piedra, p.mesa.golpes, p.mejoras), latidos);
  return rota ? recoger(p, p.dinero, { ...p.cuenta, rotas: p.cuenta.rotas + 1 }) : { ...p, mesa: { ...p.mesa, espera: latidos } };
}

export function vender(p: Partida): Partida {
  const x = enMesa(p), c = p.cuenta;
  if (!x?.valor) return p;
  const { piedra, estado: e, valor } = x;
  return recoger(p, p.dinero + valor, {
    ...c, abiertas: c.abiertas + (e.abierta ? 1 : 0), vendidas: c.vendidas + (e.abierta ? 0 : 1),
    ...(valor > c.mejor ? { mejor: valor, mejorPiedra: e.abierta ? piedra.semilla : null } : {}),
  });
}

/** Cómo está la piedra de la mesa y lo que darían por ella ahora mismo. */
export function enMesa(p: Partida): { piedra: Piedra; estado: Estado; valor: number } | null {
  const piedra = piedraEnMesa(p); if (!p.mesa || !piedra) return null;
  const estado = pasar(piedra, repetir(piedra, p.mesa.golpes, p.mejoras), p.mesa.espera ?? 0);
  return { piedra, estado, valor: valorDe(piedra, estado) };
}
/** La piedra se va al museo: no se cobra nada. Solo después del primer golpe, igual que venderla. */
export function guardar(p: Partida): Partida {
  return enMesa(p)?.valor ? recoger(p, p.dinero, { ...p.cuenta, guardadas: p.cuenta.guardadas + 1 }) : p;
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
function ponerAlDia(g: Partida, desbloqueados: number): Partida {
  // Desde la 0.7.2 solo han cambiado los temperamentos y las mutaciones: los precios son los mismos.
  if (MISMOS_PRECIOS.includes(g.version)) return { ...g, version: VERSION_JUEGO, desbloqueados, mesa: null, compradas: g.mesa ? g.compradas.filter((i) => i !== g.mesa!.hueco) : g.compradas, dinero: g.dinero + (g.mesa?.precio ?? 0), cuenta: { ...g.cuenta, mejorPiedra: null } };
  // Hasta la 0.3 no se apuntaba el precio: entonces todas eran de la cantera. Luego hubo cinco minas.
  const cinco = CON_CINCO.test(g.version), antes = (tanda: number): Piedra[] => estanteDe(g.semilla, tanda).map((p) => crearPiedra(p.semilla, cinco ? {} : { mina: 'cantera' }, tanda, { ...TODO, minas: CINCO_MINAS }));
  const m = g.mesa, viejas = antes(g.tanda), compradas = m ? g.compradas.filter((i) => i !== m.hueco) : g.compradas;
  const p: Partida = { ...g, version: VERSION_JUEGO, desbloqueados, mesa: null, compradas, dinero: g.dinero + (m ? (m.precio ?? viejas[m.hueco]!.precio) : 0), cuenta: { ...g.cuenta, mejorPiedra: null } };
  const { aqui, luego } = masBarata(p), hoy = Math.min(aqui, luego), ayer = Math.min(barata(quedan(p).map((i) => viejas[i]!)), barata(antes(g.tanda + 1)));
  return p.dinero < hoy && p.dinero >= ayer ? { ...p, dinero: hoy } : p;
}

const MISMOS_PRECIOS: readonly string[] = ['0.7.2', '0.7.3', '0.7.4'];
const CON_CINCO = /^0\.([456]\.|7\.1$)/;
/** Versiones con las mismas piedras y las mismas reglas que esta: su partida sigue tal cual, con la piedra que estuviera en la mesa. */
const MISMAS_PIEDRAS: readonly string[] = [VERSION_JUEGO];

/** Lee una partida guardada. Si algo no cuadra devuelve null, y se empieza otra. `desbloqueados`: los minerales del museo, por si viene de una versión que no los tenía. */
export function leerPartida(texto: string | null, desbloqueados = 0): Partida | null {
  try {
    const leida = JSON.parse(texto ?? 'null') as Partida | null;
    if (!leida?.cuenta) return null;
    // Hasta la 0.4 no se guardaban piezas ni había rebajas.
    const g: Partida = { ...leida, rebaja: leida.rebaja ?? null, desbloqueados: leida.desbloqueados ?? desbloqueados, cuenta: { ...leida.cuenta, guardadas: leida.cuenta.guardadas ?? 0 } };
    if ( typeof g.version !== 'string' || !entero(g.semilla) || !entero(g.dinero) || !entero(g.tanda, 1) || g.tanda > 500) return null;
    if (!Array.isArray(g.compradas) || new Set(g.compradas).size !== g.compradas.length || !g.compradas.every((i) => entero(i) && i < PARTIDA.piedrasPorTanda)) return null;
    if (!g.mejoras || !MEJORAS.every((m) => entero(g.mejoras[m]))) return null;
    if (!entero(g.desbloqueados) || g.desbloqueados > MINERALES.length - LIBRES) return null;
    const c = g.cuenta, r = g.rebaja;
    if (r && (!Array.isArray(r.huecos) || !r.huecos.every((i) => entero(i)) || !entero(r.pct) || r.pct > 95)) return null;
    if (![c.abiertas, c.vendidas, c.rotas, c.guardadas, c.tope, c.mejor].every((x) => entero(x)) || !(c.mejorPiedra === null || entero(c.mejorPiedra))) return null;
    const m = g.mesa;
    if (m && (!entero(m.hueco) || !g.compradas.includes(m.hueco) || !Array.isArray(m.golpes) || !m.golpes.every((x) => entero(x.zona) && x.zona < 162 && entero(x.fuerza, 1) && x.fuerza <= 5 && (x.espera === undefined || entero(x.espera))) || !(m.espera === undefined || entero(m.espera)))) return null;
    if (!MISMAS_PIEDRAS.includes(g.version)) return ponerAlDia(g, desbloqueados);
    if (m && !entero(m.precio, 1)) return null;
    if (m && enMesa(g)!.estado.rota) return null;
    if (!m && g.compradas.length >= PARTIDA.piedrasPorTanda) return null;
    return { ...g, version: VERSION_JUEGO, mesa: m ?? null };
  } catch { return null; }
}
