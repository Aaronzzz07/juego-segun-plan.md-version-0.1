// Cómo cambia cada mutación lo que hay dentro: colores, cristales y lo que flota en el hueco.
// Añadir un interior nuevo es añadir una entrada.
import * as THREE from 'three';
import { esInventada } from '../datos/inventos.ts';
import { MINERALES, type Habito, type Mineral, type Paleta } from '../datos/minerales.ts';
import { minaDe } from '../datos/minas.ts';
import { Azar, type Vec3 } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import type { ColoresCristal } from './cristales.ts';
import type { Miniatura } from './figuras.ts';
import { INTERIORES_MAS } from './interiores-mas.ts';
import type { Liquidos } from './liquido.ts';
import type { Receta } from './volumen.ts';

type Trio = [THREE.Color, THREE.Color, THREE.Color];
export type PiezaDentro = Miniatura | Liquidos | 'pompas' | 'flor' | 'geoda' | 'espejo';
export interface Dentro {
  cristal: ColoresCristal; luz: THREE.Color; luz2: THREE.Color;
  habito: Habito; talla: number; cuantos: number;
  /** Agujas finas además de los cristales. */
  agujas: { base: THREE.Color; punta: THREE.Color; cuantas: number } | null;
  /** Lo oscura que queda la pared del hueco (0 a 1) y lo que brillan los cristales. */
  negro: number; brillo: number;
  flota: { receta: Receta | 'galaxia' | 'pompas'; colores: Trio }[];
  /** Hacia dónde cambian de color los cristales mezclados. */
  eje: Vec3;
  /** Piezas de más, montadas en el hueco. `lado`: 1 si va solo en la mitad que queda delante y -1 si va en la otra. */
  piezas: { cual: PiezaDentro; colores: Trio; lado?: 1 | -1 }[];
  /** Cristalitos espolvoreados por encima de los primeros. */
  otros: { habito: Habito; talla: number; semilla: number; cristal: ColoresCristal }[];
  /** Los cristales de una zona, de otro color. */
  tercero?: { entre: (q: Vec3) => boolean; cristal: ColoresCristal };
  /** Colores del ágata, cuántas bandas tiene y de qué son sus vetas, si no son los de siempre. */
  bandas?: THREE.Color[]; rayas?: number; filon?: THREE.Color;
  /** Cuántos cristales caben, si no es lo propio del mineral, y si son todos parecidos. */
  densidad?: number; pareja?: boolean;
  /** Los dos colores van salteados: la pared se queda con el suyo. */
  sinMezcla?: boolean;
}

const col = (h: string): THREE.Color => new THREE.Color(h);
const mezcla = (a: THREE.Color, b: THREE.Color, k: number): THREE.Color => a.clone().lerp(b, k);

const TENUES = new Set(['niebla', 'burbujas', 'azucar']);
/** Los de siempre: si la lista creciera, cambiarían las piedras bicolores que ya están en un museo. */
const DE_BICOLOR = MINERALES.slice(0, 8);
/** El color más distinto posible entre los demás minerales. */
function contraria(p: Piedra, luz: THREE.Color): Paleta {
  const a = new Azar(p.semilla, 'bicolor'), h = { h: 0, s: 0, l: 0 }, tono = (c: THREE.Color): number => c.getHSL(h).h, mio = tono(luz);
  const lejos = (x: Paleta): number => { const d = Math.abs(tono(col(x.luz)) - mio); return Math.min(d, 1 - d); };
  return Array.from({ length: 7 }, () => a.elegir(a.elegir(DE_BICOLOR.filter((m) => m.id !== p.mineral)).paletas)).sort((x, y) => lejos(y) - lejos(x))[0]!;
}

