// Una piedra es una lista de datos. El dibujo, el sonido y las reglas salen de aquí.
import { MUESTRA, PARTIDA, REGLAS, VALOR, VERSION_JUEGO } from '../config.ts';
import { ANOMALIAS, INTERIORES, RECUBRIMIENTOS, buscar } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { EXPRESIONES, FORMAS, MINAS, ROCAS, TAMANOS, TEMPERAMENTOS } from '../datos/rasgos.ts';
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
  /** Textura de la roca y qué señales le salen con más fuerza. */
  roca: string;
  expresion: string;
  /** Lo que cuesta abrirla. */
  dureza: number;
  /** El castigo que soporta antes de romperse. Nunca se enseña. */
  aguante: number;
  fisura: Fisura | null;
  /** Tasación propia (%). */
  tasacion: number;
  /** Tanda en la que salió a la venta y lo que costaba. */
  tanda: number; precio: number;
  /** Eje de la veta principal: por ahí se parte la piedra. */
  fractura: Vec3;
  vetas: Veta[];
}

/** Rasgos que se pueden fijar a mano (galería y pruebas). */
export type Fijos = Partial<Pick<Piedra, 'mineral' | 'color' | 'forma' | 'tamano' | 'recubrimiento' | 'interior' | 'roca' | 'expresion' | 'temperamento' | 'fisura'>>;

/** Multiplica n veces por un porcentaje, sin funciones que cambien según el navegador. */
export function crecer(base: number, porcentaje: number, n: number): number { for (let i = 0; i < n; i++) base = (base * porcentaje) / 100; return base; }
/** Precios redondos: de 5 en 5 hasta mil, de 50 en 50 hasta diez mil… */
export function redondear(n: number): number { let paso = PARTIDA.redondeo; while (n >= paso * 200) paso *= 10; return Math.max(1, Math.round(n / paso)) * paso; }

export function crearPiedra(semilla: number, fijos: Fijos = {}, tanda = 1): Piedra {
  semilla = semilla >>> 0;
  const rasgos = new Azar(semilla, 'rasgos');
  const mineral = MINERALES.find((m) => m.id === fijos.mineral) ?? rasgos.elegir(MINERALES);
  const color = mineral.paletas.find((p) => p.id === fijos.color) ?? new Azar(semilla, 'color').elegir(mineral.paletas);
  const aspecto = new Azar(semilla, 'aspecto');
  const forma = FORMAS.find((f) => f.id === fijos.forma) ?? aspecto.elegir(FORMAS);
  const tamano = TAMANOS.find((t) => t.id === fijos.tamano) ?? aspecto.porPeso(TAMANOS);
  const roca = ROCAS.find((r) => r.id === fijos.roca) ?? aspecto.elegir(ROCAS);
  const expresion = EXPRESIONES.find((e) => e.id === fijos.expresion) ?? aspecto.elegir(EXPRESIONES);

  const capas = new Azar(semilla, 'capas');
  const especial = (lista: typeof RECUBRIMIENTOS, miles: number): string => {
    const sale = capas.suerte(miles), cual = capas.entero(Math.max(1, lista.length - 1));
    return sale && lista.length > 1 ? lista[1 + cual]!.id : lista[0]!.id;
  };
  const recubrimiento = especial(RECUBRIMIENTOS, MUESTRA.recubrimientoEspecial);
  const interior = especial(INTERIORES, MUESTRA.interiorEspecial);

  const dentro = new Azar(semilla, 'dentro');
  const { min, max } = REGLAS.dureza;
  // Media de dos tiradas: abundan las piedras medias y escasean las extremas.
  const mezcla = (dentro.fraccion() + dentro.fraccion()) / 2;
  const dureza = Math.round((min + (max - min) * mezcla) * tamano.dureza);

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

  // El riesgo tiene su propio azar: así no cambia el aspecto de ninguna piedra.
  const riesgo = new Azar(semilla, 'riesgo');
  const temperamento = TEMPERAMENTOS.find((t) => t.id === fijos.temperamento) ?? riesgo.porPeso(TEMPERAMENTOS);
  const cubierta = fijos.recubrimiento ?? recubrimiento, relleno = fijos.interior ?? interior;
  const quita = (r: string): number => REGLAS.aguantePorRareza[r]!;
  const rareza = Math.min(quita(buscar(RECUBRIMIENTOS, cubierta).rareza), quita(buscar(INTERIORES, relleno).rareza));
  const medio = riesgo.fraccion();
  const { min: aMin, max: aMax } = REGLAS.aguante;
  // Una piedra dura también es algo más resistente: si no, las duras serían imposibles.
  const aguante = Math.round((aMin + (aMax - aMin) * medio) * (1 - REGLAS.aguantePorDureza / 100 + (REGLAS.aguantePorDureza / 100) * (dureza / ((min + max) / 2))) * (temperamento.aguante / 100) * (rareza / 100) * crecer(1, PARTIDA.aguantan, tanda - 1));
  const salta = riesgo.suerte(REGLAS.fisuras), en = Math.round(riesgo.entre(REGLAS.fisuraEn.min, REGLAS.fisuraEn.max)), plano = riesgo.direccion();
  const tasacion = Math.round(riesgo.entre(VALOR.tasacion.min, VALOR.tasacion.max));

  return {
    version: VERSION_JUEGO, semilla,
    mina: MINAS[0]!.id, mineral: mineral.id, forma: forma.id, tamano: tamano.id, color: color.id,
    temperamento: temperamento.id,
    recubrimiento: cubierta,
    interior: relleno,
    anomalia: ANOMALIAS[0]!.id,
    roca: roca.id, expresion: expresion.id,
    dureza, aguante, fisura: fijos.fisura !== undefined ? fijos.fisura : salta ? { en, normal: plano } : null, tasacion,
    tanda, precio: redondear(crecer(VALOR.precio * tamano.precio, PARTIDA.encarece, tanda - 1)), fractura, vetas,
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
