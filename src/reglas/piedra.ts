// Una piedra es una lista de datos. El dibujo, el sonido y las reglas salen de aquí.
import { CARACTERES, CAPAS_RARAS, PARTIDA, REGLAS, VALOR, VERSION_JUEGO } from '../config.ts';
import { MINAS, type Mina, VEINTE_MINAS } from '../datos/minas.ts';
import { inventar, mutacion } from '../datos/inventos.ts';
import { CAPAS, type Capa, LISTAS, RAREZAS, type Rareza } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { DIECISEIS_CARACTERES, EXPRESIONES, FORMAS, ROCAS, SEIS_CARACTERES, TAMANOS, TEMPERAMENTOS, type Temperamento, rocaDe } from '../datos/rasgos.ts';
import { Azar, type Vec3, punto, unidad } from './azar.ts';
import { ZONAS } from './zonas.ts';

export interface Veta {
  /** La veta es un arco: el plano que la contiene, su centro y hasta dónde llega. */
  normal: Vec3; centro: Vec3; alcance: number;
}

/** Defecto oculto: la piedra se parte por aquí sin avisar. */
export interface Fisura {
  /** Lo abierta que está cuando cede (%). */
  en: number;
  /** Plano por el que corre, para poder enseñarla. */
  normal: Vec3;
}

export interface Piedra {
  version: string;
  semilla: number;
  mina: string;
  mineral: string;
  forma: string;
  tamano: string;
  color: string;
  temperamento: string;
  recubrimiento: string;
  interior: string;
  anomalia: string;
  /** Lo abierta que tiene que estar para que asome cada capa (%). A partir de 100, solo al abrirse. */
  asoma: Record<Capa, number>;
  /** Textura de la roca y qué señales le salen con más fuerza. */
  roca: string;
  expresion: string;
  /** Lo que cuesta abrirla. */
  dureza: number;
  /** El castigo que soporta antes de romperse. Nunca se enseña. */
  aguante: number;
  /** Cuánto se emborronan sus avisos (%). */
  confusion: number;
  fisura: Fisura | null;
  /** Tasación propia (%). */
  tasacion: number;
  /** Tanda en la que salió a la venta y lo que costaba. */
  tanda: number; precio: number;
  /** Eje de la veta principal: por ahí se parte la piedra. */
  fractura: Vec3;
  vetas: Veta[];
  /** El segundo carácter, en las pocas que mezclan dos. */
  segundo?: string;
  /** Esconde un diamante. */
  diamante?: true;
}

/** Rasgos que se pueden fijar a mano (galería y pruebas). */
export type Fijos = Partial<Pick<Piedra, 'mina' | 'mineral' | 'color' | 'forma' | 'tamano' | 'recubrimiento' | 'interior' | 'anomalia' | 'roca' | 'expresion' | 'temperamento' | 'fisura'>>;

/** Multiplica n veces por un porcentaje, sin funciones que cambien según el navegador. */
export function crecer(base: number, porcentaje: number, n: number): number { for (let i = 0; i < n; i++) base = (base * porcentaje) / 100; return base; }
/** Precios redondos: de 5 en 5 hasta mil, de 50 en 50 hasta diez mil… */
export function redondear(n: number): number { let paso = PARTIDA.redondeo; while (n >= paso * 200) paso *= 10; return Math.max(1, Math.round(n / paso)) * paso; }

/** Con cuántos minerales, formas y mutaciones de cada capa se sortea, contando desde el principio de cada lista, y cuántas de cada mil poco raras y raras inventa el juego. Lo demás de la piedra no depende de esto. */
export interface Surtido { readonly minerales: number; readonly formas: number; readonly mutaciones: number; readonly inventadas: number; readonly minas: readonly { mina: Mina; peso: number }[]; readonly caracteres: readonly { caracter: Temperamento; peso: number }[] }
export const TODO: Surtido = { minerales: MINERALES.length, formas: FORMAS.length, mutaciones: LISTAS.interior.length - 1, inventadas: CAPAS_RARAS.inventadas, minas: VEINTE_MINAS, caracteres: DIECISEIS_CARACTERES };