export function interiorDe(p: Piedra, mineral: Mineral, paleta: Paleta, eje: Vec3, ancho: number, interior: string, mi: Trio, anomalia: string, ma: Trio, grueso: number): Dentro {
  const luz = col(paleta.luz);
  const d: Dentro = {
    luz, luz2: mezcla(luz, col(paleta.punta), 0.25), habito: mineral.habito, talla: mineral.talla * grueso, cuantos: grueso > 1 ? 0.62 : 1, agujas: null, negro: 0, brillo: 1, flota: [], eje, piezas: [], otros: [],
    cristal: { base: col(paleta.base), punta: col(paleta.punta), luz, densidad: mineral.intensidad, lechoso: mineral.lechoso ?? (mineral.habito === 'laminas' || mineral.id === 'calcita' ? 1.1 : 0.55), metal: mineral.metal ?? 0 },
  };
  const c = d.cristal, sitio = (q: Vec3): number => Math.min(1, Math.max(0, (q[0] * eje[0] + q[1] * eje[1] + q[2] * eje[2]) / ancho / 2 + 0.5));
  if (interior === 'bicolor') {
    const o = contraria(p, luz);
    d.luz2 = col(o.luz); c.mezcla = 1; c.tono = (q) => (sitio(q) > 0.5 ? 1 : 0); c.base2 = col(o.base); c.punta2 = col(o.punta); c.luz2 = col(o.luz);
  } else if (interior === 'arcoiris') {
    d.luz = col('#fff0e2'); d.luz2 = mi[1]; c.mezcla = 2; c.tono = sitio; c.densidad = Math.max(1, c.densidad); d.brillo = 1.15;
  } else if (interior === 'niebla') {
    d.luz = mezcla(luz, mi[2], 0.45); d.flota.push({ receta: 'niebla', colores: [mezcla(mi[0], luz, 0.25), mezcla(mi[1], luz, 0.35), luz] });
  } else if (interior === 'burbujas') {
    d.luz = mezcla(luz, mi[2], 0.3); d.luz2 = mi[0]; d.flota.push({ receta: 'pompas', colores: mi });
  } else if (interior === 'agujas') {
    d.luz = mezcla(luz, mi[2], 0.65); d.luz2 = mi[0]; d.agujas = { base: mi[1], punta: mi[0], cuantas: 1 }; d.cuantos *= 0.4; d.talla *= 0.72;
  } else if (interior === 'galaxia') {
    d.luz = mezcla(mi[0], mi[2], 0.15); d.luz2 = mi[1]; d.talla *= 0.55; d.cuantos = 0.8; d.negro = 1; d.brillo = 0.3; d.flota.push({ receta: 'galaxia', colores: mi });
    Object.assign(c, { base: mezcla(mi[0], col('#1a1438'), 0.45), punta: mezcla(mi[1], col('#0d0a24'), 0.35), densidad: 0.9, lechoso: 0.2, metal: 0 });
  } else if (interior === 'aurora') {
    d.luz = mi[2]; d.luz2 = mi[1]; d.talla *= 0.62; d.cuantos = 0.85; d.negro = 0.8; d.brillo = 0.42; d.flota.push({ receta: 'aurora', colores: mi });
    Object.assign(c, { base: mezcla(mi[0], col('#0c2230'), 0.55), punta: mezcla(mi[1], col('#0a0f2c'), 0.5), densidad: 0.9, lechoso: 0.25, metal: 0 });
  } else if (interior === 'sol') {
    d.luz = mi[2]; d.luz2 = mi[1]; d.talla *= 0.7; d.cuantos = 0.85; d.negro = 0.35; d.brillo = 1.25; d.flota.push({ receta: 'sol', colores: mi });
    Object.assign(c, { base: mezcla(c.base, mi[0], 0.55), punta: mezcla(c.punta, mi[1], 0.45), lechoso: 0.4 });
  }
  INTERIORES_MAS[interior]?.({ d, mi, p, luz, sitio, a: new Azar(p.semilla, 'interior') });
  // En las inventadas el color es parte del nombre: si con ese efecto se ve poco, también se tiñen los cristales.
  if (esInventada(p.interior) && TENUES.has(interior)) { Object.assign(c, { base: mezcla(c.base, mezcla(mi[0], col('#ffffff'), 0.3), 0.85), punta: mezcla(c.punta, mi[0], 0.9), metal: 0 }); d.luz = mezcla(luz, mi[2], 0.8); d.luz2 = mi[0].clone(); for (const x of d.flota) x.colores = [mi[0], mezcla(mi[1], mi[0], 0.5), mi[2]]; }
  if (interior === 'ninguno' && minaDe(p.mina).colores) {
    // Tsumeb: dos minerales revueltos, cada cristal de uno.
    const o = contraria(p, luz); d.luz2 = col(o.luz); c.mezcla = 1; c.tono = (q) => (Math.sin(q[0] * 9.1 + q[1] * 5.3) + Math.sin(q[1] * 8.7 - q[2] * 6.1 + p.semilla % 7) > 0 ? 1 : 0); c.base2 = col(o.base); c.punta2 = col(o.punta); c.luz2 = col(o.luz);
  }
  if (anomalia === 'tibia') { d.luz = mezcla(d.luz, ma[0], 0.4); d.brillo *= 1.1; }
  if (anomalia === 'fluorescente') {
    d.luz = ma[0].clone(); d.luz2 = ma[1].clone(); d.brillo *= 1.5;
    if (!c.mezcla) Object.assign(c, { base: mezcla(ma[0], col('#ffffff'), 0.25), punta: ma[1].clone(), lechoso: 0.15, metal: 0 });
  }
  if (anomalia === 'tormenta') { d.luz = mezcla(d.luz, ma[2], 0.5); d.flota.push({ receta: 'tormenta', colores: ma }); d.negro = Math.max(d.negro, 0.5); d.brillo *= 0.65; }
  if (anomalia === 'latido') { d.luz = mezcla(d.luz, ma[0], 0.6); d.luz2 = ma[2].clone(); }
  if (anomalia === 'agujero') { d.luz = mezcla(d.luz, ma[0], 0.75); d.luz2 = ma[1].clone(); d.negro = 1; d.brillo *= 0.42; d.talla *= 0.7; d.flota.push({ receta: 'agujero', colores: ma }); }
  c.luz = d.luz.clone();
  return d;
}
