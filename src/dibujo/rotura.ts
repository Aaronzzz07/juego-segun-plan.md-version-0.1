// La piedra se hace pedazos: trozos macizos con su corteza, su ágata y sus cristales, que caen y ruedan.
import * as THREE from 'three';
import { GRAVEDAD, ROTURA } from '../config.ts';
import { Azar, type Vec3, mezclar, punto, unidad } from '../reglas/azar.ts';
import type { VistaPiedra } from './vista.ts';

interface Trozo {
  malla: THREE.Mesh; dentro: THREE.Mesh;
  /** Centro del trozo en la piedra entera y puntos de su contorno, para apoyarlo en la mesa. */
  c: THREE.Vector3; puntos: THREE.Vector3[]; r: number;
  p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; quieto: number;
}
interface Pegado { malla: THREE.InstancedMesh; i: number; base: THREE.Matrix4; trozo: number }

const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), UNO = new THREE.Vector3(1, 1, 1);

export class Rotura {
  readonly raiz = new THREE.Group();
  trozos: Trozo[] = [];
  private pegados: Pegado[] = [];
  private v: VistaPiedra;
  private semillas: Vec3[] = [];
  private lados: number[] = [];
  private fisura: Vec3 | null;
  private a: Azar;
  suelta = false; gravedad = GRAVEDAD;
  lista = false;

  constructor(v: VistaPiedra, golpe: Vec3, fisura: Vec3 | null) {
    this.v = v; this.fisura = fisura;
    const a = this.a = new Azar(mezclar(v.piedra.semilla, 71), 'rotura');
    const poner = (d: Vec3): void => {
      let lado = 0;
      if (fisura) {
        // Ningún trozo cruza la fisura: por ahí se parte primero.
        const k = punto(d, fisura); lado = k >= 0 ? 1 : -1;
        if (Math.abs(k) < 0.3) { const e = lado * 0.34 - k; d = unidad([d[0] + fisura[0] * e, d[1] + fisura[1] * e, d[2] + fisura[2] * e]); }
      }
      this.semillas.push(d); this.lados.push(lado);
    };
    // Más pedazos y más pequeños alrededor del último golpe.
    for (let i = 0; i < ROTURA.cerca; i++) { const r = a.direccion(), k = i ? 0.55 : 0.12; poner(unidad([golpe[0] + r[0] * k, golpe[1] + r[1] * k, golpe[2] + r[2] * k])); }
    while (this.semillas.length < ROTURA.trozos) {
      let mejor: Vec3 = a.direccion(), lejos = -1;
      for (let i = 0; i < 5; i++) { const d = a.direccion(), q = Math.min(...this.semillas.map((s) => 1 - punto(s, d))); if (q > lejos) { lejos = q; mejor = d; } }
      poner(mejor);
    }
  }

  private trozoDe(d: Vec3): number {
    const lado = this.fisura ? (punto(d, this.fisura) >= 0 ? 1 : -1) : 0;
    let m = -9, k = 0;
    for (let i = 0; i < this.semillas.length; i++) { if (this.lados[i] !== lado) continue; const q = punto(d, this.semillas[i]!); if (q > m) { m = q; k = i; } }
    return k;
  }

  /** Prepara los trozos a plazos, mientras la piedra agoniza. */
  *construir(): Generator<void> {
    const { v } = this, { forma } = v, N = this.semillas.length;
    // Junta las dos mitades en una sola piel, cosida por el borde y por los polos.
    const [A, B] = [v.mitades[0]!.cascara.geometry, v.mitades[1]!.cascara.geometry];
    const pa = A.getAttribute('position').array as Float32Array, pb = B.getAttribute('position').array as Float32Array, n = pa.length / 3;
    const nt = v.malla, nf = n / (nt + 1) - 1;
    const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), canto = new Float32Array(n * 2);
    pos.set(pa); pos.set(pb, n * 3); nor.set(A.getAttribute('normal').array); nor.set(B.getAttribute('normal').array, n * 3);
    const canon = (k: number): number => { const mitad = k < n ? 0 : 1, l = k - mitad * n, j = Math.floor(l / (nt + 1)), i = (l % (nt + 1)) % nt; return j === 0 ? mitad * n : j === nf ? j * (nt + 1) + i : mitad * n + j * (nt + 1) + i; };
    const de = new Int32Array(n * 2); for (let k = 0; k < n * 2; k++) de[k] = canon(k);
    const dir = (k: number): Vec3 => unidad([pos[k * 3]!, pos[k * 3 + 1]!, pos[k * 3 + 2]!]);

