// Una piedra completa en pantalla: dos mitades, sus cristales y lo que le han hecho los golpes.
import * as THREE from 'three';
import type { AjustesCalidad } from '../config.ts';
import { INTERIORES, RECUBRIMIENTOS, type Mutacion, buscar } from '../datos/mutaciones.ts';
import { EXPRESIONES, ROCAS, type Expresion } from '../datos/rasgos.ts';
import { Azar, type Vec3, mezclar } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { Cristales, sembrar } from './cristales.ts';
import { EFECTOS_RECUBRIMIENTO } from './efectos.ts';
import { Forma } from './forma.ts';
import { Galaxia } from './galaxia.ts';
import { Grietas } from './grietas.ts';
import type { Horno } from './horno.ts';
import { type UniformsPared, materialPared } from './pared.ts';
import { type TexturasRoca, type UniformsRoca, hornearRoca, materialRoca, paletaDe, paletaMutacion, texturasRoca } from './roca.ts';

export interface Contexto { horno: Horno; ajustes: AjustesCalidad; nitido: THREE.CubeTexture; dpr: number }

export interface Mitad {
  signo: number; grupo: THREE.Group; cascara: THREE.Mesh; pared: THREE.Mesh; cristales: Cristales;
  /** Puntos repartidos por la cáscara, para saber a qué altura descansa sobre la mesa. */
  puntos: Float32Array; centro: THREE.Vector3; boca: THREE.Vector3; galaxia: Galaxia | null;
}

export interface Colores { luz: THREE.Color; luz2: THREE.Color; roca: THREE.Color; barro: THREE.Color; cristal: THREE.Color; mutacion: THREE.Color }

const v1 = new THREE.Vector3(), q1 = new THREE.Quaternion();

/** Cómo descansa una piedra antes de tocarla: igual en el estante que en la mesa. */
export function posturaInicial(p: Piedra): THREE.Quaternion {
  const a = new Azar(p.semilla, 'postura');
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...p.fractura), new THREE.Vector3(a.entre(-0.7, 0.7), 1, a.entre(-0.5, 0.5)).normalize());
  return q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.entre(0, 6.28)));
}

export class VistaPiedra {
  readonly raiz = new THREE.Group();
  readonly piedra: Piedra;
  readonly forma: Forma;
  readonly expresion: Expresion;
  readonly recubrimiento: Mutacion; readonly interior: Mutacion;
  mitades: Mitad[] = [];
  grietas!: Grietas;
  uRoca!: UniformsRoca; uPared!: UniformsPared;
  colores!: Colores;
  /** Orientación y altura de la piedra cerrada. */
  readonly giro = new THREE.Quaternion();
  encendido = 0;
  brillo = 0.5;
  lista = false;
  /** Vueltas de la malla de la cáscara: lo usa la rotura para coser las mitades. */
  malla = 0;
  private ctx: Contexto;
  private mats: THREE.Material[] = [];
  private tex!: TexturasRoca;

  constructor(ctx: Contexto, piedra: Piedra) {
    this.ctx = ctx; this.piedra = piedra; this.forma = new Forma(piedra);
    this.expresion = EXPRESIONES.find((e) => e.id === piedra.expresion)!;
    this.recubrimiento = buscar(RECUBRIMIENTOS, piedra.recubrimiento);
    this.interior = buscar(INTERIORES, piedra.interior);
    this.giro.copy(posturaInicial(piedra));
  }

