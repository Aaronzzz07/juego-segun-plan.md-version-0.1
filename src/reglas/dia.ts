// La piedra del día: la misma para todos, un solo intento y sin ayudas. Qué día es hoy lo dice quien llama.
// OJO al añadir minas, minerales o mutaciones, o al tocar los números: la piedra de un día que ya ha empezado
// no puede cambiar. Lo nuevo tiene que entrar a partir del día siguiente, con otra línea en ÉPOCAS; una prueba lo vigila.
import { CAPAS_RARAS, DIA, VERSION_JUEGO } from '../config.ts';
import { CINCO_MINAS, VEINTE_MINAS, minaDe } from '../datos/minas.ts';
import { SEIS_CARACTERES, SIN_RELOJ } from '../datos/rasgos.ts';
import { CAPAS, type Capa, LISTAS, OCHO_MUTACIONES, RAREZAS } from '../datos/mutaciones.ts';
import { Azar } from './azar.ts';
import { rarezaDe, todasDe } from './capas.ts';
import { diasDe, esFecha, fechaCorta, fechaDe } from './fechas.ts';
import { ESTADO_INICIAL, type Estado, type Golpe, golpear, ladoDe, repetir, temperamentoDe, terminada } from './golpe.ts';
import { SIN_MEJORAS } from './mejoras.ts';
import { type Piedra, type Surtido, crearPiedra, debilidad, quizaInventada } from './piedra.ts';
import { type Pieza, guardarPieza } from './pieza.ts';
import { valorDe } from './valor.ts';
import { VECINAS, ZONAS } from './zonas.ts';

/** Lo menos raro que trae siempre. */
const PREMIO = RAREZAS.indexOf('rara');
/** Los premios corrientes se reparten como una baraja: no sale dos veces el mismo hasta que han salido todos. */
interface Premio { capa: Capa; id: string }
function barajar(n: number, mutaciones: number): Premio {
  const todos = CAPAS.flatMap((capa) => LISTAS[capa].filter((m, i) => m.rareza === 'rara' && i <= mutaciones).map(({ id }): Premio => ({ capa, id })));
  const a = new Azar(Math.floor(n / todos.length), 'baraja del día'), l = [...todos]; return todos.map(() => l.splice(a.entero(l.length), 1)[0]!)[n % todos.length]!;
}

