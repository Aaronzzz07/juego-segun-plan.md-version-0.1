// Una piedra completa en pantalla: dos mitades, sus cristales y lo que le han hecho los golpes.
import * as THREE from 'three';
import type { AjustesCalidad } from '../config.ts';
import { minaDe } from '../datos/minas.ts';
import { type Capa, type Mutacion } from '../datos/mutaciones.ts';
import { EXPRESIONES, type Expresion, rocaDe } from '../datos/rasgos.ts';
import { Azar, type Vec3, mezclar } from '../reglas/azar.ts';
import { mutacionDe } from '../reglas/capas.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { Cristales, type Sitio, espolvorear, sembrar } from './cristales.ts';
import { EFECTOS_RECUBRIMIENTO } from './efectos.ts';
import { Figura } from './figuras.ts';
import { Forma } from './forma.ts';
import { Galaxia } from './galaxia.ts';
import { Grietas } from './grietas.ts';
import type { Horno } from './horno.ts';
import { esInventada } from '../datos/inventos.ts';
import { type Dentro, interiorDe } from './interiores.ts';
import { Geodita, florDe, espejoDe } from './joyas.ts';
import { Liquido } from './liquido.ts';
import { type UniformsPared, materialPared } from './pared.ts';
import { Pompas } from './pompas.ts';
import { type Paso, soltar } from './programas.ts';
import { Puas } from './puas.ts';
import { type TexturasRoca, type UniformsRoca, hornearRoca, materialRoca, paletaDe, paletaMutacion, texturasRoca, vestirRoca } from './roca.ts';
import { Volumen } from './volumen.ts';

export interface Contexto { horno: Horno; ajustes: AjustesCalidad; nitido: THREE.CubeTexture; dpr: number }

/** Algo que flota en el hueco. `arriba` = se endereza solo, como lo haría de verdad. */
interface Flota { cual: string; /** 1 = siempre en la mitad que queda delante; -1 = en la otra. */ lado?: 1 | -1; pieza: { grupo: THREE.Group; actualizar(tiempo: number, encendido: number, camara: THREE.Camera, alto: number): void; liberar(): void }; arriba: number }
export interface Mitad {
  signo: number; grupo: THREE.Group; cascara: THREE.Mesh; pared: THREE.Mesh; cristales: Cristales[];
  /** Puntos repartidos por la cáscara, para saber a qué altura descansa sobre la mesa. */
  puntos: Float32Array; centro: THREE.Vector3; boca: THREE.Vector3; flota: Flota[];
  /** Cristales que salen hacia fuera. */
  puas: Puas | null;
}

export interface Colores {
  /** Luz que sale ahora mismo: cambia cuando asoma lo de dentro. */
  luz: THREE.Color; luz2: THREE.Color; roca: THREE.Color; barro: THREE.Color; cristal: THREE.Color;
  /** Los tres colores de cada capa. */
  capa: Record<Capa, [THREE.Color, THREE.Color, THREE.Color]>;
}

const v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

/** Cómo descansa una piedra antes de tocarla: igual en el estante que en la mesa. */
export function posturaInicial(p: Piedra): THREE.Quaternion {
  const a = new Azar(p.semilla, 'postura');
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...p.fractura), new THREE.Vector3(a.entre(-0.7, 0.7), 1, a.entre(-0.5, 0.5)).normalize());
  return q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.entre(0, 6.28)));
}

/** Dos golpes seguidos y una pausa. De 0 a 1. */
export function pulso(t: number): number { const u = (t % 1.05) / 1.05, g = (x: number, d: number): number => (x < 0 ? 0 : Math.min(1, x / 0.035) * Math.exp(-x * d)); return Math.min(1, g(u, 13) + 0.75 * g(u - 0.27, 11)); }

