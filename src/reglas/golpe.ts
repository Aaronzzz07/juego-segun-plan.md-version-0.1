// Qué pasa al golpear. Sin dados: solo cuentan la zona, la fuerza y lo anterior.
import { CARACTERES, REGLAS } from '../config.ts';
import { minaDe } from '../datos/minas.ts';
import { TEMPERAMENTOS, type Temperamento } from '../datos/rasgos.ts';
import { type Mejoras, SIN_MEJORAS, efecto } from './mejoras.ts';
import { Azar, type Vec3, cruz, punto, unidad } from './azar.ts';
import { type Piedra, debilidad } from './piedra.ts';
import { VECINAS, ZONAS } from './zonas.ts';

export type Fuerza = 1 | 2 | 3 | 4 | 5;
/** `espera`: latidos que han pasado desde el golpe anterior, solo en las piedras a las que les importa. */
export interface Golpe { zona: number; fuerza: Fuerza; espera?: number }

export interface Estado {
  /** Lo que ha cedido. Al llegar a la dureza, se abre. */
  readonly apertura: number;
  /** Lo que ha sufrido. Al llegar al aguante, se rompe. */
  readonly castigo: number;
  readonly golpes: readonly Golpe[];
  /** Zonas que ya tienen grieta. */
  readonly agrietadas: readonly number[];
  readonly abierta: boolean;
  /** Por qué se ha roto: demasiado castigo, una fisura oculta o la cuenta atrás. */
  readonly rota: false | 'castigo' | 'fisura' | 'mecha';

  // ── Solo en algunos temperamentos ──
  /** Aguante perdido para siempre (%). */
  readonly merma?: number;
  /** Cáscaras que ya ha soltado. */
  readonly capa?: number;
  /** Lo abierto que está cada corazón. */
  readonly lados?: readonly [number, number];
  /** Fuerza que lleva encima mientras duerme. Al despertar, -1. */
  readonly sueno?: number;
  /** Lo que hizo el último golpe, veces que se han movido las vetas y lo más abierta que ha estado. */
  readonly ultimo?: { readonly apertura: number; readonly castigo: number }; readonly vueltas?: number; readonly cima?: number;
  /** Latidos que lleva corriendo la mecha. */
  readonly mecha?: number;
}

/** Algo que el temperamento ha hecho con este golpe y que hay que contar. */
export type Gesto = 'cascara' | 'despierta' | 'susto' | 'gracias' | 'rencor' | 'corazon' | 'cambia';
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
  gesto?: Gesto;
}

export const ESTADO_INICIAL: Estado = { apertura: 0, castigo: 0, golpes: [], agrietadas: [], abierta: false, rota: false };

const suelto = (id: string): Temperamento => TEMPERAMENTOS.find((t) => t.id === id)!;
/** Los dos caracteres de una caprichosa y cuándo cambia (%). */
export function caprichoDe(p: Piedra): { antes: Temperamento; luego: Temperamento; en: number } {
  const a = new Azar(p.semilla, 'capricho'), l = ['terca', 'chillona', 'traicionera', 'rebotona', 'mentirosa'].map(suelto), antes = a.elegir(l);
  return { antes, luego: a.elegir(l.filter((x) => x !== antes)), en: a.entre(CARACTERES.cambio.min, CARACTERES.cambio.max) };
}
const yaCambio = (p: Piedra, e: Estado): boolean => e.apertura * 100 >= p.dureza * caprichoDe(p).en;
/** Cómo se comporta ahora mismo. Con dos caracteres, uno manda en cómo se abre y otro en cómo se queja. */
export function temperamentoDe(p: Piedra, e: Estado = ESTADO_INICIAL): Temperamento {
  const t = suelto(p.temperamento);
  if (t.cambia) { const { antes, luego } = caprichoDe(p); return { ...(yaCambio(p, e) ? luego : antes), nombre: t.nombre, frase: `empezó ${antes.nombre.toLowerCase()} y acabó ${luego.nombre.toLowerCase()}` }; }
  if (!p.segundo) return t;
  const s = suelto(p.segundo), [voz, cuerpo] = t.voz ? [t, s] : [s, t];
  return { ...cuerpo, nombre: `${cuerpo.nombre} y ${voz.nombre.toLowerCase()}`, frase: `${cuerpo.frase}; además, ${voz.frase}`, miente: voz.miente, queja: voz.queja, ...(voz.calla ? { calla: true as const } : {}) };
}
/** El metal de algunas minas desvía el martillo: la zona en la que cae de verdad. Se decide antes de golpear, así que lo guardado ya es lo que pasó. */
export function dondeCae(p: Piedra, e: Estado, zona: number): number {
  const { desvia } = minaDe(p.mina); if (!desvia) return zona;
  const a = new Azar(p.semilla, `desvío ${e.golpes.length}`); return a.suerte(desvia) ? a.elegir(VECINAS[zona]!) : zona;
}

