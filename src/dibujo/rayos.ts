// Chispazos: líneas quebradas de luz entre dos puntos, que duran un parpadeo.
import * as THREE from 'three';
import { Azar } from '../reglas/azar.ts';

const RAYOS = 7, TRAMOS = 18;
interface Rayo { vida: number; total: number; pts: THREE.Vector3[]; ancho: number }

export class Rayos {
  readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private a = new Azar(17, 'rayos'); private lista: (Rayo | null)[] = Array.from({ length: RAYOS }, () => null); private sig = 0;
  private pos = new Float32Array(RAYOS * TRAMOS * 6 * 3); private dat = new Float32Array(RAYOS * TRAMOS * 6 * 2);
  private t = new THREE.Vector3(); private l = new THREE.Vector3(); private v = new THREE.Vector3(); private vacia = true;
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(this.dat, 2));
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(0.7, 0.82, 1) } },
      vertexShader: 'attribute vec2 aD; varying vec2 vD; void main(){ vD=aD; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vD; uniform vec3 uColor; void main(){ float d=abs(vD.x); gl_FragColor=vec4((vec3(1.)*exp(-d*d*26.)*2.6+uColor*exp(-d*3.4)*1.7*smoothstep(1.,.6,d))*vD.y,1.); }',
    }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 10; this.malla.visible = false;
  }
  get color(): THREE.Color { return this.malla.material.uniforms.uColor!.value as THREE.Color; }
  /** `quiebro` es lo que se aparta de la línea recta, en partes de su largo. */
  lanzar(de: THREE.Vector3, a: THREE.Vector3, ancho = 0.03, quiebro = 0.16, vida = 0.16): void {
    let pts = [de.clone(), a.clone()], q = de.distanceTo(a) * quiebro;
    // Se parte por la mitad una y otra vez, torciéndose cada vez menos.
    while (pts.length < TRAMOS + 1) {
      const s: THREE.Vector3[] = [];
      for (let i = 0; i < pts.length - 1 && s.length < TRAMOS * 2; i++) s.push(pts[i]!, pts[i]!.clone().lerp(pts[i + 1]!, 0.5).addScaledVector(new THREE.Vector3(...this.a.direccion()), q));
      s.push(pts.at(-1)!); pts = s; q *= 0.52;
    }
    const paso = (pts.length - 1) / TRAMOS;
    this.lista[this.sig] = { vida, total: vida, ancho, pts: Array.from({ length: TRAMOS + 1 }, (_, i) => pts[Math.round(i * paso)]!) };
    this.sig = (this.sig + 1) % RAYOS;
  }
  actualizar(dt: number, camara: THREE.Camera): void {
    let hay = false; this.dat.fill(0);
    this.lista.forEach((r, k) => {
      if (!r) return;
      r.vida -= dt; if (r.vida <= 0) { this.lista[k] = null; return; } hay = true;
      const f = (r.vida / r.total) * (0.55 + 0.45 * Math.sin(r.vida * 190));
      for (let i = 0; i < TRAMOS; i++) {
        const a = r.pts[i]!, b = r.pts[i + 1]!; this.t.copy(b).sub(a); this.v.copy(camara.position).sub(a); this.l.crossVectors(this.t, this.v).normalize().multiplyScalar(r.ancho * (1 - 0.55 * (i / TRAMOS)));
        const o = (k * TRAMOS + i) * 6, q = [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]] as const;
        q.forEach(([p, s], j) => { this.pos.set([p.x + this.l.x * s, p.y + this.l.y * s, p.z + this.l.z * s], (o + j) * 3); this.dat.set([s, f], (o + j) * 2); });
      }
    });
    if (hay || !this.vacia) { this.malla.visible = hay; for (const n of ['position', 'aD']) (this.malla.geometry.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true; }
    this.vacia = !hay;
  }
  apagar(): void { this.lista.fill(null); this.malla.visible = false; this.vacia = true; }
}
