// Lo que la piedra deja ver. Dos avisos distintos: la luz (se abre) y la queja (se rompe).
import { type Estado, progresoDe, sufridoDe, temperamentoDe } from './golpe.ts';
import type { Piedra } from './piedra.ts';

export interface Avisos {
  /** Luz por las grietas, de 0 a 1. */
  luz: number;
  /** Polvo, lascas, temblor y crujidos, de 0 a 1. Cada temperamento la cuenta a su manera. */
  queja: number;
}

export function avisosDe(p: Piedra, e: Estado): Avisos {
  if (!e.golpes.length) return { luz: 0, queja: 0 };
  const { suelo, media, tope } = temperamentoDe(p).queja, s = sufridoDe(p, e);
  const queja = s < 0.5 ? suelo + (media - suelo) * s * 2 : media + (tope - media) * (s - 0.5) * 2;
  return { luz: progresoDe(p, e), queja };
}
