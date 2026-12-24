// Jugadores simulados: sirven para ajustar la dificultad sin tener que abrir miles de piedras a mano.
import { avisosDe } from '../src/reglas/avisos.ts';
import { Azar } from '../src/reglas/azar.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, type Golpe, comoEsta, dondeCae, golpear, ladoDe, temperamentoDe, terminada } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS, MEJORAS, type Mejoras } from '../src/reglas/mejoras.ts';
import { type Partida, arruinada, comprar, costeMejora, estanteAhora, golpeEnMesa, mejorar, nuevaPartida, pasarTanda, pegaMejora, precioDe, quedan, vender } from '../src/reglas/partida.ts';
import type { Ventaja } from '../src/reglas/museo.ts';
import { type Piedra, crearPiedra, debilidad } from '../src/reglas/piedra.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { ZONAS } from '../src/reglas/zonas.ts';

export interface Jugador {
  /** De cada 1000 golpes, cuántos caen en plena veta y cuántos cerca. */
  veta: number; cerca: number;
  /** Fuerza según crea estar en la veta o no. */
  enVeta: Fuerza; fuera: Fuerza; primero: Fuerza;
  /** De cada 1000, cuántas veces repite punto sin querer. */
  repite: number;
  /** De cada 1000 piedras, en cuántas se da cuenta de su carácter y juega como pide. */
  sabe: number;
  /** Latidos que tarda en decidir cada golpe (cada uno, medio segundo). */
  piensa: number;
  /** Cuándo vende, mirando solo lo que se ve. */
  vende: (luz: number, queja: number, golpes: number) => boolean;
}
const nunca = (): boolean => false;
export const ATENTO: Jugador = { veta: 620, cerca: 230, enVeta: 4, fuera: 2, primero: 2, repite: 250, sabe: 500, piensa: 7, vende: nunca };
export const EXPERTO: Jugador = { veta: 900, cerca: 80, enVeta: 5, fuera: 1, primero: 1, repite: 60, sabe: 900, piensa: 4, vende: nunca };
export const CIEGO: Jugador = { veta: 0, cerca: 0, enVeta: 3, fuera: 3, primero: 3, repite: 0, sabe: 0, piensa: 4, vende: nunca };

type Zonas = [number[], number[], number[]];
const zonasDe = (p: Piedra): Zonas => { const por: Zonas = [[], [], []]; ZONAS.forEach((_, i) => por[debilidad(p, i)].push(i)); return por; };

/** Dónde y con qué fuerza da el siguiente golpe, y cuánto tarda si a la piedra le importa. */
function apunta(p: Piedra, por: Zonas, e: Estado, j: Jugador, a: Azar, sabe: boolean): Golpe {
  let zona = a.entero(ZONAS.length), fuerza = j.primero;
  const t = temperamentoDe(p, e), propio = !!(t.reloj || t.corazones || t.duerme || t.rencor), cae = sabe && e.golpes.length > 0;
  if (e.vueltas) por = zonasDe(comoEsta(p, e));
  if (e.golpes.length && j.veta !== 0) {
    const u = a.entero(1000), k = u < j.veta ? 2 : u < j.veta + j.cerca ? 1 : 0, usadas = e.golpes.map((g) => g.zona);
    // De los dos corazones, sigue con el que lleva más abierto.
    const suyas = t.corazones && cae ? (z: number): boolean => ladoDe(p, z) === (e.lados![0] >= e.lados![1] ? 0 : 1) : (): boolean => true;
    const libres = por[k].filter((z) => !usadas.includes(z) && suyas(z)), lista = libres.length ? libres : por[k];
    zona = a.elegir(lista.length ? lista : por[1]);
    // Nota si está cerca; de lejos no distingue bien.
    fuerza = k > 0 ? j.enVeta : a.suerte(400) ? j.enVeta : j.fuera;
    if (a.suerte(j.repite)) zona = usadas.at(-1)!;
    if (cae && (t.rencor || (t.duerme && e.sueno !== -1))) fuerza = Math.min(3, fuerza) as Fuerza;
  }
  const g = { zona: dondeCae(p, e, zona), fuerza }; if (!propio || !t.reloj || !e.golpes.length) return g;
  // Quien conoce a la viva le da tiempo a curarse cuando ha sufrido, y si no, se da prisa.
  return { ...g, espera: t.reloj === 'cura' && cae ? ((e.ultimo?.castigo ?? 0) > p.aguante * 0.14 ? 13 : 3) : cae ? Math.ceil(j.piensa / 2) : j.piensa };
}