// ───────────── lo propio de cada temperamento ─────────────
/** Cuántas cáscaras tiene una cebolla y lo que aguanta cada una (% del total). */
export function cascarasDe(p: Piedra): readonly number[] {
  const a = new Azar(p.semilla, 'cáscaras'), { min, max, aguante } = CARACTERES.cascaras, n = min + a.entero(max - min + 1);
  return Array.from({ length: n }, () => a.entre(aguante.min, aguante.max) / n);
}
/** Por dónde se reparten los dos corazones de una siamesa y cuál vale más. La veta principal cruza los dos. */
export function corazonesDe(p: Piedra): { eje: Vec3; rico: 0 | 1 } {
  const a = new Azar(p.semilla, 'siamesa'), d = a.direccion(), k = punto(d, p.fractura);
  return { eje: unidad([d[0] - p.fractura[0] * k, d[1] - p.fractura[1] * k, d[2] - p.fractura[2] * k]), rico: a.suerte(500) ? 0 : 1 };
}
export const ladoDe = (p: Piedra, zona: number): 0 | 1 => (punto(ZONAS[zona]!, corazonesDe(p).eje) > 0 ? 1 : 0);
export const despiertaCon = (p: Piedra): number => { const { min, max } = CARACTERES.sueno; return min + new Azar(p.semilla, 'sueño').entero(max - min + 1); };
export const mechaDe = (p: Piedra): number => { const { min, max } = CARACTERES.mecha; return min + new Azar(p.semilla, 'mecha').entero(max - min + 1); };
/** La piedra con las vetas donde estén ahora: las vivas las mueven al curarse. */
export function comoEsta(p: Piedra, e: Estado): Piedra {
  if (!e.vueltas) return p;
  // Un giro de unos 28 grados cada vez, siempre alrededor del mismo eje. Solo con raíces, para que sea igual en todas partes.
  const [x, y, z] = new Azar(p.semilla, 'vetas vivas').direccion(), k = 0.25, l = Math.sqrt(1 + k * k), w = 1 / l, q: Vec3 = [(x * k) / l, (y * k) / l, (z * k) / l];
  const gira = (v: Vec3): Vec3 => { for (let i = 0; i < e.vueltas!; i++) { const c = cruz(q, v), t: Vec3 = [2 * c[0], 2 * c[1], 2 * c[2]], d = cruz(q, t); v = unidad([v[0] + w * t[0] + d[0], v[1] + w * t[1] + d[1], v[2] + w * t[2] + d[2]]); } return v; };
  return { ...p, fractura: gira(p.fractura), vetas: p.vetas.map((v) => ({ ...v, normal: gira(v.normal), centro: gira(v.centro) })) };
}
/** Lo que aguanta en este momento. */
export function aguanteDe(p: Piedra, e: Estado): number {
  let a = p.aguante;
  if (e.merma) a = (a * (100 - e.merma)) / 100;
  if (e.capa !== undefined) a = (a * cascarasDe(p)[e.capa]!) / 100;
  return a;
}
/** Latidos a partir de los que ya no cambia nada: el reloj puede parar. */
export function hastaCuando(p: Piedra, e: Estado): number {
  const { reloj } = temperamentoDe(p, e), { crece: c, cura } = CARACTERES;
  if (!reloj || !e.golpes.length || terminada(e)) return 0;
  return reloj === 'cura' ? cura.latidos : reloj === 'mecha' ? mechaDe(p) - (e.mecha ?? 0) : Math.ceil(Math.max(c.hastaAbrir / c.abre, c.hastaSufrir / c.sufre));
}
/** Cómo está la piedra tantos latidos después de un golpe. Siempre se cuenta desde el golpe, no desde la última vez que se miró. */
export function pasar(p: Piedra, e: Estado, latidos: number): Estado {
  const n = Math.min(latidos, hastaCuando(p, e)); if (n <= 0) return e;
  const { reloj } = temperamentoDe(p, e), { crece: c, cura } = CARACTERES;
  if (reloj === 'mecha') { const mecha = (e.mecha ?? 0) + n; return { ...e, mecha, rota: mecha >= mechaDe(p) ? 'mecha' : false }; }
  if (reloj === 'cura') {
    const { apertura, castigo } = e.ultimo!, k = n / cura.latidos / 100;
    return { ...e, apertura: e.apertura - Math.floor(apertura * cura.cierra * k), castigo: e.castigo - Math.floor(castigo * cura.sana * k), ...(n >= cura.latidos ? { vueltas: (e.vueltas ?? 0) + 1 } : {}) };
  }
  // Sola nunca llega a abrirse ni a romperse: eso lo decide el siguiente golpe.
  const sube = (de: number, total: number, ritmo: number, tope: number): number => Math.max(de, Math.min(Math.floor((total * tope) / 100), de + Math.round((total * ritmo * n) / 100)));
  return { ...e, apertura: sube(e.apertura, p.dureza, c.abre, c.hastaAbrir), castigo: sube(e.castigo, aguanteDe(p, e), c.sufre, c.hastaSufrir) };
}
export const terminada = (e: Estado): boolean => e.abierta || e.rota !== false;