const nivel = (r: Rareza): number => RAREZAS.indexOf(r);
/** Qué trae cada capa. `minimo` y `alguna` son el premio seguro de algunas minas. */
function sortearCapas(semilla: number, mina: Mina, { mutaciones, inventadas }: Surtido): Record<Capa, string> {
  const { cubierta: minimo, alguna } = mina, { frecuencia } = CAPAS_RARAS; let a = new Azar(semilla, 'rarezas');
  const sale = (desde: Rareza): Rareza => {
    // Con un mínimo asegurado, se sortea solo entre lo que llega a él.
    const lista = (['casi-imposible', 'muy-rara', 'rara', 'poco-rara'] as const).filter((r) => nivel(r) >= nivel(desde));
    let u = a.entero(desde === 'normal' ? 10000 : lista.reduce((s, r) => s + frecuencia[r], 0));
    for (const r of lista) { if (u < frecuencia[r]) return r; u -= frecuencia[r]; }
    return 'normal';
  };
  const cual = (c: Capa, r: Rareza): string => a.elegir(LISTAS[c].filter((m, i) => m.rareza === r && i <= mutaciones)).id;
  const rarezas = CAPAS.map((c) => { const r = sale('normal'); return c === 'recubrimiento' && nivel(r) < nivel(minimo) ? sale(minimo) : r; });
  if (!rarezas.some((r) => nivel(r) >= nivel(alguna))) rarezas[a.entero(3)] = sale(alguna);
  const capas = Object.fromEntries(CAPAS.map((c, i) => [c, cual(c, rarezas[i]!)])) as Record<Capa, string>;
  // Los premios de las demás minas van con su propio azar.
  a = new Azar(semilla, 'premio de mina');
  const sube = (c: Capa, r: Rareza): void => { capas[c] = cual(c, sale(r)); }, tiene = (c: Capa): number => nivel(mutacion(c, capas[c]).rareza);
  for (const c of CAPAS) { const x = mina.premia[c]; if (x && a.suerte(x.cuantas) && tiene(c) < nivel(x.al)) sube(c, x.al); }
  if (mina.oro && a.suerte(mina.oro) && tiene('recubrimiento') < nivel('rara')) capas.recubrimiento = 'vetas-de-oro';
  while (CAPAS.filter((c) => tiene(c) >= nivel('rara')).length < mina.raras) sube(a.elegir(CAPAS.filter((c) => tiene(c) < nivel('rara'))), 'rara');
  // Los filones que promete una mina se quedan como están.
  for (const c of CAPAS) if (!(mina.oro && capas[c] === 'vetas-de-oro')) capas[c] = quizaInventada(semilla, c, capas[c], inventadas);
  return capas;
}
/** Cambia una mutación por otra igual de rara inventada por el juego, unas pocas veces. Con su propio azar: lo demás de la piedra no se entera. */
export function quizaInventada(semilla: number, c: Capa, id: string, miles: number): string {
  const { rareza } = mutacion(c, id), a = new Azar(semilla, `inventada ${c}`);
  return (rareza === 'poco-rara' || rareza === 'rara') && a.suerte(miles) ? inventar(c, rareza, a) : id;
}

const nivelMina = (m: Mina): number => ['comun', 'poco-rara', 'rara', 'muy-rara', 'extrema'].indexOf(m.rareza);
/**
 * El otro carácter de las que mezclan dos: uno manda en cómo se abre y otro en cómo se queja, así siempre son compatibles.
 * Sale de la semilla y de los rasgos, y así no hace falta guardarlo en las piezas: por eso esto no puede cambiar.
 */
function segundoDe(semilla: number, t: Temperamento, miles: number): string {
  const a = new Azar(semilla, 'segundo carácter'); if (!a.suerte(miles) || t.cambia) return '';
  // Los del reloj solo salen como primero: así la piedra del día nunca lleva uno. A la dormilona, dormida, no se le nota la voz.
  const l = DIECISEIS_CARACTERES.map((x) => x.caracter).filter((x) => x.voz !== t.voz && !x.reloj && !x.cambia && !((x.duerme && !t.calla) || (t.duerme && !x.calla)));
  return a.elegir(l).id;
}
/** Hasta la 0.7.2 solo las de Tsumeb, y de los seis primeros. */
function segundoDeAntes(semilla: number, t: Temperamento): string { return new Azar(semilla, 'segundo carácter').elegir(TEMPERAMENTOS.slice(0, 6).filter((x) => x.voz !== t.voz)).id; }