/** Lo que brilla el canto de una piedra con una anomalía inventada: así se ve siempre de qué color es. */
const HALO = 0.85;
export class VistaPiedra {
  readonly raiz = new THREE.Group();
  readonly piedra: Piedra;
  readonly forma: Forma;
  readonly expresion: Expresion;
  readonly recubrimiento: Mutacion; readonly interior: Mutacion; readonly anomalia: Mutacion;
  mitades: Mitad[] = [];
  grietas!: Grietas;
  uRoca!: UniformsRoca; uPared!: UniformsPared;
  colores!: Colores;
  /** Lo que ya se ha dejado ver de cada capa, de 0 a 1. */
  readonly visto: Record<Capa, number> = { recubrimiento: 0, interior: 0, anomalia: 0 };
  /** Orientación y altura de la piedra cerrada. */
  readonly giro = new THREE.Quaternion();
  encendido = 0;
  brillo = 0.5;
  /** Fuerza del último rayo de la tormenta y dónde ha caído. */
  rayo = 0;
  lista = false;
  /** Vueltas de la malla de la cáscara: lo usa la rotura para coser las mitades. */
  malla = 0;
  private ctx: Contexto;
  private mats: THREE.Material[] = [];
  private tex!: TexturasRoca;
  private asoman: Partial<Record<Capa, boolean>> = {};
  private luces!: { antes: [THREE.Color, THREE.Color]; luego: [THREE.Color, THREE.Color] };
  private brilloDentro = 1;
  /** Nube de tormenta que flota sobre la piedra cerrada. */
  private nube: Volumen | null = null; private cerrada = true;

  constructor(ctx: Contexto, piedra: Piedra) {
    this.ctx = ctx; this.piedra = piedra; this.forma = new Forma(piedra);
    this.expresion = EXPRESIONES.find((e) => e.id === piedra.expresion)!;
    this.recubrimiento = mutacionDe(piedra, 'recubrimiento'); this.interior = mutacionDe(piedra, 'interior'); this.anomalia = mutacionDe(piedra, 'anomalia');
    this.giro.copy(posturaInicial(piedra));
  }

