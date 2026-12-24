// Jugadores simulados: sirven para ajustar la dificultad sin tener que abrir miles de piedras a mano.
import { avisosDe } from '../src/reglas/avisos.ts';
import { Azar } from '../src/reglas/azar.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, golpear, terminada } from '../src/reglas/golpe.ts';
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
  /** Cuándo vende, mirando solo lo que se ve. */
  vende: (luz: number, queja: number, golpes: number) => boolean;
}
const nunca = (): boolean => false;
export const ATENTO: Jugador = { veta: 620, cerca: 230, enVeta: 4, fuera: 2, primero: 2, repite: 250, vende: nunca };
export const EXPERTO: Jugador = { veta: 900, cerca: 80, enVeta: 5, fuera: 1, primero: 1, repite: 60, vende: nunca };
export const CIEGO: Jugador = { veta: 0, cerca: 0, enVeta: 3, fuera: 3, primero: 3, repite: 0, vende: nunca };

export function jugar(p: Piedra, j: Jugador, a: Azar, mirar?: (e: Estado) => void): { e: Estado; vendida: boolean; valor: number } {
  const por: [number[], number[], number[]] = [[], [], []];
  ZONAS.forEach((_, i) => por[debilidad(p, i)].push(i));
  const ciego = j.veta === 0;
  let e = ESTADO_INICIAL;
  for (;;) {
    let zona = a.entero(ZONAS.length), fuerza = j.primero;
    if (e.golpes.length && !ciego) {
      const u = a.entero(1000), k = u < j.veta ? 2 : u < j.veta + j.cerca ? 1 : 0, usadas = e.golpes.map((g) => g.zona);
      const libres = por[k].filter((z) => !usadas.includes(z)), lista = libres.length ? libres : por[k];
      zona = a.elegir(lista.length ? lista : por[1]);
      // Nota si está cerca; de lejos no distingue bien.
      fuerza = k > 0 ? j.enVeta : a.suerte(400) ? j.enVeta : j.fuera;
      if (a.suerte(j.repite)) zona = usadas.at(-1)!;
    }
    e = golpear(p, e, { zona, fuerza }).estado;
    if (terminada(e)) return { e, vendida: false, valor: valorDe(p, e) };
    mirar?.(e);
    const v = avisosDe(p, e);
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
export function conExperiencia(j: Jugador, n: number, fijos: Parameters<typeof crearPiedra>[1] = {}): Jugador {
  const casilla = (l: number, q: number, g: number): number => Math.min(7, Math.floor(l * 8)) * 100 + Math.min(9, Math.floor(q * 10)) * 10 + Math.min(4, g);
  let vende = (_l: number, _q: number, _g: number): boolean => false;
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const suma = new Map<number, [number, number]>(), actual = vende;
    for (let s = 0; s < n; s++) {
      const p = crearPiedra(900000 + s + vuelta * n, fijos), paso: { c: number; v: number }[] = [];
      let fin = 0;
      const r = jugar(p, { ...j, vende: () => false }, new Azar(s, 'escuela'), (e) => {
        const v = avisosDe(p, e), valor = valorDe(p, e);
        paso.push({ c: casilla(v.luz, v.queja, e.golpes.length), v: valor });
        if (!fin && paso.length > 1 && actual(v.luz, v.queja, e.golpes.length)) fin = valor;
      });
      paso.forEach((x) => { const t = suma.get(x.c) ?? [0, 0]; t[0] += (fin || r.valor) / x.v; t[1]++; suma.set(x.c, t); });
    }
    vende = (l, q, g) => { const t = suma.get(casilla(l, q, g)); return t !== undefined && t[1] >= 8 && t[0] / t[1] < 1; };
  }
  return { ...j, vende };
}
