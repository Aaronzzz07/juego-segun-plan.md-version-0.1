// Lo que pagan por la piedra tal como está.
import { VALOR } from '../config.ts';
import { INTERIORES, RECUBRIMIENTOS, buscar } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { TAMANOS } from '../datos/rasgos.ts';
import { type Estado, progresoDe } from './golpe.ts';
import type { Piedra } from './piedra.ts';

export function valorDe(p: Piedra, e: Estado): number {
  if (!e.golpes.length || e.rota) return 0;
  const n = e.golpes.length, precio = VALOR.precio * TAMANOS.find((t) => t.id === p.tamano)!.precio;
  // Sube deprisa al principio y despacio al final: vender a medias siempre tienta.
  const u = progresoDe(p, e);
  const parte = e.abierta ? VALOR.abierta : VALOR.salida + VALOR.porApertura * u * (2 - u) + (VALOR.porGolpes * n) / (n + 4);
  let veces = MINERALES.find((m) => m.id === p.mineral)!.valor * (p.tasacion / 100);
  // Solo cuentan las mutaciones que ya se han visto.
  if (n >= VALOR.recubrimientoVisible) veces *= VALOR.porRareza[buscar(RECUBRIMIENTOS, p.recubrimiento).rareza]!;
  if (e.abierta) veces *= VALOR.porRareza[buscar(INTERIORES, p.interior).rareza]!;
  // Cada golpe suma al menos 1.
  return Math.round((precio * parte * veces) / 100) + n;
}
