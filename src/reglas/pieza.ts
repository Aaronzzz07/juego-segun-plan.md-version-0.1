// Una pieza del museo: la piedra con todos sus rasgos, los golpes que lleva y cómo está expuesta.
import { REGLAS, VERSION_JUEGO } from '../config.ts';
import { FONDOS, LUCES, PEDESTALES } from '../datos/vitrinas.ts';
import { SEIS_CARACTERES } from '../datos/rasgos.ts';
import { mutacion } from '../datos/inventos.ts';
import { CAPAS, type Capa, type Mutacion } from '../datos/mutaciones.ts';
import { avisosDe } from './avisos.ts';
import { asomada, rarezaDe } from './capas.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, golpear } from './golpe.ts';
import type { Mejoras } from './mejoras.ts';
import { type Piedra, TODO, crearPiedra } from './piedra.ts';

/** Todo lo que decide el aspecto de una piedra, además de su semilla. */
export type Rasgos = Pick<Piedra, 'mina' | 'mineral' | 'color' | 'forma' | 'tamano' | 'recubrimiento' | 'interior' | 'anomalia' | 'roca' | 'expresion' | 'temperamento'>;
export const RASGOS = ['mina', 'mineral', 'color', 'forma', 'tamano', 'temperamento', 'roca', 'expresion', 'recubrimiento', 'interior', 'anomalia'] as const satisfies readonly (keyof Rasgos)[];

/** Un golpe con la luz que dejó, de 0 a 31: con eso se vuelven a dibujar las mismas grietas. */
export interface Marca { zona: number; fuerza: Fuerza; luz: number }
export interface Vitrina { pedestal: string; fondo: string; luz: string }

export interface Pieza {
  /** Versión del juego en la que se guardó. */
  readonly version: string;
  readonly semilla: number;
  readonly rasgos: Rasgos;
  readonly abierta: boolean;
  /** Capas raras que ya habían asomado. En una piedra sin abrir, las demás no se cuentan. */
  readonly vistas: readonly Capa[];
  readonly golpes: readonly Marca[];
  /** Dinero al que se renunció. */
  readonly valor: number;
  /** Día en que se guardó: AAAA-MM-DD. */
  readonly fecha: string;
  readonly vitrina: Vitrina;
}

/** La luz que dejó un golpe, tal como se guarda. */
export const aMarca = (luz: number): number => Math.min(31, Math.max(0, Math.round(luz * 31)));

export function guardarPieza(p: Piedra, e: Estado, m: Mejoras, valor: number, fecha: string): Pieza {
  let paso = ESTADO_INICIAL;
  const golpes = e.golpes.slice(0, REGLAS.golpesMax).map((g): Marca => { paso = golpear(p, paso, g, m).estado; return { zona: g.zona, fuerza: g.fuerza, luz: aMarca(avisosDe(p, paso, m).luz) }; });
  return {
    version: VERSION_JUEGO, semilla: p.semilla, rasgos: Object.fromEntries(RASGOS.map((r) => [r, p[r]])) as unknown as Rasgos,
    abierta: e.abierta, vistas: CAPAS.filter((c) => p[c] !== 'normal' && (e.abierta || asomada(p, e, c))), golpes, valor, fecha,
    vitrina: { pedestal: PEDESTALES[p.semilla % PEDESTALES.length]!.id, fondo: FONDOS[0]!.id, luz: LUCES[0]!.id },
  };
}

/** La piedra de una pieza, igual que el día en que se guardó. */
export const piedraDe = (x: Pieza): Piedra => crearPiedra(x.semilla, { ...x.rasgos, fisura: null }, 1, SIN_MEZCLA.test(x.version) ? { ...TODO, caracteres: SEIS_CARACTERES } : TODO);
/** Versiones en las que solo mezclaban dos caracteres las de Tsumeb. */
const SIN_MEZCLA = /^0\.([0-6]\.|7\.[0-2]$)/;
/** Lo raro que se puede contar de ella, de más a menos. */
export const rarasDe = (x: Pieza): Mutacion[] => x.vistas.map((c) => mutacion(c, x.rasgos[c])).sort((a, b) => rarezaDe(b) - rarezaDe(a));
