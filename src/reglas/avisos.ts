// Lo que la piedra deja ver. Dos avisos distintos: la luz (se abre) y la queja (se rompe).
import { minaDe } from '../datos/minas.ts';
import { Azar } from './azar.ts';
import { type Estado, cascarasDe, progresoDe, sufridoDe, temperamentoDe } from './golpe.ts';
import { type Mejoras, SIN_MEJORAS, efecto } from './mejoras.ts';
import type { Piedra } from './piedra.ts';

export interface Avisos {
  /** Luz por las grietas, de 0 a 1. */
  luz: number;
  /** Polvo, lascas, temblor y crujidos, de 0 a 1. Cada temperamento la cuenta a su manera. */
  queja: number;
}

/** Una queja sin carácter: dice la verdad, ni exagera ni se calla. */
const franca = (s: number): number => (s < 0.5 ? 0.84 * s : 0.42 + (s - 0.5) * 1.16);

export function avisosDe(p: Piedra, e: Estado, m: Mejoras = SIN_MEJORAS): Avisos {
  if (!e.golpes.length) return { luz: 0, queja: 0 };
  const t = temperamentoDe(p, e), { suelo, media, tope } = t.queja, s = sufridoDe(p, e);
  // Dormida no dice nada. La cebolla solo habla de la cáscara que toca.
  if (t.duerme && e.sueno !== -1 && !e.abierta) return { luz: 0, queja: 0 };
  let a = progresoDe(p, e); if (t.cascaras && !e.abierta) { const n = cascarasDe(p).length; a = Math.min(1, Math.max(0, (e.apertura / p.dureza) * n - (e.capa ?? 0))); }
  let queja = s < 0.5 ? suelo + (media - suelo) * s * 2 : media + (tope - media) * (s - 0.5) * 2;
  // La mentirosa deslumbra al principio y se apaga cuando está a punto.
  let luz = t.miente && !e.abierta ? 0.92 - 0.84 * a : a;
  if (p.confusion && !e.abierta) {
    // Lo raro emborrona los avisos: cada golpe, hacia un lado distinto.
    const bruma = new Azar(p.semilla, `bruma${e.golpes.length}`), k = p.confusion / 100;
    queja += (bruma.fraccion() - queja) * k; luz += (bruma.fraccion() - luz) * k * 0.6;
  }
  const { velo } = minaDe(p.mina); if (!e.abierta) { luz *= velo.luz / 100; queja *= velo.queja / 100; }
  // Con buen oído, o si la mina ayuda, lo que cuenta la piedra se acerca a la verdad.
  const claro = 1 - (1 - efecto('oido', m.oido) / 100) * (1 - minaDe(p.mina).claridad / 100);
  return { luz: luz + (a - luz) * claro, queja: queja + (franca(s) - queja) * claro };
}