export function jugar(p: Piedra, j: Jugador, a: Azar, mirar?: (e: Estado) => void, m: Mejoras = SIN_MEJORAS): { e: Estado; vendida: boolean; valor: number } {
  const por = zonasDe(p), sabe = a.suerte(j.sabe);
  let e = ESTADO_INICIAL;
  for (;;) {
    e = golpear(p, e, apunta(p, por, e, j, a, sabe), m).estado;
    if (terminada(e)) return { e, vendida: false, valor: valorDe(p, e) };
    mirar?.(e);
    const v = avisosDe(p, e, m);
    if (j.vende(v.luz, v.queja, e.golpes.length)) return { e, vendida: true, valor: valorDe(p, e) };
  }
}

export interface Resumen { abiertas: number; castigo: number; fisura: number; vendidas: number; golpes: number; valor: number }
/** Reparto de finales en tanto por ciento, y lo que se cobra de media respecto al precio sin mutaciones. */
export function resumen(j: Jugador, n: number, fijos: Parameters<typeof crearPiedra>[1] = {}, desde = 0): Resumen {
  const r: Resumen = { abiertas: 0, castigo: 0, fisura: 0, vendidas: 0, golpes: 0, valor: 0 };
  for (let s = desde; s < desde + n; s++) {
    const p = crearPiedra(s, fijos), { e, vendida, valor } = jugar(p, j, new Azar(s, 'jugador'));
    if (vendida) r.vendidas++; else if (e.abierta) r.abiertas++; else if (e.rota === 'fisura') r.fisura++; else r.castigo++;
    r.golpes += e.golpes.length; r.valor += valor;
  }
  for (const k of ['abiertas', 'castigo', 'fisura', 'vendidas'] as const) r[k] = Math.round((r[k] / n) * 1000) / 10;
  r.golpes = Math.round((r.golpes / n) * 10) / 10; r.valor = Math.round(r.valor / n);
  return r;
}

/**
 * Un jugador con experiencia: tras muchas piedras sabe, mirando solo la luz y la queja, si compensa seguir.
 * Aprende de unas semillas distintas de las que luego juega.
 */
export function conExperiencia(j: Jugador, n: number, fijos: Parameters<typeof crearPiedra>[1] = {}, tanda = 1, m: Mejoras = SIN_MEJORAS): Jugador {
  const casilla = (l: number, q: number, g: number): number => Math.min(7, Math.floor(l * 8)) * 100 + Math.min(9, Math.floor(q * 10)) * 10 + Math.min(4, g);
  let vende = (_l: number, _q: number, _g: number): boolean => false;
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const suma = new Map<number, [number, number]>(), actual = vende;
    for (let s = 0; s < n; s++) {
      const p = crearPiedra(900000 + s + vuelta * n, fijos, tanda), paso: { c: number; v: number }[] = [];
      let fin = 0;
      const r = jugar(p, { ...j, vende: () => false }, new Azar(s, 'escuela'), (e) => {
        const v = avisosDe(p, e, m), valor = valorDe(p, e);
        paso.push({ c: casilla(v.luz, v.queja, e.golpes.length), v: valor });
        if (!fin && paso.length > 1 && actual(v.luz, v.queja, e.golpes.length)) fin = valor;
      }, m);
      paso.forEach((x) => { const t = suma.get(x.c) ?? [0, 0]; t[0] += (fin || r.valor) / x.v; t[1]++; suma.set(x.c, t); });
    }
    vende = (l, q, g) => { const t = suma.get(casilla(l, q, g)); return t !== undefined && t[1] >= 8 && t[0] / t[1] < 1; };
  }
  return { ...j, vende };
}

