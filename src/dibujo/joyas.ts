// Piezas únicas hechas con los mismos cristales de siempre: una flor, un espejo y otra geoda dentro de la geoda.
import * as THREE from 'three';
import type { AjustesCalidad } from '../config.ts';
import { MINERALES } from '../datos/minerales.ts';
import { Azar, mezclar } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { type ColoresCristal, Cristales, type Sitio, sembrar } from './cristales.ts';
import { Forma } from './forma.ts';
import { type UniformsPared, materialPared } from './pared.ts';
import { soltar } from './programas.ts';

const Y = new THREE.Vector3(0, 1, 0), c0 = new THREE.Vector3(), b0 = new THREE.Vector3(), q0 = new THREE.Quaternion();

/** Un grupo de cristales colocado a mano. */
class Joya {
  readonly grupo = new THREE.Group();
  private tandas: Cristales[]; private arriba: THREE.Vector3;
  /** `arriba`: hacia dónde se abre el hueco, visto desde el grupo. */
  constructor(tandas: Cristales[], arriba = Y) { this.tandas = tandas; this.arriba = arriba; for (const t of tandas) this.grupo.add(t.grupo); }
  actualizar(tiempo: number, encendido: number): void {
    this.grupo.updateWorldMatrix(true, false); c0.setFromMatrixPosition(this.grupo.matrixWorld); b0.copy(this.arriba).applyQuaternion(this.grupo.getWorldQuaternion(q0));
    const r = this.grupo.matrixWorld.getMaxScaleOnAxis();
    for (const { comunes: u } of this.tandas) { u.uTiempo!.value = tiempo; u.uEncendido!.value = encendido * 1.2; u.uBrillo!.value = 0.4; u.uBoca!.value.copy(b0); u.uCentro!.value.copy(c0); u.uRadio!.value = r; }
  }
  liberar(): void { for (const t of this.tandas) t.liberar(); this.grupo.removeFromParent(); }
}

/** Pétalos en tres coronas alrededor de un botón. La base mira al fondo y se abre hacia la boca. */
export function florDe(semilla: number, m: readonly THREE.Color[], entorno: THREE.CubeTexture, refraccion: number): Joya {
  const a = new Azar(semilla, 'flor'), petalos: Sitio[] = [], boton: Sitio[] = [], M = new THREE.Matrix4(), gira = a.entre(0, 6.28), pie = -0.44;
  const v = (): [number, number, number, number] => [a.fraccion(), a.fraccion(), a.fraccion(), a.entre(0, 0.35)];
  for (const [n, abre, s, alto] of [[13, 1.2, 0.27, 0], [10, 0.82, 0.24, 0.04], [6, 0.42, 0.19, 0.08]] as const) for (let i = 0; i < n; i++) {
    const g = gira + abre * 3 + ((i + a.entre(-0.12, 0.12)) / n) * 6.2832, t = abre + a.entre(-0.06, 0.06), R = new THREE.Vector3(Math.cos(g), 0, Math.sin(g)), e = new THREE.Vector3(0, Math.cos(t), 0).addScaledVector(R, Math.sin(t)), cara = new THREE.Vector3(0, Math.sin(t), 0).addScaledVector(R, -Math.cos(t));
    const p = new THREE.Vector3(0, pie + alto, 0).addScaledVector(e, s * 0.5); petalos.push({ p: [p.x, p.y, p.z], q: new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(cara, e, new THREE.Vector3().crossVectors(cara, e))), s: s * a.entre(0.92, 1.08), variante: i % 4, v: v() });
  }
  for (let i = 0; i < 16; i++) { const g = i * 2.4, d = 0.028 * Math.sqrt(i) * 1.7, e = new THREE.Vector3(Math.cos(g) * d * 5, 1, Math.sin(g) * d * 5).normalize(); boton.push({ p: [Math.cos(g) * d, pie + 0.12, Math.sin(g) * d], q: new THREE.Quaternion().setFromUnitVectors(Y, e), s: 0.05 * a.entre(0.8, 1.15), variante: i % 4, v: v() }); }
  const blanco = new THREE.Color('#ffffff');
  return new Joya([
    new Cristales(petalos, 'laminas', semilla, { base: m[0]!.clone(), punta: m[0]!.clone().lerp(blanco, 0.18), luz: m[0]!.clone().lerp(m[2]!, 0.5), densidad: 0.95, lechoso: 1.0 }, entorno, refraccion),
    new Cristales(boton, 'barras', semilla, { base: m[1]!.clone(), punta: m[1]!.clone().lerp(blanco, 0.3), luz: m[1]!.clone(), densidad: 0.6, lechoso: 1.7 }, entorno, Math.min(1, refraccion)),
  ]);
}