  /** Se construye a trozos para poder preparar la siguiente piedra sin tirones. Con `esperar`, sin parar nunca la pantalla. */
  *construir(esperar = false): Generator<Paso> {
    const { ctx, piedra: p, forma } = this, aj = ctx.ajustes, mina = minaDe(p.mina);
    this.malla = aj.mallaRoca;
    const { mineral, paleta } = paletaDe(p), roca = rocaDe(p.roca)!, barro = mina.barro || roca.barro;
    const mutR = paletaMutacion(mezclar(p.semilla, 0), this.recubrimiento.paletas), mutI = paletaMutacion(p.semilla, this.interior.paletas), mutA = paletaMutacion(mezclar(p.semilla, 3), this.anomalia.paletas);
    const col = (h: string): THREE.Color => new THREE.Color(h);
    // Eje por el que cambian de color las piedras de dos tonos y las de arcoíris: las dos mitades lo enseñan.
    const g = new Azar(p.semilla, 'mezcla').entre(0, 6.28), eje: Vec3 = [0, 1, 2].map((i) => forma.U[i]! * Math.cos(g) + forma.V[i]! * Math.sin(g)) as Vec3, ancho = (forma.hueco(eje) + forma.hueco([-eje[0], -eje[1], -eje[2]])) / 2;
    const d: Dentro = interiorDe(p, mineral, paleta, eje, ancho, this.interior.efecto, mutI, this.anomalia.efecto, mutA, mina.cristal);
    const luz = col(paleta.luz), luz2 = luz.clone().lerp(col(paleta.punta), 0.25);
    this.luces = { antes: [luz, luz2], luego: [d.luz, d.luz2] }; this.brilloDentro = d.brillo;
    this.colores = { luz: luz.clone(), luz2: luz2.clone(), roca: col(roca.colores[0]), barro: col(barro).multiplyScalar(0.5), cristal: d.cristal.punta.clone(), capa: { recubrimiento: mutR, interior: mutI, anomalia: mutA } };

    const r = materialRoca([this.recubrimiento.efecto, this.anomalia.efecto]); this.uRoca = r.u; r.material.envMapIntensity = 0.5;
    this.tex = texturasRoca(aj.caraRoca);
    this.grietas = new Grietas(forma, p.semilla, aj.caraGrieta);
    r.u.tRelieve.value = this.tex.relieve.texture; r.u.tColor.value = this.tex.color.texture; r.u.tExtra.value = this.tex.extra.texture; r.u.tDano.value = this.grietas.textura;
    vestirRoca(r.u, p); r.u.uLuz.value = this.colores.luz; r.u.uLuz2.value = this.colores.luz2;
    const ef = EFECTOS_RECUBRIMIENTO[this.recubrimiento.efecto]!;
    r.u.uDestello.value = ef.destello; r.u.uVivo.value = ef.vivo ?? 0; r.u.uM0.value.copy(ef.viva ? col(ef.viva) : mutR[0]); r.u.uM1.value.copy(mutR[1]);
    if (this.recubrimiento.id !== 'normal') { r.u.uCubre.value.w = 0; r.u.uCostra.value.set(roca.colores[0]).lerp(col(barro), 0.55).multiplyScalar(0.62); }
    r.u.uAnomalia.value.copy(mutA[0]); r.u.uAnomalia2.value.copy(mutA[1]);
    yield;
    yield* hornearRoca(ctx.horno, p, forma, this.tex, esperar);

    const w = materialPared(); this.uPared = w.u;
    paleta.bandas.forEach((b, i) => w.u.uB.value[i]!.set(d.bandas?.[i] ?? b));
    w.u.uRoca.value.set(roca.colores[0]); w.u.uLuz.value.copy(d.luz);
    w.u.uCristal.value.copy(d.cristal.base).lerp(d.cristal.punta, 0.55);
    w.u.uS.value.set(...forma.origen).multiplyScalar(0.21);
    w.u.uBandas.value = new Azar(p.semilla, 'bandas').entre(3.5, 9);
    if (d.rayas) w.u.uBandas.value = d.rayas;
    const filones = this.recubrimiento.efecto === 'filones'; w.u.uFilon.value.copy(filones || !d.filon ? mutR[0] : d.filon); w.u.uFilones.value = filones || d.filon ? 1 : 0;
    w.u.uAncho.value = Math.min(1, Math.max(0, (forma.grosor - 0.25) / 0.14));
    w.u.uNegro.value = d.negro; w.u.uMezcla.value = d.sinMezcla ? 0 : d.cristal.mezcla ?? 0; w.u.uEje.value.set(eje[0], eje[1], eje[2], ancho);
    if (d.cristal.luz2) { w.u.uLuzB.value.copy(d.cristal.luz2); w.u.uCristal2.value.copy(d.cristal.base2!).lerp(d.cristal.punta2!, 0.55); }
    this.mats = [r.material, w.material];

    let rm = 9; for (let i = 0; i < 24; i++) rm = Math.min(rm, forma.hueco(forma.aro((i / 24) * 6.2832)));
    for (const signo of [1, -1]) {
      const grupo = new THREE.Group();
      const cascara = new THREE.Mesh(forma.cascara(signo, aj.mallaRoca), r.material); yield;
      const pared = new THREE.Mesh(forma.interior(signo, aj.mallaRoca), w.material); yield;
      const sitios = sembrar(forma, signo, d.habito, d.talla, d.densidad ?? mineral.densidad, p.semilla, Math.round(aj.cristales * d.cuantos), 0, d.pareja); yield;
      const aparte = (s: Sitio): boolean => d.tercero!.entre(s.p), cristales = [new Cristales(d.tercero ? sitios.filter((s) => !aparte(s)) : sitios, d.habito, p.semilla, d.cristal, ctx.nitido, aj.refraccion)];
      if (d.tercero) cristales.push(new Cristales(sitios.filter(aparte), d.habito, p.semilla, d.tercero.cristal, ctx.nitido, aj.refraccion));
      for (const o of d.otros) { cristales.push(new Cristales(espolvorear(sitios, o.semilla, o.talla), o.habito, o.semilla, o.cristal, ctx.nitido, 0)); yield; }
      if (d.agujas) {
        const finas = sembrar(forma, signo, 'agujas', 0.3, 1.5, mezclar(p.semilla, 9), Math.round(aj.cristales * 1.1), 0.25); yield;
        cristales.push(new Cristales(finas, 'agujas', p.semilla, { base: d.agujas.base, punta: d.agujas.punta, luz: d.luz.clone(), densidad: 0.35, lechoso: 1.5 }, ctx.nitido, Math.min(1, aj.refraccion)));
      }
      if (p.diamante && signo > 0) {
        // Un solo octaedro enorme, clavado en el fondo del hueco.
        const f = forma.A, h = forma.hueco(f), s = rm * 0.44, q = new THREE.Quaternion(...new Azar(p.semilla, 'diamante').direccion(), 0.6).normalize();
        cristales.push(new Cristales([{ p: [f[0] * (h - s * 1.5), f[1] * (h - s * 1.5), f[2] * (h - s * 1.5)], q, s, variante: 0, v: [0.4, 0.5, 0.2, 0.15] }], 'octaedros', p.semilla, { base: col('#bfe2ff'), punta: col('#f4fbff'), luz: col('#cfeaff').multiplyScalar(2.6), densidad: 0.05, lechoso: 0.1 }, ctx.nitido, aj.refraccion));
      }
      cascara.castShadow = pared.castShadow = cascara.receiveShadow = pared.receiveShadow = aj.sombras > 0;
      const pos = cascara.geometry.getAttribute('position'), n = Math.floor(pos.count / 9), puntos = new Float32Array(n * 3), centro = new THREE.Vector3();
      for (let i = 0; i < n; i++) { v1.fromBufferAttribute(pos, i * 9); puntos.set([v1.x, v1.y, v1.z], i * 3); centro.add(v1); }
      centro.divideScalar(n).multiplyScalar(0.8);
      const boca = new THREE.Vector3(...forma.A).multiplyScalar(-signo);
      const flota = d.flota.map(({ receta, colores }): Flota => {
        const s = mezclar(p.semilla, signo + 5);
        const pieza = receta === 'galaxia' ? new Galaxia(s, colores, aj.pasosGalaxia, ctx.dpr) : receta === 'pompas' ? new Pompas(s, colores, rm, boca) : new Volumen(receta, s, colores, aj.pasosGalaxia);
        if (receta !== 'pompas') {
          pieza.grupo.scale.setScalar(rm * (receta === 'agujero' ? 1.25 : receta === 'aurora' ? 1.32 : receta === 'sol' ? 1.1 : receta === 'niebla' ? 1.42 : receta === 'tormenta' ? 1.12 : 0.93));
          pieza.grupo.position.copy(boca).multiplyScalar(rm * (receta === 'sol' ? 0.08 : receta === 'agujero' ? 0.22 : receta === 'aurora' ? 0.12 : receta === 'niebla' ? -0.05 : receta === 'tormenta' ? -0.05 : -0.16));
          const suelto = receta === 'niebla' ? 0.15 : 0.55;
          pieza.grupo.quaternion.setFromUnitVectors(Y, boca.clone().add(new THREE.Vector3(...new Azar(p.semilla, 'postura-galaxia').direccion()).multiplyScalar(suelto)).normalize());
        }
        grupo.add(pieza.grupo);
        return { cual: receta, pieza, arriba: receta === 'aurora' ? 0.55 : receta === 'agujero' ? 0.42 : receta === 'tormenta' ? 0.3 : 0 };
      });
      for (const { cual, colores, lado } of d.piezas) {
        if (lado && lado !== signo) continue;
        const s = mezclar(p.semilla, signo + 11), giro = new THREE.Quaternion().setFromUnitVectors(Y, boca); yield;
        if (cual === 'pompas') { const x = new Pompas(s, colores, rm, boca); grupo.add(x.grupo); flota.push({ cual, pieza: x, arriba: 0 }); continue; }
        const pieza = cual === 'agua' || cual === 'miel' || cual === 'ambar' ? new Liquido(cual, s, colores, forma, rm, giro, ctx.nitido) : cual === 'flor' ? florDe(s, colores, ctx.nitido, aj.refraccion) : cual === 'espejo' ? espejoDe(s, colores, ctx.nitido, aj.refraccion)
          : cual === 'geoda' ? new Geodita(p, signo, colores, ctx.nitido, aj, giro) : new Figura(cual, s, colores, forma, rm, giro);
        pieza.grupo.scale.setScalar(rm * (cual === 'ciudad' ? 1.14 : cual === 'esqueleto' ? 1.12 : 1)); pieza.grupo.quaternion.copy(giro); grupo.add(pieza.grupo); flota.push({ cual, lado, pieza, arriba: cual === 'ciudad' ? 0.3 : 0 });
      }
      const puas = this.recubrimiento.efecto === 'puas' ? new Puas(forma, signo, p.semilla, { base: mutR[1].clone().lerp(mutR[0], 0.35), punta: mutR[0], luz: mutR[2].clone().multiplyScalar(0.7), densidad: 0.22, lechoso: 0.7 }, ctx.nitido, aj.refraccion) : null;
      if (puas) grupo.add(puas.cristales.grupo);
      grupo.add(cascara, pared, ...cristales.map((c) => c.grupo));
      this.raiz.add(grupo);
      this.mitades.push({ signo, grupo, cascara, pared, cristales, puntos, centro, boca, flota, puas });
      yield;
    }
    if (this.anomalia.efecto === 'tormenta') { this.nube = new Volumen('tormenta', mezclar(p.semilla, 8), mutA, aj.pasosGalaxia); this.nube.grupo.visible = false; this.raiz.add(this.nube.grupo); }
    this.verInterior(false);
    this.posarCerrada(0);
    this.lista = true;
  }

