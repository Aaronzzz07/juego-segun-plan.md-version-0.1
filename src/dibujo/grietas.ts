// Pinta en una textura lo que los golpes le hacen a la piedra:
// rojo = grieta, verde = barro caído, azul = marca del martillo, alfa = momento en que aparece.
import * as THREE from 'three';
import { Azar, type Vec3, cruz, mezclar, punto, unidad } from '../reglas/azar.ts';
import type { Forma } from './forma.ts';
import { ruido } from './ruido.ts';

const CARAS: [Vec3, Vec3, Vec3][] = [
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
  [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
];

const TROZOS = 96;
/** Lo que tiene de especial un golpe en las piedras de algunos temperamentos. */
export interface ModoGrieta {
  /** Hasta dónde se veían las grietas de antes (0 a 1): lo que no había crecido o ya se había curado se borra. */
  corte?: number;
  /** Deja preparado lo que crecerá solo: hasta 0,5 sale con el golpe, y de ahí a 1, con el tiempo. */
  crece?: boolean;
  /** La grieta no se ve. */
  oculta?: boolean;
  /** Ha saltado la cáscara entera: debajo no hay ninguna marca. */
  limpia?: boolean;
}

export class Grietas {
  readonly textura: THREE.CubeTexture;
  private datos: Uint8Array[];
  private forma: Forma;
  private semilla: number;
  private readonly lado: number;
  /** Trozos del aro ya agrietados (de 0 a 95). */
  private aro = new Set<number>();
  private arranque = -1;
  /** Momentos entre los que aparece lo que se está pintando, y si no se pinta. */
  private fases = { de: 0, a: 1 }; private muda = false;

  constructor(forma: Forma, semilla: number, lado: number) {
    this.forma = forma; this.semilla = semilla; this.lado = lado;
    this.datos = CARAS.map(() => new Uint8Array(lado * lado * 4));
    const imagenes = this.datos.map((d) => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, lado, lado); t.needsUpdate = true; return t; });
    this.textura = new THREE.CubeTexture(imagenes as unknown as HTMLImageElement[]);
    this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter;
    this.textura.generateMipmaps = false;
    this.textura.needsUpdate = true;
  }

  /** Mancha redonda sobre la esfera. `fase` solo se usa en las grietas nuevas. */
  private mancha(c: Vec3, radio: number, canal: 0 | 1 | 2, fuerza: number, fase = 0): void {
    if (canal === 0 && this.muda) return;
    const n = this.lado, cosR = Math.cos(radio), momento = 26 + (this.fases.de + (this.fases.a - this.fases.de) * fase) * 229;
    for (let f = 0; f < 6; f++) {
      const [M, S, T] = CARAS[f]!;
      const m = punto(c, M);
      if (m < 0.5 - radio) continue;
      const k = Math.max(m, 0.3), s = punto(c, S) / k, t = punto(c, T) / k, q = (radio * 1.25) / (k * k) + 2 / n;
      const x0 = Math.max(0, Math.floor(((s - q) * 0.5 + 0.5) * n)), x1 = Math.min(n - 1, Math.ceil(((s + q) * 0.5 + 0.5) * n));
      const y0 = Math.max(0, Math.floor(((t - q) * 0.5 + 0.5) * n)), y1 = Math.min(n - 1, Math.ceil(((t + q) * 0.5 + 0.5) * n));
      const datos = this.datos[f]!;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = ((x + 0.5) / n) * 2 - 1, b = ((y + 0.5) / n) * 2 - 1;
        const dx = M[0] + a * S[0] + b * T[0], dy = M[1] + a * S[1] + b * T[1], dz = M[2] + a * S[2] + b * T[2];
        const p = (dx * c[0] + dy * c[1] + dz * c[2]) / Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (p <= cosR) continue;
        const d = 1 - Math.sqrt(Math.max(0, 2 - 2 * p)) / radio;
        const v = Math.min(255, Math.max(0, d * fuerza * 255)), i = (y * n + x) * 4;
        if (canal === 0) {
          const antes = datos[i]!;
          if (v > antes) { if (antes < 60) datos[i + 3] = momento; datos[i] = v; }
        } else if (canal === 1) datos[i + 1] = Math.min(255, datos[i + 1]! + v);
        else datos[i + 2] = Math.max(datos[i + 2]!, v);
      }
    }
  }

  private camino(a: Azar, desde: Vec3, rumbo: Vec3, largo: number, ancho: number, atraccion: number, faseIni: number, faseFin: number, puntas: Vec3[], nivel = 0): void {
    const paso = 0.0062, n = Math.ceil(largo / paso);
    let p = desde, h = unidad(rumbo), vivo = 0;
    const A = this.forma.A;
    const lado = punto(h, cruz(A, p)) >= 0 ? 1 : -1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, w = Math.max(4.6 / this.lado, ancho * (0.3 + 0.7 * Math.pow(1 - u, 0.8)) * (0.8 + 0.4 * a.fraccion()));
      // Las ramas finas llegan menos hondo: se ven como una raja, sin luz.
      this.mancha(p, w, 0, Math.min(1, (nivel ? 0.6 : 0.74) + (ancho * (1 - u)) * (nivel ? 5 : 9)), faseIni + (faseFin - faseIni) * u);
      // Tramos rectos con quiebros bruscos, como se rompe la piedra.
      const derecha = cruz(p, h);
      vivo = a.suerte(88) ? (a.suerte(500) ? 1 : -1) * a.entre(0.35, 1) : a.entre(-0.045, 0.045);
      h = [h[0] + derecha[0] * vivo, h[1] + derecha[1] * vivo, h[2] + derecha[2] * vivo];
      if (atraccion > 0) {
        const fuera = Math.acos(Math.max(-1, Math.min(1, punto(p, A)))) - this.forma.borde(this.forma.giroDe(p));
        const largoAro = unidad(cruz(A, p)), haciaAro: Vec3 = [A[0] * fuera, A[1] * fuera, A[2] * fuera];
        const q = Math.min(1, Math.abs(fuera) * 5), l = lado * (1 - q);
        const meta = unidad([largoAro[0] * l + haciaAro[0] * 6, largoAro[1] * l + haciaAro[1] * 6, largoAro[2] * l + haciaAro[2] * 6]);
        h = [h[0] + meta[0] * atraccion, h[1] + meta[1] * atraccion, h[2] + meta[2] * atraccion];
      }
      const k = punto(h, p);
      h = unidad([h[0] - p[0] * k, h[1] - p[1] * k, h[2] - p[2] * k]);
      if (nivel < 2 && i > 3 && a.suerte(nivel === 0 ? 20 : 10)) {
        const g = (a.suerte(500) ? 1 : -1) * a.entre(0.5, 1.15), e = cruz(p, h);
        const r: Vec3 = [h[0] * Math.cos(g) + e[0] * Math.sin(g), h[1] * Math.cos(g) + e[1] * Math.sin(g), h[2] * Math.cos(g) + e[2] * Math.sin(g)];
        const f = faseIni + (faseFin - faseIni) * u;
        this.camino(a, p, r, largo * (1 - u) * a.entre(0.25, 0.6), w * 0.68, 0, f, Math.min(1, f + 0.4), puntas, nivel + 1);
      }
      p = unidad([p[0] + h[0] * paso, p[1] + h[1] * paso, p[2] + h[2] * paso]);
    }
    puntas.push(p);
  }

  /** Aplica un golpe. Devuelve los sitios de donde caen polvo y barro. */
  golpe(d: Vec3, fuerza: number, veta: number, progreso: number, numero: number, expresion: number, modo: ModoGrieta = {}): { puntas: Vec3[]; desconchones: Vec3[] } {
    const corte = ((modo.corte ?? 1) + 0.03) * 255;
    for (const f of this.datos) for (let i = 3; i < f.length; i += 4) { if (f[i]! > corte) f[i - 3] = 0; f[i] = 0; }
    if (modo.limpia) { for (const f of this.datos) for (let i = 0; i < f.length; i += 4) f[i] = f[i + 2] = 0; this.aro.clear(); this.arranque = -1; }
    this.muda = !!(modo.oculta || modo.limpia); this.fases = { de: 0, a: modo.crece ? 0.4 : 1 };
    const a = new Azar(mezclar(this.semilla, numero * 97 + fuerza), 'grieta');
    const puntas: Vec3[] = [], desconchones: Vec3[] = [d];
    const t1 = unidad(cruz(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), t2 = cruz(d, t1);
    const hacia = (g: number): Vec3 => [t1[0] * Math.cos(g) + t2[0] * Math.sin(g), t1[1] * Math.cos(g) + t2[1] * Math.sin(g), t1[2] * Math.cos(g) + t2[2] * Math.sin(g)];
    const cerca = (r: number): Vec3 => { const g = a.entre(0, 6.283), q = hacia(g); return unidad([d[0] + q[0] * r, d[1] + q[1] * r, d[2] + q[2] * r]); };

    this.mancha(d, 0.045 + 0.016 * fuerza, 2, 1);
    for (let i = 0; i < 3 + fuerza; i++) this.mancha(cerca(a.entre(0.02, 0.05 + 0.012 * fuerza)), a.entre(0.02, 0.045), 2, a.entre(0.5, 0.9));

    // El barro salta alrededor del golpe y, cada vez más, por toda la piedra.
    const r = 0.27 + 0.085 * fuerza;
    this.mancha(d, r * 1.25, 1, 1.5);
    for (let i = 0; i < 3; i++) this.mancha(cerca(r * a.entre(0.5, 0.95)), r * a.entre(0.4, 0.75), 1, 1.2);
    for (let i = 0; i < 2 + Math.round(progreso * 5); i++) {
      const c = a.direccion(); desconchones.push(c);
      this.mancha(c, a.entre(0.2, 0.3 + progreso * 0.4), 1, a.entre(0.6, 1.3));
    }

    const largo = (0.24 + 0.13 * fuerza) * (veta === 2 ? 1.5 : veta === 1 ? 1.15 : 0.85) * (0.75 + 0.5 * progreso) * Math.sqrt(expresion);
    const ancho = 0.02 + 0.0032 * fuerza + 0.005 * progreso;
    const giro = a.entre(0, 6.283), ramas = 1 + Math.round((fuerza * 0.42 + progreso * 1.1) * expresion);
    // Una grieta principal busca la veta y la sigue; las demás salen en estrella.
    this.camino(a, d, hacia(giro), largo * 1.25, ancho * 1.15, 0.13, 0, 1, puntas);
    for (let i = 0; i < ramas; i++) this.camino(a, d, hacia(giro + ((i + 1) / (ramas + 1)) * 6.283 + a.entre(-0.4, 0.4)), largo * a.entre(0.3, 0.75), ancho * a.entre(0.55, 0.9), 0.008, 0, a.entre(0.5, 0.95), puntas);

    if (this.arranque < 0) this.arranque = Math.round((this.forma.giroDe(d) / 6.2832) * TROZOS + TROZOS) % TROZOS;
    if (!this.muda) this.avanzarAro(a, Math.floor(TROZOS * 0.62 * Math.max(0, progreso - 0.3) * 1.25 * expresion), 0.6, puntas);
    if (modo.limpia) for (let i = 0; i < 5; i++) { const c = a.direccion(); desconchones.push(c); this.mancha(c, 0.7, 1, 0.9); }
    if (modo.crece) {
      this.fases = { de: 0.5, a: 1 };
      for (const q of puntas.slice(0, 7)) this.camino(a, q, unidad([q[0] - d[0], q[1] - d[1], q[2] - d[2] + 1e-4]), a.entre(0.3, 0.68), ancho * 0.9, 0.05, 0, 1, puntas, 1);
    }
    this.muda = false; this.fases = { de: 0, a: 1 };
    this.textura.needsUpdate = true;
    return { puntas, desconchones };
  }

  private avanzarAro(a: Azar, hasta: number, ancho: number, puntas: Vec3[]): void {
    const n = TROZOS;
    hasta = Math.min(n, hasta);
    const antes = this.aro.size;
    for (let k = 0; this.aro.size < hasta && k < n * 2; k++) {
      const i = (this.arranque + (k % 2 ? 1 : -1) * Math.ceil(k / 2) + n * 2) % n;
      if (this.aro.has(i)) continue;
      this.aro.add(i);
      const fase = (this.aro.size - antes) / Math.max(1, hasta - antes);
      const g0 = (i / n) * Math.PI * 2, pasos = 11;
      for (let j = 0; j < pasos; j++) {
        const q = this.forma.aro(g0 + (j / pasos / n) * Math.PI * 2), d = a.direccion(), t = 0.003;
        const irregular = ruido(i * 0.45 + (j / pasos) * 0.45, this.forma.origen[0], 3.3);
        this.mancha(unidad([q[0] + d[0] * t, q[1] + d[1] * t, q[2] + d[2] * t]), Math.max(4.6 / this.lado, 0.034 * ancho * (0.95 + 0.9 * irregular)), 0, 0.88 + 0.3 * irregular, fase);
      }
      if (a.suerte(170)) { const q = this.forma.aro(g0); puntas.push(q); this.camino(a, q, unidad(cruz(q, a.direccion())), a.entre(0.08, 0.3), 0.02 * ancho, 0, fase * 0.8, 1, puntas, 1); }
    }
  }

  /** La grieta da la vuelta completa: la piedra ya está partida. */
  cerrarAro(): Vec3[] {
    for (const f of this.datos) for (let i = 3; i < f.length; i += 4) f[i] = 0;
    const puntas: Vec3[] = [];
    this.aro.clear();
    this.avanzarAro(new Azar(this.semilla, 'aro'), TROZOS, 1.25, puntas);
    this.textura.needsUpdate = true;
    return puntas;
  }

  liberar(): void { this.textura.dispose(); }
}