/** Lo que podía salir en cada época, de la más nueva a la más vieja. Es igual para todos, tengan lo que tengan desbloqueado. NO CAMBIAR las que ya han empezado. */
const EPOCAS: readonly { desde: string; hay: Surtido; /** Versión con cuyas reglas se guardan sus piezas, si no es la de ahora. */ version?: string }[] = [
  { desde: '2026-12-29', hay: { minerales: 30, formas: 12, mutaciones: 25, inventadas: 333, minas: VEINTE_MINAS, caracteres: SIN_RELOJ } },
  { desde: '2026-12-28', hay: { minerales: 30, formas: 12, mutaciones: 25, inventadas: 0, minas: VEINTE_MINAS, caracteres: SIN_RELOJ } },
  { desde: '2026-12-27', hay: { minerales: 30, formas: 12, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: VEINTE_MINAS, caracteres: SIN_RELOJ } },
  { desde: '2026-12-26', hay: { minerales: 30, formas: 12, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: VEINTE_MINAS, caracteres: SEIS_CARACTERES }, version: '0.7.2' },
  { desde: '2026-12-25', hay: { minerales: 30, formas: 12, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: CINCO_MINAS, caracteres: SEIS_CARACTERES }, version: '0.7.2' },
  { desde: '', hay: { minerales: 8, formas: 6, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: CINCO_MINAS, caracteres: SEIS_CARACTERES }, version: '0.7.2' },
];
/** Sale solo de la fecha, para poder reconocer en el museo las piezas del día. */
export const semillaDelDia = (dia: string): number => new Azar(diasDe(dia), DIA.sal).entero32();
const epocaDe = (dia: string): (typeof EPOCAS)[number] => EPOCAS.find((x) => dia >= x.desde)!;
const hechas = new Map<string, Piedra>();
export function piedraDelDia(dia: string): Piedra {
  let p = hechas.get(dia); if (p) return p;
  const semilla = semillaDelDia(dia), { hay } = epocaDe(dia); p = crearPiedra(semilla, {}, 1, hay);
  if (!todasDe(p).some((m) => rarezaDe(m) >= PREMIO)) {
    // Cuatro de cada cinco días no saldría nada raro: se le pone, con las mismas frecuencias que en la tienda.
    const a = new Azar(semilla, 'premio del día'), { rareza } = a.porPeso(RAREZAS.slice(PREMIO).map((r) => ({ rareza: r, peso: CAPAS_RARAS.frecuencia[r as keyof typeof CAPAS_RARAS.frecuencia] })));
    const capa = a.elegir(CAPAS), n = diasDe(dia), toca = rareza === 'rara' ? barajar(n, hay.mutaciones) : { capa, id: a.elegir(LISTAS[capa].filter((m, i) => m.rareza === rareza && i <= hay.mutaciones)).id };
    p = crearPiedra(semilla, { [toca.capa]: quizaInventada(semilla, toca.capa, toca.id, hay.inventadas) }, 1, hay);
  }
  // Salvo que esconda una fisura, siempre se puede abrir: aguanta una faena limpia y algo más. Más aún si la mina desvía golpes, que limpia no sale.
  p = { ...p, aguante: Math.max(p.aguante, Math.ceil((faenaLimpia(p) * DIA.holgura * (minaDe(p.mina).desvia ? 1.4 : 1) * Math.max(...[p.temperamento, p.segundo ?? ''].map((t) => DIA.margen[t] ?? 1))) / 100)) };
  hechas.set(dia, p); return p;
}
/** Lo que tendría que aguantar para abrirla sin un solo fallo: fuerte, siempre en la veta, junto a una grieta y sin repetir sitio. */
function faenaLimpia(p: Piedra): number {
  const TANTO = 1e9, sinGracias = (x: string): string => (x === 'agradecida' ? 'terca' : x), eterna = { ...p, aguante: TANTO, fisura: null, temperamento: sinGracias(p.temperamento), ...(p.segundo ? { segundo: sinGracias(p.segundo) } : {}) }, t = temperamentoDe(p);
  let veta = ZONAS.map((_, z) => z).filter((z) => debilidad(p, z) === 2);
  // No cuenta con lo que devuelve la agradecida. Con dos corazones se va siempre a uno; con una vengativa no se pasa de fuerza 3, y a una dormida se la despierta despacio.
  if (t.corazones) { const unos = veta.filter((z) => ladoDe(p, z) === 1), otros = veta.filter((z) => ladoDe(p, z) === 0); veta = unos.length >= otros.length ? unos : otros; }
  let e = ESTADO_INICIAL, peor = 0;
  while (!e.abierta) {
    const libres = veta.filter((z) => !e.golpes.some((g) => g.zona === z)), junto = libres.filter((z) => VECINAS[z]!.some((v) => e.agrietadas.includes(v)));
    const r = golpear(eterna, e, { zona: junto[0] ?? libres[0] ?? veta[0]!, fuerza: t.rencor || (t.duerme && e.sueno !== -1) ? 3 : 4 }); e = r.estado; peor = Math.max(peor, r.sufrido);
  }
  return Math.round(peor * TANTO);
}
/** ¿Esta pieza del museo fue la piedra de su día? */
export const esDelDia = (x: Pick<Pieza, 'semilla' | 'fecha'>): boolean => x.semilla === semillaDelDia(x.fecha);

// ───────────── el intento ─────────────
export interface Intento {
  readonly version: string;
  /** De qué día es la piedra: AAAA-MM-DD. */
  readonly dia: string;
  readonly golpes: readonly Golpe[];
  /** Se ha plantado: ya no se puede seguir. */
  readonly plantada: boolean;
}
export const intentoDe = (dia: string): Intento => ({ version: VERSION_JUEGO, dia, golpes: [], plantada: false });
export const estadoDe = (i: Intento): Estado => repetir(piedraDelDia(i.dia), i.golpes);
export const acabado = (i: Intento): boolean => i.plantada || terminada(estadoDe(i));
/** Lo que vale la piedra tal como se ha dejado. Rota, cero. */
export const marcaDe = (i: Intento): number => valorDe(piedraDelDia(i.dia), estadoDe(i));

