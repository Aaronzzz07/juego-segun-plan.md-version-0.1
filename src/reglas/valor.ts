// Lo que pagan por la piedra tal como está.
import { CARACTERES, REGLAS, VALOR } from '../config.ts';
import { MINERALES } from '../datos/minerales.ts';
import { minaDe } from '../datos/minas.ts';
import { vistasDe } from './capas.ts';
import { type Estado, corazonesDe, progresoDe } from './golpe.ts';
import type { Piedra } from './piedra.ts';

export function valorDe(p: Piedra, e: Estado): number {
  if (!e.golpes.length || e.rota) return 0;
  const n = e.golpes.length;
  // Sube deprisa al principio y despacio al final: vender a medias siempre tienta.
  const deParte = (u: number): number => VALOR.salida + VALOR.porApertura * u * (2 - u) + (VALOR.porGolpes * n) / (n + 4);
  let parte = e.abierta ? VALOR.abierta : deParte(progresoDe(p, e));
  if (e.lados) {
    // Dos corazones: pagan por el que más valga tal como está. El precio dice cuál es el bueno.
    const { rico } = corazonesDe(p), vale = (i: number): number => (i === rico ? CARACTERES.corazones.rico : CARACTERES.corazones.pobre) / 100, h = n / REGLAS.golpesMax;
    parte = Math.max(...e.lados.map((x, i) => vale(i) * (x ? deParte(Math.min(1, Math.max(x / p.dureza, h * h))) : 0)), e.abierta ? VALOR.abierta * vale(e.lados[0] >= e.lados[1] ? 0 : 1) : 0);
  }
  let veces = MINERALES.find((m) => m.id === p.mineral)!.valor * (p.tasacion / 100) * (minaDe(p.mina).paga / 100);
  const mina = minaDe(p.mina); if (e.abierta) veces *= (mina.entera / 100) * (p.diamante ? mina.diamante.vale : 1);
  // Solo cuentan las mutaciones que ya se han visto.
  for (const m of vistasDe(p, e)) veces *= VALOR.porRareza[m.rareza]!;
  // Cada golpe suma al menos 1.
  return Math.round((p.precio * parte * veces) / 100) + n;
}