  /** Se construye a trozos para poder preparar la siguiente piedra sin tirones. */
  *construir(): Generator<void> {
    const { ctx, piedra: p, forma } = this, aj = ctx.ajustes;
    this.malla = aj.mallaRoca;
    const { mineral, paleta } = paletaDe(p), roca = ROCAS.find((r) => r.id === p.roca)!;
    const hayGalaxia = this.interior.efecto === 'galaxia';
    const mutI = paletaMutacion(p.semilla, this.interior.paletas), mutR = paletaMutacion(mezclar(p.semilla, 0), this.recubrimiento.paletas);
    const col = (h: string): THREE.Color => new THREE.Color(h);
    const luz = hayGalaxia ? mutI[0].clone().lerp(mutI[2], 0.15) : col(paleta.luz);
    this.colores = {
      luz, luz2: hayGalaxia ? mutI[1].clone() : luz.clone().lerp(col(paleta.punta), 0.25), roca: col(roca.colores[0]), barro: col(roca.barro).multiplyScalar(0.5),
      cristal: col(paleta.punta), mutacion: this.interior.id !== 'normal' ? mutI[1] : mutR[0],
    };

    const r = materialRoca(); this.uRoca = r.u; r.material.envMapIntensity = 0.5;
    if (this.recubrimiento.efecto !== 'ninguno') r.material.envMapIntensity = 0.95;
    this.tex = texturasRoca(aj.caraRoca);
    this.grietas = new Grietas(forma, p.semilla, aj.caraGrieta);
    r.u.tRelieve.value = this.tex.relieve.texture; r.u.tColor.value = this.tex.color.texture; r.u.tExtra.value = this.tex.extra.texture; r.u.tDano.value = this.grietas.textura;
    r.u.uBarro.value.set(roca.barro).multiplyScalar(0.8); r.u.uLuz.value.copy(luz); r.u.uLuz2.value.copy(this.colores.luz2);
    r.u.uDestello.value = EFECTOS_RECUBRIMIENTO[this.recubrimiento.efecto]!.destello;
    yield;
    yield* hornearRoca(ctx.horno, p, forma, this.tex);

    const w = materialPared(); this.uPared = w.u;
    paleta.bandas.forEach((b, i) => w.u.uB.value[i]!.set(b));
    w.u.uRoca.value.set(roca.colores[0]); w.u.uLuz.value.copy(luz);
    w.u.uCristal.value.set(paleta.base).lerp(col(paleta.punta), 0.55);
    w.u.uS.value.set(...forma.origen).multiplyScalar(0.21);
    w.u.uBandas.value = new Azar(p.semilla, 'bandas').entre(3.5, 9);
    w.u.uFilon.value.copy(mutR[0]); w.u.uFilones.value = this.recubrimiento.efecto === 'filones' ? 1 : 0;
    w.u.uAncho.value = Math.min(1, Math.max(0, (forma.grosor - 0.25) / 0.14));
    w.u.uNegro.value = hayGalaxia ? 1 : 0;
    this.mats = [r.material, w.material];

    const colores = {
      base: col(paleta.base), punta: col(paleta.punta), luz: luz.clone(),
      densidad: mineral.intensidad, lechoso: mineral.habito === 'laminas' || mineral.id === 'calcita' ? 1.1 : 0.55,
    };
    if (hayGalaxia) { colores.base = mutI[0].clone().lerp(col('#1a1438'), 0.45); colores.punta = mutI[1].clone().lerp(col('#0d0a24'), 0.35); colores.densidad = 0.9; colores.lechoso = 0.2; }

    for (const signo of [1, -1]) {
      const grupo = new THREE.Group();
      const cascara = new THREE.Mesh(forma.cascara(signo, aj.mallaRoca), r.material); yield;
      const pared = new THREE.Mesh(forma.interior(signo, aj.mallaRoca), w.material); yield;
      const cuantos = hayGalaxia ? Math.round(aj.cristales * 0.8) : aj.cristales;
      const sitios = sembrar(forma, signo, mineral.habito, mineral.talla * (hayGalaxia ? 0.55 : 1), mineral.densidad, p.semilla, cuantos); yield;
      const cristales = new Cristales(sitios, mineral.habito, p.semilla, colores, ctx.nitido, aj.refraccion);
      cascara.castShadow = pared.castShadow = cascara.receiveShadow = pared.receiveShadow = aj.sombras > 0;
      const pos = cascara.geometry.getAttribute('position'), n = Math.floor(pos.count / 9), puntos = new Float32Array(n * 3), centro = new THREE.Vector3();
      for (let i = 0; i < n; i++) { v1.fromBufferAttribute(pos, i * 9); puntos.set([v1.x, v1.y, v1.z], i * 3); centro.add(v1); }
      centro.divideScalar(n).multiplyScalar(0.8);
      let galaxia: Galaxia | null = null;
      if (hayGalaxia) {
        galaxia = new Galaxia(mezclar(p.semilla, signo + 5), mutI, aj.pasosGalaxia, ctx.dpr);
        const a = new Azar(p.semilla, 'postura-galaxia');
        let rm = 9; for (let i = 0; i < 24; i++) rm = Math.min(rm, forma.hueco(forma.aro((i / 24) * 6.2832)));
        galaxia.grupo.scale.setScalar(rm * 0.93);
        galaxia.grupo.position.set(...forma.A).multiplyScalar(signo * rm * 0.16);
        galaxia.grupo.quaternion.setFromUnitVectors(v1.set(0, 1, 0), new THREE.Vector3(...forma.A).multiplyScalar(-signo).add(new THREE.Vector3(...a.direccion()).multiplyScalar(0.55)).normalize());
        grupo.add(galaxia.grupo);
      }
      grupo.add(cascara, pared, cristales.grupo);
      this.raiz.add(grupo);
      this.mitades.push({ signo, grupo, cascara, pared, cristales, puntos, centro, boca: new THREE.Vector3(...forma.A).multiplyScalar(-signo), galaxia });
      yield;
    }
    this.verInterior(false);
    this.posarCerrada(0);
    this.lista = true;
  }

