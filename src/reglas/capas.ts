// Lo raro que trae una piedra y en qué momento se deja ver.
import { CAPAS_RARAS } from '../config.ts';
import { mutacion } from '../datos/inventos.ts';
import { CAPAS, type Capa, type Mutacion, RAREZAS } from '../datos/mutaciones.ts';
import { type Estado, cimaDe } from './golpe.ts';
import type { Piedra } from './piedra.ts';

export const mutacionDe = (p: Piedra, c: Capa): Mutacion => mutacion(c, p[c]);
export const rarezaDe = (m: Mutacion): number => RAREZAS.indexOf(m.rareza);

/** Si esa capa trae algo y ya ha asomado. */
export function asomada(p: Piedra, e: Estado, c: Capa): boolean {
  if (p[c] === 'normal' || e.golpes.length < CAPAS_RARAS.golpe) return false;
  return e.abierta || cimaDe(p, e) * 100 >= p.asoma[c];
}
/** Las mutaciones que ya se han visto, de la más rara a la menos. */
export const vistasDe = (p: Piedra, e: Estado): Mutacion[] => ordenar(CAPAS.filter((c) => asomada(p, e, c)).map((c) => mutacionDe(p, c)));
/** Todo lo que lleva la piedra, se haya visto o no. */
export const todasDe = (p: Piedra): Mutacion[] => ordenar(CAPAS.map((c) => mutacionDe(p, c)).filter((m) => m.rareza !== 'normal'));
const ordenar = (l: Mutacion[]): Mutacion[] => l.sort((a, b) => rarezaDe(b) - rarezaDe(a));