  /** `m` es la mitad que va a quedar delante: lo que solo está en una de las dos se cambia a su sitio. */
  poner(m: Mitad): void {
    const otra = this.mitades.find((x) => x !== m)!, van = otra.flota.filter((f) => f.lado === 1), vienen = m.flota.filter((f) => f.lado === -1); if (!van.length && !vienen.length) return;
    for (const [de, a, l] of [[otra, m, van], [m, otra, vienen]] as const) for (const f of l) { de.flota.splice(de.flota.indexOf(f), 1); a.flota.push(f); a.grupo.add(f.pieza.grupo); f.pieza.grupo.quaternion.setFromUnitVectors(Y, a.boca); }
  }

  verInterior(si: boolean): void {
    this.uRoca.uSolapa.value = si ? 0 : 1;
    this.cerrada = !si; const deja = si || this.transparente;
    for (const m of this.mitades) { m.pared.visible = deja; for (const c of m.cristales) c.grupo.visible = deja; for (const f of m.flota) f.pieza.grupo.visible = si; }
  }

  /** Se ve lo de dentro a través de la roca. */
  private get transparente(): boolean { return this.recubrimiento.efecto === 'invisible' && this.visto.recubrimiento > 0; }

  /** Una capa se deja ver, desde ese punto de la piedra. `yaMismo` se salta la transición. */
  asomar(c: Capa, desde: Vec3, yaMismo = false): void {
    if (this[c].id === 'normal' || this.asoman[c]) return;
    this.asoman[c] = true;
    if (c === 'recubrimiento') { const [x, y, z] = desde; this.uRoca.uCubre.value.set(x, y, z, 0.001); }
    if (yaMismo) { this.visto[c] = 0.9999; this.revelar(1); }
  }
  /** Enseña de golpe todo lo que quede: la piedra se ha abierto o se ha roto. */
  asomarTodo(): void { for (const c of ['recubrimiento', 'interior', 'anomalia'] as const) this.asomar(c, [0, 1, 0], true); }
  asomo(c: Capa): boolean { return this.asoman[c] === true; }
  /** Adelanta las transiciones de lo que está asomando. */
  revelar(dt: number): void {
    const u = this.uRoca;
    for (const c of ['recubrimiento', 'interior', 'anomalia'] as const) if (this.asoman[c] && this.visto[c] < 1) this.visto[c] = Math.min(1, this.visto[c] + dt / (c === 'recubrimiento' ? 1.25 : 0.8));
    const suave = (x: number): number => x * x * (3 - 2 * x), r = this.visto.recubrimiento, i = suave(this.visto.interior);
    if (r > 0 && this.cerrada && this.recubrimiento.efecto === 'invisible') this.verInterior(false);
    for (const m of this.mitades) if (m.puas && r > 0 && m.puas.crecidas < 1) { const { x, y, z } = u.uCubre.value; m.puas.crecer(r > 0.999 ? 1 : r, [x, y, z]); }
    if (r > 0) { u.uCubre.value.w = r; u.uLimpia.value = 0.62 * suave(r); (this.mats[0] as THREE.MeshStandardMaterial).envMapIntensity = 0.5 + 0.45 * r; }
    this.colores.luz.copy(this.luces.antes[0]).lerp(this.luces.luego[0], i); this.colores.luz2.copy(this.luces.antes[1]).lerp(this.luces.luego[1], i);
    u.uArco.value = this.interior.efecto === 'arcoiris' ? i : 0;
  }

