// El museo: las piezas guardadas, lo que se ha visto y la ayuda que da al empezar. Sobrevive a la ruina.
import { MUSEO, PARTIDA } from '../config.ts';
import { capaDe, esInventada, recetaDe } from '../datos/inventos.ts';
import { CAPAS, LISTAS, RAREZAS, type Rareza } from '../datos/mutaciones.ts';
import { MINAS } from '../datos/minas.ts';
import { MINERALES } from '../datos/minerales.ts';
import { TEMPERAMENTOS } from '../datos/rasgos.ts';
import { Azar } from './azar.ts';
import { todasDe, vistasDe } from './capas.ts';
import { codigoDe, idDe, leerCodigo } from './codigo.ts';
import { esDelDia } from './dia.ts';
import type { Estado } from './golpe.ts';
import { MEJORAS, type Mejora, type Mejoras, SIN_MEJORAS } from './mejoras.ts';
import { type Piedra, crecer, redondear } from './piedra.ts';
import { type Pieza, type Vitrina, piedraDe, rarasDe } from './pieza.ts';

/** Con qué se empieza cada partida: más dinero, una herramienta ya mejorada o piedras rebajadas. */
export type Ventaja = 'dinero' | Mejora | 'rebaja';
export const VENTAJAS: readonly Ventaja[] = ['dinero', ...MEJORAS, 'rebaja'];

export interface Museo {
  /** Por orden de llegada. */
  readonly piezas: readonly Pieza[];
  /** La que se ha elegido para la sala central. Sin elegir, manda la mejor. */
  readonly estrella: string | null;
  /** Lo que ya se conoce: «mineral:amatista», «mina:luna», «mutacion:tibia», «caracter:terca» y las que inventa el juego, «inventada:r~1.2.3.4». */
  readonly visto: readonly string[];
  readonly ventaja: Ventaja;
  /** Cuántas piezas había en la última copia de seguridad. */
  readonly copiadas: number;
}
export const MUSEO_VACIO: Museo = { piezas: [], estrella: null, visto: [], ventaja: 'dinero', copiadas: 0 };

// ───────────── piezas ─────────────
export const buscarPieza = (m: Museo, id: string): Pieza | undefined => m.piezas.find((x) => idDe(x) === id);
/** Añade una pieza. Si ya estaba, se queda como venga ahora. */
export function exponer(m: Museo, x: Pieza): Museo {
  const id = idDe(x), i = m.piezas.findIndex((y) => idDe(y) === id);
  return { ...m, piezas: i < 0 ? [...m.piezas, x] : m.piezas.map((y, k) => (k === i ? x : y)) };
}
export const decorar = (m: Museo, id: string, v: Vitrina): Museo => ({ ...m, piezas: m.piezas.map((x) => (idDe(x) === id ? { ...x, vitrina: v } : x)) });

/** La rareza de una pieza: la de lo más raro que se le ha visto. */
export const rarezaPieza = (x: Pieza): Rareza => rarasDe(x)[0]?.rareza ?? 'normal';
/** La pieza de la sala central. */
export function estrellaDe(m: Museo): Pieza | null {
  const elegida = m.estrella && buscarPieza(m, m.estrella); if (elegida) return elegida;
  const nota = (x: Pieza): number => (x.abierta ? 10 : 0) + RAREZAS.indexOf(rarezaPieza(x));
  return m.piezas.reduce<Pieza | null>((a, x) => (!a || nota(x) > nota(a) || (nota(x) === nota(a) && x.valor > a.valor) ? x : a), null);
}

// ───────────── fama y ventajas ─────────────
/** Lo que vale cada pieza abierta para la fama. Las repetidas cuentan cada vez menos; las cerradas y las piedras del día, nada. */
export function famaDe(m: Museo): number {
  const veces = new Map<string, number>(); let total = 0;
  for (const x of m.piezas) {
    if (!x.abierta || esDelDia(x)) continue;
    const clave = [x.rasgos.mineral, ...CAPAS.map((c) => x.rasgos[c])].join(), n = (veces.get(clave) ?? 0) + 1; veces.set(clave, n);
    total += Math.max(1, Math.floor(MUSEO.fama[rarezaPieza(x)]! / n));
  }
  return total;
}
/** Fama que hace falta en total para llegar a un nivel: cada uno pide más que el anterior. */
export function famaPara(nivel: number): number { let total = 0; for (let i = 0; i < nivel; i++) total += Math.round(crecer(MUSEO.nivel.primero, MUSEO.nivel.sube, i)); return total; }
export function nivelDeFama(fama: number): number { let n = 0; while (famaPara(n + 1) <= fama) n++; return n; }
export const nivelMuseo = (m: Museo): number => nivelDeFama(famaDe(m));