export function crearPiedra(semilla: number, fijos: Fijos = {}, tanda = 1, hay: Surtido = TODO): Piedra {
  semilla = semilla >>> 0;
  const rasgos = new Azar(semilla, 'rasgos');
  // La mina tiene su propio azar: las de la cantera son iguales que si no hubiera minas.
  const origen = new Azar(semilla, 'mina');
  const mina = MINAS.find((m) => m.id === fijos.mina) ?? origen.porPeso(hay.minas).mina;
  const deAqui = origen.suerte(mina.abundan), suyos = mina.minerales.filter((id) => MINERALES.findIndex((m) => m.id === id) < hay.minerales), tipico = suyos.length ? origen.elegir(suyos) : '';
  const tallas = TAMANOS.filter((t) => mina.tamanos[t.id]).map((t) => ({ ...t, peso: mina.tamanos[t.id]! })), talla = tallas.length ? origen.porPeso(tallas) : null;
  const pared = mina.rocas.length ? origen.elegir(mina.rocas) : '';

  const alAzar = MINERALES[rasgos.entero(hay.minerales)]!;
  const mineral = MINERALES.find((m) => m.id === (fijos.mineral ?? (deAqui ? tipico : ''))) ?? alAzar;
  const color = mineral.paletas.find((p) => p.id === fijos.color) ?? new Azar(semilla, 'color').elegir(mineral.paletas);
  const aspecto = new Azar(semilla, 'aspecto');
  const propia = mina.formas.length ? origen.elegir(mina.formas) : '';
  const forma = FORMAS.find((f) => f.id === (fijos.forma ?? propia)) ?? FORMAS[aspecto.entero(hay.formas)]!;
  const suya = aspecto.porPeso(TAMANOS), comun = aspecto.elegir(ROCAS);
  const tamano = TAMANOS.find((t) => t.id === (fijos.tamano ?? talla?.id)) ?? suya;
  const roca = rocaDe(fijos.roca ?? pared) ?? comun;
  const expresion = EXPRESIONES.find((e) => e.id === fijos.expresion) ?? aspecto.elegir(EXPRESIONES);

  const capas = sortearCapas(semilla, mina, hay);
  for (const c of CAPAS) capas[c] = fijos[c] ?? capas[c];
  // Cada una asoma a su altura, distinta en cada piedra.
  const hondo = new Azar(semilla, 'asoma'), asoma = Object.fromEntries(CAPAS.map((c) => [c, Math.round(hondo.entre(CAPAS_RARAS.asoma[c].min, CAPAS_RARAS.asoma[c].max))])) as Record<Capa, number>;
  if (mina.transparente) asoma.interior = Math.round(asoma.interior / 5);

  const dentro = new Azar(semilla, 'dentro');
  const { min, max } = REGLAS.dureza;
  // Media de dos tiradas: abundan las piedras medias y escasean las extremas.
  const mezcla = (dentro.fraccion() + dentro.fraccion()) / 2;
  const media = Math.round((min + (max - min) * mezcla) * tamano.dureza);

  // La veta principal rodea la piedra por su lado más largo.
  const d = dentro.direccion();
  const signo = dentro.suerte(500) ? 1 : -1;
  const fractura = unidad([d[0] * 0.5, signo + d[1] * 0.5, d[2] * 0.5]);
  const vetas: Veta[] = [];
  const cuantas = 2 + dentro.entero(3);
  for (let i = 0; i < cuantas; i++) {
    const normal = dentro.direccion();
    const c = dentro.direccion();
    const k = punto(c, normal);
    const centro = unidad([c[0] - normal[0] * k, c[1] - normal[1] * k, c[2] - normal[2] * k]);
    vetas.push({ normal, centro, alcance: dentro.entre(0.1, 0.65) });
  }

  // Lo que solo tienen algunas minas también lleva su propio azar.
  const propio = new Azar(semilla, 'cosas de mina');
  for (let i = 0; i < mina.vetillas; i++) { const normal = propio.direccion(), c = propio.direccion(), k = punto(c, normal); vetas.push({ normal, centro: unidad([c[0] - normal[0] * k, c[1] - normal[1] * k, c[2] - normal[2] * k]), alcance: propio.entre(0.72, 0.9) }); }
  const vaiven = propio.entre(mina.vaiven[0], mina.vaiven[1]) * (propio.suerte(mina.danadas.cuantas) ? mina.danadas.queda / 100 : 1), apuesta = mina.dobleOMitad ? (propio.entero(3) ? 0.5 : 2) : 1;
  const diamante = propio.suerte(mina.diamante.cuantos);

  // El riesgo tiene su propio azar: así no cambia el aspecto de ninguna piedra.
  const riesgo = new Azar(semilla, 'riesgo');
  const temperamento = TEMPERAMENTOS.find((t) => t.id === fijos.temperamento) ?? riesgo.porPeso(hay.caracteres).caracter;
  const mejor = RAREZAS[Math.max(...CAPAS.map((c) => nivel(mutacion(c, capas[c]).rareza)))]!, rareza = REGLAS.aguantePorRareza[mejor]!;
  // Unas pocas son largas: más duras y también más resistentes.
  const larga = new Azar(semilla, 'larga').suerte(REGLAS.largas.cuantas) ? REGLAS.largas : { dureza: 100, aguante: 100 };
  const dureza = Math.round((media * temperamento.dureza * mina.dureza * larga.dureza) / 1000000);
  const medio = riesgo.fraccion();
  const { min: aMin, max: aMax } = REGLAS.aguante;
  // Una piedra dura también es algo más resistente: si no, las duras serían imposibles.
  const aguante = Math.round((aMin + (aMax - aMin) * medio) * (1 - REGLAS.aguantePorDureza / 100 + (REGLAS.aguantePorDureza / 100) * (media / ((min + max) / 2))) * (temperamento.aguante / 100) * (mina.aguante / 100) * (larga.aguante / 100) * (rareza / 100) * (vaiven / 100) * crecer(1, PARTIDA.aguantan, tanda - 1));
  const salta = riesgo.suerte(mina.fisuras), en = Math.round(riesgo.entre(REGLAS.fisuraEn.min, REGLAS.fisuraEn.max)), plano = riesgo.direccion();
  const tasacion = Math.round(riesgo.entre(VALOR.tasacion.min, VALOR.tasacion.max) * apuesta);
  const cara = nivelMina(mina) >= 2 || tamano.id === 'gigante', { dobles } = CARACTERES;
  const segundo = hay.caracteres === SEIS_CARACTERES ? (mina.dos ? segundoDeAntes(semilla, temperamento) : '') : segundoDe(semilla, temperamento, mina.dos ? 1000 : Math.max(dobles[mejor] ?? 0, cara ? dobles.cara! : 0));

  return {
    version: VERSION_JUEGO, semilla,
    mina: mina.id, mineral: mineral.id, forma: forma.id, tamano: tamano.id, color: color.id,
    temperamento: temperamento.id,
    recubrimiento: capas.recubrimiento, interior: capas.interior, anomalia: capas.anomalia, asoma,
    roca: roca.id, expresion: expresion.id,
    dureza, aguante, confusion: REGLAS.confusion[mejor]!, fisura: fijos.fisura !== undefined ? fijos.fisura : salta ? { en, normal: plano } : null, tasacion,
    tanda, precio: redondear(crecer((VALOR.precio * tamano.precio * mina.precio) / 100, PARTIDA.encarece, tanda - 1)), fractura, vetas,
    ...(segundo ? { segundo } : {}), ...(diamante ? { diamante: true as const } : {}),
  };
}

/** 0 = zona sana, 1 = cerca de una veta, 2 = sobre la veta. */
export function debilidad(p: Piedra, zona: number): 0 | 1 | 2 {
  const d = ZONAS[zona]!;
  const mirar = (distancia: number): 0 | 1 | 2 => (distancia < 0.15 ? 2 : distancia < 0.29 ? 1 : 0);
  let peor = mirar(Math.abs(punto(d, p.fractura)));
  for (const v of p.vetas) {
    if (punto(d, v.centro) < v.alcance) continue;
    const m = mirar(Math.abs(punto(d, v.normal)));
    if (m > peor) peor = m;
  }
  return peor;
}