  /** Vuelve a pintar la roca con las vetas en otro sitio, poco a poco. Usa lo mismo que ya la pintó. */
  moverVetas(p: Piedra): Generator<Paso> { return hornearRoca(this.ctx.horno, p, this.forma, this.tex, false); }
  /** Altura a la que hay que poner el centro para que apoye en la mesa. */
  soporte(q: THREE.Quaternion, mitades: Mitad[] = this.mitades): number {
    const d = v1.set(0, -1, 0).applyQuaternion(q1.copy(q).invert());
    let max = 0;
    for (const m of mitades) { const p = m.puntos; for (let i = 0; i < p.length; i += 3) { const k = p[i]! * d.x + p[i + 1]! * d.y + p[i + 2]! * d.z; if (k > max) max = k; } if (m.puas?.crecidas) max = Math.max(max, m.puas.alcance(d)); }
    return max;
  }
  posarCerrada(alzada: number, x = 0, z = 0): void {
    const y = this.soporte(this.giro) + alzada;
    for (const m of this.mitades) { m.grupo.position.set(x, y, z); m.grupo.quaternion.copy(this.giro); }
  }
  get centro(): THREE.Vector3 { return this.mitades[0]!.grupo.position; }
  /** Pasa un punto o dirección del mundo a coordenadas de la piedra. */
  aLocal(p: THREE.Vector3): Vec3 { const m = this.mitades[0]!.grupo; v1.copy(p).sub(m.position).applyQuaternion(q1.copy(m.quaternion).invert()).normalize(); return [v1.x, v1.y, v1.z]; }
  aMundo(d: Vec3, elevado = 1): THREE.Vector3 { const m = this.mitades[0]!.grupo, r = this.forma.radio(d) * elevado; return new THREE.Vector3(d[0] * r, d[1] * r, d[2] * r).applyQuaternion(m.quaternion).add(m.position); }
  normalMundo(d: Vec3): THREE.Vector3 { return new THREE.Vector3(...this.forma.normal(d, this.forma.radio)).applyQuaternion(this.mitades[0]!.grupo.quaternion); }
  /** Centro de la nube de tormenta, si la hay y se ve. */
  get sitioNube(): THREE.Vector3 | null { return this.nube?.grupo.visible ? this.nube.grupo.position : null; }

