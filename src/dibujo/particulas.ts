// Esquirlas con física, polvo y brillos. Es solo adorno: no afecta a las reglas.
import * as THREE from 'three';
import { GRAVEDAD } from '../config.ts';
import { Azar } from '../reglas/azar.ts';

interface Trozo { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; g: THREE.Vector3; s: number; vida: number; quieto: boolean }

const MAX_TROZOS = 260;
export class Esquirlas {
  readonly malla: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private lista: (Trozo | null)[] = Array.from({ length: MAX_TROZOS }, () => null);
  private sig = 0; gravedad = GRAVEDAD;
  /** Un imán: tira de los trozos sueltos hasta que se le quedan pegados. */
  iman: { c: THREE.Vector3; r: number; k: number } | null = null;
  private a = new Azar(77, 'esquirlas');
  private m = new THREE.Matrix4(); private e = new THREE.Vector3(); private qd = new THREE.Quaternion();
  constructor() {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.getAttribute('position'), v = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(3)).join();
      if (!v.has(k)) v.set(k, this.a.entre(0.55, 1.15));
      const r = v.get(k)!; p.setXYZ(i, p.getX(i) * r, p.getY(i) * r * 0.62, p.getZ(i) * r * 0.85);
    }
    g.computeVertexNormals();
    this.malla = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, flatShading: true, envMapIntensity: 0.5 }), MAX_TROZOS);
    this.malla.setColorAt(0, new THREE.Color(1, 1, 1));
    this.malla.castShadow = true; this.malla.receiveShadow = true; this.malla.frustumCulled = false;
    this.m.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_TROZOS; i++) this.malla.setMatrixAt(i, this.m);
  }
  lanzar(desde: THREE.Vector3, hacia: THREE.Vector3, fuerza: number, talla: number, color: THREE.Color, abierto = 0.7): void {
    const { a } = this, d = a.direccion();
    const v = new THREE.Vector3(...d).multiplyScalar(abierto).add(hacia).normalize().multiplyScalar(fuerza * a.entre(0.35, 1.1));
    v.y += fuerza * a.entre(0.05, 0.4);
    const s = talla * (a.suerte(180) ? a.entre(1.1, 1.9) : a.entre(0.35, 0.9)), i = this.sig;
    this.sig = (this.sig + 1) % MAX_TROZOS;
    this.lista[i] = { p: desde.clone().addScaledVector(v, 0.01), v, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...a.direccion())), g: new THREE.Vector3(...a.direccion()).multiplyScalar(a.entre(4, 22)), s, vida: a.entre(5, 9), quieto: false };
    this.malla.setColorAt(i, color.clone().multiplyScalar(a.entre(0.65, 1.2)));
    this.malla.instanceColor!.needsUpdate = true;
  }
  actualizar(dt: number): void {
    let cambio = false;
    for (let i = 0; i < MAX_TROZOS; i++) {
      const t = this.lista[i];
      if (!t) continue;
      t.vida -= dt;
      const im = this.iman;
      if (im) {
        const d = this.e.copy(im.c).sub(t.p), l = d.length();
        if (l < im.r) { t.quieto = true; t.v.setScalar(0); } else { t.quieto = false; t.v.addScaledVector(d, (dt * im.k * 26) / (l * (0.6 + l))); }
      } else if (t.quieto && (this.gravedad < 0 || t.p.y > t.s * 0.6)) t.quieto = false;
      if (t.quieto && t.vida > 0.6) continue;
      cambio = true;
      if (!t.quieto) {
        t.v.y -= this.gravedad * dt; t.p.addScaledVector(t.v, dt);
        const w = t.g.length();
        if (w > 0.01) t.q.premultiply(this.qd.setFromAxisAngle(this.e.copy(t.g).divideScalar(w), w * dt));
        const suelo = t.s * 0.45;
        if (t.p.y < suelo) {
          t.p.y = suelo;
          if (t.v.y < -0.35) { t.v.y *= -0.34; t.v.x *= 0.62; t.v.z *= 0.62; t.g.multiplyScalar(0.55); }
          else { t.v.y = 0; t.v.multiplyScalar(Math.max(0, 1 - 9 * dt)); t.g.multiplyScalar(Math.max(0, 1 - 12 * dt)); if (t.v.lengthSq() < 0.002 && !im) t.quieto = true; }
        }
      }
      const s = t.s * Math.min(1, Math.max(0, t.vida / 0.6));
      if (t.vida <= 0) this.lista[i] = null;
      this.malla.setMatrixAt(i, this.m.compose(t.p, t.q, this.e.setScalar(s)));
    }
    if (cambio) this.malla.instanceMatrix.needsUpdate = true;
  }
  /** Hace desaparecer lo que quede en la mesa. */
  barrer(): void { for (const t of this.lista) if (t) { t.vida = Math.min(t.vida, 0.55); } }
  /** Las quita ya, sin que se vean encoger. */
  vaciar(): void { for (const t of this.lista) if (t) { t.vida = 0; t.quieto = false; } this.actualizar(0); }
}

export interface Mota { talla: number; vida: number; gravedad: number; freno: number; color: THREE.Color; alfa: number; crece?: number; titila?: number; forma?: number }

