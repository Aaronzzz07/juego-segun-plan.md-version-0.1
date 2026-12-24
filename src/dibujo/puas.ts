// Cristales que salen hacia fuera de la roca. Son los mismos de dentro, plantados en la cáscara, y crecen al asomar.
import * as THREE from 'three';
import { Azar, type Vec3, punto, unidad } from '../reglas/azar.ts';
import { type ColoresCristal, Cristales, type Sitio } from './cristales.ts';
import type { Forma } from './forma.ts';

const Y = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), t = new THREE.Vector3(), e = new THREE.Vector3(), eje = new THREE.Vector3(), q = new THREE.Quaternion();
/** Altura de una púa, en veces su grosor. */
const ALTO = 3.3;

export class Puas {
  readonly cristales: Cristales;
  /** Cuánto han crecido, de 0 a 1. */
  crecidas = 0;
  private sitios: Sitio[];
  /** Punta de cada una, para que la piedra se levante al salirle. */
  private puntas: { p: Vec3; e: Vec3; l: number; g: number }[];

  constructor(forma: Forma, signo: number, semilla: number, colores: ColoresCristal, entorno: THREE.CubeTexture, refraccion: number) {
    const a = new Azar(semilla, signo > 0 ? 'púas-a' : 'púas-b'), sitios: Sitio[] = [], matas: Vec3[] = [];
    for (let k = 0; k < 160 && matas.length < 19; k++) {
      const d = a.direccion(), fi = Math.acos(Math.max(-1, Math.min(1, punto(d, forma.A)))), lejos = signo * (forma.borde(forma.giroDe(d)) - fi);
      // Ni sobre la veta principal, que hay que verla, ni unas encima de otras.
      if (lejos < 0.2 || matas.some((x) => punto(x, d) > 0.9)) continue;
      matas.push(d); const n = 3 + a.entero(4), gordo = forma.escala * a.entre(0.055, 0.085);
      for (let i = 0; i < n; i++) {
        const j = a.direccion(), k2 = i ? 0.16 : 0.02, x = unidad([d[0] + j[0] * k2, d[1] + j[1] * k2, d[2] + j[2] * k2]), r = forma.radio(x), nn = forma.normal(x, forma.radio, r), abre = i ? 0.55 : 0.14, h = a.direccion();
        const s = gordo * (i ? a.entre(0.42, 0.78) : 1.12), v = unidad([nn[0] + (x[0] - d[0]) * 2.6 + h[0] * abre * 0.4, nn[1] + (x[1] - d[1]) * 2.6 + h[1] * abre * 0.4, nn[2] + (x[2] - d[2]) * 2.6 + h[2] * abre * 0.4]);
        sitios.push({ p: [x[0] * r - v[0] * s * 0.35, x[1] * r - v[1] * s * 0.35, x[2] * r - v[2] * s * 0.35], q: new THREE.Quaternion().setFromUnitVectors(Y, eje.set(...v)).multiply(q.setFromAxisAngle(Y, a.entre(0, 6.28))), s, variante: a.entero(4), v: [a.fraccion(), a.fraccion(), a.fraccion(), a.fraccion()] });
      }
    }
    this.sitios = sitios;
    this.puntas = sitios.map((x) => { const v = new THREE.Vector3(0, 1, 0).applyQuaternion(x.q); return { p: x.p, e: [v.x, v.y, v.z], l: x.s * ALTO, g: 0 }; });
    this.cristales = new Cristales(sitios, 'puntas', semilla, colores, entorno, refraccion);
    const u = this.cristales.comunes; u.uEncendido!.value = 3; u.uBrillo!.value = 0.3; u.uBoca!.value.set(0, 0, 0);
    this.crecer(0, [0, 1, 0]);
  }

  /** Salen primero las que están cerca de donde ha asomado. */
  crecer(k: number, desde: Vec3): void {
    this.crecidas = k; this.cristales.grupo.visible = k > 0; if (k <= 0) return;
    const de = unidad(desde), cuanto = this.sitios.map((s, i) => { const x = Math.min(1, Math.max(0, k * 1.9 - 0.45 * (1 - punto(unidad(s.p), de)))), g = x >= 1 ? 1 : 1 - Math.pow(1 - x, 3) * Math.cos(x * 5); return this.puntas[i]!.g = g; });
    for (const o of this.cristales.grupo.children as THREE.InstancedMesh[]) {
      let n = 0; this.sitios.forEach((s, i) => { if (s.variante !== o.userData.variante) return; o.setMatrixAt(n++, m.compose(t.set(...s.p), s.q, e.setScalar(Math.max(0.001, s.s * cuanto[i]!)))); });
      o.instanceMatrix.needsUpdate = true;
    }
  }
  /** Hasta dónde llega la que más baja, en la dirección `d`. */
  alcance(d: THREE.Vector3): number { let max = 0; for (const { p, e: v, l, g } of this.puntas) if (g > 0) max = Math.max(max, p[0] * d.x + p[1] * d.y + p[2] * d.z + (v[0] * d.x + v[1] * d.y + v[2] * d.z) * l * g); return max; }
}