  actualizar(tiempo: number, camara: THREE.Camera, alto: number, foco: THREE.Vector3): void {
    const u = this.uRoca, k = this.visto.anomalia, late = this.anomalia.efecto === 'latido' ? pulso(tiempo) * k : 0;
    u.uTiempo.value = tiempo; u.uFocoVista.value.copy(foco).transformDirection(camara.matrixWorldInverse);
    if (this.anomalia.efecto === 'tibia') u.uCalor.value = k; else if (this.anomalia.efecto === 'fluorescente') u.uNeon.value = k; else if (esInventada(this.anomalia.id)) u.uCalor.value = HALO * k; if (this.anomalia.efecto === 'agujero') u.uVacio.value = k;
    u.uPulso.value = late; u.uRara.value = k;
    const brillo = this.brillo * (1 + 0.9 * late);
    // Si la roca no se ve, lo de dentro alumbra aunque esté cerrada.
    const encendido = this.cerrada && this.transparente ? Math.max(this.encendido, 0.85 * this.visto.recubrimiento) : this.encendido;
    this.uPared.uBrillo.value = brillo; this.uPared.uEncendido.value = encendido;
    for (const m of this.mitades) {
      for (const c of m.cristales) {
        const w = c.comunes;
        w.uTiempo!.value = tiempo; w.uBrillo!.value = brillo * this.brilloDentro; w.uEncendido!.value = encendido;
        w.uBoca!.value.copy(m.boca).applyQuaternion(m.grupo.quaternion); w.uCentro!.value.copy(m.grupo.position); w.uRadio!.value = this.forma.escala * 0.8;
      }
      if (m.puas) m.puas.cristales.comunes.uTiempo!.value = tiempo;
      for (const { pieza, arriba } of m.flota) {
        if (!pieza.grupo.visible) continue;
        if (arriba) { v1.copy(Y).applyQuaternion(q1.copy(m.grupo.quaternion).invert()).multiplyScalar(1 - arriba).addScaledVector(m.boca, arriba).normalize(); pieza.grupo.quaternion.setFromUnitVectors(Y, v1); }
        if (pieza instanceof Volumen) { pieza.u.uRayo!.value = this.rayo; pieza.actualizar(tiempo, this.encendido, camara); }
        else pieza.actualizar(tiempo, this.encendido, camara, alto);
      }
    }
    if (this.nube) this.nube.grupo.visible = this.cerrada && k > 0;
    if (this.nube?.grupo.visible) {
      const e = this.forma.escala, g = this.nube.grupo, c = this.centro;
      g.position.set(c.x + 0.05 * Math.sin(tiempo * 0.5), c.y + this.soporte(this.giro) * 0.55 + e * 0.62, c.z); g.scale.set(e * 0.98, e * 0.42, e * 0.8);
      this.nube.u.uRayo!.value = this.rayo; this.nube.actualizar(tiempo, k, camara);
    }
  }

  liberar(): void {
    for (const m of this.mitades) { m.cascara.geometry.dispose(); m.pared.geometry.dispose(); for (const c of m.cristales) c.liberar(); for (const f of m.flota) f.pieza.liberar(); m.puas?.cristales.liberar(); }
    this.nube?.liberar();
    this.mats.forEach(soltar);
    for (const t of [this.tex?.relieve, this.tex?.color, this.tex?.extra]) t?.dispose();
    this.grietas?.liberar(); this.raiz.removeFromParent();
  }
}
