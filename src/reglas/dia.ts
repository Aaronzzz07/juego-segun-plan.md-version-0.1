// La piedra del día: la misma para todos, un solo intento y sin ayudas. Qué día es hoy lo dice quien llama.
// OJO al añadir minas, minerales o mutaciones, o al tocar los números: la piedra de un día que ya ha empezado
// no puede cambiar. Lo nuevo tiene que entrar a partir del día siguiente, con otra línea en ÉPOCAS; una prueba lo vigila.
import { CAPAS_RARAS, DIA, VERSION_JUEGO } from '../config.ts';
import { CINCO_MINAS, VEINTE_MINAS, minaDe } from '../datos/minas.ts';
import { CAPAS, LISTAS, RAREZAS } from '../datos/mutaciones.ts';
import { Azar } from './azar.ts';
import { rarezaDe, todasDe } from './capas.ts';
import { diasDe, esFecha, fechaCorta, fechaDe } from './fechas.ts';
import { ESTADO_INICIAL, type Estado, type Golpe, golpear, repetir, terminada } from './golpe.ts';
import { SIN_MEJORAS } from './mejoras.ts';
import { type Piedra, type Surtido, crearPiedra, debilidad } from './piedra.ts';
import { type Pieza, guardarPieza } from './pieza.ts';
import { valorDe } from './valor.ts';
import { VECINAS, ZONAS } from './zonas.ts';

/** Lo menos raro que trae siempre. */
const PREMIO = RAREZAS.indexOf('rara');
/** Los premios corrientes se reparten como una baraja: no sale dos veces el mismo hasta que han salido todos. */
const BARAJA = CAPAS.flatMap((capa) => LISTAS[capa].filter((m) => m.rareza === 'rara').map(({ id }) => ({ capa, id })));
function barajar(vuelta: number): typeof BARAJA { const a = new Azar(vuelta, 'baraja del día'), l = [...BARAJA]; return BARAJA.map(() => l.splice(a.entero(l.length), 1)[0]!); }

/** Lo que podía salir en cada época, de la más nueva a la más vieja. Es igual para todos, tengan lo que tengan desbloqueado. NO CAMBIAR las que ya han empezado. */
const EPOCAS: readonly { desde: string; hay: Surtido }[] = [
  { desde: '2026-12-26', hay: { minerales: 30, formas: 12, minas: VEINTE_MINAS } },
  { desde: '2026-12-25', hay: { minerales: 30, formas: 12, minas: CINCO_MINAS } },
  { desde: '', hay: { minerales: 8, formas: 6, minas: CINCO_MINAS } },
];
/** Sale solo de la fecha, para poder reconocer en el museo las piezas del día. */
export const semillaDelDia = (dia: string): number => new Azar(diasDe(dia), DIA.sal).entero32();
const hechas = new Map<string, Piedra>();
export function piedraDelDia(dia: string): Piedra {
  let p = hechas.get(dia); if (p) return p;
  const semilla = semillaDelDia(dia), { hay } = EPOCAS.find((x) => dia >= x.desde)!; p = crearPiedra(semilla, {}, 1, hay);
  if (!todasDe(p).some((m) => rarezaDe(m) >= PREMIO)) {
    // Cuatro de cada cinco días no saldría nada raro: se le pone, con las mismas frecuencias que en la tienda.
    const a = new Azar(semilla, 'premio del día'), { rareza } = a.porPeso(RAREZAS.slice(PREMIO).map((r) => ({ rareza: r, peso: CAPAS_RARAS.frecuencia[r as keyof typeof CAPAS_RARAS.frecuencia] })));
    const capa = a.elegir(CAPAS), n = diasDe(dia), toca = rareza === 'rara' ? barajar(Math.floor(n / BARAJA.length))[n % BARAJA.length]! : { capa, id: a.elegir(LISTAS[capa].filter((m) => m.rareza === rareza)).id };
    p = crearPiedra(semilla, { [toca.capa]: toca.id }, 1, hay);
  }
  // Salvo que esconda una fisura, siempre se puede abrir: aguanta una faena limpia y algo más. Más aún si la mina desvía golpes, que limpia no sale.
  p = { ...p, aguante: Math.max(p.aguante, Math.ceil((faenaLimpia(p) * DIA.holgura * (minaDe(p.mina).desvia ? 1.4 : 1)) / 100)) };
  hechas.set(dia, p); return p;
}
/** Lo que sufre al abrirla sin un solo fallo: fuerte, siempre en la veta, junto a una grieta y sin repetir sitio. */
function faenaLimpia(p: Piedra): number {
  const eterna = { ...p, aguante: 1e9, fisura: null }, veta = ZONAS.map((_, z) => z).filter((z) => debilidad(p, z) === 2);
  let e = ESTADO_INICIAL;
  while (!e.abierta) {
    const libres = veta.filter((z) => !e.golpes.some((g) => g.zona === z)), junto = libres.filter((z) => VECINAS[z]!.some((v) => e.agrietadas.includes(v)));
    e = golpear(eterna, e, { zona: junto[0] ?? libres[0] ?? veta[0]!, fuerza: 4 }).estado;
  }
  return e.castigo;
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
  const e = estadoDe(i); return acabado(i) && !e.rota ? guardarPieza(piedraDelDia(i.dia), e, SIN_MEJORAS, marcaDe(i), i.dia) : null;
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