// ───────────── partidas enteras ─────────────
/** Un jugador para cada tanda: conforme avanza, aprende a leer piedras más frágiles con mejores herramientas. */
export type Carrera = (tanda: number) => Jugador;
export const siempreIgual = (j: Jugador): Carrera => () => j;
export function aprende(j: Jugador, n = 1200): Carrera {
  const cursos = [1, 4, 8, 13].map((t) => conExperiencia(j, n, {}, t, { martillo: t - 1, pulso: t - 1, oido: t - 1 }));
  return (t) => cursos[t < 3 ? 0 : t < 6 ? 1 : t < 11 ? 2 : 3]!;
}
export interface Costumbres {
  /** Como mucho gasta en una piedra uno de cada tantos: 3 = un tercio de lo que tiene. */
  prudencia: number;
  /** Compra una mejora si después le quedan al menos tantas piedras medianas. 0 = nunca compra. */
  reserva: number;
  /** Pasa de tanda si puede pagar tantas medianas. 0 = nunca. */
  impaciencia?: number;
}
export interface Final { tanda: number; piedras: number; partida: Partida }

/** Juega una partida entera hasta la ruina, con las mismas funciones que usa el juego. */
export function partidaEntera(c: Carrera, semilla: number, h: Costumbres, limite = 60, ventaja: Ventaja = 'dinero', nivel = 0, desbloqueados?: number): Final {
  const a = new Azar(semilla, 'partida-entera');
  let p = nuevaPartida(a.entero32(), ventaja, nivel, desbloqueados), piedras = 0;
  while (!arruinada(p) && p.tanda < limite) {
    const estante = estanteAhora(p);
    const media = estante.reduce((s, x) => s + x.precio, 0) / estante.length;
    if (h.reserva) for (;;) {
      const m = MEJORAS.filter((x) => !pegaMejora(p, x) && p.dinero - costeMejora(p, x) >= h.reserva * media).sort((x, y) => costeMejora(p, x) - costeMejora(p, y))[0];
      if (!m) break;
      p = mejorar(p, m);
    }
    if (h.impaciencia && p.dinero > h.impaciencia * media) { p = pasarTanda(p); continue; }
    const cuesta = (i: number): number => precioDe(p, i), rebaja = (i: number): number => estante[i]!.precio - cuesta(i);
    // Las rebajadas, primero.
    const puede = quedan(p).filter((i) => cuesta(i) <= p.dinero).sort((x, y) => rebaja(x) - rebaja(y) || cuesta(x) - cuesta(y));
    if (!puede.length) { p = pasarTanda(p); continue; }
    const comodas = puede.filter((i) => cuesta(i) * h.prudencia <= p.dinero), hueco = comodas.at(-1) ?? [...puede].sort((x, y) => cuesta(x) - cuesta(y))[0]!, piedra = estante[hueco]!, tanda = p.tanda;
    p = comprar(p, hueco); piedras++;
    const j = c(tanda), por = zonasDe(piedra), sabe = a.suerte(j.sabe);
    let e = ESTADO_INICIAL;
    for (;;) {
      const r = golpeEnMesa(p, apunta(piedra, por, e, j, a, sabe)); p = r.partida; e = r.estado;
      if (e.rota) break;
      const v = avisosDe(piedra, e, p.mejoras);
      if (e.abierta || j.vende(v.luz, v.queja, e.golpes.length)) { p = vender(p); break; }
    }
  }
  return { tanda: p.tanda, piedras, partida: p };
}
