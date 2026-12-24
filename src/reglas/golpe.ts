// Qué pasa al golpear. Sin dados: solo cuentan la zona, la fuerza y lo anterior.
import { REGLAS } from '../config.ts';
import { type Piedra, debilidad } from './piedra.ts';
import { VECINAS } from './zonas.ts';

export type Fuerza = 1 | 2 | 3 | 4 | 5;
export interface Golpe { zona: number; fuerza: Fuerza }

export interface Estado {
  readonly dano: number;
  readonly golpes: readonly Golpe[];
  /** Zonas que ya tienen grieta. */
  readonly agrietadas: readonly number[];
  readonly abierta: boolean;
}

export interface Resultado {
  estado: Estado;
  /** 0 = zona sana, 2 = en plena veta. */
  veta: 0 | 1 | 2;
  /** Parte de la piedra que ha cedido con este golpe, de 0 a 1. */
  avance: number;
  /** Lo cerca que está de abrirse, de 0 a 1. Se expresa, nunca se enseña. */
  progreso: number;
}

export const ESTADO_INICIAL: Estado = { dano: 0, golpes: [], agrietadas: [], abierta: false };

export function progresoDe(p: Piedra, e: Estado): number {
  if (e.abierta) return 1;
  const n = e.golpes.length / REGLAS.golpesMax;
  return Math.min(1, Math.max(e.dano / p.dureza, n * n));
}

export function golpear(p: Piedra, e: Estado, g: Golpe): Resultado {
  if (e.abierta) return { estado: e, veta: 0, avance: 0, progreso: 1 };
  const antes = progresoDe(p, e);
  const veta = debilidad(p, g.zona);
  const cerca = e.agrietadas.includes(g.zona) || VECINAS[g.zona]!.some((z) => e.agrietadas.includes(z));
  const base = REGLAS.potencia[g.fuerza - 1]! * REGLAS.porZona[veta]!;
  const extra = 100 + (cerca ? REGLAS.bonoGrieta : 0) + e.golpes.length * REGLAS.cansancio;
  const n = e.golpes.length + 1;
  let dano = e.dano + Math.round((base * extra) / 10000);
  const tope = REGLAS.topePorGolpe[n - 1];
  if (tope !== undefined) dano = Math.min(dano, Math.floor((p.dureza * tope) / 100));
  const abierta = (n >= REGLAS.golpesMin && dano >= p.dureza) || n >= REGLAS.golpesMax;

  // La grieta alcanza más zonas cuanto más fuerte es el golpe.
  const agrietadas = new Set(e.agrietadas);
  agrietadas.add(g.zona);
  if (g.fuerza >= 3 || veta === 2) for (const z of VECINAS[g.zona]!) if (debilidad(p, z) > 0) agrietadas.add(z);

  const estado: Estado = { dano, golpes: [...e.golpes, g], agrietadas: [...agrietadas], abierta };
  const progreso = progresoDe(p, estado);
  return { estado, veta, avance: progreso - antes, progreso };
}

/** Repite una lista de golpes desde cero. */
export function repetir(p: Piedra, golpes: readonly Golpe[]): Estado {
  return golpes.reduce((e, g) => golpear(p, e, g).estado, ESTADO_INICIAL);
}