    const caras: number[][] = Array.from({ length: N }, () => []);
    const suyos = new Map<number, Set<number>>(), primero = new Int16Array(n * 2).fill(-1);
    for (const [geo, suma] of [[A, 0], [B, n]] as const) {
      const ix = geo.index!.array;
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t]! + suma, b = ix[t + 1]! + suma, c = ix[t + 2]! + suma;
        if (de[a] === de[b] || de[b] === de[c] || de[a] === de[c]) continue;
        const k = this.trozoDe([pos[a * 3]! + pos[b * 3]! + pos[c * 3]!, pos[a * 3 + 1]! + pos[b * 3 + 1]! + pos[c * 3 + 1]!, pos[a * 3 + 2]! + pos[b * 3 + 2]! + pos[c * 3 + 2]!]);
        caras[k]!.push(a, b, c);
        for (const x of [de[a]!, de[b]!, de[c]!]) { const q = primero[x]!; if (q < 0) primero[x] = k; else if (q !== k) { let s = suyos.get(x); if (!s) suyos.set(x, s = new Set([q])); s.add(k); } }
        if (t % 9000 === 8997) yield;
      }
      yield;
    }

    // Los vértices compartidos se llevan justo a la línea de rotura: bordes limpios en vez de dientes de sierra.
    const nuevo = new Map<number, [Vec3, number]>();
    for (const [e, s] of suyos) {
      let d = dir(e); const l = [...s], ini = d;
      for (let vuelta = 0; vuelta < (l.length > 2 ? 4 : 1); vuelta++) for (let i = 1; i < l.length; i++) {
        const x = this.semillas[l[i - 1]!]!, y = this.semillas[l[i]!]!, otro = this.lados[l[i - 1]!] !== this.lados[l[i]!];
        const m: Vec3 = otro ? this.fisura! : unidad([x[0] - y[0], x[1] - y[1], x[2] - y[2]]), k = Math.max(-0.07, Math.min(0.07, punto(d, m)));
        d = unidad([d[0] - m[0] * k, d[1] - m[1] * k, d[2] - m[2] * k]);
      }
      const z = 0.011; d = unidad([d[0] + this.a.entre(-z, z), d[1] + this.a.entre(-z, z), d[2] + this.a.entre(-z, z)]);
      nuevo.set(e, [d, punto(d, ini) > 0.9 ? forma.radio(d) : 1]);
    }
    for (let k = 0; k < n * 2; k++) { const m = nuevo.get(de[k]!); if (m) { pos[k * 3] = m[0][0] * m[1]; pos[k * 3 + 1] = m[0][1] * m[1]; pos[k * 3 + 2] = m[0][2] * m[1]; canto[k] = 1; } }
    yield;

    const aP = new THREE.BufferAttribute(pos, 3), aN = new THREE.BufferAttribute(nor, 3), aC = new THREE.BufferAttribute(canto, 1);
    const fondo = new Map<number, Vec3>();
    const adentro = (k: number): Vec3 => { const e = de[k]!; let f = fondo.get(e); if (!f) { const d = dir(k), r = forma.huecoCon(d, Math.hypot(pos[k * 3]!, pos[k * 3 + 1]!, pos[k * 3 + 2]!)); f = [d[0] * r, d[1] * r, d[2] * r]; fondo.set(e, f); } return f; };
    const mat = v.mitades[0]!.cascara.material as THREE.Material, matDentro = v.mitades[0]!.pared.material as THREE.Material, sombra = v.mitades[0]!.cascara.castShadow;
    for (let k = 0; k < N; k++) {
      const c = caras[k]!;
      if (c.length < 12) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setAttribute('aCanto', aC); g.setIndex(c);
      // Por dentro: la misma piel hundida hasta el hueco, y las caras rotas que unen las dos.
      const p: number[] = [], t: number[] = [], ix: number[] = [], sitio = new Map<number, number>(), bordes = new Map<string, [number, number]>();
      const vert = (q: Vec3, tt: number): number => { p.push(q[0], q[1], q[2]); t.push(tt); return t.length - 1; };
      const lejos = (x: number): number => { const e = de[x]!; let s = sitio.get(e); if (s === undefined) { s = vert(adentro(x), nuevo.has(e) ? 1.02 : 1.5); sitio.set(e, s); } return s; };
      for (let i = 0; i < c.length; i += 3) {
        ix.push(lejos(c[i]!), lejos(c[i + 2]!), lejos(c[i + 1]!));
        for (const [x, y] of [[c[i]!, c[i + 1]!], [c[i + 1]!, c[i + 2]!], [c[i + 2]!, c[i]!]] as const) { const inv = `${de[y]},${de[x]}`; if (bordes.has(inv)) bordes.delete(inv); else bordes.set(`${de[x]},${de[y]}`, [x, y]); }
      }
      const centro = new THREE.Vector3(), puntos: THREE.Vector3[] = []; let cada = 0;
      for (const [x, y] of bordes.values()) {
        const X: Vec3 = [pos[x * 3]!, pos[x * 3 + 1]!, pos[x * 3 + 2]!], Y: Vec3 = [pos[y * 3]!, pos[y * 3 + 1]!, pos[y * 3 + 2]!], fx = adentro(x), fy = adentro(y);
        const a = vert(X, 0), b = vert(Y, 0), cc = vert(fx, 1), d = vert(fy, 1);
        ix.push(a, cc, b, b, cc, d);
        if (cada++ % Math.max(1, Math.floor(bordes.size / 9)) === 0) puntos.push(new THREE.Vector3(...X), new THREE.Vector3(...fx));
      }
      for (let i = 0; i < 5; i++) { const x = c[this.a.entero(c.length)]!; puntos.push(new THREE.Vector3(pos[x * 3], pos[x * 3 + 1], pos[x * 3 + 2])); }
      for (const q of puntos) centro.add(q); centro.divideScalar(puntos.length);
      let r = 0; for (const q of puntos) { q.sub(centro); r += q.length(); }
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1)); h.setIndex(ix); h.computeVertexNormals();
      const malla = new THREE.Mesh(g, mat), dentro = new THREE.Mesh(h, matDentro);
      for (const m of [malla, dentro]) { m.castShadow = m.receiveShadow = sombra; m.matrixAutoUpdate = false; m.frustumCulled = false; this.raiz.add(m); }
      this.trozos[k] = { malla, dentro, c: centro, puntos, r: r / puntos.length, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), quieto: 0 };
      yield;
    }
    // Cada cristal se queda con el trozo del que nacía.
    for (const m of v.mitades) for (const malla of [...m.cristales, ...(m.puas ? [m.puas.cristales] : [])].flatMap((c) => c.grupo.children) as THREE.InstancedMesh[]) for (let i = 0; i < malla.count; i++) {
      const base = new THREE.Matrix4(); malla.getMatrixAt(i, base); v1.setFromMatrixPosition(base);
      const trozo = this.trozoDe([v1.x, v1.y, v1.z]);
      if (this.trozos[trozo]) this.pegados.push({ malla, i, base, trozo });
    }
    this.lista = true;
  }

  /** Cambia la piedra entera por sus trozos y los lanza. */
  soltar(golpe: Vec3, fuerza: number): void {
    const { v, a } = this, centro = v.centro.clone(), giro = v.mitades[0]!.grupo.quaternion.clone();
    const g = new THREE.Vector3(...golpe).applyQuaternion(giro), eje = this.fisura ? new THREE.Vector3(...this.fisura).applyQuaternion(giro) : null;
    v.verInterior(true);
    for (const m of v.mitades) { m.cascara.visible = m.pared.visible = false; for (const f of m.flota) f.pieza.grupo.visible = false; m.grupo.position.set(0, 0, 0); m.grupo.quaternion.identity(); }
    for (const t of this.trozos) {
      if (!t) continue;
      t.q.copy(giro); t.p.copy(t.c).applyQuaternion(giro);
      const fuera = v1.copy(t.p).normalize(), arriba = Math.max(0, fuera.y);
      t.v.copy(fuera).multiplyScalar(a.entre(0.5, 1.05) + fuerza * 0.09); t.v.y = t.v.y * 0.35 + a.entre(0.1, 0.55) * (1 - arriba * 0.6);
      // El golpe empuja lo que tiene delante y la fisura separa los dos lados.
      t.v.addScaledVector(g, -0.16 * fuerza * Math.max(0, fuera.dot(g)));
      if (eje) t.v.addScaledVector(eje, Math.sign(fuera.dot(eje)) * 0.55);
      t.w.set(a.entre(-1, 1), a.entre(-1, 1), a.entre(-1, 1)).multiplyScalar(2.6); v2.crossVectors(new THREE.Vector3(0, 1, 0), fuera).multiplyScalar(1.6); t.w.add(v2);
      t.p.add(centro);
    }
    v.raiz.add(this.raiz);
    this.suelta = true; this.poner();
  }

  /** Física sencilla: cada trozo choca con la mesa por sus puntas y se aparta de los demás. Devuelve el golpe más fuerte contra la mesa. */
  actualizar(dt: number): number {
    if (!this.suelta || dt <= 0) return 0;
    let choque = 0, vivos = false;
    const pasos = Math.max(1, Math.ceil(dt / 0.009)), h = dt / pasos, T = this.trozos.filter(Boolean);
    for (let s = 0; s < pasos; s++) {
      for (const t of T) {
        if (t.quieto > 0.25) continue;
        vivos = true;
        t.v.y -= this.gravedad * h; t.p.addScaledVector(t.v, h);
        const w = t.w.length(); if (w > 1e-4) t.q.premultiply(q1.setFromAxisAngle(v1.copy(t.w).divideScalar(w), w * h)).normalize();
        const I = 0.42 * t.r * t.r; let hundido = 0, toca = 0;
        for (const x of t.puntos) {
          const r = v1.copy(x).applyQuaternion(t.q), y = t.p.y + r.y;
          if (y >= 0) continue;
          hundido = Math.max(hundido, -y); toca++;
          const u = v2.crossVectors(t.w, r).add(t.v);
          if (u.y < 0) {
            choque = Math.max(choque, -u.y);
            const rebote = u.y < -0.7 ? 0.22 : 0, j = (-(1 + rebote) * u.y) / (1 + (r.x * r.x + r.z * r.z) / I);
            // Impulso hacia arriba y roce contra la madera.
            const roce = Math.min(1, (0.62 * j) / (Math.hypot(u.x, u.z) + 1e-5)) * 0.45;
            v3.set(-u.x * roce, j, -u.z * roce);
            t.v.add(v3); t.w.addScaledVector(v3.cross(r).negate(), 1 / I);
          }
        }
        t.p.y += hundido * 0.7;
        // Límite suave: los trozos no se van lejos del centro de la mesa.
        const lejos = Math.hypot(t.p.x, t.p.z), sobra = lejos + t.r * 0.8 - ROTURA.alcance;
        if (sobra > 0) { const k = Math.min(1, h * 7) * sobra / lejos; t.p.x -= t.p.x * k; t.p.z -= t.p.z * k; const f = (t.v.x * t.p.x + t.v.z * t.p.z) / (lejos * lejos); if (f > 0) { t.v.x -= t.p.x * f * 0.5; t.v.z -= t.p.z * f * 0.5; } }
        const freno = Math.pow(toca ? 0.02 : 0.75, h); if (toca) { t.v.x *= freno; t.v.z *= freno; } t.w.multiplyScalar(Math.pow(toca ? 0.012 : 0.7, h));
        t.quieto = toca > 1 && t.v.lengthSq() < 0.012 && t.w.lengthSq() < 0.12 ? t.quieto + h : 0;
      }
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const x = T[i]!, y = T[j]!; if (x.quieto > 0.25 && y.quieto > 0.25) continue;
        v1.subVectors(y.p, x.p); const l = v1.length() || 1e-3, min = (x.r + y.r) * 0.66; if (l >= min) continue;
        // Se apartan sobre todo de lado, para que no queden unos dentro de otros.
        v1.y *= 0.35; v1.normalize().multiplyScalar((min - l) * Math.min(1, h * 9)); x.p.sub(v1); y.p.add(v1);
        x.v.addScaledVector(v1, -2.5); y.v.addScaledVector(v1, 2.5); x.quieto = Math.min(x.quieto, 0.1); y.quieto = Math.min(y.quieto, 0.1);
      }
    }
    if (vivos) this.poner();
    return choque;
  }

  private poner(): void {
    const mats: THREE.Matrix4[] = [];
    this.trozos.forEach((t, k) => {
      if (!t) return;
      const m = mats[k] = new THREE.Matrix4().compose(t.p, t.q, UNO).multiply(m1.makeTranslation(-t.c.x, -t.c.y, -t.c.z));
      for (const x of [t.malla, t.dentro]) { x.matrix.copy(m); x.matrixWorldNeedsUpdate = true; }
    });
    const tocadas = new Set<THREE.InstancedMesh>();
    for (const c of this.pegados) { c.malla.setMatrixAt(c.i, m2.multiplyMatrices(mats[c.trozo]!, c.base)); tocadas.add(c.malla); }
    for (const m of tocadas) m.instanceMatrix.needsUpdate = true;
  }

  liberar(): void { for (const t of this.trozos) if (t) { t.malla.geometry.dispose(); t.dentro.geometry.dispose(); } this.raiz.removeFromParent(); }
}