/** Partículas planas que miran a la cámara. Dos usos: polvo (tapa) y brillos (suman luz). */
export class Motas {
  readonly puntos: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private n: number; private sig = 0;
  private p: Float32Array; private v: Float32Array; private c: Float32Array; private d: Float32Array;
  private vida: Float32Array; private total: Float32Array; private dat: Mota[] = [];
  readonly a = new Azar(99, 'motas');
  private vivas = 0;
  /** Parte del peso normal con la que caen. */
  gravedad = 1;
  constructor(n: number, suma: boolean) {
    this.n = n;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.d = new Float32Array(n * 3);
    this.vida = new Float32Array(n); this.total = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aDato', new THREE.BufferAttribute(this.d, 3));
    this.puntos = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: suma ? THREE.AdditiveBlending : THREE.NormalBlending, defines: suma ? { SUMA: 1 } : {},
      uniforms: { uAlto: { value: 800 }, uLuz: { value: new THREE.Color(0, 0, 0) }, uFoco: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `attribute vec4 aColor; attribute vec3 aDato; uniform float uAlto; varying vec4 vC; varying vec2 vD; varying vec3 vM;
        void main(){ vec4 v=viewMatrix*vec4(position,1.); vM=position; vC=aColor; vD=aDato.yz; gl_Position=projectionMatrix*v; gl_PointSize=min(uAlto*aDato.x*1.6/-v.z,420.); if(aColor.a<=0.) gl_Position=vec4(9.,9.,9.,1.); }`,
      fragmentShader: /* glsl */ `varying vec4 vC; varying vec2 vD; varying vec3 vM; uniform vec3 uLuz,uFoco;
        void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q);
        #ifdef SUMA
          float cruz=max(0.,1.-abs(q.x)*10.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*10.)*max(0.,1.-abs(q.x));
          float f=exp(-d*d*9.)*1.8+vD.y*cruz; f*=smoothstep(1.,.6,d); gl_FragColor=vec4(vC.rgb*f*vC.a,1.);
        #else
          float c=cos(vD.x),s=sin(vD.x); q=mat2(c,s,-s,c)*q;
          float n=sin(q.x*5.+vD.x*7.)*sin(q.y*4.+vD.x*3.)*.5+sin(q.x*9.+q.y*7.+vD.x)*.25; float f=smoothstep(1.,.05,d+.24*n); f*=f; if(vD.y>0.) f=smoothstep(.8,.62,length(q*vec2(1.,(1.+2.4*vD.y)*(1.+.55*q.x))))*(.72+.28*smoothstep(.02,.10,abs(q.y)));
          vec3 luz=uLuz/(1.+4.*dot(vM-uFoco,vM-uFoco)); gl_FragColor=vec4(vC.rgb*(.55+.45*(1.-gl_PointCoord.y))+luz*vC.rgb,vC.a*f);
        #endif
        }`,
    }));
    this.puntos.frustumCulled = false; this.puntos.renderOrder = suma ? 9 : 8;
  }
  soltar(x: number, y: number, z: number, vx: number, vy: number, vz: number, m: Mota): void {
    const i = this.sig; this.sig = (this.sig + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    this.d.set([m.talla, this.a.entre(0, 6.28), m.forma ?? 0], i * 3); this.vida[i] = this.total[i] = m.vida; this.dat[i] = m;
    this.c.set([m.color.r, m.color.g, m.color.b, 0], i * 4);
    this.vivas = Math.max(this.vivas, 1);
  }
  nube(o: THREE.Vector3, hacia: THREE.Vector3, vel: number, abierto: number, m: Mota): void {
    const d = this.a.direccion(), k = vel * this.a.entre(0.3, 1.1);
    this.soltar(o.x, o.y, o.z, (hacia.x + d[0] * abierto) * k, (hacia.y + d[1] * abierto) * k, (hacia.z + d[2] * abierto) * k,
      { ...m, talla: m.talla * this.a.entre(0.6, 1.4), vida: m.vida * this.a.entre(0.6, 1.3) });
  }
  vaciar(): void { this.vida.fill(0); this.vivas = 1; }
  actualizar(dt: number, tiempo: number): void {
    if (!this.vivas) return;
    let viva = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.vida[i]! <= 0) { this.c[i * 4 + 3] = 0; continue; }
      viva++;
      this.vida[i]! -= dt;
      const m = this.dat[i]!, u = 1 - Math.max(0, this.vida[i]!) / this.total[i]!, f = Math.max(0, 1 - m.freno * dt), k = i * 3;
      this.v[k]! *= f; this.v[k + 1] = (this.v[k + 1]! - (m.gravedad > 0 ? m.gravedad * this.gravedad : m.gravedad) * dt) * f; this.v[k + 2]! *= f;
      this.p[k]! += this.v[k]! * dt; this.p[k + 1]! += this.v[k + 1]! * dt; this.p[k + 2]! += this.v[k + 2]! * dt;
      if (this.p[k + 1]! < 0.015) { this.p[k + 1] = 0.015; this.v[k + 1]! *= -0.25; this.v[k]! *= 0.7; this.v[k + 2]! *= 0.7; }
      this.d[k]! += (m.crece ?? 0) * dt * f;
      const parpadeo = m.titila ? 0.45 + 0.55 * Math.sin(tiempo * m.titila + i * 2.4) : 1;
      this.c[i * 4 + 3] = m.alfa * Math.min(1, u * 14) * Math.pow(1 - u, 1.3) * Math.max(0, parpadeo);
    }
    this.vivas = viva;
    const g = this.puntos.geometry;
    for (const n of ['position', 'aColor', 'aDato']) (g.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }
}