export const golpeDelDia = (i: Intento, g: Golpe): Intento => (acabado(i) ? i : { ...i, golpes: [...i.golpes, g] });
/** Hace falta haber dado al menos un golpe. */
export const plantarse = (i: Intento): Intento => (acabado(i) || !i.golpes.length ? i : { ...i, plantada: true });

/**
 * El intento que toca hoy, según lo último que se jugó: primero se termina lo que esté a medias, aunque sea de otro día,
 * y lo ya terminado no se repite. Al viajar, el reloj puede volver a la víspera: ese día tampoco se repite.
 */
export function queToca(ultimo: Intento | null, hoy: string): Intento {
  if (ultimo?.golpes.length) {
    if (!acabado(ultimo)) return ultimo;
    const va = diasDe(ultimo.dia) - diasDe(hoy); if (va === 0 || va === 1) return ultimo;
  }
  return intentoDe(hoy);
}
/** El primer día en que habrá otra piedra que jugar. */
export const siguienteA = (dia: string): string => fechaDe(diasDe(dia) + 1);

/** Lo guardado. Si no se entiende, null: es como no haber jugado. */
export function leerIntento(texto: string | null): Intento | null {
  try {
    const x = JSON.parse(texto ?? 'null') as Intento | null; if (!x || !esFecha(x.dia) || !Array.isArray(x.golpes)) return null;
    const entre = (n: unknown, a: number, b: number): boolean => Number.isInteger(n) && (n as number) >= a && (n as number) <= b;
    if (!x.golpes.every((g: Golpe) => g && entre(g.zona, 0, ZONAS.length - 1) && entre(g.fuerza, 1, 5))) return null;
    // Los golpes que sobren después de abrirse o romperse no cuentan.
    const e = estadoDe({ ...intentoDe(x.dia), golpes: x.golpes });
    return { version: VERSION_JUEGO, dia: x.dia, golpes: e.golpes.map(({ zona, fuerza }) => ({ zona, fuerza })), plantada: x.plantada === true && e.golpes.length > 0 && !terminada(e) };
  } catch { return null; }
}

/** La pieza que se queda en el museo, con la fecha de su día. Si se rompió o no se ha terminado, nada. */
export function piezaDelDia(i: Intento): Pieza | null {
  const e = estadoDe(i); if (!acabado(i) || e.rota) return null;
  const x = guardarPieza(piedraDelDia(i.dia), e, SIN_MEJORAS, marcaDe(i), i.dia); return { ...x, version: epocaDe(i.dia).version ?? x.version };
}

// ───────────── el resultado ─────────────
/** 0 = lejos de la veta, 1 = cerca, 2 = en la veta. */
export const aciertosDe = (i: Intento): (0 | 1 | 2)[] => { const p = piedraDelDia(i.dia); return i.golpes.map((g) => debilidad(p, g.zona)); };
/** 2140 → 2.140. En un mensaje siempre con punto. */
const conPunto = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export interface Resultado { titulo: string; cuadros: string; final: string }
export function resultadoDe(i: Intento): Resultado {
  const e = estadoDe(i), n = i.golpes.length;
  return {
    titulo: `Geoda del ${fechaCorta(i.dia)}`, cuadros: aciertosDe(i).map((v) => ['🟥', '🟨', '🟩'][v]).join(''),
    final: `${e.rota ? '💥 Rota' : e.abierta ? '💎 Abierta' : '✋ Plantada'} en ${n} ${n === 1 ? 'golpe' : 'golpes'}: ${conPunto(marcaDe(i))}`,
  };
}
/** Lo que se copia para mandar al grupo. No cuenta qué había dentro. */
export const textoDe = (i: Intento): string => { const r = resultadoDe(i); return [r.titulo, r.cuadros, r.final].join('\n'); };