/** Lo que da cada ventaja con un museo de ese nivel. No hay tope de nivel, pero cada uno añade menos. */
export const dineroDe = (nivel: number): number => redondear((PARTIDA.dinero * MUSEO.dinero.tope * nivel) / (nivel + MUSEO.dinero.mitad) / 100);
/** Nivel con el que sale una herramienta. El oído, que por sí solo ayuda menos, sale con uno más. */
export function mejoraDe(nivel: number, cual: Mejora): number { let k = 0; while (((k + 1) * (k + 2)) / 2 <= nivel) k++; return k && cual === 'oido' ? k + 1 : k; }
export function rebajaDe(nivel: number): { cuantas: number; pct: number } {
  const { piedras, pct } = MUSEO.rebaja;
  return nivel ? { cuantas: Math.min(PARTIDA.piedrasPorTanda, Math.ceil((piedras.tope * nivel) / (nivel + piedras.mitad))), pct: Math.round((pct.tope * (nivel + pct.salida)) / (nivel + pct.salida + pct.mitad)) } : { cuantas: 0, pct: 0 };
}

/** Lo que se lleva puesto una partida nueva. */
export interface Ayuda { dinero: number; mejoras: Mejoras; rebaja: { huecos: number[]; pct: number } | null }
export function ayudaDe(semilla: number, v: Ventaja, nivel: number): Ayuda {
  const nada: Ayuda = { dinero: 0, mejoras: SIN_MEJORAS, rebaja: null };
  if (nivel < 1) return nada;
  if (v === 'dinero') return { ...nada, dinero: dineroDe(nivel) };
  if (v !== 'rebaja') return { ...nada, mejoras: { ...SIN_MEJORAS, [v]: mejoraDe(nivel, v) } };
  const { cuantas, pct } = rebajaDe(nivel), a = new Azar(semilla, 'rebajas'), todos = Array.from({ length: PARTIDA.piedrasPorTanda }, (_, i) => i), huecos: number[] = [];
  while (huecos.length < cuantas) huecos.push(todos.splice(a.entero(todos.length), 1)[0]!);
  return { ...nada, rebaja: { huecos: huecos.sort((x, y) => x - y), pct } };
}

// ───────────── catálogo ─────────────
export type Seccion = 'mineral' | 'mutacion' | 'mina' | 'caracter';
/** Todo lo que se puede llegar a conocer. */
export const CATALOGO: Record<Seccion, readonly string[]> = {
  mineral: MINERALES.map((x) => x.id), mutacion: CAPAS.flatMap((c) => LISTAS[c].slice(1).map((x) => x.id)), mina: MINAS.map((x) => x.id), caracter: TEMPERAMENTOS.map((x) => x.id),
};
/** Con qué nombre se apunta una mutación. Las inventadas van aparte: no tienen fin. */
const apunteDe = ({ id }: { id: string }): string => `${esInventada(id) ? 'inventada' : 'mutacion'}:${id}`;
const INVENTADA = /^inventada:/;
/** Las inventadas que se han visto, de la primera a la última. */
export const inventadasDe = (m: Museo): string[] => m.visto.filter((x) => INVENTADA.test(x)).map((x) => x.replace(INVENTADA, ''));
export const conoce = (m: Museo, s: Seccion, id: string): boolean => m.visto.includes(`${s}:${id}`);

