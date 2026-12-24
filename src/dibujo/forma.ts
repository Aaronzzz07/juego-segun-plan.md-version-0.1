// La silueta de la piedra y sus dos mitades.
import * as THREE from 'three';
import { minaDe } from '../datos/minas.ts';
import { FORMAS, TAMANOS } from '../datos/rasgos.ts';
import { Azar, type Vec3, cruz, punto, unidad } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { ruidoDe } from './ruido.ts';

export class Forma {
  readonly radio: (d: Vec3) => number;
  readonly hueco: (d: Vec3) => number;
  /** Lo mismo cuando ya se sabe el radio en esa dirección. */
  readonly huecoCon: (d: Vec3, r: number) => number;
  /** Parte del radio que ocupa la corteza con su ágata. */
  readonly grosor: number;
  /** Eje por el que se separan las mitades y sus dos perpendiculares. */
  readonly A: Vec3; readonly U: Vec3; readonly V: Vec3;
  readonly origen: Vec3;
  readonly escala: number;
  private ondas: { k: number; a: number; f: number }[];

  constructor(p: Piedra) {
    const az = new Azar(p.semilla, 'silueta');
    const f = FORMAS.find((x) => x.id === p.forma)!;
    const t = this.escala = TAMANOS.find((x) => x.id === p.tamano)!.escala;
    const o: Vec3 = this.origen = [az.entre(-80, 80), az.entre(-80, 80), az.entre(-80, 80)];
    const e = f.escala.map((v) => v * az.entre(0.95, 1.05)) as Vec3;
    const planos = Array.from({ length: f.planos > 0.5 ? 13 : 3 }, () => {
      const n = az.direccion();
      const h = Math.sqrt((e[0] * n[0]) ** 2 + (e[1] * n[1]) ** 2 + (e[2] * n[2]) ** 2);
      return { n, h: h * az.entre(0.8, 0.93) };
    });
    const nodulos = Array.from({ length: f.nodulos > 0.5 ? 16 : 5 }, () => ({ c: az.direccion(), r: az.entre(0.03, 0.12), a: az.entre(0.08, 0.17) }));
    const giro = az.entre(0, Math.PI * 2);
    // Lo de las formas nuevas va con su propio azar: las de siempre no cambian.
    const raro = new Azar(p.semilla, 'silueta-rara'), lado = raro.suerte(500) ? 1 : -1, gajos = 5 + raro.entero(4), desfase = raro.entre(0, 6.283);
    const bolas = Array.from({ length: f.racimo ? 11 : 0 }, (_, i) => {
      const y = 1 - (2 * i + 1) / 11, g = i * 2.39996 + desfase, s = Math.sqrt(1 - y * y), j = raro.direccion();
      return { c: unidad([Math.cos(g) * s + j[0] * 0.3, y + j[1] * 0.3, Math.sin(g) * s + j[2] * 0.3]), h: raro.entre(0.46, 0.58), r: raro.entre(0.38, 0.52) };
    });
    const mella: Vec3 = unidad([Math.cos(giro), az.entre(-0.3, 0.5), Math.sin(giro)]);

    this.radio = (d) => {
      // En las que acaban en punta, el grueso cambia de un extremo al otro.
      const q = f.punta ? 1 - 0.36 * f.punta * d[0] * lado : 1;
      let r = 1 / Math.sqrt((d[0] / e[0]) ** 2 + (d[1] / e[1] / q) ** 2 + (d[2] / e[2] / q) ** 2);
      if (f.lados) r = 0.9 / (Math.abs(d[0] / e[0]) ** 5 + Math.abs(d[1] / e[1]) ** 5 + Math.abs(d[2] / e[2]) ** 5) ** 0.2;
      if (f.cintura) r *= 1 - 0.34 * f.cintura * Math.exp(-(d[0] ** 2) / 0.075);
      if (f.gajos) r *= 1 - f.gajos * (0.2 * (1 - d[1] ** 2) * (1 - Math.abs(Math.cos((gajos * Math.atan2(d[2], d[0]) + desfase) / 2))) ** 2 + 0.16 * d[1] ** 8);
      if (f.racimo) {
        let b = 0.72;
        for (const x of bolas) { const c = punto(d, x.c) * x.h, k = x.r * x.r - x.h * x.h + c * c; if (c > 0 && k > 0) b = Math.max(b, c + Math.sqrt(k)); }
        r *= b * 1.02;
      }
      if (f.nodulos > 0) {
        let b = 0;
        for (const n of nodulos) { const q = 1 - punto(d, n.c); b = Math.max(b, n.a * Math.exp(-q / n.r)); }
        r *= 0.95 + b * f.nodulos;
      }
      if (f.hendidura > 0) r *= 1 - 0.27 * f.hendidura * Math.exp(-(1 - punto(d, mella)) / 0.13);
      if (f.planos > 0) for (const q of planos) {
        const c = punto(d, q.n);
        if (c <= 0.05) continue;
        const h = q.h / c, k = 0.05;
        const m = Math.max(k - Math.abs(r - h), 0) / k;
        r = r * (1 - f.planos) + (Math.min(r, h) - m * m * k * 0.25) * f.planos;
      }
      r *= 1 + 0.2 * f.bultos * ruidoDe(d, 1.25, o) + 0.075 * ruidoDe(d, 2.7, o) + 0.032 * ruidoDe(d, 6.1, o);
      return r * t;
    };

    // Una de cada cuatro tiene el ágata ancha y el hueco pequeño.
    const { corteza } = minaDe(p.mina), grosor = this.grosor = corteza === 'fina' ? az.entre(0.1, 0.13) : corteza === 'ancha' || az.suerte(270) ? az.entre(0.36, 0.54) : az.entre(0.13, 0.27);
    this.huecoCon = (d, r) => r * (1 - grosor * (1 + (grosor > 0.3 ? 0.34 : 0.45) * ruidoDe(d, 2.1, [o[2], o[0], o[1]])));
    this.hueco = (d) => this.huecoCon(d, this.radio(d));

    this.A = p.fractura;
    this.U = unidad(cruz(this.A, Math.abs(this.A[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]));
    this.V = cruz(this.A, this.U);
    this.ondas = [[2, 0.05], [3, 0.036], [5, 0.022], [8, 0.014], [13, 0.012], [21, 0.010], [34, 0.007]].map(([k, a]) => ({ k: k!, a: a! * az.entre(0.6, 1.2), f: az.entre(0, 6.283) }));
  }

  /** Ángulo desde el eje al que está el borde de la rotura. */
  borde(giro: number): number {
    let r = Math.PI / 2;
    for (const o of this.ondas) r += o.a * Math.sin(o.k * giro + o.f);
    return r;
  }
  dir(giro: number, fi: number): Vec3 {
    const c = Math.cos(fi), s = Math.sin(fi), x = s * Math.cos(giro), y = s * Math.sin(giro);
    const { A, U, V } = this;
    return [c * A[0] + x * U[0] + y * V[0], c * A[1] + x * U[1] + y * V[1], c * A[2] + x * U[2] + y * V[2]];
  }
  /** Punto de la veta principal, que rodea toda la piedra. */
  aro(giro: number): Vec3 { return this.dir(giro, this.borde(giro)); }
  giroDe(d: Vec3): number { return Math.atan2(punto(d, this.V), punto(d, this.U)); }

  /** Perpendicular a una superficie r(d). */
  normal(d: Vec3, radio: (d: Vec3) => number, r = radio(d)): Vec3 {
    const t1 = unidad(cruz(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t2 = cruz(d, t1), h = 0.012;
    const a = (radio(unidad([d[0] + t1[0] * h, d[1] + t1[1] * h, d[2] + t1[2] * h])) - r) / h / r;
    const b = (radio(unidad([d[0] + t2[0] * h, d[1] + t2[1] * h, d[2] + t2[2] * h])) - r) / h / r;
    return unidad([d[0] - t1[0] * a - t2[0] * b, d[1] - t1[1] * a - t2[1] * b, d[2] - t1[2] * a - t2[2] * b]);
  }

  /** Cáscara exterior de una mitad (signo +1 o -1 según el lado del eje). */
  cascara(signo: number, malla: number): THREE.BufferGeometry {
    const nt = malla, nf = Math.round(malla * 0.42);
    const pos = new Float32Array((nt + 1) * (nf + 1) * 3), nor = new Float32Array(pos.length), canto = new Float32Array(pos.length / 3);
    const idx: number[] = [];
    let k = 0;
    for (let j = 0; j <= nf; j++) for (let i = 0; i <= nt; i++) {
      const giro = ((i % nt) / nt) * Math.PI * 2, b = this.borde(giro);
      const u = j / nf;
      const d = this.dir(giro, signo > 0 ? u * b : Math.PI - u * (Math.PI - b));
      const r = this.radio(d), n = this.normal(d, this.radio, r);
      pos.set([d[0] * r, d[1] * r, d[2] * r], k); nor.set(n, k); canto[k / 3] = u; k += 3;
      if (j < nf && i < nt) {
        const a = j * (nt + 1) + i, c = a + nt + 1;
        if (signo > 0) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
    const g = geometria(pos, idx, nor);
    g.setAttribute('aCanto', new THREE.BufferAttribute(canto, 1));
    return g;
  }

  /** Cara rota y pared del hueco de una mitad. aT: 0 en la corteza, 1 al borde del hueco, 2 en el fondo. */
  interior(signo: number, malla: number): THREE.BufferGeometry {
    const nt = Math.round(malla * 0.75), anillos = 12, nf = Math.round(malla * 0.26);
    const filas = anillos + nf + 1;
    const pos = new Float32Array((nt + 1) * filas * 3), t = new Float32Array((nt + 1) * filas);
    const idx: number[] = [];
    let k = 0;
    for (let j = 0; j < filas; j++) for (let i = 0; i <= nt; i++) {
      const giro = ((i % nt) / nt) * Math.PI * 2, b = this.borde(giro);
      let q: Vec3;
      if (j <= anillos) {
        const u = j / anillos, d = this.dir(giro, b), r = this.radio(d) * (1 - u) + this.hueco(d) * u;
        const bache = ruidoDe([d[0] * r, d[1] * r, d[2] * r], 7, this.origen) * 0.035 * this.escala * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.02)) * signo;
        q = [d[0] * r + this.A[0] * bache, d[1] * r + this.A[1] * bache, d[2] * r + this.A[2] * bache];
        t[k / 3] = u;
      } else {
        const u = (j - anillos) / nf;
        const d = this.dir(giro, signo > 0 ? b * (1 - u) : Math.PI - (Math.PI - b) * (1 - u));
        const r = this.hueco(d) * (1 + 0.03 * ruidoDe(d, 9, this.origen));
        q = [d[0] * r, d[1] * r, d[2] * r];
        t[k / 3] = 1 + u;
      }
      pos.set(q, k); k += 3;
      if (j < filas - 1 && i < nt) {
        const a = j * (nt + 1) + i, c = a + nt + 1;
        if (signo > 0) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
    const geo = geometria(pos, idx);
    geo.setAttribute('aT', new THREE.BufferAttribute(t, 1));
    geo.computeVertexNormals();
    // Cose la costura donde la malla da la vuelta.
    const n = geo.getAttribute('normal') as THREE.BufferAttribute;
    for (let j = 0; j < filas; j++) {
      const a = j * (nt + 1), c = a + nt;
      const v = unidad([n.getX(a) + n.getX(c), n.getY(a) + n.getY(c), n.getZ(a) + n.getZ(c)]);
      n.setXYZ(a, ...v); n.setXYZ(c, ...v);
    }
    return geo;
  }
}

function geometria(pos: Float32Array, idx: number[], nor?: Float32Array): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