  verInterior(si: boolean): void {
    this.uRoca.uSolapa.value = si ? 0 : 1;
    for (const m of this.mitades) { m.pared.visible = si; m.cristales.grupo.visible = si; if (m.galaxia) m.galaxia.grupo.visible = si; }
  }

  /** Altura a la que hay que poner el centro para que apoye en la mesa. */
  soporte(q: THREE.Quaternion, mitades: Mitad[] = this.mitades): number {
    const d = v1.set(0, -1, 0).applyQuaternion(q1.copy(q).invert());
    let max = 0;
    for (const m of mitades) { const p = m.puntos; for (let i = 0; i < p.length; i += 3) { const k = p[i]! * d.x + p[i + 1]! * d.y + p[i + 2]! * d.z; if (k > max) max = k; } }
    return max;
  }
  posarCerrada(alzada: number): void {
    const y = this.soporte(this.giro) + alzada;
    for (const m of this.mitades) { m.grupo.position.set(0, y, 0); m.grupo.quaternion.copy(this.giro); }
  }
  get centro(): THREE.Vector3 { return this.mitades[0]!.grupo.position; }
  /** Pasa un punto o dirección del mundo a coordenadas de la piedra. */
  aLocal(p: THREE.Vector3): Vec3 { const m = this.mitades[0]!.grupo; v1.copy(p).sub(m.position).applyQuaternion(q1.copy(m.quaternion).invert()).normalize(); return [v1.x, v1.y, v1.z]; }
  aMundo(d: Vec3, elevado = 1): THREE.Vector3 { const m = this.mitades[0]!.grupo, r = this.forma.radio(d) * elevado; return new THREE.Vector3(d[0] * r, d[1] * r, d[2] * r).applyQuaternion(m.quaternion).add(m.position); }
  normalMundo(d: Vec3): THREE.Vector3 { return new THREE.Vector3(...this.forma.normal(d, this.forma.radio)).applyQuaternion(this.mitades[0]!.grupo.quaternion); }

  actualizar(tiempo: number, camara: THREE.Camera, alto: number, foco: THREE.Vector3): void {
    this.uRoca.uTiempo.value = tiempo; this.uRoca.uFocoVista.value.copy(foco).transformDirection(camara.matrixWorldInverse);
    this.uPared.uBrillo.value = this.brillo; this.uPared.uEncendido.value = this.encendido;
    for (const m of this.mitades) {
      const u = m.cristales.comunes;
      u.uTiempo!.value = tiempo; u.uBrillo!.value = this.brillo * (m.galaxia ? 0.3 : 1); u.uEncendido!.value = this.encendido;
      u.uBoca!.value.copy(m.boca).applyQuaternion(m.grupo.quaternion); u.uCentro!.value.copy(m.grupo.position); u.uRadio!.value = this.forma.escala * 0.8;
      if (m.galaxia?.grupo.visible) m.galaxia.actualizar(tiempo, this.encendido, camara, alto);
    }
  }

  liberar(): void {
    for (const m of this.mitades) { m.cascara.geometry.dispose(); m.pared.geometry.dispose(); m.cristales.liberar(); m.galaxia?.liberar(); }
    this.mats.forEach((m) => m.dispose());
    for (const t of [this.tex?.relieve, this.tex?.color, this.tex?.extra]) t?.dispose();
    this.grietas?.liberar(); this.raiz.removeFromParent();
  }
}