/** Lo que enseña una piedra según cómo está. Lo de dentro solo se sabe si se abre o se rompe; el carácter, también al venderla. */
export function loQueEnsena(p: Piedra, e: Estado, vendida = false): string[] {
  const fin = e.abierta || e.rota !== false;
  return [`mina:${p.mina}`, ...(fin ? todasDe(p) : vistasDe(p, e)).map(apunteDe), ...(fin ? [`mineral:${p.mineral}`] : []), ...(fin || vendida ? [p.temperamento, p.segundo].filter(Boolean).map((c) => `caracter:${c}`) : [])];
}
/** Apunta lo nuevo. Si no hay nada, devuelve el mismo museo. */
export function apuntar(m: Museo, cosas: readonly string[]): Museo { const l = cosas.filter((x) => !m.visto.includes(x)); return l.length ? { ...m, visto: [...m.visto, ...new Set(l)] } : m; }
const deLaPieza = (x: Pieza): string[] => [`mina:${x.rasgos.mina}`, ...rarasDe(x).map(apunteDe), ...(x.abierta ? [`mineral:${x.rasgos.mineral}`, ...[x.rasgos.temperamento, piedraDe(x).segundo].filter(Boolean).map((c) => `caracter:${c}`)] : [])];

// ───────────── guardado y copia de seguridad ─────────────
const CABECERA = 'MUSEO DE GEODA', FIN = 'FIN';
/** El museo entero como texto. Es lo que se guarda en el navegador y también la copia de seguridad. */
export function aCopia(m: Museo): string {
  return [`${CABECERA} 1`, `piezas ${m.piezas.length}`, `estrella ${m.estrella ?? '-'}`, `ventaja ${m.ventaja}`, `copiadas ${m.copiadas}`, `visto ${m.visto.join(' ')}`, ...m.piezas.map(codigoDe), FIN].join('\n');
}
/** `mal`: no es una copia. `pieza`: es el código de una sola pieza. `nueva`: hay piezas de una versión posterior. */
export type FalloCopia = 'mal' | 'pieza' | 'nueva';
export interface Copia { museo: Museo; /** Piezas que no se han podido leer. */ perdidas: number }
export function leerCopia(texto: string): Copia | FalloCopia {
  const i = texto.indexOf(CABECERA);
  if (i < 0) return typeof leerCodigo(texto) === 'object' ? 'pieza' : 'mal';
  const cuerpo = texto.slice(i), dato = (k: string): string => new RegExp(`^${k} (.*)$`, 'm').exec(cuerpo)?.[1]?.trim() ?? '';
  const codigos = cuerpo.match(/GEODA-[0-9A-Za-z]+/g) ?? [], esperadas = Number(dato('piezas'));
  let m = MUSEO_VACIO, nueva = false; const ids = new Set<string>(), piezas: Pieza[] = [];
  for (const c of codigos) { const x = leerCodigo(c); if (typeof x === 'string') { nueva ||= x === 'nueva'; continue; } const id = idDe(x); if (!ids.has(id)) { ids.add(id); piezas.push(x); } }
  if (nueva) return 'nueva';
  const validos = new Set(Object.entries(CATALOGO).flatMap(([s, l]) => l.map((id) => `${s}:${id}`))), v = dato('ventaja') as Ventaja, copiadas = Number(dato('copiadas')), estrella = dato('estrella');
  m = { piezas, estrella: ids.has(estrella) ? estrella : null, visto: [...new Set(dato('visto').split(' '))].filter((x) => validos.has(x) || (INVENTADA.test(x) && !!recetaDe(capaDe(x.slice(10)), x.slice(10)))), ventaja: VENTAJAS.includes(v) ? v : 'dinero', copiadas: Number.isSafeInteger(copiadas) && copiadas > 0 ? Math.min(copiadas, piezas.length) : 0 };
  // Tener una pieza es conocerla.
  for (const x of piezas) m = apuntar(m, deLaPieza(x));
  return { museo: m, perdidas: Number.isSafeInteger(esperadas) ? Math.max(0, esperadas - piezas.length) : 0 };
}
/** Suma dos museos sin repetir ni perder nada. En lo que coincide manda el que llega. */
export function juntar(aqui: Museo, llega: Museo): Museo {
  const todas = new Map([...aqui.piezas, ...llega.piezas].map((x) => [idDe(x), x]));
  return apuntar({ ...aqui, piezas: [...todas.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0)), estrella: llega.estrella ?? aqui.estrella, copiadas: 0 }, llega.visto);
}