/** Tres láminas de azogue, una grande y dos de apoyo, de cara a quien mira. */
export function espejoDe(semilla: number, m: readonly THREE.Color[], entorno: THREE.CubeTexture, refraccion: number): Joya {
  const a = new Azar(semilla, 'espejo'), l: Sitio[] = [], M = new THREE.Matrix4();
  for (const [x, z, y, s, v] of [[0, 0.02, -0.2, 0.42, 0], [-0.36, 0.2, -0.32, 0.23, 1], [0.38, -0.12, -0.34, 0.26, 2]] as const) {
    const cara = new THREE.Vector3(x * 0.5 + a.entre(-0.12, 0.12), 1, z * 0.5 + 0.12).normalize(), e = new THREE.Vector3(0, 0, -1).addScaledVector(cara, cara.z).normalize();
    const p = new THREE.Vector3(x, y, z).addScaledVector(e, -s * 0.85); l.push({ p: [p.x, p.y, p.z], q: new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(cara, e, new THREE.Vector3().crossVectors(cara, e))), s, variante: v, v: [a.fraccion(), a.fraccion(), 0.1, 0] });
  }
  return new Joya([new Cristales(l, 'tablas', semilla, { base: m[0]!.clone(), punta: m[0]!.clone(), luz: m[2]!.clone(), densidad: 0.3, lechoso: 0.1, metal: 1 }, entorno, Math.min(1, refraccion))]);
}

/** Media geoda más pequeña, con su corteza, su ágata y sus cristales de otro mineral. Y dentro, otra. */
export class Geodita {
  readonly grupo = new THREE.Group();
  private joyas: Joya[] = []; private paredes: { u: UniformsPared; material: THREE.Material; mallas: THREE.Mesh[] }[] = [];
  constructor(p: Piedra, signo: number, m: readonly THREE.Color[], entorno: THREE.CubeTexture, aj: AjustesCalidad, giro: THREE.Quaternion) {
    const a = new Azar(p.semilla, 'geoda dentro'), otros = MINERALES.slice(0, 8).filter((x) => x.id !== p.mineral && !x.metal), inv = giro.clone().invert();
    for (const [nivel, talla, hondo] of [[0, 0.7, -0.12], [1, 0.27, -0.12]] as const) {
      const mineral = a.elegir(otros), q: Piedra = { ...p, semilla: mezclar(p.semilla, 31 + nivel), forma: 'redonda', tamano: 'mediana' }, f = new Forma(q), pal = a.elegir(mineral.paletas), w = materialPared(), k = talla / f.escala;
      const luz = nivel ? new THREE.Color(pal.luz) : m[0]!.clone(), cristal: ColoresCristal = nivel ? { base: new THREE.Color(pal.base), punta: new THREE.Color(pal.punta), luz, densidad: 0.9, lechoso: 0.6 } : { base: m[2]!.clone(), punta: m[1]!.clone().lerp(m[0]!, 0.25), luz, densidad: 1, lechoso: 0.5 };
      pal.bandas.forEach((b, i) => w.u.uB.value[i]!.set(b)); w.u.uRoca.value.set('#4a4038'); w.u.uLuz.value.copy(luz); w.u.uCristal.value.copy(cristal.base).lerp(cristal.punta, 0.5); w.u.uS.value.set(a.entre(0, 9), a.entre(0, 9), a.entre(0, 9)); w.u.uBandas.value = a.entre(4, 7);
      w.material.color.setScalar(nivel ? 0.22 : 0.4);
      const mallas = [f.interior(signo, 72), f.cascara(signo, 56)].map((g) => new THREE.Mesh(g, w.material)), n = Math.round(aj.cristales * (nivel ? 0.22 : 0.5));
      if (!mallas[1]!.geometry.getAttribute('aT')) mallas[1]!.geometry.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(mallas[1]!.geometry.getAttribute('position').count), 1));
      const joya = new Joya([new Cristales(sembrar(f, signo, mineral.habito, mineral.talla * (nivel ? 1.1 : 0.85), 1, q.semilla, n), mineral.habito, q.semilla, cristal, entorno, nivel ? Math.min(1, aj.refraccion) : aj.refraccion)], Y.clone().applyQuaternion(giro));
      const caja = new THREE.Group(); caja.add(...mallas, joya.grupo); caja.scale.setScalar(k); caja.quaternion.copy(inv); caja.position.set(0, hondo, 0); this.grupo.add(caja); this.joyas.push(joya); this.paredes.push({ ...w, mallas });
    }
  }
  actualizar(tiempo: number, encendido: number): void { for (const j of this.joyas) j.actualizar(tiempo, encendido); for (const p of this.paredes) { p.u.uBrillo.value = 0.24; p.u.uEncendido.value = encendido * 0.8; } }
  liberar(): void { for (const j of this.joyas) j.liberar(); for (const p of this.paredes) { p.mallas.forEach((m) => m.geometry.dispose()); soltar(p.material); } this.grupo.removeFromParent(); }
}