export function progresoDe(p: Piedra, e: Estado): number {
  if (e.abierta) return 1;
  const n = e.golpes.length / REGLAS.golpesMax;
  return Math.min(1, Math.max(e.apertura / p.dureza, n * n));
}
export const sufridoDe = (p: Piedra, e: Estado): number => Math.min(1, e.castigo / aguanteDe(p, e));
/** Lo más abierta que ha estado: lo que ya ha asomado no se vuelve a esconder aunque la piedra se cure. */
export const cimaDe = (p: Piedra, e: Estado): number => Math.max(progresoDe(p, e), Math.min(1, (e.cima ?? 0) / p.dureza));

export function golpear(p: Piedra, antes: Estado, g: Golpe, m: Mejoras = SIN_MEJORAS): Resultado {
  const e = g.espera ? pasar(p, antes, g.espera) : antes;
  if (terminada(e)) return { estado: e, veta: 0, rebota: false, progreso: progresoDe(p, e), sufrido: sufridoDe(p, e) };
  const t = temperamentoDe(p, e), mina = minaDe(p.mina), ahora = comoEsta(p, e), veta = debilidad(ahora, g.zona), n = e.golpes.length + 1;
  const flojos = Math.min(t.flojos, mina.flojos), rebota = flojos < 100 && g.fuerza <= 2, cuenta = rebota ? flojos : 100;
  const cerca = e.agrietadas.includes(g.zona) || VECINAS[g.zona]!.some((z) => e.agrietadas.includes(z));
  const { sueno, corazones } = CARACTERES; let gesto: Gesto | undefined;

  // La dormilona casi no nota los golpes. Se despierta al acumular fuerza, y si es de un susto, de mal humor.
  const dormida = t.duerme === true && e.sueno !== -1, fuerza = (e.sueno ?? 0) + g.fuerza, despierta = dormida && fuerza >= despiertaCon(p);
  let merma = e.merma ?? 0; if (despierta) { gesto = g.fuerza >= 4 ? 'susto' : 'despierta'; if (gesto === 'susto') merma += sueno.susto; }
  // Cada corazón se abre por su cuenta.
  const lado = t.corazones ? ladoDe(p, g.zona) : 0, lados = e.lados ?? [0, 0], suya = t.corazones ? lados[lado]! : e.apertura, ajeno = t.corazones === true && lados[1 - lado]! > 0;

  // Lo que se abre.
  const mano = 100 + efecto('martillo', m.martillo);
  const extra = 100 + (cerca ? REGLAS.bonoGrieta : 0) + e.golpes.length * REGLAS.cansancio;
  const ritmo = t.arranque + (t.remate - t.arranque) * Math.min(1, suya / p.dureza);
  let apertura = suya + Math.max(1, Math.round((REGLAS.potencia[g.fuerza - 1]! * REGLAS.porZona[veta]! * extra * ritmo * mano * cuenta * (mina.empuje[g.fuerza - 1]! / 100) * (dormida ? sueno.abre / 100 : 1)) / 10000000000));
  const tope = REGLAS.topePorGolpe[n - 1];
  if (tope !== undefined) apertura = Math.min(apertura, Math.floor((p.dureza * tope) / 100));
  // Como mucho, una cáscara por golpe.
  const cascaras = t.cascaras ? cascarasDe(p).length : 1, capa = e.capa ?? 0, limite = Math.ceil((p.dureza * (capa + 1)) / cascaras);
  const pela = capa + 1 < cascaras && apertura >= limite; if (pela) { apertura = limite; gesto = 'cascara'; }
  const partes: readonly [number, number] = lado ? [lados[0], apertura] : [apertura, lados[1]], total = t.corazones ? Math.max(...partes) : apertura;

  // Lo que sufre. Repetir en el mismo punto lo machaca. El pulso solo ayuda al fallar la veta.
  const suave = veta === 2 ? 100 : 100 - efecto('pulso', m.pulso);
  const repetidos = e.golpes.filter((x) => x.zona === g.zona).length;
  const seguidos = g.fuerza >= 4 && (e.golpes.at(-1)?.fuerza ?? 0) >= 4 ? mina.seguidos : 0, suyo = ((veta === 2 ? 100 : mina.fallar) / 100) * ((g.fuerza >= 4 ? mina.fuertes : 100) / 100);
  const propio = (veta === 2 ? 1 : (t.fallar ?? 100) / 100) * (dormida ? sueno.sufre / 100 : 1) * (ajeno ? 1 + corazones.dana / 100 : 1);
  if (t.rencor && g.fuerza >= 4) { merma = Math.min(80, merma + t.rencor[g.fuerza - 4]!); gesto ??= 'rencor'; }
  if (ajeno && e.golpes.length && ladoDe(p, e.golpes.at(-1)!.zona) !== lado) gesto ??= 'corazon';
  let castigo = e.castigo + REGLAS.fatiga + mina.presion + seguidos + Math.round((REGLAS.dolor[g.fuerza - 1]! * REGLAS.dolorPorZona[veta]! * suyo * propio * (100 + repetidos * REGLAS.machacar) * suave * cuenta) / 100000000);
  if (t.gracias && veta === 2) { castigo = Math.max(0, castigo - Math.round((p.aguante * t.gracias) / 100)); if (e.castigo > 0) gesto ??= 'gracias'; }
  const mermado: Estado = merma ? { ...e, merma } : e, aguante = aguanteDe(p, mermado);
  if (n === 1) castigo = Math.min(castigo, Math.floor((aguante * REGLAS.topePrimerCastigo) / 100));

  // Primero salta la fisura, luego se abre y, si no, puede romperse: en la duda, gana el jugador.
  const fisura = n >= 2 && p.fisura !== null && total * 100 >= p.dureza * p.fisura.en;
  const seAbre = n >= REGLAS.golpesMin && total >= p.dureza;
  const seRompe = castigo >= aguante && !pela;
  const rota = fisura ? 'fisura' : !seAbre && seRompe ? 'castigo' : false;
  const abierta = !rota && (seAbre || n >= REGLAS.golpesMax);

  // La grieta alcanza más zonas cuanto más fuerte es el golpe.
  const agrietadas = new Set(e.agrietadas);
  agrietadas.add(g.zona);
  if (g.fuerza >= 3 || veta === 2) for (const z of VECINAS[g.zona]!) if (debilidad(ahora, z) > 0) agrietadas.add(z);

  // La cáscara nueva está entera.
  const estado: Estado = {
    ...e, apertura: total, castigo: pela ? 0 : castigo, golpes: [...e.golpes, g], agrietadas: [...agrietadas], abierta, rota, ...(merma ? { merma } : {}),
    ...(t.cascaras ? { capa: pela ? capa + 1 : capa } : {}), ...(t.corazones ? { lados: partes } : {}), ...(t.duerme ? { sueno: dormida && !despierta ? fuerza : -1 } : {}),
    ...(t.reloj === 'cura' ? { ultimo: { apertura: Math.max(0, total - e.apertura), castigo: Math.max(0, castigo - e.castigo) }, cima: Math.max(e.cima ?? 0, total) } : {}),
  };
  if (!terminada(estado) && suelto(p.temperamento).cambia && !yaCambio(p, e) && yaCambio(p, estado)) gesto = 'cambia';
  return { estado, veta, rebota, progreso: progresoDe(p, estado), sufrido: Math.min(1, castigo / aguante), ...(gesto ? { gesto } : {}) };
}

/** Repite una lista de golpes desde cero. */
export function repetir(p: Piedra, golpes: readonly Golpe[], m: Mejoras = SIN_MEJORAS): Estado {
  return golpes.reduce((e, g) => golpear(p, e, g, m).estado, ESTADO_INICIAL);
}
