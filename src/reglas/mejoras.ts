// Las tres herramientas que se compran durante la partida y se pierden con la ruina.
import { PARTIDA } from '../config.ts';

export type Mejora = 'martillo' | 'pulso' | 'oido';
export type Mejoras = Readonly<Record<Mejora, number>>;
export const MEJORAS: readonly Mejora[] = ['martillo', 'pulso', 'oido'];
export const SIN_MEJORAS: Mejoras = { martillo: 0, pulso: 0, oido: 0 };

/** Lo que da una mejora en ese nivel (%). Cada nivel añade menos que el anterior y nunca se llega al tope. */
export function efecto(cual: Mejora, nivel: number): number {
  const { tope, mitad } = PARTIDA.mejoras[cual];
  return (tope * nivel) / (nivel + mitad);
}
