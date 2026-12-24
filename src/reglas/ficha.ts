// Lo que se cuenta de una pieza guardada. De una piedra sin abrir, solo lo que se había visto.
import { minaDe } from '../datos/minas.ts';
import { NOMBRE_RAREZA } from '../datos/mutaciones.ts';
import { FORMAS, TAMANOS } from '../datos/rasgos.ts';
import { rarezaDe } from './capas.ts';
import { esDelDia } from './dia.ts';
import { fechaLarga } from './fechas.ts';
import { caracterDe, nombreDe } from './nombre.ts';
import type { Piedra } from './piedra.ts';
import { type Pieza, piedraDe, rarasDe } from './pieza.ts';

const y = (a: string, b: string): string => `${a} ${/^i|^hi/.test(b) ? 'e' : 'y'} ${b}`;
const mayus = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
/** Lo único que se sabe antes de golpear: «Grande y nudosa». */
export const pintaDe = (p: Pick<Piedra, 'tamano' | 'forma'>): string => mayus(y(TAMANOS.find((t) => t.id === p.tamano)!.nombre, FORMAS.find((f) => f.id === p.forma)!.nombre));

export interface Ficha {
  titulo: string; detalle: string;
  /** De 0 (corriente) a 4 (casi imposible), según lo que se le ha visto. */
  nivel: number; rareza: string;
  mina: string; golpes: number; valor: number; fecha: string;
  /** Fue la piedra del día en su fecha. */
  delDia: boolean;
  /** Vacío si no se llegó a saber. */
  caracter: string;
}
export function fichaDe(x: Pieza): Ficha {
  const p = piedraDe(x), raras = rarasDe(x), nivel = raras[0] ? rarezaDe(raras[0]) : 0, n = x.abierta ? nombreDe(p) : null;
  return {
    titulo: n?.titulo ?? 'Piedra sin abrir', detalle: n?.detalle ?? [pintaDe(p), minaDe(p.mina).de, ...raras.map((m) => m.nombre)].filter(Boolean).join(', '),
    nivel, rareza: NOMBRE_RAREZA[nivel] || (x.abierta ? 'Corriente' : 'Por descubrir'),
    mina: minaDe(p.mina).nombre, golpes: x.golpes.length, valor: x.valor, fecha: fechaLarga(x.fecha), delDia: esDelDia(x), caracter: x.abierta ? caracterDe(p) : '',
  };
}
