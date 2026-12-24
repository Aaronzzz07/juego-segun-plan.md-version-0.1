// Lo que la piedra deja ver. Dos avisos distintos: la luz (se abre) y la queja (se rompe).
import { type Estado, progresoDe, sufridoDe, temperamentoDe } from './golpe.ts';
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
  const { suelo, media, tope } = temperamentoDe(p).queja, s = sufridoDe(p, e);
  const propia = s < 0.5 ? suelo + (media - suelo) * s * 2 : media + (tope - media) * (s - 0.5) * 2;
  // Con buen oído, lo que cuenta la piedra se acerca a la verdad.
  return { luz: progresoDe(p, e), queja: propia + ((franca(s) - propia) * efecto('oido', m.oido)) / 100 };
}
