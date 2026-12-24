// Cómo se puede exponer una pieza. Añadir una opción es añadir una línea (y su código, al final de TABLAS).
import type { Ambiente } from './minas.ts';

export interface Pedestal { id: string; nombre: string; /** Color para elegirlo. */ muestra: string }
export const PEDESTALES: Pedestal[] = [
  { id: 'nogal', nombre: 'Nogal', muestra: '#6b4429' },
  { id: 'marmol', nombre: 'Mármol', muestra: '#e6e1da' },
  { id: 'basalto', nombre: 'Basalto', muestra: '#3a3b42' },
  { id: 'laton', nombre: 'Latón', muestra: '#c9973f' },
  { id: 'roca', nombre: 'Roca viva', muestra: '#8d7a68' },
];

/** Telón del fondo: del centro al borde, si cae en pliegues y si tiene grano. */
export interface Fondo { id: string; nombre: string; centro: string; borde: string; pliegues: number; grano: number }
export const FONDOS: Fondo[] = [
  // El de su mina, o el cielo de su mutación si es de las que lo traen.
  { id: 'propio', nombre: 'El suyo', centro: '', borde: '', pliegues: 0, grano: 0 },
  { id: 'terciopelo', nombre: 'Terciopelo', centro: '#7a1626', borde: '#16040a', pliegues: 1, grano: 0 },
  { id: 'medianoche', nombre: 'Medianoche', centro: '#24407a', borde: '#050914', pliegues: 0, grano: 0.4 },
  { id: 'esmeralda', nombre: 'Esmeralda', centro: '#1c5b49', borde: '#03110d', pliegues: 1, grano: 0 },
  { id: 'arena', nombre: 'Arena', centro: '#c9ab84', borde: '#4a3828', pliegues: 0, grano: 1 },
  { id: 'ceniza', nombre: 'Ceniza', centro: '#7c8088', borde: '#1b1d22', pliegues: 0, grano: 0.7 },
];

/** Los focos. `propia` es la luz que sale de la piedra y `sala`, la que llega de todas partes. */
export interface Luz { id: string; nombre: string; muestra: string; luz: Pick<Ambiente, 'principal' | 'fuerza' | 'contra' | 'fuerzaContra' | 'cielo' | 'suelo'>; propia: number; sala: number }
export const LUCES: Luz[] = [
  { id: 'sala', nombre: 'De sala', muestra: '#ffe6cb', luz: { principal: '#ffe6cb', fuerza: 2.5, contra: '#cfdcff', fuerzaContra: 3.2, cielo: '#9aa6c0', suelo: '#3a2a1e' }, propia: 1, sala: 0.8 },
  { id: 'atardecer', nombre: 'Atardecer', muestra: '#ff9a4a', luz: { principal: '#ff9d52', fuerza: 3.1, contra: '#ff6a5a', fuerzaContra: 2.6, cielo: '#7a5a78', suelo: '#40200f' }, propia: 0.9, sala: 0.55 },
  { id: 'luna', nombre: 'De luna', muestra: '#9fc0ff', luz: { principal: '#8fb2ff', fuerza: 1.5, contra: '#d8e6ff', fuerzaContra: 4.2, cielo: '#4a5f94', suelo: '#0c1020' }, propia: 1.1, sala: 0.5 },
  { id: 'dentro', nombre: 'Desde dentro', muestra: '#b98cff', luz: { principal: '#ffe0c0', fuerza: 0.35, contra: '#b8c8ff', fuerzaContra: 1.1, cielo: '#39404e', suelo: '#0c0a0a' }, propia: 2.3, sala: 0.22 },
  { id: 'teatro', nombre: 'De teatro', muestra: '#ff5fa8', luz: { principal: '#ff7ab0', fuerza: 2.2, contra: '#4fd0ff', fuerzaContra: 4.6, cielo: '#3c2c5c', suelo: '#160a1c' }, propia: 1, sala: 0.45 },
];

export const pedestalDe = (id: string): Pedestal => PEDESTALES.find((x) => x.id === id) ?? PEDESTALES[0]!;
export const fondoDe = (id: string): Fondo => FONDOS.find((x) => x.id === id) ?? FONDOS[0]!;
export const luzDe = (id: string): Luz => LUCES.find((x) => x.id === id) ?? LUCES[0]!;
