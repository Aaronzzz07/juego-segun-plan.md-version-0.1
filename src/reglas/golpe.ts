// Qué pasa al golpear. Sin dados: solo cuentan la zona, la fuerza y lo anterior.
import { REGLAS } from '../config.ts';
import { minaDe } from '../datos/minas.ts';
import { TEMPERAMENTOS, type Temperamento } from '../datos/rasgos.ts';
import { type Mejoras, SIN_MEJORAS, efecto } from './mejoras.ts';
import { Azar } from './azar.ts';
import { type Piedra, debilidad } from './piedra.ts';
import { VECINAS } from './zonas.ts';

export type Fuerza = 1 | 2 | 3 | 4 | 5;
export interface Golpe { zona: number; fuerza: Fuerza }

export interface Estado {
  /** Lo que ha cedido. Al llegar a la dureza, se abre. */
  readonly apertura: number;
  /** Lo que ha sufrido. Al llegar al aguante, se rompe. */
  readonly castigo: number;
  readonly golpes: readonly Golpe[];
  /** Zonas que ya tienen grieta. */
  readonly agrietadas: readonly number[];
  readonly abierta: boolean;
  /** Por qué se ha roto: demasiado castigo o una fisura oculta. */
  readonly rota: false | 'castigo' | 'fisura';
}

export interface Resultado {
  estado: Estado;
  /** 0 = zona sana, 2 = en plena veta. */
  veta: 0 | 1 | 2;
  /** La piedra ha devuelto el golpe: casi no cuenta. */
  rebota: boolean;
  /** Lo cerca que está de abrirse, de 0 a 1. Se expresa, nunca se enseña. */
  progreso: number;
  /** Lo cerca que está de romperse, de 0 a 1. Tampoco se enseña. */
  sufrido: number;
}

export const ESTADO_INICIAL: Estado = { apertura: 0, castigo: 0, golpes: [], agrietadas: [], abierta: false, rota: false };

const suelto = (id: string): Temperamento => TEMPERAMENTOS.find((t) => t.id === id)!;
/** Con dos caracteres, uno manda en cómo se abre y otro en cómo se queja. */
export function temperamentoDe(p: Piedra): Temperamento {
  const t = suelto(p.temperamento); if (!p.segundo) return t;
  const s = suelto(p.segundo), [voz, cuerpo] = t.voz ? [t, s] : [s, t];
  return { ...cuerpo, nombre: `${cuerpo.nombre} y ${voz.nombre.toLowerCase()}`, frase: `${cuerpo.frase}; además, ${voz.frase}`, miente: voz.miente, queja: voz.queja };
}
/** El metal de algunas minas desvía el martillo: la zona en la que cae de verdad. Se decide antes de golpear, así que lo guardado ya es lo que pasó. */
export function dondeCae(p: Piedra, e: Estado, zona: number): number {
  const { desvia } = minaDe(p.mina); if (!desvia) return zona;
  const a = new Azar(p.semilla, `desvío ${e.golpes.length}`); return a.suerte(desvia) ? a.elegir(VECINAS[zona]!) : zona;
}
export const terminada = (e: Estado): boolean => e.abierta || e.rota !== false;

export function progresoDe(p: Piedra, e: Estado): number {
  if (e.abierta) return 1;
  const n = e.golpes.length / REGLAS.golpesMax;
  return Math.min(1, Math.max(e.apertura / p.dureza, n * n));
}
export const sufridoDe = (p: Piedra, e: Estado): number => Math.min(1, e.castigo / p.aguante);

export function golpear(p: Piedra, e: Estado, g: Golpe, m: Mejoras = SIN_MEJORAS): Resultado {
  if (terminada(e)) return { estado: e, veta: 0, rebota: false, progreso: progresoDe(p, e), sufrido: sufridoDe(p, e) };
  const t = temperamentoDe(p), mina = minaDe(p.mina), veta = debilidad(p, g.zona), n = e.golpes.length + 1;
  const flojos = Math.min(t.flojos, mina.flojos), rebota = flojos < 100 && g.fuerza <= 2, cuenta = rebota ? flojos : 100;
  const cerca = e.agrietadas.includes(g.zona) || VECINAS[g.zona]!.some((z) => e.agrietadas.includes(z));

  // Lo que se abre.
  const mano = 100 + efecto('martillo', m.martillo);
  const extra = 100 + (cerca ? REGLAS.bonoGrieta : 0) + e.golpes.length * REGLAS.cansancio;
  const ritmo = t.arranque + (t.remate - t.arranque) * Math.min(1, e.apertura / p.dureza);
  let apertura = e.apertura + Math.max(1, Math.round((REGLAS.potencia[g.fuerza - 1]! * REGLAS.porZona[veta]! * extra * ritmo * mano * cuenta * (mina.empuje[g.fuerza - 1]! / 100)) / 10000000000));
  const tope = REGLAS.topePorGolpe[n - 1];
  if (tope !== undefined) apertura = Math.min(apertura, Math.floor((p.dureza * tope) / 100));

  // Lo que sufre. Repetir en el mismo punto lo machaca. El pulso solo ayuda al fallar la veta.
  const suave = veta === 2 ? 100 : 100 - efecto('pulso', m.pulso);
  const repetidos = e.golpes.filter((x) => x.zona === g.zona).length;
  const seguidos = g.fuerza >= 4 && (e.golpes.at(-1)?.fuerza ?? 0) >= 4 ? mina.seguidos : 0, suyo = ((veta === 2 ? 100 : mina.fallar) / 100) * ((g.fuerza >= 4 ? mina.fuertes : 100) / 100);
  let castigo = e.castigo + REGLAS.fatiga + mina.presion + seguidos + Math.round((REGLAS.dolor[g.fuerza - 1]! * REGLAS.dolorPorZona[veta]! * suyo * (100 + repetidos * REGLAS.machacar) * suave * cuenta) / 100000000);
  if (n === 1) castigo = Math.min(castigo, Math.floor((p.aguante * REGLAS.topePrimerCastigo) / 100));

  // Primero salta la fisura, luego se abre y, si no, puede romperse: en la duda, gana el jugador.
  const fisura = n >= 2 && p.fisura !== null && apertura * 100 >= p.dureza * p.fisura.en;
  const seAbre = n >= REGLAS.golpesMin && apertura >= p.dureza;
  const seRompe = castigo >= p.aguante;
  const rota = fisura ? 'fisura' : !seAbre && seRompe ? 'castigo' : false;
  const abierta = !rota && (seAbre || n >= REGLAS.golpesMax);

  // La grieta alcanza más zonas cuanto más fuerte es el golpe.
  const agrietadas = new Set(e.agrietadas);
  agrietadas.add(g.zona);
  if (g.fuerza >= 3 || veta === 2) for (const z of VECINAS[g.zona]!) if (debilidad(p, z) > 0) agrietadas.add(z);

  const estado: Estado = { apertura, castigo, golpes: [...e.golpes, g], agrietadas: [...agrietadas], abierta, rota };
  return { estado, veta, rebota, progreso: progresoDe(p, estado), sufrido: sufridoDe(p, estado) };
}

/** Repite una lista de golpes desde cero. */
export function repetir(p: Piedra, golpes: readonly Golpe[], m: Mejoras = SIN_MEJORAS): Estado {
  return golpes.reduce((e, g) => golpear(p, e, g, m).estado, ESTADO_INICIAL);
}
